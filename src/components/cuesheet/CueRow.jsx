import React, { useState, useEffect, useRef } from 'react';
import { GripVertical, Eye, Flag, Trash2, Copy } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { applyCommandAutoRules, promoteTrackedEdit } from '../../utils/tracking.js';
import CommandCombobox from '../inputs/CommandCombobox.jsx';
import CharacterCombobox from '../inputs/CharacterCombobox.jsx';
import StepperTimeInput from '../inputs/StepperTimeInput.jsx';
import StepperDurationInput from '../inputs/StepperDurationInput.jsx';
import {
  PosCombobox,
  IntensityCombobox,
  SizeCombobox,
  ColorFrameCombobox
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
  trackingForCue,
  isSelected,
  isReadOnly,
  onSelectCue,
  onUpdateCue,
  onUpdateSpotAction,
  onAddCharacterToCast,
  onDeleteCue,
  onDuplicateCue,
  onDropCueBefore
}) {
  const { t } = useLang();
  const [editingNum, setEditingNum] = useState(false);
  const [numDraft, setNumDraft] = useState(cue.num);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const triggerRef = useRef(null);

  useEffect(() => {
    setNumDraft(cue.num);
  }, [cue.num]);

  // Auto-grow Trigger textarea so long cues wrap cleanly onto 2+ lines
  useEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(24, el.scrollHeight)}px`;
  }, [cue.trigger, project.globalWidth]);

  const isCompact = project.spotDensity !== 'stacked';
  const spotColWidth = isCompact ? 382 : 296;

  const globalColsMap = Object.fromEntries(
    (project.globalCols || []).map((c) => [c.id, c.visible])
  );
  const showTime = globalColsMap.timecode !== false;
  const showLx = globalColsMap.lxQ !== false;
  const showTrigger = globalColsMap.trigger !== false;
  const showNotes = globalColsMap.notes !== false;

  const spotCols = project.spotCols || [];
  const visibleTechFields = spotCols.filter((c) => c.visible && c.id !== 'spotNotes');
  const row2Fields = isCompact
    ? visibleTechFields
    : visibleTechFields.filter((c) => c.row === 2);
  const row3Fields = isCompact
    ? []
    : visibleTechFields.filter((c) => c.row === 3);

  // Uniform note row alignment across all columns in this cue row
  const showFsNotesCol = spotCols.some((c) => c.id === 'spotNotes' && c.visible);
  const rowHasAnySpotNote =
    showFsNotesCol ||
    visibleSpots.some((s) => Boolean(cue.spots?.[s.id]?.spotNotes));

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

  const handleCommandSelect = (spotId, newCmd) => {
    const cellTrack = trackingForCue?.[spotId];
    const prevAction = cue.spots?.[spotId] || {};
    const nextAction = applyCommandAutoRules(
      prevAction,
      newCmd,
      project.intensityFormat || 'off_full',
      cellTrack
    );
    onUpdateSpotAction(cue.id, spotId, nextAction);
  };

  const renderSpotField = (fieldId, spot, action, cellTrack) => {
    const eff = cellTrack?.effective || {};
    const showInherited = !action.cmd && cellTrack?.isTracked;
    const isAdjust = action.cmd === 'adjust';
    const inherit = showInherited || isAdjust;

    switch (fieldId) {
      case 'pos':
        return (
          <div key="pos" className={isCompact ? 'w-[56px] shrink-0' : 'flex-1 min-w-[56px]'}>
            <PosCombobox
              value={action.pos || ''}
              inheritedValue={inherit ? eff.pos : ''}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'pos', val)}
            />
          </div>
        );
      case 'intensity':
        return (
          <div key="intensity" className={isCompact ? 'w-[60px] shrink-0' : 'flex-1 min-w-[60px]'}>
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
          <div key="time" className={isCompact ? 'w-[46px] shrink-0' : 'w-[54px] shrink-0'}>
            <StepperDurationInput
              value={action.time || ''}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'time', val)}
            />
          </div>
        );
      case 'size':
        return (
          <div key="size" className={isCompact ? 'flex-1 min-w-[82px]' : 'flex-1 min-w-[82px]'}>
            <SizeCombobox
              value={action.size || ''}
              inheritedValue={inherit ? eff.size : ''}
              beamSizes={project.beamSizes || []}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'size', val)}
            />
          </div>
        );
      case 'color':
        return (
          <div key="color" className={isCompact ? 'flex-[1.25] min-w-[104px]' : 'flex-[1.25] min-w-[104px]'}>
            <ColorFrameCombobox
              value={action.color || ''}
              inheritedValue={inherit ? eff.color : ''}
              spot={spot}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'color', val)}
            />
          </div>
        );
      default:
        return null;
    }
  };

  const globalWidth = project.globalWidth || 245;

  return (
    <div
      onClick={() => onSelectCue(cue.id)}
      onDragOver={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        setIsDragOver(false);
        const draggedCueId = e.dataTransfer.getData('text/spotcue-cue-id');
        if (draggedCueId && draggedCueId !== cue.id) {
          onDropCueBefore(draggedCueId, cue.id, cue.sectionId);
        }
      }}
      className={`group/row relative focus-within:z-30 flex items-stretch my-1 mx-1.5 w-fit rounded-md border transition-colors ${
        isDragOver ? 'border-t-2 border-t-[#0A84FF]' : ''
      } ${
        isSelected
          ? 'border-[#0A84FF]/80 bg-zinc-950 shadow-[0_0_0_1px_rgba(10,132,255,0.28)]'
          : 'border-zinc-800/95 bg-zinc-950 hover:border-zinc-700'
      }`}
    >
      {/* Sticky Left Q# Column (64px) with drag handle, 24px Q#, and 100%-height right Flag bar */}
      <div
        className={`sticky left-0 z-20 w-16 shrink-0 rounded-l-md border-r border-zinc-800 flex flex-col justify-between py-1.5 px-1 select-none ${
          isSelected ? 'bg-[#0A192F]' : 'bg-zinc-900'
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
            <GripVertical className="w-3.5 h-3.5" />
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

        {/* Centered 24px Cue Number */}
        <div
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!isReadOnly) setEditingNum(true);
          }}
          className="flex items-center justify-center my-0.5 pr-1"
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
              className="w-11 bg-zinc-950 border border-[#0A84FF] rounded text-center font-mono font-black text-lg tabular-nums text-zinc-100 focus:outline-none"
            />
          ) : (
            <span className="font-mono font-black text-[24px] leading-none tabular-nums text-zinc-100 tracking-tight">
              {cue.num}
            </span>
          )}
        </div>

        {/* Hover actions */}
        {!isReadOnly ? (
          confirmDelete ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-0.5 pr-1"
            >
              <button
                type="button"
                onClick={() => {
                  onDeleteCue(cue.id);
                  setConfirmDelete(false);
                }}
                className="px-1 py-0.5 rounded bg-rose-600 text-[9px] font-bold text-white"
              >
                Del
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-1 py-0.5 rounded bg-zinc-800 text-[9px] text-zinc-300"
              >
                No
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1 pr-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicateCue(cue.id);
                }}
                title={t('cueSheet.duplicateCue')}
                className="p-0.5 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800"
              >
                <Copy className="w-2.5 h-2.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDelete(true);
                }}
                title={t('cueSheet.deleteCue')}
                className="p-0.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          )
        ) : (
          <div className="h-3" />
        )}

        {/* 4px 100% full-height Flag bar pinned to right edge of Q# cell */}
        <span
          aria-hidden="true"
          className={`absolute right-0 inset-y-0 w-1 ${flagBarColor}`}
        />
      </div>

      {/* Sticky Left Global Block (top-aligned, proportional Timecode, multi-line Trigger, bottom Note) */}
      <div
        style={{ width: globalWidth }}
        className={`sticky left-16 z-20 shrink-0 border-r border-zinc-700/90 shadow-[6px_0_12px_-6px_rgba(0,0,0,0.8)] p-1.5 flex flex-col justify-start gap-1 ${
          isSelected ? 'bg-[#081221]' : 'bg-zinc-950'
        }`}
      >
        {/* Top Row: Proportional Timecode (left) + Compact LX Q# */}
        {(showTime || showLx) && (
          <div className="flex items-center justify-between gap-2">
            {showTime ? (
              <StepperTimeInput
                timeMode={cue.timeMode || project.defaultTimeMode || 'tc'}
                timecode={cue.timecode || ''}
                disabled={isReadOnly}
                onChangeMode={(nextMode) => onUpdateCue(cue.id, { timeMode: nextMode })}
                onChangeTimecode={(nextTc) => onUpdateCue(cue.id, { timecode: nextTc })}
              />
            ) : (
              <span />
            )}
            {showLx && (
              <div className="w-[62px] shrink-0 flex items-center bg-zinc-900/90 border border-zinc-800 rounded px-1.5 py-0.5 focus-within:border-[#0A84FF]">
                <span className="text-[10px] font-mono text-zinc-500 mr-1 shrink-0">LX</span>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={cue.lxQ || ''}
                  onChange={(e) => onUpdateCue(cue.id, { lxQ: e.target.value })}
                  placeholder="—"
                  className="w-full min-w-0 bg-transparent font-mono text-xs font-bold tabular-nums text-zinc-200 placeholder-zinc-600 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Middle: Visual Toggle + Auto-expanding 2+ line bold Trigger */}
        {showTrigger && (
          <div className="flex items-start gap-1.5">
            <button
              type="button"
              disabled={isReadOnly}
              onClick={(e) => {
                e.stopPropagation();
                if (!isReadOnly) onUpdateCue(cue.id, { isVisual: !cue.isVisual });
              }}
              title={t('cueSheet.visualCueToggle')}
              className={`p-1 mt-0.5 rounded border shrink-0 transition-colors ${
                cue.isVisual
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-600 hover:text-zinc-300'
              }`}
            >
              <Eye className="w-3 h-3" />
            </button>
            <textarea
              ref={triggerRef}
              rows={1}
              disabled={isReadOnly}
              value={cue.trigger || ''}
              onChange={(e) => onUpdateCue(cue.id, { trigger: e.target.value })}
              placeholder={t('cueSheet.triggerPlaceholder')}
              className="w-full min-w-0 bg-zinc-900/70 border border-zinc-800 rounded px-2 py-0.5 text-xs font-semibold leading-snug text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none overflow-hidden"
            />
          </div>
        )}

        {/* Bottom-pinned General Note */}
        {showNotes && (
          <div className="mt-auto pt-0.5">
            <input
              type="text"
              disabled={isReadOnly}
              value={cue.notes || ''}
              onChange={(e) => onUpdateCue(cue.id, { notes: e.target.value })}
              placeholder={t('cueSheet.generalNotePlaceholder')}
              className="w-full min-w-0 bg-zinc-900/40 border border-zinc-800/80 rounded px-2 py-0.5 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>
        )}
      </div>

      {/* Fixed-Width Followspot Columns with Subtle Accent Tint */}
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

        return (
          <div
            key={spot.id}
            style={{
              width: spotColWidth,
              backgroundColor: hexToRgba(spot.accent, 0.045)
            }}
            className={`shrink-0 p-1.5 flex flex-col justify-start gap-1 text-left ${
              isLastSpot ? 'rounded-r-md' : 'border-r border-zinc-800/90'
            }`}
          >
            {/* Line 1: UPPERCASE Command + Bold White Target */}
            <div className="flex items-center gap-1.5 text-left">
              <div className="w-[118px] shrink-0">
                <CommandCombobox
                  compact
                  value={action.cmd || ''}
                  isTracked={Boolean(cellTrack.isTracked)}
                  disabled={isReadOnly}
                  onSelect={(nextCmd) => handleCommandSelect(spot.id, nextCmd)}
                />
              </div>
              <div className="flex-1 min-w-0">
                <CharacterCombobox
                  value={action.target || ''}
                  inheritedValue={inheritTarget || ''}
                  characters={project.characters || []}
                  castGroups={project.castGroups || []}
                  activeCast={project.activeCast}
                  targetDisplayMode={project.targetDisplayMode || 'character'}
                  disabled={isReadOnly}
                  onChange={(val) => handleFieldChange(spot.id, 'target', val)}
                  onAddCharacterToCast={onAddCharacterToCast}
                />
              </div>
            </div>

            {/* Line 2 (All fields in compact 2L mode, or Row 2 fields in stacked 3L mode) */}
            {row2Fields.length > 0 && (
              <div className="flex items-center gap-1 text-left">
                {row2Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Line 3 (Only rendered in stacked 3L mode) */}
            {row3Fields.length > 0 && (
              <div className="flex items-center gap-1 text-left">
                {row3Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Bottom-pinned Uniform Note Row across all spots in cue */}
            {rowHasAnySpotNote && (
              <div className="mt-auto pt-0.5">
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={action.spotNotes || ''}
                  onChange={(e) => handleFieldChange(spot.id, 'spotNotes', e.target.value)}
                  placeholder={t('cueSheet.fsNotePlaceholder')}
                  className="w-full bg-zinc-950/65 border border-zinc-800/80 rounded px-1.5 py-0.5 text-left text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
