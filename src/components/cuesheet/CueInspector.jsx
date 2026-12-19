import React from 'react';
import { X, ChevronLeft, ChevronRight, Eye, Flag } from 'lucide-react';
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

export default function CueInspector({
  isOpen,
  project,
  orderedCues,
  selectedCueId,
  trackingByCue,
  isReadOnly,
  onSelectCue,
  onClose,
  onUpdateCue,
  onUpdateSpotAction,
  onAddCharacterToCast
}) {
  const { t } = useLang();
  if (!isOpen || !project) return null;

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
        <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
          {/* General Cue Data */}
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2.5">
            <div className="text-[10px] font-bold tracking-wider uppercase text-zinc-400">
              {t('cueSheet.generalData')}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <StepperTimeInput
                timeMode={cue.timeMode || project.defaultTimeMode || 'tc'}
                timecode={cue.timecode || ''}
                disabled={isReadOnly}
                onChangeMode={(m) => onUpdateCue(cue.id, { timeMode: m })}
                onChangeTimecode={(tc) => onUpdateCue(cue.id, { timecode: tc })}
              />
              <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded px-2 py-1 focus-within:border-[#0A84FF]">
                <span className="text-[10px] font-mono text-zinc-500 mr-1.5">LX Q#</span>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={cue.lxQ || ''}
                  onChange={(e) => onUpdateCue(cue.id, { lxQ: e.target.value })}
                  className="w-full min-w-0 bg-transparent font-mono text-xs text-zinc-100 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => !isReadOnly && onUpdateCue(cue.id, { isVisual: !cue.isVisual })}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium ${
                  cue.isVisual
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visual</span>
              </button>

              <div className="flex-1 flex items-center bg-zinc-950 border border-zinc-800 rounded p-0.5 gap-0.5">
                {['none', 'attention', 'critical'].map((flagOpt) => (
                  <button
                    key={flagOpt}
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => !isReadOnly && onUpdateCue(cue.id, { flag: flagOpt })}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded text-[10px] font-semibold capitalize transition-colors ${
                      (cue.flag || 'none') === flagOpt
                        ? flagOpt === 'critical'
                          ? 'bg-rose-500/25 text-rose-300'
                          : flagOpt === 'attention'
                            ? 'bg-amber-500/25 text-amber-300'
                            : 'bg-zinc-800 text-zinc-200'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {flagOpt !== 'none' && <Flag className="w-2.5 h-2.5" />}
                    <span>{flagOpt}</span>
                  </button>
                ))}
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
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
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
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none"
              />
            </div>
          </div>

          {/* Followspot Cards */}
          <div className="space-y-3">
            {(project.spots || []).map((spot) => {
              const cellTrack = trackingByCue?.[cue.id]?.[spot.id] || {};
              const action = cue.spots?.[spot.id] || {};
              const eff = cellTrack.effective || {};
              const inherit = !action.cmd && cellTrack.isTracked ? true : action.cmd === 'adjust';

              const patchField = (key, val) => {
                const nextAction = promoteTrackedEdit(action, { [key]: val }, cellTrack);
                onUpdateSpotAction(cue.id, spot.id, nextAction);
              };

              return (
                <div
                  key={spot.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-zinc-800/80">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spot.accent }}
                      />
                      <span className="font-bold text-xs text-zinc-100 truncate">
                        {spot.name}
                      </span>
                      <span className="text-[11px] text-zinc-500 truncate">· {spot.location}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="w-[104px] shrink-0">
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
                        castGroups={project.castGroups || []}
                        activeCast={project.activeCast}
                        targetDisplayMode={project.targetDisplayMode || 'character'}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('target', val)}
                        onAddCharacterToCast={onAddCharacterToCast}
                      />
                    </div>
                    <div className="w-[56px] shrink-0">
                      <StepperDurationInput
                        heightClass="h-[26px]"
                        value={action.time || ''}
                        disabled={isReadOnly}
                        onChange={(val) => patchField('time', val)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <PosCombobox
                      value={action.pos || ''}
                      inheritedValue={inherit ? eff.pos : ''}
                      disabled={isReadOnly}
                      onChange={(val) => patchField('pos', val)}
                    />
                    <IntensityCombobox
                      value={action.intensity || ''}
                      inheritedValue={inherit ? eff.intensity : ''}
                      intensityFormat={project.intensityFormat || 'off_full'}
                      disabled={isReadOnly}
                      onChange={(val) => patchField('intensity', val)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <SizeCombobox
                      value={action.size || ''}
                      inheritedValue={inherit ? eff.size : ''}
                      beamSizes={project.beamSizes || []}
                      disabled={isReadOnly}
                      onChange={(val) => patchField('size', val)}
                    />
                    <ColorFrameCombobox
                      value={action.color || ''}
                      inheritedValue={inherit ? eff.color : ''}
                      spot={spot}
                      disabled={isReadOnly}
                      onChange={(val) => patchField('color', val)}
                    />
                  </div>

                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={action.spotNotes || ''}
                    onChange={(e) => patchField('spotNotes', e.target.value)}
                    placeholder={t('cueSheet.fsNotePlaceholder')}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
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
