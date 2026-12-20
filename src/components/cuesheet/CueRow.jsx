import React, { useState, useEffect, useRef } from 'react';
import { GripVertical, Eye, Flag, Trash2, Copy } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  applyCommandAutoRules,
  promoteTrackedEdit,
  getCueControllableModifiers
} from '../../utils/tracking.js';
import CommandCombobox from '../inputs/CommandCombobox.jsx';
import CharacterCombobox from '../inputs/CharacterCombobox.jsx';
import StepperTimeInput from '../inputs/StepperTimeInput.jsx';
import StepperDurationInput from '../inputs/StepperDurationInput.jsx';
import {
  PosCombobox,
  IntensityCombobox,
  SizeCombobox,
  ColorFrameCombobox,
  ModifiersCombobox
} from '../inputs/SpotFieldPopovers.jsx';

export function hexToRgba(hex, alpha = 0.045) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(255,255,255,${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function CueRow({
  cue,
  project,
  visibleSpots,
  spotColWidth: spotColWidthProp,
  trackingForCue,
  isSelected,
  isReadOnly,
  onSelectCue,
  onUpdateCue,
  onUpdateSpotAction,
  onAddCharacterToCast,
  onAssignPerformerFromCue,
  onAddStagePosition,
  onDeleteCue,
  onDuplicateCue,
  onDropCue
}) {
  const { t } = useLang();
  const [editingNum, setEditingNum] = useState(false);
  const [numDraft, setNumDraft] = useState(cue.num);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dragPosition, setDragPosition] = useState(null); // null | 'before' | 'after'
  const dragPosRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    setNumDraft(cue.num);
  }, [cue.num]);

  // Auto-grow Trigger textarea while starting at exact 24px to match Line 2 of followspots
  useEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    el.style.height = '0px';
    const cs = window.getComputedStyle(el);
    const borderY =
      (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    el.style.height = `${Math.max(24, el.scrollHeight + borderY)}px`;
  }, [cue.trigger, project.globalWidth]);

  const isCompact = project.spotDensity !== 'stacked';
  const spotColWidth = spotColWidthProp || (isCompact ? 300 : 292);

  const globalColsMap = Object.fromEntries(
    (project.globalCols || []).map((c) => [c.id, c.visible])
  );
  const showTime = globalColsMap.timecode !== false;
  const showLx = globalColsMap.lxQ !== false;
  const showTrigger = globalColsMap.trigger !== false;
  const showNotes = globalColsMap.notes !== false;

  const spotCols = project.spotCols || [];
  const showSpotTime = spotCols.some((c) => c.id === 'time' && c.visible);
  const visibleTechFields = spotCols.filter(
    (c) => c.visible && c.id !== 'spotNotes' && c.id !== 'time'
  );
  const row2Fields = isCompact
    ? visibleTechFields
    : [
        ...visibleTechFields.filter((c) => c.row === 2),
        ...(showSpotTime ? [{ id: 'time', visible: true, row: 2 }] : [])
      ];
  const row3Fields = isCompact
    ? []
    : visibleTechFields.filter((c) => c.row === 3);

  // Spot notes rule: visible in all spots when enabled, or ONLY on the specific spot that has a note when disabled
  const showFsNotesCol = spotCols.some((c) => c.id === 'spotNotes' && c.visible);

  const cycleFlag = (e) => {
    e.stopPropagation();
    if (isReadOnly) return;
    const order = ['none', 'attention', 'critical'];
    const next = order[(order.indexOf(cue.flag || 'none') + 1) % order.length];
    onUpdateCue(cue.id, { flag: next });
  };

  const flagBarColor =
    cue.flag === 'critical'
      ? 'bg-rose-500'
      : cue.flag === 'attention'
        ? 'bg-amber-500'
        : 'bg-transparent';

  const commitNum = () => {
    setEditingNum(false);
    const trimmed = numDraft.trim() || cue.num;
    setNumDraft(trimmed);
    if (trimmed !== cue.num) {
      onUpdateCue(cue.id, { num: trimmed });
    }
  };

  const handleFieldChange = (spotId, fieldKey, nextValue) => {
    const cellTrack = trackingForCue?.[spotId];
    const prevAction = cue.spots?.[spotId] || {};
    const nextAction = promoteTrackedEdit(prevAction, { [fieldKey]: nextValue }, cellTrack);
    onUpdateSpotAction(cue.id, spotId, nextAction);
  };

  const handleCommandSelect = (spot, newCmd) => {
    const cellTrack = trackingForCue?.[spot.id];
    const prevAction = cue.spots?.[spot.id] || {};
    const nextAction = applyCommandAutoRules(
      prevAction,
      newCmd,
      project.intensityFormat || 'off_full',
      cellTrack,
      spot
    );
    onUpdateSpotAction(cue.id, spot.id, nextAction);
  };

  const renderSpotField = (fieldId, spot, action, cellTrack) => {
    const eff = cellTrack?.effective || {};
    const showInherited = !action.cmd && cellTrack?.isTracked;
    const isAdjust = action.cmd === 'adjust';
    const inherit = showInherited || isAdjust;

    switch (fieldId) {
      case 'pos':
        return (
          <div key="pos" className={isCompact ? 'flex-[0.72] min-w-[43px]' : 'flex-1 min-w-[50px]'}>
            <PosCombobox
              value={action.pos || ''}
              inheritedValue={inherit ? eff.pos : ''}
              stagePositions={project.stagePositions}
              onAddStagePosition={onAddStagePosition}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'pos', val)}
            />
          </div>
        );
      case 'intensity':
        return (
          <div key="intensity" className={isCompact ? 'flex-[0.85] min-w-[48px]' : 'flex-1 min-w-[54px]'}>
            <IntensityCombobox
              value={action.intensity || ''}
              inheritedValue={inherit ? eff.intensity : ''}
              intensityFormat={project.intensityFormat || 'off_full'}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'intensity', val)}
            />
          </div>
        );
      case 'time':
        return (
          <div key="time" className="w-[46px] shrink-0">
            <StepperDurationInput
              heightClass="h-[24px]"
              value={action.time || ''}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'time', val)}
            />
          </div>
        );
      case 'size':
        return (
          <div key="size" className={isCompact ? 'flex-[0.85] min-w-[46px]' : 'flex-1 min-w-[70px]'}>
            <SizeCombobox
              value={action.size || ''}
              inheritedValue={inherit ? eff.size : ''}
              beamSizes={spot.beamSizes?.length ? spot.beamSizes : project.beamSizes || []}
              numericShortcuts={project.beamNumericShortcuts !== false}
              allowFullLabel={!isCompact}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'size', val)}
            />
          </div>
        );
      case 'color': {
        const hasSeparateMods =
          spot.modifiersPlacement === 'separate' && getCueControllableModifiers(spot).length > 0;
        const inheritMods =
          inherit && String(action.modifiers || '').toUpperCase() !== 'NONE'
            ? eff.modifiers || ''
            : '';
        return (
          <div
            key="color"
            className={`${
              isCompact ? 'flex-[1.35] min-w-[78px]' : 'flex-[1.2] min-w-[82px]'
            } flex items-center gap-0.5`}
          >
            <div className="flex-1 min-w-0">
              <ColorFrameCombobox
                value={action.color || ''}
                inheritedValue={inherit ? eff.color : ''}
                modifiersValue={action.modifiers || ''}
                inheritedModifiers={inheritMods}
                spot={spot}
                numericShortcuts={project.frameNumericShortcuts !== false}
                disabled={isReadOnly}
                onChange={(val) => handleFieldChange(spot.id, 'color', val)}
                onChangeModifiers={(val) => handleFieldChange(spot.id, 'modifiers', val)}
              />
            </div>
            {hasSeparateMods && (
              <div className="w-[54px] shrink-0">
                <ModifiersCombobox
                  value={action.modifiers || ''}
                  inheritedValue={inheritMods}
                  spot={spot}
                  disabled={isReadOnly}
                  onChange={(val) => handleFieldChange(spot.id, 'modifiers', val)}
                />
              </div>
            )}
          </div>
        );
      }
      default:
        return null;
    }
  };

  const globalWidth = project.globalWidth || 192;
  const numLen = String(cue.num || '').length;
  const numFontClass =
    numLen >= 5
      ? 'text-[12.5px]'
      : numLen === 4
        ? 'text-[15px]'
        : numLen === 3
          ? 'text-[19px]'
          : 'text-[24px]';

  return (
    <div
      onMouseDownCapture={(e) => {
        if (
          (e.metaKey || e.ctrlKey || e.shiftKey) &&
          !e.target.closest('[data-allow-shift-step="true"]')
        ) {
          e.preventDefault();
        }
      }}
      onClickCapture={(e) => {
        if (
          (e.metaKey || e.ctrlKey || e.shiftKey) &&
          !e.target.closest('[data-allow-shift-step="true"]')
        ) {
          e.preventDefault();
          e.stopPropagation();
          onSelectCue(cue.id, e);
        }
      }}
      onClick={(e) => onSelectCue(cue.id, e)}
      onDragOver={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const pos = e.clientY >= rect.top + rect.height / 2 ? 'after' : 'before';
        dragPosRef.current = pos;
        if (pos !== dragPosition) setDragPosition(pos);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          dragPosRef.current = null;
          setDragPosition(null);
        }
      }}
      onDrop={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const dropPos =
          e.clientY > 0
            ? e.clientY >= rect.top + rect.height / 2
              ? 'after'
              : 'before'
            : dragPosRef.current || 'before';
        dragPosRef.current = null;
        setDragPosition(null);
        const draggedCueId = e.dataTransfer.getData('text/spotcue-cue-id');
        if (draggedCueId && draggedCueId !== cue.id && onDropCue) {
          onDropCue(draggedCueId, cue.id, cue.sectionId, dropPos);
        }
      }}
      className={`group/row relative focus-within:z-30 flex items-stretch my-[3px] mx-1.5 w-fit rounded-md border transition-colors ${
        isSelected
          ? 'border-[#0A84FF] bg-[#0e0f12] shadow-[0_0_0_1px_rgba(10,132,255,0.35)]'
          : 'border-transparent bg-[#0e0f12]'
      }`}
    >
      {/* Top / Bottom drag-and-drop insertion indicator */}
      {dragPosition === 'before' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[3px] inset-x-0 h-[3px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.9)] z-40"
        />
      )}
      {dragPosition === 'after' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[3px] inset-x-0 h-[3px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.9)] z-40"
        />
      )}

      {/* Sticky Left Q# Column (50px) with drag handle, scaled Q#, and 100%-height right Flag bar */}
      <div
        className={`sticky left-0 z-20 w-[50px] shrink-0 rounded-l-md border-r border-zinc-800/80 flex flex-col justify-between py-1.5 px-1 select-none ${
          isSelected ? 'bg-[#1c1f28]' : 'bg-zinc-900/90'
        }`}
      >
        <div className="flex items-center justify-between">
          <div
            draggable={!isReadOnly}
            onDragStart={(e) => {
              if (isReadOnly) return;
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/spotcue-cue-id', cue.id);
            }}
            title="Drag to reorder cue"
            className={`p-0.5 rounded text-zinc-600 hover:text-zinc-300 ${
              isReadOnly ? 'cursor-default opacity-30' : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            <GripVertical className="w-3 h-3" />
          </div>

          {!isReadOnly && (
            <button
              type="button"
              onClick={cycleFlag}
              title={
                cue.flag === 'critical'
                  ? t('cueSheet.flagCritical')
                  : cue.flag === 'attention'
                    ? t('cueSheet.flagAttention')
                    : t('cueSheet.flagNone')
              }
              className={`p-0.5 rounded transition-opacity ${
                cue.flag !== 'none'
                  ? 'opacity-100'
                  : 'opacity-0 group-hover/row:opacity-100'
              } ${
                cue.flag === 'critical'
                  ? 'text-rose-400'
                  : cue.flag === 'attention'
                    ? 'text-amber-400'
                    : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Flag className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Centered Cue Number */}
        <div
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!isReadOnly) setEditingNum(true);
          }}
          className="flex items-center justify-center my-0.5 pr-0.5"
        >
          {editingNum ? (
            <input
              type="text"
              autoFocus
              value={numDraft}
              onChange={(e) => setNumDraft(e.target.value)}
              onBlur={commitNum}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitNum();
                if (e.key === 'Escape') {
                  setNumDraft(cue.num);
                  setEditingNum(false);
                }
              }}
              className="w-10 bg-zinc-950 border border-[#0A84FF] rounded text-center font-mono font-black text-sm tabular-nums text-zinc-100 focus:outline-none"
            />
          ) : (
            <span
              className={`font-mono font-black ${numFontClass} leading-none tabular-nums tracking-tight ${
                isSelected ? 'text-white' : 'text-zinc-100'
              }`}
            >
              {cue.num}
            </span>
          )}
        </div>

        {/* Bottom spacer in Q# (actions moved to external right gutter) */}
        <div className="h-2" />

        {/* 4px 100% full-height Flag bar pinned to right edge of Q# cell */}
        <span
          aria-hidden="true"
          className={`absolute right-0 inset-y-0 w-1 ${flagBarColor}`}
        />
      </div>

      {/* Sticky Left Global Block (elevated gray surface with dark borderless wells, matching followspots) */}
      <div
        style={{ width: globalWidth }}
        className={`sticky left-[50px] z-20 shrink-0 border-r border-zinc-800/80 shadow-[6px_0_12px_-6px_rgba(0,0,0,0.75)] p-1.5 flex flex-col justify-start gap-1 ${
          isSelected ? 'bg-[#181a22]' : 'bg-[#141418]'
        }`}
      >
        {/* Line 1 (26px): Fixed Timecode + Visual Eye (left) | Auto-growing LX Q# (right) */}
        {(showTime || showLx || showTrigger) && (
          <div className="flex items-center justify-between gap-1 h-[26px]">
            <div className="flex items-center gap-1 min-w-0">
              {showTime && (
                <StepperTimeInput
                  timeMode={cue.timeMode || project.defaultTimeMode || 'tc'}
                  timecode={cue.timecode || ''}
                  disabled={isReadOnly}
                  onChangeMode={(nextMode) => onUpdateCue(cue.id, { timeMode: nextMode })}
                  onChangeTimecode={(nextTc) => onUpdateCue(cue.id, { timecode: nextTc })}
                />
              )}
              {showTrigger && (
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isReadOnly) onUpdateCue(cue.id, { isVisual: !cue.isVisual });
                  }}
                  title={t('cueSheet.visualCueToggle')}
                  className={`h-[26px] w-[26px] flex items-center justify-center rounded border shrink-0 transition-colors ${
                    cue.isVisual
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-zinc-950/85 border-transparent hover:border-zinc-700 text-zinc-600 hover:text-zinc-300'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                </button>
              )}
            </div>

            {showLx && (
              <div className="h-[26px] inline-flex shrink-0 items-center rounded border border-zinc-800/85 bg-zinc-950/90 overflow-hidden focus-within:border-[#0A84FF] hover:border-zinc-700 transition-colors">
                <span className="h-full px-1.5 flex items-center text-[9.5px] font-mono font-bold text-zinc-400 bg-zinc-900 border-r-[1.5px] border-zinc-700 shrink-0">
                  LX
                </span>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={cue.lxQ || ''}
                  onChange={(e) => onUpdateCue(cue.id, { lxQ: e.target.value })}
                  placeholder="—"
                  style={{
                    width: `${Math.max(2, String(cue.lxQ || '').length) + 1.6}ch`
                  }}
                  className="h-full min-w-[26px] max-w-[66px] bg-transparent px-1 text-center font-mono text-xs font-bold tabular-nums text-zinc-100 placeholder-zinc-600 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Line 2 (24px min, auto-expanding): Full-width Bold Trigger */}
        {showTrigger && (
          <textarea
            ref={triggerRef}
            rows={1}
            disabled={isReadOnly}
            value={cue.trigger || ''}
            onChange={(e) => onUpdateCue(cue.id, { trigger: e.target.value })}
            placeholder={t('cueSheet.triggerPlaceholder')}
            className="w-full min-w-0 min-h-[24px] bg-zinc-950/85 border border-transparent hover:border-zinc-700 rounded px-1.5 py-[2px] text-xs font-semibold leading-[18px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none overflow-hidden transition-colors"
          />
        )}

        {/* Bottom-pinned General Note (22px): shown when Notes column enabled OR cue already has a note */}
        {(showNotes || Boolean(cue.notes && String(cue.notes).trim())) && (
          <div className="mt-auto">
            <input
              type="text"
              disabled={isReadOnly}
              value={cue.notes || ''}
              onChange={(e) => onUpdateCue(cue.id, { notes: e.target.value })}
              placeholder={t('cueSheet.generalNotePlaceholder')}
              className="w-full h-[22px] min-w-0 bg-zinc-950/75 border border-transparent hover:border-zinc-700 rounded px-1.5 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] transition-colors"
            />
          </div>
        )}
      </div>

      {/* Adaptive Followspot Columns with Subtle Accent Tint */}
      {visibleSpots.map((spot, spotIdx) => {
        const cellTrack = trackingForCue?.[spot.id] || {};
        const action = cue.spots?.[spot.id] || {};
        const eff = cellTrack.effective || {};
        const inheritTarget =
          !action.cmd && cellTrack.isTracked
            ? eff.target
            : action.cmd === 'adjust'
              ? eff.target
              : '';
        const isLastSpot = spotIdx === visibleSpots.length - 1;
        const shouldShowSpotNote =
          showFsNotesCol || Boolean(action.spotNotes && String(action.spotNotes).trim());

        return (
          <div
            key={spot.id}
            style={{
              width: spotColWidth,
              backgroundColor: hexToRgba(spot.accent, 0.065)
            }}
            className={`shrink-0 ${
              isCompact ? 'px-1 py-1.5' : 'p-1.5'
            } flex flex-col justify-start gap-1 text-left ${
              isLastSpot && isReadOnly ? 'rounded-r-md' : 'border-r border-zinc-800/80'
            }`}
          >
            {/* Line 1 (26px): [ UPPERCASE Command | Bold White Target | (Compact: Fade Time) ] */}
            <div className="flex items-center gap-1 h-[26px] text-left">
              <div className="w-[98px] shrink-0">
                <CommandCombobox
                  compact
                  value={action.cmd || ''}
                  isTracked={Boolean(cellTrack.isTracked)}
                  disabled={isReadOnly}
                  onSelect={(nextCmd) => handleCommandSelect(spot, nextCmd)}
                />
              </div>
              <div className="flex-1 min-w-0">
                <CharacterCombobox
                  value={action.target || ''}
                  inheritedValue={inheritTarget || ''}
                  characters={project.characters || []}
                  performers={project.performers || []}
                  castGroups={project.castGroups || []}
                  activeCast={project.activeCast}
                  targetDisplayMode={project.targetDisplayMode || 'character'}
                  disabled={isReadOnly}
                  onChange={(val) => handleFieldChange(spot.id, 'target', val)}
                  onAddCharacterToCast={onAddCharacterToCast}
                  onAssignPerformerFromCue={onAssignPerformerFromCue}
                />
              </div>
              {isCompact && showSpotTime && (
                <div className="w-[46px] shrink-0">
                  <StepperDurationInput
                    heightClass="h-[26px]"
                    value={action.time || ''}
                    disabled={isReadOnly}
                    onChange={(val) => handleFieldChange(spot.id, 'time', val)}
                  />
                </div>
              )}
            </div>

            {/* Line 2 (24px): Pos, Intensity, (Stacked: Time) */}
            {row2Fields.length > 0 && (
              <div className={`flex items-center h-[24px] text-left ${isCompact ? 'gap-0.5' : 'gap-1'}`}>
                {row2Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Line 3 (24px): 50/50 Size & Color in stacked 3L mode */}
            {row3Fields.length > 0 && (
              <div
                className={`h-[24px] text-left ${
                  row3Fields.length === 2 ? 'grid grid-cols-2 gap-1' : 'flex items-center gap-1'
                }`}
              >
                {row3Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Bottom-pinned Note Row (22px): shown on all spots if Spot Note col enabled, or ONLY on spots with a note if disabled */}
            {shouldShowSpotNote && (
              <div className="mt-auto">
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={action.spotNotes || ''}
                  onChange={(e) => handleFieldChange(spot.id, 'spotNotes', e.target.value)}
                  placeholder={t('cueSheet.fsNotePlaceholder')}
                  className="w-full h-[22px] bg-zinc-950/80 border border-transparent hover:border-zinc-700 rounded px-1.5 text-left text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] transition-colors"
                />
              </div>
            )}
          </div>
        );
      })}

      {/* External Right Row Action Gutter (Duplicate & Delete outside FS tinted surface) */}
      {!isReadOnly && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-[26px] shrink-0 rounded-r-md bg-zinc-950/90 flex flex-col items-center justify-center gap-1 py-1"
        >
          {confirmDelete ? (
            <div className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  onDeleteCue(cue.id);
                  setConfirmDelete(false);
                }}
                className="px-1 py-0.5 rounded bg-rose-600 text-[8.5px] font-bold text-white"
              >
                Del
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-1 py-0.5 rounded bg-zinc-800 text-[8.5px] text-zinc-300"
              >
                No
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 opacity-40 group-hover/row:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => onDuplicateCue(cue.id)}
                title={t('cueSheet.duplicateCue')}
                className="p-1 rounded text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title={t('cueSheet.deleteCue')}
                className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
