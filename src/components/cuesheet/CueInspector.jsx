import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Eye, Flag, Layers } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import {
  applyCommandAutoRules,
  promoteTrackedEdit,
  getCueControllableModifiers
} from '../../utils/tracking.js';
import { hexToRgba } from './CueRow.jsx';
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

function summarizeMixed(values = []) {
  if (!values.length) return { value: '', isMixed: false };
  const first = values[0];
  const allSame = values.every((v) => v === first);
  return allSame ? { value: first, isMixed: false } : { value: '', isMixed: true };
}

function BatchTextField({
  value = '',
  isMixed = false,
  disabled = false,
  multiline = false,
  placeholder = '',
  onCommit,
  clearLabel = 'Clear'
}) {
  const [draft, setDraft] = useState(isMixed ? '' : value);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(isMixed ? '' : value);
    setDirty(false);
  }, [value, isMixed]);

  const flush = () => {
    if (!dirty) return;
    setDirty(false);
    if (isMixed && draft === '') return;
    if (draft !== value) onCommit(draft);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-start gap-1">
        {multiline ? (
          <textarea
            rows={2}
            disabled={disabled}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setDirty(true);
            }}
            onBlur={flush}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            placeholder={placeholder}
            className={`flex-1 bg-zinc-950/85 border border-transparent hover:border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-[#0A84FF] resize-none transition-colors ${
              isMixed && !dirty ? 'placeholder-amber-300/80 italic' : 'placeholder-zinc-600'
            }`}
          />
        ) : (
          <input
            type="text"
            disabled={disabled}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setDirty(true);
            }}
            onBlur={flush}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setDraft(isMixed ? '' : value);
                setDirty(false);
                e.currentTarget.blur();
              }
            }}
            placeholder={placeholder}
            className={`flex-1 h-[22px] bg-zinc-950/80 border border-transparent hover:border-zinc-700 rounded px-2 text-[11px] text-zinc-200 focus:outline-none focus:border-[#0A84FF] transition-colors ${
              isMixed && !dirty ? 'placeholder-amber-300/80 italic' : 'placeholder-zinc-600'
            }`}
          />
        )}
        {!disabled && (isMixed || Boolean(value)) && (
          <button
            type="button"
            title={clearLabel}
            onClick={() => {
              setDraft('');
              setDirty(false);
              onCommit('');
            }}
            className="h-[22px] px-1.5 rounded bg-zinc-950/80 border border-zinc-800 hover:border-rose-500/50 text-zinc-500 hover:text-rose-300 shrink-0 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function CueInspector({
  isOpen,
  project,
  operators = [],
  orderedCues,
  selectedCueId,
  selectedCueIds = [],
  trackingByCue,
  isReadOnly,
  onSelectCue,
  onCollapseSelection,
  onClose,
  onUpdateCue,
  onUpdateSpotAction,
  onBatchUpdateCues,
  onBatchSelectSpotCommand,
  onBatchUpdateSpotField,
  onAddCharacterToCast,
  onAssignPerformerFromCue,
  onAddStagePosition
}) {
  const { t } = useLang();
  if (!isOpen || !project) return null;

  const opById = new Map(operators.map((op) => [op.id, op]));
  const selectedIdSet = new Set(selectedCueIds);
  const selectedCues =
    selectedCueIds.length > 0 ? orderedCues.filter((c) => selectedIdSet.has(c.id)) : [];
  const isMultiMode = selectedCues.length > 1;

  if (isMultiMode) {
    const flagSummary = summarizeMixed(selectedCues.map((c) => c.flag || 'none'));
    const visualSummary = summarizeMixed(selectedCues.map((c) => Boolean(c.isVisual)));
    const notesSummary = summarizeMixed(selectedCues.map((c) => String(c.notes || '')));

    return (
      <aside className="no-print w-[332px] shrink-0 border-l border-zinc-800 bg-zinc-900 flex flex-col min-h-0 select-none">
        {/* Batch Header */}
        <div className="h-10 px-3 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Layers className="w-3.5 h-3.5 text-[#409CFF] shrink-0" />
            <span className="text-xs font-bold text-zinc-100 truncate">
              {t('cueSheet.inspectorTitle')}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0A84FF]/15 border border-[#0A84FF]/40 font-mono text-[11px] font-black text-[#409CFF] shrink-0">
              {t('cueSheet.cuesSelectedBadge', { count: selectedCues.length })}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onCollapseSelection && (
              <button
                type="button"
                onClick={onCollapseSelection}
                className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
              >
                {t('cueSheet.clearSelection')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* Selected Q# Strip */}
          <div className="rounded-lg border border-[#0A84FF]/30 bg-[#0A84FF]/8 p-2 space-y-1.5">
            <div className="flex flex-wrap gap-1">
              {selectedCues.map((c) => (
                <span
                  key={c.id}
                  className="px-1.5 py-0.5 rounded bg-[#0A84FF]/20 border border-[#0A84FF]/40 font-mono text-[10px] font-bold text-white"
                >
                  Q{c.num}
                </span>
              ))}
            </div>
            <p className="text-[10.5px] text-zinc-400 leading-snug">
              {t('cueSheet.batchModeHint')}
            </p>
          </div>

          {/* Batch Cue Settings (only shared cue properties; hides Timecode, LX Q#, Trigger) */}
          <div className="rounded-lg border border-zinc-800/80 bg-[#141418] p-2.5 space-y-2.5">
            <div className="text-[10px] font-bold tracking-wider uppercase text-zinc-400">
              {t('cueSheet.batchCueSettings')}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-zinc-500 font-semibold">
                  {t('cueSheet.flagLabel')}
                </label>
                {flagSummary.isMixed && (
                  <span className="text-[10px] italic text-amber-300/90 font-medium">
                    {t('cueSheet.mixedValues')}
                  </span>
                )}
              </div>
              <div className="flex items-center bg-zinc-950/85 rounded p-0.5 gap-0.5">
                {[
                  { id: 'none', label: t('cueSheet.flagNormalShort') },
                  { id: 'attention', label: t('cueSheet.flagAttentionShort') },
                  { id: 'critical', label: t('cueSheet.flagCriticalShort') }
                ].map((flagOpt) => {
                  const isActive = !flagSummary.isMixed && flagSummary.value === flagOpt.id;
                  return (
                    <button
                      key={flagOpt.id}
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        !isReadOnly && onBatchUpdateCues(selectedCueIds, { flag: flagOpt.id })
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] font-semibold transition-colors ${
                        isActive
                          ? flagOpt.id === 'critical'
                            ? 'bg-rose-500/25 text-rose-300'
                            : flagOpt.id === 'attention'
                              ? 'bg-amber-500/25 text-amber-300'
                              : 'bg-zinc-800 text-zinc-200'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {flagOpt.id !== 'none' && <Flag className="w-2.5 h-2.5" />}
                      <span>{flagOpt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-zinc-500 font-semibold">
                  {t('cueSheet.visualCueToggle')}
                </label>
                {visualSummary.isMixed && (
                  <span className="text-[10px] italic text-amber-300/90 font-medium">
                    {t('cueSheet.mixedValues')}
                  </span>
                )}
              </div>
              <div className="flex items-center bg-zinc-950/85 rounded p-0.5 gap-0.5">
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => !isReadOnly && onBatchUpdateCues(selectedCueIds, { isVisual: false })}
                  className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${
                    !visualSummary.isMixed && visualSummary.value === false
                      ? 'bg-zinc-800 text-zinc-200'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {t('cueSheet.visualStandardShort')}
                </button>
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => !isReadOnly && onBatchUpdateCues(selectedCueIds, { isVisual: true })}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] font-semibold transition-colors ${
                    !visualSummary.isMixed && visualSummary.value === true
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Eye className="w-2.5 h-2.5" />
                  <span>{t('cueSheet.visualCueShort')}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-zinc-500 font-semibold">
                  {t('cueSheet.notesHeader')}
                </label>
                {notesSummary.isMixed && (
                  <span className="text-[10px] italic text-amber-300/90 font-medium">
                    {t('cueSheet.mixedValues')}
                  </span>
                )}
              </div>
              <BatchTextField
                multiline
                value={notesSummary.value}
                isMixed={notesSummary.isMixed}
                disabled={isReadOnly}
                placeholder={
                  notesSummary.isMixed
                    ? t('cueSheet.mixedNotesPlaceholder')
                    : t('cueSheet.generalNotePlaceholder')
                }
                clearLabel={t('cueSheet.clearField')}
                onCommit={(val) => onBatchUpdateCues(selectedCueIds, { notes: val })}
              />
            </div>
          </div>

          {/* Batch Followspot Cards */}
          <div className="space-y-2.5">
            {(project.spots || []).map((spot) => {
              const op = spot.operatorId ? opById.get(spot.operatorId) : null;
              const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;

              const readField = (key, useEffective = false) =>
                summarizeMixed(
                  selectedCues.map((c) => {
                    const act = c.spots?.[spot.id] || {};
                    if (!useEffective) return String(act[key] || '');
                    const eff = trackingByCue?.[c.id]?.[spot.id]?.effective || {};
                    return String(act[key] || eff[key] || '');
                  })
                );

              const cmdSum = readField('cmd', false);
              const targetSum = readField('target', true);
              const posSum = readField('pos', true);
              const intSum = readField('intensity', true);
              const timeSum = readField('time', false);
              const sizeSum = readField('size', true);
              const colorSum = readField('color', true);
              const modSum = readField('modifiers', true);
              const noteSum = readField('spotNotes', false);
              const hasSeparateMods =
                spot.modifiersPlacement === 'separate' &&
                getCueControllableModifiers(spot).length > 0;

              return (
                <div
                  key={spot.id}
                  style={{ backgroundColor: hexToRgba(spot.accent, 0.065) }}
                  className="rounded-lg border border-zinc-800/80 p-2.5 space-y-1.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-zinc-800/60">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spot.accent }}
                      />
                      <span className="font-bold text-xs text-zinc-100 shrink-0">
                        {spot.name}
                      </span>
                      {spot.location && (
                        <span className="text-[11px] text-zinc-400 truncate">
                          · {spot.location}
                        </span>
                      )}
                      {op && (
                        <span className="text-[11px] text-zinc-200 font-medium truncate shrink-0">
                          · {op.callsign || op.name}
                          {bdaySoon ? ' 🎂' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Line 1: [ Cmd | Target ] */}
                  <div className="flex items-center gap-1">
                    <div className="w-[98px] shrink-0">
                      <CommandCombobox
                        compact
                        value={cmdSum.value}
                        isMixed={cmdSum.isMixed}
                        disabled={isReadOnly}
                        onSelect={(nextCmd) =>
                          onBatchSelectSpotCommand(selectedCueIds, spot.id, nextCmd)
                        }
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CharacterCombobox
                        value={targetSum.value}
                        isMixed={targetSum.isMixed}
                        characters={project.characters || []}
                        performers={project.performers || []}
                        castGroups={project.castGroups || []}
                        activeCast={project.activeCast}
                        targetDisplayMode={project.targetDisplayMode || 'character'}
                        disabled={isReadOnly}
                        onChange={(val) =>
                          onBatchUpdateSpotField(selectedCueIds, spot.id, 'target', val)
                        }
                        onAddCharacterToCast={onAddCharacterToCast}
                        onAssignPerformerFromCue={onAssignPerformerFromCue}
                      />
                    </div>
                  </div>

                  {/* Line 2: [ Pos | Intensity | Time ] */}
                  <div className="flex items-center gap-1">
                    <div className="flex-1 min-w-0">
                      <PosCombobox
                        value={posSum.value}
                        isMixed={posSum.isMixed}
                        stagePositions={project.stagePositions}
                        onAddStagePosition={onAddStagePosition}
                        disabled={isReadOnly}
                        onChange={(val) =>
                          onBatchUpdateSpotField(selectedCueIds, spot.id, 'pos', val)
                        }
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <IntensityCombobox
                        value={intSum.value}
                        isMixed={intSum.isMixed}
                        intensityFormat={project.intensityFormat || 'off_full'}
                        disabled={isReadOnly}
                        onChange={(val) =>
                          onBatchUpdateSpotField(selectedCueIds, spot.id, 'intensity', val)
                        }
                      />
                    </div>
                    <div className="w-[46px] shrink-0">
                      <StepperDurationInput
                        heightClass="h-[24px]"
                        value={timeSum.value}
                        isMixed={timeSum.isMixed}
                        disabled={isReadOnly}
                        onChange={(val) =>
                          onBatchUpdateSpotField(selectedCueIds, spot.id, 'time', val)
                        }
                      />
                    </div>
                  </div>

                  {/* Line 3: 50/50 [ Size | Color (+ Modifiers) ] */}
                  <div className="grid grid-cols-2 gap-1">
                    <SizeCombobox
                      value={sizeSum.value}
                      isMixed={sizeSum.isMixed}
                      beamSizes={spot.beamSizes?.length ? spot.beamSizes : project.beamSizes || []}
                      numericShortcuts={project.beamNumericShortcuts !== false}
                      allowFullLabel
                      disabled={isReadOnly}
                      onChange={(val) =>
                        onBatchUpdateSpotField(selectedCueIds, spot.id, 'size', val)
                      }
                    />
                    <div className="flex items-center gap-0.5 min-w-0">
                      <div className="flex-1 min-w-0">
                        <ColorFrameCombobox
                          value={colorSum.value}
                          isMixed={colorSum.isMixed}
                          modifiersValue={modSum.value}
                          isModifiersMixed={modSum.isMixed}
                          spot={spot}
                          numericShortcuts={project.frameNumericShortcuts !== false}
                          disabled={isReadOnly}
                          onChange={(val) =>
                            onBatchUpdateSpotField(selectedCueIds, spot.id, 'color', val)
                          }
                          onChangeModifiers={(val) =>
                            onBatchUpdateSpotField(selectedCueIds, spot.id, 'modifiers', val)
                          }
                        />
                      </div>
                      {hasSeparateMods && (
                        <div className="w-[54px] shrink-0">
                          <ModifiersCombobox
                            value={modSum.value}
                            isMixed={modSum.isMixed}
                            spot={spot}
                            disabled={isReadOnly}
                            onChange={(val) =>
                              onBatchUpdateSpotField(selectedCueIds, spot.id, 'modifiers', val)
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <BatchTextField
                    value={noteSum.value}
                    isMixed={noteSum.isMixed}
                    disabled={isReadOnly}
                    placeholder={
                      noteSum.isMixed ? t('cueSheet.mixedValues') : t('cueSheet.fsNotePlaceholder')
                    }
                    clearLabel={t('cueSheet.clearField')}
                    onCommit={(val) =>
                      onBatchUpdateSpotField(selectedCueIds, spot.id, 'spotNotes', val)
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  const cueIndex = orderedCues.findIndex((c) => c.id === selectedCueId);
  const cue = cueIndex !== -1 ? orderedCues[cueIndex] : orderedCues[0] || null;
  const effectiveIndex = cue ? orderedCues.findIndex((c) => c.id === cue.id) : -1;

  const goPrev = () => {
    if (effectiveIndex > 0) onSelectCue(orderedCues[effectiveIndex - 1].id);
  };
  const goNext = () => {
    if (effectiveIndex !== -1 && effectiveIndex < orderedCues.length - 1) {
      onSelectCue(orderedCues[effectiveIndex + 1].id);
    }
  };

  return (
    <aside className="no-print w-[332px] shrink-0 border-l border-zinc-800 bg-zinc-900 flex flex-col min-h-0 select-none">
      {/* Header */}
      <div className="h-10 px-3 border-b border-zinc-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-zinc-100 truncate">
            {t('cueSheet.inspectorTitle')}
          </span>
          {cue && (
            <span className="px-1.5 py-0.5 rounded bg-[#0A84FF]/15 border border-[#0A84FF]/40 font-mono text-xs font-black text-[#409CFF]">
              Q{cue.num}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={effectiveIndex <= 0}
            onClick={goPrev}
            title={t('cueSheet.prevCue')}
            className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={effectiveIndex === -1 || effectiveIndex >= orderedCues.length - 1}
            onClick={goNext}
            title={t('cueSheet.nextCue')}
            className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!cue ? (
        <div className="p-6 text-center text-xs text-zinc-500">
          {t('cueSheet.selectCuePrompt')}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* General Cue Data */}
          <div className="rounded-lg border border-zinc-800/80 bg-[#141418] p-2.5 space-y-2">
            <div className="text-[10px] font-bold tracking-wider uppercase text-zinc-400">
              {t('cueSheet.generalData')}
            </div>

            {/* Single-line header matching Global Cue Slot: [ TC/REL + Visual Eye | Auto-growing LX ] */}
            <div className="flex items-center justify-between gap-1.5 h-[26px]">
              <div className="flex items-center gap-1 min-w-0">
                <StepperTimeInput
                  timeMode={cue.timeMode || project.defaultTimeMode || 'tc'}
                  timecode={cue.timecode || ''}
                  disabled={isReadOnly}
                  onChangeMode={(m) => onUpdateCue(cue.id, { timeMode: m })}
                  onChangeTimecode={(tc) => onUpdateCue(cue.id, { timecode: tc })}
                />

                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => !isReadOnly && onUpdateCue(cue.id, { isVisual: !cue.isVisual })}
                  title={t('cueSheet.visualCueToggle')}
                  className={`h-[26px] w-[26px] flex items-center justify-center rounded border shrink-0 transition-colors ${
                    cue.isVisual
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-zinc-950/85 border-transparent hover:border-zinc-700 text-zinc-600 hover:text-zinc-300'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                </button>
              </div>

              <div className="h-[26px] inline-flex shrink-0 items-center rounded border border-zinc-800/85 bg-zinc-950/90 overflow-hidden focus-within:border-[#0A84FF] hover:border-zinc-700 transition-colors">
                <span className="h-full px-1.5 flex items-center text-[10px] font-mono font-bold text-zinc-400 bg-zinc-900 border-r-[1.5px] border-zinc-700 shrink-0">
                  LX
                </span>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={cue.lxQ || ''}
                  onChange={(e) => onUpdateCue(cue.id, { lxQ: e.target.value })}
                  placeholder="—"
                  style={{
                    width: `${Math.max(2, String(cue.lxQ || '').length) + 1.8}ch`
                  }}
                  className="h-full min-w-[28px] max-w-[74px] bg-transparent px-1 text-center font-mono text-xs font-bold tabular-nums text-zinc-100 placeholder-zinc-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] text-zinc-500 font-semibold">Trigger</label>
              <input
                type="text"
                disabled={isReadOnly}
                value={cue.trigger || ''}
                onChange={(e) => onUpdateCue(cue.id, { trigger: e.target.value })}
                placeholder={t('cueSheet.triggerPlaceholder')}
                className="w-full h-[26px] bg-zinc-950/85 border border-transparent hover:border-zinc-700 rounded px-2 text-xs font-semibold text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] transition-colors"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] text-zinc-500 font-semibold">
                {t('cueSheet.notesHeader')}
              </label>
              <textarea
                rows={2}
                disabled={isReadOnly}
                value={cue.notes || ''}
                onChange={(e) => onUpdateCue(cue.id, { notes: e.target.value })}
                placeholder={t('cueSheet.generalNotePlaceholder')}
                className="w-full bg-zinc-950/85 border border-transparent hover:border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none transition-colors"
              />
            </div>

            <div className="space-y-1 pt-0.5">
              <label className="block text-[10px] text-zinc-500 font-semibold">
                {t('cueSheet.flagLabel')}
              </label>
              <div className="flex items-center bg-zinc-950/85 rounded p-0.5 gap-0.5">
                {[
                  { id: 'none', label: t('cueSheet.flagNormalShort') },
                  { id: 'attention', label: t('cueSheet.flagAttentionShort') },
                  { id: 'critical', label: t('cueSheet.flagCriticalShort') }
                ].map((flagOpt) => (
                  <button
                    key={flagOpt.id}
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => !isReadOnly && onUpdateCue(cue.id, { flag: flagOpt.id })}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] font-semibold transition-colors ${
                      (cue.flag || 'none') === flagOpt.id
                        ? flagOpt.id === 'critical'
                          ? 'bg-rose-500/25 text-rose-300'
                          : flagOpt.id === 'attention'
                            ? 'bg-amber-500/25 text-amber-300'
                            : 'bg-zinc-800 text-zinc-200'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {flagOpt.id !== 'none' && <Flag className="w-2.5 h-2.5" />}
                    <span>{flagOpt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Followspot Cards */}
          <div className="space-y-2.5">
            {(project.spots || []).map((spot) => {
              const cellTrack = trackingByCue?.[cue.id]?.[spot.id] || {};
              const action = cue.spots?.[spot.id] || {};
              const eff = cellTrack.effective || {};
              const inherit = !action.cmd && cellTrack.isTracked ? true : action.cmd === 'adjust';
              const op = spot.operatorId ? opById.get(spot.operatorId) : null;
              const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;

              const patchField = (key, val) => {
                const nextAction = promoteTrackedEdit(action, { [key]: val }, cellTrack);
                onUpdateSpotAction(cue.id, spot.id, nextAction);
              };

              return (
                <div
                  key={spot.id}
                  style={{ backgroundColor: hexToRgba(spot.accent, 0.065) }}
                  className="rounded-lg border border-zinc-800/80 p-2.5 space-y-1.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-zinc-800/60">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spot.accent }}
                      />
                      <span className="font-bold text-xs text-zinc-100 shrink-0">
                        {spot.name}
                      </span>
                      {spot.location && (
                        <span className="text-[11px] text-zinc-400 truncate">
                          · {spot.location}
                        </span>
                      )}
                      {op && (
                        <span className="text-[11px] text-zinc-200 font-medium truncate shrink-0">
                          · {op.callsign || op.name}
                          {bdaySoon ? ' 🎂' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Line 1: [ Cmd | Target ] */}
                  <div className="flex items-center gap-1">
                    <div className="w-[98px] shrink-0">
                      <CommandCombobox
                        compact
                        value={action.cmd || ''}
                        isTracked={Boolean(cellTrack.isTracked)}
                        disabled={isReadOnly}
                        onSelect={(nextCmd) => {
                          const nextAction = applyCommandAutoRules(
                            action,
                            nextCmd,
                            project.intensityFormat || 'off_full',
                            cellTrack,
                            spot
                          );
                          onUpdateSpotAction(cue.id, spot.id, nextAction);
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CharacterCombobox
                        value={action.target || ''}
                        inheritedValue={inherit ? eff.target : ''}
                        characters={project.characters || []}
                        performers={project.performers || []}
                        castGroups={project.castGroups || []}
                        activeCast={project.activeCast}
                        targetDisplayMode={project.targetDisplayMode || 'character'}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('target', val)}
                        onAddCharacterToCast={onAddCharacterToCast}
                        onAssignPerformerFromCue={onAssignPerformerFromCue}
                      />
                    </div>
                  </div>

                  {/* Line 2: [ Pos | Intensity | Time ] */}
                  <div className="flex items-center gap-1">
                    <div className="flex-1 min-w-0">
                      <PosCombobox
                        value={action.pos || ''}
                        inheritedValue={inherit ? eff.pos : ''}
                        stagePositions={project.stagePositions}
                        onAddStagePosition={onAddStagePosition}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('pos', val)}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <IntensityCombobox
                        value={action.intensity || ''}
                        inheritedValue={inherit ? eff.intensity : ''}
                        intensityFormat={project.intensityFormat || 'off_full'}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('intensity', val)}
                      />
                    </div>
                    <div className="w-[46px] shrink-0">
                      <StepperDurationInput
                        heightClass="h-[24px]"
                        value={action.time || ''}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('time', val)}
                      />
                    </div>
                  </div>

                  {/* Line 3: 50/50 [ Size | Color (+ Modifiers) ] */}
                  <div className="grid grid-cols-2 gap-1">
                    <SizeCombobox
                      value={action.size || ''}
                      inheritedValue={inherit ? eff.size : ''}
                      beamSizes={spot.beamSizes?.length ? spot.beamSizes : project.beamSizes || []}
                      numericShortcuts={project.beamNumericShortcuts !== false}
                      allowFullLabel
                      disabled={isReadOnly}
                      onChange={(val) => patchField('size', val)}
                    />
                    {(() => {
                      const hasSeparateMods =
                        spot.modifiersPlacement === 'separate' &&
                        getCueControllableModifiers(spot).length > 0;
                      const inheritMods =
                        inherit && String(action.modifiers || '').toUpperCase() !== 'NONE'
                          ? eff.modifiers || ''
                          : '';
                      return (
                        <div className="flex items-center gap-0.5 min-w-0">
                          <div className="flex-1 min-w-0">
                            <ColorFrameCombobox
                              value={action.color || ''}
                              inheritedValue={inherit ? eff.color : ''}
                              modifiersValue={action.modifiers || ''}
                              inheritedModifiers={inheritMods}
                              spot={spot}
                              numericShortcuts={project.frameNumericShortcuts !== false}
                              disabled={isReadOnly}
                              onChange={(val) => patchField('color', val)}
                              onChangeModifiers={(val) => patchField('modifiers', val)}
                            />
                          </div>
                          {hasSeparateMods && (
                            <div className="w-[54px] shrink-0">
                              <ModifiersCombobox
                                value={action.modifiers || ''}
                                inheritedValue={inheritMods}
                                spot={spot}
                                disabled={isReadOnly}
                                onChange={(val) => patchField('modifiers', val)}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={action.spotNotes || ''}
                    onChange={(e) => patchField('spotNotes', e.target.value)}
                    placeholder={t('cueSheet.fsNotePlaceholder')}
                    className="w-full h-[22px] bg-zinc-950/80 border border-transparent hover:border-zinc-700 rounded px-2 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] transition-colors"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
