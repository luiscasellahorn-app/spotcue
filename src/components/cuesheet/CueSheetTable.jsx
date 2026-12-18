import React, { useState, useRef } from 'react';
import {
  Undo2,
  Redo2,
  Table2,
  AlignJustify,
  Columns3,
  Hash,
  Plus,
  PanelRight
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import SectionHeader from './SectionHeader.jsx';
import CueRow from './CueRow.jsx';
import ColumnsOrderModal from './ColumnsOrderModal.jsx';

export default function CueSheetTable({
  project,
  orderedCues,
  trackingByCue,
  isReadOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  sheetViewMode,
  onChangeSheetViewMode,
  spotFilterId,
  onChangeSpotFilterId,
  inspectorOpen,
  onToggleInspector,
  selectedCueId,
  onSelectCue,
  onUpdateProject,
  onRenumberCues,
  onAddSection,
  onRenameSection,
  onToggleSectionCollapse,
  onDeleteSection,
  onAddCue,
  onUpdateCue,
  onUpdateSpotAction,
  onAddCharacterToCast,
  onDeleteCue,
  onDuplicateCue,
  onReorderCue,
  renderTimelineSlot
}) {
  const { t } = useLang();
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const resizeRef = useRef({ active: false, startX: 0, startW: 245 });

  const spots = project.spots || [];
  const visibleSpots = spotFilterId
    ? spots.filter((s) => s.id === spotFilterId)
    : spots;

  const spotCols = project.spotCols || [];
  const row2Labels = spotCols
    .filter((c) => c.visible && c.row === 2)
    .map((c) => t(`cueSheet.${c.id === 'intensity' ? 'int' : c.id === 'time' ? 'timeSec' : c.id}`));
  const row3Labels = spotCols
    .filter((c) => c.visible && c.row === 3)
    .map((c) =>
      c.id === 'color' ? t('cueSheet.frameColor') : t(`cueSheet.${c.id === 'intensity' ? 'int' : c.id === 'time' ? 'timeSec' : c.id}`)
    );

  const startResizeGlobal = (e) => {
    if (isReadOnly) return;
    e.preventDefault();
    const startW = project.globalWidth || 245;
    resizeRef.current = { active: true, startX: e.clientX, startW };

    const onMove = (moveEvt) => {
      if (!resizeRef.current.active) return;
      const nextW = Math.max(190, Math.min(420, resizeRef.current.startW + (moveEvt.clientX - resizeRef.current.startX)));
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

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Contextual Sub-toolbar (36px) */}
      <div className="no-print h-9 shrink-0 bg-zinc-900/90 border-b border-zinc-800 px-3 flex items-center justify-between gap-2 overflow-x-auto select-none">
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
                <Columns3 className="w-3.5 h-3.5 text-zinc-400" />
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
                onClick={onAddSection}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-200"
              >
                <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
                <span>{t('cueSheet.addSection').replace(/^\+\s*/, '')}</span>
              </button>
            </>
          )}
        </div>

        {/* Right: Spot Filter Pills + Inspector Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-zinc-950 border border-zinc-800 rounded p-0.5">
            <button
              type="button"
              onClick={() => onChangeSpotFilterId(null)}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                !spotFilterId
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t('cueSheet.allSpots')} ({spots.length})
            </button>
            {spots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSpotFilterId(spotFilterId === s.id ? null : s.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  spotFilterId === s.id
                    ? 'bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: s.accent }}
                />
                <span>{s.name}</span>
              </button>
            ))}
          </div>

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
        <div className="flex-1 overflow-auto min-h-0 bg-zinc-950">
          <div className="min-w-max pb-52">
            {/* Sticky Table Header */}
            <div className="sticky top-0 z-20 flex items-stretch bg-zinc-900 border-b border-zinc-700 text-[10px] font-mono uppercase tracking-wider text-zinc-400 select-none">
              <div className="w-16 shrink-0 border-r border-zinc-800 px-2 py-2 flex items-center justify-center font-bold text-zinc-300">
                {t('cueSheet.cueNumber')}
              </div>

              {/* Resizable Global Column Header */}
              <div
                style={{ width: project.globalWidth || 245 }}
                className="relative shrink-0 border-r border-zinc-800 px-2 py-1.5 flex flex-col justify-center gap-0.5 text-left"
              >
                <div className="flex items-center justify-between text-zinc-300 font-semibold">
                  <span>{t('cueSheet.timeHeader')}</span>
                  <span>{t('cueSheet.lxQHeader')}</span>
                </div>
                <div className="text-[10px] text-zinc-500 normal-case tracking-normal">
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

              {/* Followspot Column Headers (Strictly left-aligned micro-labels) */}
              {visibleSpots.map((spot) => (
                <div
                  key={spot.id}
                  className="flex-1 min-w-[248px] border-r border-zinc-800 px-2 py-1.5 text-left relative"
                >
                  <div
                    className="absolute top-0 inset-x-0 h-[3px]"
                    style={{ backgroundColor: spot.accent }}
                  />
                  <div className="flex items-center gap-1.5 text-xs font-sans font-bold text-zinc-100 normal-case tracking-normal">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: spot.accent }}
                    />
                    <span className="truncate">{spot.name}</span>
                    {spot.location && (
                      <span className="text-[11px] font-normal text-zinc-400 truncate">
                        · {spot.location}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                    {row2Labels.join(' · ')}
                  </div>
                  {row3Labels.length > 0 && (
                    <div className="text-[10px] text-zinc-500 truncate">
                      {row3Labels.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Sections & Rows */}
            {(project.sections || []).length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-500">
                {t('cueSheet.emptySheet')}
              </div>
            ) : (
              (project.sections || []).map((section) => {
                const sectionCues = orderedCues.filter((c) => c.sectionId === section.id);
                return (
                  <div key={section.id}>
                    <SectionHeader
                      section={section}
                      cueCount={sectionCues.length}
                      isReadOnly={isReadOnly}
                      onToggleCollapse={onToggleSectionCollapse}
                      onRename={onRenameSection}
                      onAddCue={onAddCue}
                      onDeleteSection={onDeleteSection}
                      onDropCueToSection={(draggedId, secId) =>
                        onReorderCue(draggedId, null, secId)
                      }
                    />
                    {!section.collapsed &&
                      sectionCues.map((cue) => (
                        <CueRow
                          key={cue.id}
                          cue={cue}
                          project={project}
                          visibleSpots={visibleSpots}
                          trackingForCue={trackingByCue[cue.id]}
                          isSelected={selectedCueId === cue.id}
                          isReadOnly={isReadOnly}
                          onSelectCue={onSelectCue}
                          onUpdateCue={onUpdateCue}
                          onUpdateSpotAction={onUpdateSpotAction}
                          onAddCharacterToCast={onAddCharacterToCast}
                          onDeleteCue={onDeleteCue}
                          onDuplicateCue={onDuplicateCue}
                          onDropCueBefore={onReorderCue}
                        />
                      ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <ColumnsOrderModal
        isOpen={columnsModalOpen}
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
