import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    setNumDraft(cue.num);
  }, [cue.num]);

  const globalColsMap = Object.fromEntries(
    (project.globalCols || []).map((c) => [c.id, c.visible])
  );
  const showTime = globalColsMap.timecode !== false;
  const showLx = globalColsMap.lxQ !== false;
  const showTrigger = globalColsMap.trigger !== false;
  const showNotes = globalColsMap.notes !== false;

  const spotCols = project.spotCols || [];
  const row2Fields = spotCols.filter((c) => c.visible && c.row === 2);
  const row3Fields = spotCols.filter((c) => c.visible && c.row === 3);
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
          <div key="pos" className="flex-1 min-w-[54px]">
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
          <div key="intensity" className="flex-1 min-w-[54px]">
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
          <div key="time" className="w-[54px] shrink-0">
            <StepperDurationInput
              value={action.time || ''}
              disabled={isReadOnly}
              onChange={(val) => handleFieldChange(spot.id, 'time', val)}
            />
          </div>
        );
      case 'size':
        return (
          <div key="size" className="flex-1 min-w-[78px]">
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
          <div key="color" className="flex-[1.2] min-w-[92px]">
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
      className={`group/row flex items-stretch border-b border-zinc-800/90 transition-colors ${
        isDragOver ? 'border-t-2 border-t-[#0A84FF]' : ''
      } ${
        isSelected
          ? 'bg-[#0A84FF]/[0.07]'
          : 'bg-zinc-950 hover:bg-zinc-900/50'
      }`}
    >
      {/* Q# Column (64px) with left drag handle, 24px centered Q#, and 100% height right-edge Flag bar */}
      <div className="relative w-16 shrink-0 border-r border-zinc-800 flex flex-col justify-between py-1.5 px-1 select-none bg-zinc-900/35">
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
              className="w-11 bg-zinc-900 border border-[#0A84FF] rounded text-center font-mono font-black text-lg tabular-nums text-zinc-100 focus:outline-none"
            />
          ) : (
            <span className="font-mono font-black text-[24px] leading-none tabular-nums text-zinc-100 tracking-tight">
              {cue.num}
            </span>
          )}
        </div>

        {/* Hover actions: duplicate / delete */}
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

      {/* Global Block (Resizable width, 3 lines) */}
      <div
        style={{ width: project.globalWidth || 245 }}
        className="shrink-0 border-r border-zinc-800 p-1.5 flex flex-col justify-center gap-1"
      >
        {/* Line 1: Time + LX Q# */}
        {(showTime || showLx) && (
          <div className="flex items-center gap-1.5">
            {showTime && (
              <div className="flex-1 min-w-0">
                <StepperTimeInput
                  timeMode={cue.timeMode || project.defaultTimeMode || 'tc'}
                  timecode={cue.timecode || ''}
                  disabled={isReadOnly}
                  onChangeMode={(nextMode) => onUpdateCue(cue.id, { timeMode: nextMode })}
                  onChangeTimecode={(nextTc) => onUpdateCue(cue.id, { timecode: nextTc })}
                />
              </div>
            )}
            {showLx && (
              <div className="w-[68px] shrink-0 flex items-center bg-zinc-950 border border-zinc-800 rounded px-1.5 py-0.5 focus-within:border-[#0A84FF]">
                <span className="text-[10px] font-mono text-zinc-500 mr-1 shrink-0">LX</span>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={cue.lxQ || ''}
                  onChange={(e) => onUpdateCue(cue.id, { lxQ: e.target.value })}
                  placeholder="—"
                  className="w-full min-w-0 bg-transparent font-mono text-xs tabular-nums text-zinc-200 placeholder-zinc-600 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Line 2: Visual Toggle + Trigger */}
        {showTrigger && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isReadOnly}
              onClick={(e) => {
                e.stopPropagation();
                if (!isReadOnly) onUpdateCue(cue.id, { isVisual: !cue.isVisual });
              }}
              title={t('cueSheet.visualCueToggle')}
              className={`p-1 rounded border shrink-0 transition-colors ${
                cue.isVisual
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-600 hover:text-zinc-300'
              }`}
            >
              <Eye className="w-3 h-3" />
            </button>
            <input
              type="text"
              disabled={isReadOnly}
              value={cue.trigger || ''}
              onChange={(e) => onUpdateCue(cue.id, { trigger: e.target.value })}
              placeholder={t('cueSheet.triggerPlaceholder')}
              className="w-full min-w-0 bg-zinc-950 border border-zinc-800 rounded px-2 py-0.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>
        )}

        {/* Line 3: General Note */}
        {showNotes && (
          <input
            type="text"
            disabled={isReadOnly}
            value={cue.notes || ''}
            onChange={(e) => onUpdateCue(cue.id, { notes: e.target.value })}
            placeholder={t('cueSheet.generalNotePlaceholder')}
            className="w-full min-w-0 bg-zinc-950/70 border border-zinc-800/80 rounded px-2 py-0.5 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
          />
        )}
      </div>

      {/* Followspot Columns (Strictly left-aligned 3 lines + optional line 4) */}
      {visibleSpots.map((spot) => {
        const cellTrack = trackingForCue?.[spot.id] || {};
        const action = cue.spots?.[spot.id] || {};
        const eff = cellTrack.effective || {};
        const inheritTarget = !action.cmd && cellTrack.isTracked ? eff.target : action.cmd === 'adjust' ? eff.target : '';
        const showLine4 = showFsNotesCol || Boolean(action.spotNotes);

        return (
          <div
            key={spot.id}
            className="flex-1 min-w-[248px] border-r border-zinc-800 p-1.5 flex flex-col justify-center gap-1 text-left"
          >
            {/* Line 1: Command + Target */}
            <div className="flex items-center gap-1.5 text-left">
              <div className="w-[108px] shrink-0">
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

            {/* Line 2 */}
            {row2Fields.length > 0 && (
              <div className="flex items-center gap-1 text-left">
                {row2Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Line 3 */}
            {row3Fields.length > 0 && (
              <div className="flex items-center gap-1 text-left">
                {row3Fields.map((col) => renderSpotField(col.id, spot, action, cellTrack))}
              </div>
            )}

            {/* Optional Line 4: FS Note */}
            {showLine4 && (
              <input
                type="text"
                disabled={isReadOnly}
                value={action.spotNotes || ''}
                onChange={(e) => handleFieldChange(spot.id, 'spotNotes', e.target.value)}
                placeholder={t('cueSheet.fsNotePlaceholder')}
                className="w-full bg-zinc-950/70 border border-zinc-800/80 rounded px-1.5 py-0.5 text-left text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
