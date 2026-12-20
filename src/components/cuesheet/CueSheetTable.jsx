import React, { useState, useRef, useEffect } from 'react';
import {
  Undo2,
  Redo2,
  Table2,
  AlignJustify,
  SlidersHorizontal,
  Hash,
  Plus,
  PanelRight,
  ExternalLink,
  X
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import SectionHeader from './SectionHeader.jsx';
import CueRow, { hexToRgba } from './CueRow.jsx';
import ColumnsOrderModal from './ColumnsOrderModal.jsx';

export default function CueSheetTable({
  project,
  operators = [],
  orderedCues,
  trackingByCue,
  isReadOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  sheetViewMode,
  onChangeSheetViewMode,
  visibleSpotIds, // null = All, array = selected subset
  onChangeVisibleSpotIds,
  inspectorOpen,
  onToggleInspector,
  selectedCueId,
  selectedCueIds = [],
  onSelectCue,
  onCollapseSelection,
  onUpdateProject,
  onOpenFullSpotSetup,
  onRenumberCues,
  onAddSection,
  onRenameSection,
  onToggleSectionCollapse,
  onDeleteSection,
  onAddCue,
  onUpdateCue,
  onUpdateSpotAction,
  onAddCharacterToCast,
  onAssignPerformerFromCue,
  onAddStagePosition,
  onDeleteCue,
  onDuplicateCue,
  onReorderCue,
  renderTimelineSlot
}) {
  const { t } = useLang();
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [quickEditSpotId, setQuickEditSpotId] = useState(null);
  const [footerDragSecId, setFooterDragSecId] = useState(null);
  const popoverRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const lastCustomSpotIdsRef = useRef(null);
  const resizeRef = useRef({ active: false, startX: 0, startW: 192 });
  const [containerWidth, setContainerWidth] = useState(1380);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return undefined;
    const measure = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [sheetViewMode]);

  useEffect(() => {
    if (!quickEditSpotId) return;
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setQuickEditSpotId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [quickEditSpotId]);

  const spots = project.spots || [];
  const isAllActive = visibleSpotIds === null;
  const visibleSpots = isAllActive
    ? spots
    : spots.filter((s) => visibleSpotIds.includes(s.id));

  const isCompact = project.spotDensity !== 'stacked';
  const globalW = project.globalWidth || 192;
  const actionGutterW = isReadOnly ? 0 : 26;
  // Adaptive bounded width for up to 4 spots: never stretches filtered spots, compresses smoothly when sidebar opens
  const availForSpots = Math.max(0, (containerWidth || 1380) - 16 - 50 - globalW - actionGutterW);
  const minSpotW = 272;
  const maxSpotW = 356;
  const spotColWidth = Math.round(
    Math.max(minSpotW, Math.min(maxSpotW, availForSpots / 4))
  );
  const opById = new Map(operators.map((op) => [op.id, op]));

  const spotCols = project.spotCols || [];
  const fullLabelMap = {
    pos: t('cueSheet.posFull'),
    intensity: t('cueSheet.intFull'),
    time: t('cueSheet.timeFull'),
    size: t('cueSheet.sizeFull'),
    color: t('cueSheet.colorFull')
  };

  const showSpotTime = spotCols.some((c) => c.id === 'time' && c.visible);
  const visibleLine2Cols = spotCols.filter(
    (c) => c.visible && c.id !== 'spotNotes' && c.id !== 'time'
  );
  const row2Legend = isCompact
    ? visibleLine2Cols.map((c) => fullLabelMap[c.id] || c.id)
    : [
        ...visibleLine2Cols.filter((c) => c.row === 2).map((c) => fullLabelMap[c.id] || c.id),
        ...(showSpotTime ? [fullLabelMap.time] : [])
      ];
  const row3Legend = isCompact
    ? []
    : visibleLine2Cols.filter((c) => c.row === 3).map((c) => fullLabelMap[c.id] || c.id);

  // Smart Toggle on "All": switches to All, or toggles back to previous custom selection
  const handleAllSpotsClick = () => {
    if (!isAllActive) {
      if (Array.isArray(visibleSpotIds) && visibleSpotIds.length > 0) {
        lastCustomSpotIdsRef.current = visibleSpotIds;
      }
      onChangeVisibleSpotIds(null);
      return;
    }
    const prev = (lastCustomSpotIdsRef.current || []).filter((id) =>
      spots.some((s) => s.id === id)
    );
    if (prev.length > 0) {
      onChangeVisibleSpotIds(prev);
    }
  };

  // Smart Solo + Persistent Multi-select (selecting 1..N keeps all N selected without resetting to All)
  const handleSpotPillClick = (spotId, e) => {
    if (e.altKey) {
      lastCustomSpotIdsRef.current = [spotId];
      onChangeVisibleSpotIds([spotId]);
      return;
    }
    if (isAllActive) {
      // First click from All isolates that single spot (Solo)
      lastCustomSpotIdsRef.current = [spotId];
      onChangeVisibleSpotIds([spotId]);
      return;
    }
    const exists = visibleSpotIds.includes(spotId);
    let next;
    if (exists) {
      next = visibleSpotIds.filter((id) => id !== spotId);
      if (next.length === 0) {
        onChangeVisibleSpotIds(null);
        return;
      }
    } else {
      next = spots
        .filter((s) => visibleSpotIds.includes(s.id) || s.id === spotId)
        .map((s) => s.id);
    }
    lastCustomSpotIdsRef.current = next;
    onChangeVisibleSpotIds(next);
  };

  const handleSpotPillDoubleClick = (spotId) => {
    lastCustomSpotIdsRef.current = [spotId];
    onChangeVisibleSpotIds([spotId]);
  };

  const handleQuickSpotUpdate = (spotId, patch) => {
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) => (s.id === spotId ? { ...s, ...patch } : s))
    }));
  };

  const startResizeGlobal = (e) => {
    if (isReadOnly) return;
    e.preventDefault();
    const startW = project.globalWidth || 192;
    resizeRef.current = { active: true, startX: e.clientX, startW };

    const onMove = (moveEvt) => {
      if (!resizeRef.current.active) return;
      const nextW = Math.max(
        165,
        Math.min(400, resizeRef.current.startW + (moveEvt.clientX - resizeRef.current.startX))
      );
      onUpdateProject(
        (proj) => ({ ...proj, globalWidth: Math.round(nextW) }),
        { recordUndo: false }
      );
    };

    const onUp = () => {
      resizeRef.current.active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const sections = project.sections || [];

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Contextual Sub-toolbar (32px) */}
      <div className="no-print h-8 shrink-0 bg-zinc-900/90 border-b border-zinc-800 px-3 flex items-center justify-between gap-2 overflow-x-auto select-none">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Undo / Redo */}
          <div className="inline-flex items-center gap-0.5 mr-1">
            <button
              type="button"
              disabled={!canUndo || isReadOnly}
              onClick={onUndo}
              title={`${t('cueSheet.undo')} (⌘Z)`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('cueSheet.undo')}</span>
            </button>
            <button
              type="button"
              disabled={!canRedo || isReadOnly}
              onClick={onRedo}
              title={`${t('cueSheet.redo')} (⌘⇧Z)`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-35"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t('cueSheet.redo')}</span>
            </button>
          </div>

          <span className="h-4 w-px bg-zinc-800" />

          {/* Table | Timeline Switch */}
          <div className="inline-flex items-center bg-zinc-950 border border-zinc-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => onChangeSheetViewMode('table')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                sheetViewMode === 'table'
                  ? 'bg-[#0A84FF] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Table2 className="w-3 h-3" />
              <span>{t('cueSheet.tableView')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSheetViewMode('timeline')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                sheetViewMode === 'timeline'
                  ? 'bg-[#0A84FF] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <AlignJustify className="w-3 h-3" />
              <span>{t('cueSheet.timelineView')}</span>
            </button>
          </div>

          {sheetViewMode === 'table' && !isReadOnly && (
            <>
              <button
                type="button"
                onClick={() => setColumnsModalOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-300"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                <span>{t('cueSheet.columnsOrder')}</span>
              </button>
              <button
                type="button"
                onClick={onRenumberCues}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-300"
              >
                <Hash className="w-3.5 h-3.5 text-zinc-400" />
                <span>{t('cueSheet.renumber')}</span>
              </button>
              <button
                type="button"
                onClick={() => onAddSection()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-200"
              >
                <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
                <span>{t('cueSheet.addSection').replace(/^\+\s*/, '')}</span>
              </button>
            </>
          )}
        </div>

        {/* Right: Smart Solo + Persistent Multi-select Followspot Pills + Inspector */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center bg-zinc-950 border border-zinc-800 rounded p-0.5"
            title="Click All to toggle All / previous selection · Click spots to Solo & toggle · Alt+Click or Double-click to Solo"
          >
            <button
              type="button"
              onClick={handleAllSpotsClick}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                isAllActive
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t('cueSheet.allSpots')} ({spots.length})
            </button>
            {spots.map((s) => {
              const isSelectedSpot = !isAllActive && visibleSpotIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={(e) => handleSpotPillClick(s.id, e)}
                  onDoubleClick={() => handleSpotPillDoubleClick(s.id)}
                  style={
                    isSelectedSpot
                      ? {
                          backgroundColor: hexToRgba(s.accent, 0.22),
                          borderColor: hexToRgba(s.accent, 0.65)
                        }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold transition-colors ${
                    isSelectedSpot
                      ? 'text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.accent }}
                  />
                  <span>{s.name}</span>
                </button>
              );
            })}
          </div>

          {selectedCueIds.length > 1 && (
            <div className="inline-flex items-center rounded border border-[#0A84FF]/45 bg-[#0A84FF]/15 text-[11px] font-semibold text-[#64B5FF] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!inspectorOpen) onToggleInspector();
                }}
                title={t('cueSheet.batchEditBtn')}
                className="px-2 py-1 hover:bg-[#0A84FF]/20 transition-colors"
              >
                {t('cueSheet.cuesSelectedCount', { count: selectedCueIds.length })}
              </button>
              {onCollapseSelection && (
                <button
                  type="button"
                  onClick={onCollapseSelection}
                  title={t('cueSheet.clearSelection')}
                  className="px-1.5 py-1 border-l border-[#0A84FF]/35 hover:bg-[#0A84FF]/25 text-[#64B5FF] hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleInspector}
            title="Cue Inspector (⌘I)"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors ${
              inspectorOpen
                ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#409CFF]'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>{t('cueSheet.inspector')}</span>
          </button>
        </div>
      </div>

      {/* Body: Either Table or Timeline */}
      {sheetViewMode === 'timeline' ? (
        renderTimelineSlot()
      ) : (
        <div
          ref={scrollContainerRef}
          style={{ '--sheet-viewport-w': containerWidth ? `${containerWidth}px` : '100%' }}
          className="flex-1 overflow-auto min-h-0 bg-zinc-950"
        >
          <div className="min-w-full w-max pb-56">
            {/* Sticky Table Header */}
            <div
              className={`sticky top-0 flex items-stretch bg-zinc-900 border-b border-zinc-700 border-l border-l-transparent text-[10px] font-mono text-zinc-400 select-none px-1.5 ${
                quickEditSpotId ? 'z-50' : 'z-40'
              }`}
            >
              {/* Sticky Left Q# Corner (50px) */}
              <div className="sticky left-0 z-30 w-[50px] shrink-0 bg-zinc-900 border-r border-zinc-800 px-1 py-2 flex items-center justify-center font-bold uppercase tracking-wider text-zinc-300">
                {t('cueSheet.cueNumber')}
              </div>

              {/* Sticky Left Resizable Global Column Header (left-[50px]) */}
              <div
                style={{ width: globalW }}
                className="sticky left-[50px] z-30 shrink-0 bg-zinc-900 border-r border-zinc-700/90 shadow-[6px_0_12px_-6px_rgba(0,0,0,0.8)] px-1.5 py-1.5 flex flex-col justify-center gap-0.5 text-left"
              >
                <div className="flex items-center justify-between uppercase tracking-wider text-zinc-300 font-semibold">
                  <span>{t('cueSheet.timeHeader')}</span>
                  <span>{t('cueSheet.lxQHeader')}</span>
                </div>
                <div className="text-[10px] text-zinc-500">
                  {t('cueSheet.triggerHeader')}
                </div>
                {!isReadOnly && (
                  <div
                    onPointerDown={startResizeGlobal}
                    title="Drag to resize global column"
                    className="absolute right-0 inset-y-0 w-1.5 cursor-col-resize hover:bg-[#0A84FF]/60 transition-colors"
                  />
                )}
              </div>

              {/* Fixed/Adaptive Followspot Column Headers with Operator Name + Quick Edit Popover */}
              {visibleSpots.map((spot) => {
                const op = spot.operatorId ? opById.get(spot.operatorId) : null;
                const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;
                const isPopOpen = quickEditSpotId === spot.id;

                return (
                  <div
                    key={spot.id}
                    style={{
                      width: spotColWidth,
                      backgroundColor: hexToRgba(spot.accent, 0.09)
                    }}
                    className="shrink-0 border-r border-zinc-800 px-1.5 py-1.5 text-left relative"
                  >
                    <div
                      className="absolute top-0 inset-x-0 h-[3px]"
                      style={{ backgroundColor: spot.accent }}
                    />
                    <div className="flex items-center justify-between gap-1 text-xs font-sans">
                      <div className="flex items-center gap-1 min-w-0 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: spot.accent }}
                        />
                        <span className="font-bold text-zinc-100 shrink-0">{spot.name}</span>
                        {spot.location && (
                          <span className="text-[10.5px] text-zinc-400 truncate">
                            · {spot.location}
                          </span>
                        )}
                        {op && (
                          <span className="text-[10.5px] text-zinc-200 font-medium truncate shrink-0">
                            · {op.callsign || op.name}
                            {bdaySoon ? ' 🎂' : ''}
                          </span>
                        )}
                      </div>

                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuickEditSpotId(isPopOpen ? null : spot.id);
                          }}
                          title={t('cueSheet.quickSpotEdit')}
                          className={`p-1 rounded transition-colors shrink-0 ${
                            isPopOpen
                              ? 'bg-[#0A84FF] text-white'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80'
                          }`}
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Full-word dynamic field legend synced with Cue Fields */}
                    <div className="flex items-center justify-between gap-1 text-[9.5px] font-sans text-zinc-400 mt-0.5">
                      <span className="truncate">{row2Legend.join(' · ')}</span>
                      {isCompact && showSpotTime && (
                        <span className="text-zinc-500 font-mono shrink-0">
                          {t('cueSheet.timeFull')}
                        </span>
                      )}
                    </div>
                    {row3Legend.length > 0 && (
                      <div className="text-[9.5px] font-sans text-zinc-400 truncate">
                        {row3Legend.join(' · ')}
                      </div>
                    )}

                    {/* Quick Spot Edit Popover */}
                    {isPopOpen && (
                      <div
                        ref={popoverRef}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-1 top-full mt-1 w-72 z-50 rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl p-3 space-y-2.5 text-xs font-sans"
                      >
                        <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: spot.accent }}
                          />
                          <span className="font-bold text-zinc-100">
                            {t('cueSheet.quickSpotEdit')}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-zinc-400">
                              {t('followspots.nameId')}
                            </label>
                            <input
                              type="text"
                              value={spot.name}
                              onChange={(e) =>
                                handleQuickSpotUpdate(spot.id, { name: e.target.value })
                              }
                              className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-semibold text-zinc-400">
                              {t('followspots.boothPosition')}
                            </label>
                            <input
                              type="text"
                              value={spot.location || ''}
                              onChange={(e) =>
                                handleQuickSpotUpdate(spot.id, { location: e.target.value })
                              }
                              className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-zinc-400">
                            {t('followspots.assignedOperator')}
                          </label>
                          <select
                            value={spot.operatorId || ''}
                            onChange={(e) =>
                              handleQuickSpotUpdate(spot.id, { operatorId: e.target.value })
                            }
                            className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                          >
                            <option value="">— {t('followspots.unassignedOp')} —</option>
                            {operators.map((opItem) => {
                              const label = opItem.callsign
                                ? `${opItem.name} ("${opItem.callsign}")`
                                : opItem.name;
                              return (
                                <option key={opItem.id} value={opItem.id}>
                                  {label}
                                  {isBirthdayUpcoming(opItem.birthday) ? ' 🎂' : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* Compact Boomerang Overview ([ ■ | F# | Code ]) */}
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold text-zinc-400">
                            {t('followspots.boomerangTitle')}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(spot.frames || []).map((f) => {
                              const showChipCode =
                                f.code.trim().toLowerCase() !== f.slot.trim().toLowerCase();
                              return (
                                <span
                                  key={f.id}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-[10px]"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full border border-white/25"
                                    style={{ backgroundColor: f.hex }}
                                  />
                                  <span className="font-bold text-zinc-100">{f.slot}</span>
                                  {showChipCode && (
                                    <span className="text-zinc-400">{f.code}</span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setQuickEditSpotId(null);
                            if (onOpenFullSpotSetup) onOpenFullSpotSetup(spot.id);
                          }}
                          className="w-full pt-2 border-t border-zinc-800 inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#409CFF] hover:text-white transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{t('cueSheet.fullSpotSetup')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {!isReadOnly && <div className="w-[26px] shrink-0" />}
            </div>

            {/* Sections & Cue Slot Rows */}
            {sections.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-xs text-zinc-500">{t('cueSheet.emptySheet')}</p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => onAddSection()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('cueSheet.newSectionBtn')}</span>
                  </button>
                )}
              </div>
            ) : (
              sections.map((section) => {
                const sectionCues = orderedCues.filter((c) => c.sectionId === section.id);
                const isFooterDragOver = footerDragSecId === section.id;
                return (
                  <div key={section.id} className="mb-3.5">
                    <SectionHeader
                      section={section}
                      cueCount={sectionCues.length}
                      isReadOnly={isReadOnly}
                      onToggleCollapse={onToggleSectionCollapse}
                      onRename={onRenameSection}
                      onAddCue={onAddCue}
                      onDeleteSection={onDeleteSection}
                      onDropCueToSection={(draggedId, secId) =>
                        onReorderCue(draggedId, null, secId, 'before')
                      }
                    />
                    {!section.collapsed && (
                      <>
                        {sectionCues.map((cue) => (
                          <CueRow
                            key={cue.id}
                            cue={cue}
                            project={project}
                            visibleSpots={visibleSpots}
                            spotColWidth={spotColWidth}
                            trackingForCue={trackingByCue[cue.id]}
                            isSelected={
                              selectedCueIds.length > 0
                                ? selectedCueIds.includes(cue.id)
                                : selectedCueId === cue.id
                            }
                            isReadOnly={isReadOnly}
                            onSelectCue={onSelectCue}
                            onUpdateCue={onUpdateCue}
                            onUpdateSpotAction={onUpdateSpotAction}
                            onAddCharacterToCast={onAddCharacterToCast}
                            onAssignPerformerFromCue={onAssignPerformerFromCue}
                            onAddStagePosition={onAddStagePosition}
                            onDeleteCue={onDeleteCue}
                            onDuplicateCue={onDuplicateCue}
                            onDropCue={onReorderCue}
                          />
                        ))}

                        {/* Bottom quick-add bar: tucked close to the last cue, sticky left-0, drop-enabled for end of section */}
                        {!isReadOnly && (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (footerDragSecId !== section.id) setFooterDragSecId(section.id);
                            }}
                            onDragLeave={(e) => {
                              if (!e.currentTarget.contains(e.relatedTarget)) {
                                setFooterDragSecId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              setFooterDragSecId(null);
                              const draggedCueId = e.dataTransfer.getData('text/spotcue-cue-id');
                              if (draggedCueId) {
                                onReorderCue(draggedCueId, null, section.id, 'end');
                              }
                            }}
                            className={`w-full pt-0.5 pb-0.5 transition-colors ${
                              isFooterDragOver ? 'border-t-2 border-t-[#0A84FF] bg-[#0A84FF]/10' : ''
                            }`}
                          >
                            <div className="sticky left-0 inline-flex items-center gap-1.5 px-1.5">
                              <button
                                type="button"
                                onClick={() => onAddCue(section.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-[#0A84FF] border border-dashed border-zinc-700 hover:border-[#0A84FF] text-[11px] font-semibold text-zinc-300 hover:text-white transition-colors"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{t('cueSheet.addCueBtn')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddSection(section.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-dashed border-zinc-800 hover:border-zinc-600 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
                              >
                                <Plus className="w-3 h-3 text-[#0A84FF]" />
                                <span>{t('cueSheet.newSectionBtn')}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <ColumnsOrderModal
        isOpen={columnsModalOpen}
        spotDensity={project.spotDensity || 'compact'}
        globalCols={project.globalCols || []}
        spotCols={project.spotCols || []}
        onClose={() => setColumnsModalOpen(false)}
        onChangeCols={(patch) =>
          onUpdateProject((proj) => ({ ...proj, ...patch }))
        }
      />
    </div>
  );
}
