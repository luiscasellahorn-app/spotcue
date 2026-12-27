import React, { useMemo } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { COMMANDS_META } from '../../utils/tracking.js';
import { ALL_GEL_CATALOG, SPOT_ACCENT_PALETTE } from '../../data/defaults.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';

function lookupGelHex(code, spotFrames = []) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean || clean === 'OPEN') return '#FFFFFF';
  const fromFrame = (spotFrames || []).find(
    (f) => String(f?.code || '').trim().toUpperCase() === clean
  );
  if (fromFrame?.hex) return fromFrame.hex;
  const fromCat = ALL_GEL_CATALOG.find(
    (g) => String(g?.code || '').trim().toUpperCase() === clean
  );
  return fromCat?.hex || '#E2E8F0';
}

export function ImportCuePreviewTable({
  normalized,
  showCheckboxes = true,
  excludedCueIds = new Set(),
  selectedCharacterSet = new Set(),
  addMissingGels = true,
  filterMode = 'all',
  onToggleSection,
  onToggleCue
}) {
  const { t } = useLang();
  const cues = normalized?.cues || [];
  const sections = normalized?.sections || [];
  const spots = normalized?.spots || [];

  const visibleCues = useMemo(() => {
    if (filterMode === 'warnings') {
      return cues.filter((c) => (c.warnings || []).length > 0);
    }
    if (filterMode === 'active') {
      return cues.filter((c) => c.hasActiveAction);
    }
    return cues;
  }, [cues, filterMode]);

  const cuesBySecId = useMemo(() => {
    const map = new Map();
    visibleCues.forEach((c) => {
      if (!map.has(c.sectionId)) map.set(c.sectionId, []);
      map.get(c.sectionId).push(c);
    });
    return map;
  }, [visibleCues]);

  return (
    <div className="overflow-x-auto border border-zinc-800 rounded-xl bg-zinc-950">
      <table className="min-w-full border-collapse text-xs">
        <thead>
          <tr className="bg-zinc-900 border-b border-zinc-800">
            {showCheckboxes && <th className="w-9 px-2 py-2 border-r border-zinc-800" />}
            <th className="px-3 py-2 text-left text-[10.5px] font-bold uppercase tracking-wider text-zinc-400 border-r border-zinc-800 min-w-[230px]">
              {t('importModule.previewColGlobal')}
            </th>
            {spots.map((sp, idx) => {
              const accent = SPOT_ACCENT_PALETTE[idx % SPOT_ACCENT_PALETTE.length];
              return (
                <th
                  key={sp.key}
                  className="px-3 py-2 text-left border-r border-zinc-800 last:border-r-0 min-w-[185px]"
                  style={{ borderTop: `3px solid ${accent}` }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span className="text-xs font-bold text-zinc-100 whitespace-nowrap">
                      {sp.label}
                      {sp.matchedSpotName && sp.matchedSpotName !== sp.label
                        ? ` → ${sp.matchedSpotName}`
                        : ''}
                    </span>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sections.map((sec) => {
            const secCues = cuesBySecId.get(sec.id) || [];
            if (filterMode !== 'all' && secCues.length === 0) return null;
            const allChecked =
              secCues.length > 0 && secCues.every((c) => !excludedCueIds.has(c.id));

            return (
              <React.Fragment key={sec.id}>
                <tr className="bg-zinc-900/95 border-y border-zinc-700/80">
                  {showCheckboxes && (
                    <td className="px-2 py-1.5 text-center border-r border-zinc-800">
                      {secCues.length > 0 && (
                        <input
                          type="checkbox"
                          checked={allChecked}
                          onChange={(e) => onToggleSection?.(sec.id, e.target.checked)}
                          className="accent-[#0A84FF]"
                        />
                      )}
                    </td>
                  )}
                  <td
                    colSpan={spots.length + 1}
                    className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-zinc-100"
                  >
                    <div className="flex items-center gap-2">
                      <span>{sec.title}</span>
                      {secCues.length === 0 && (
                        <span className="px-1.5 py-[1px] rounded bg-zinc-800 border border-zinc-700 text-[9.5px] font-semibold normal-case text-zinc-400">
                          {t('importModule.previewEmptySection')}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>

                {secCues.map((cue) => {
                  const excluded = excludedCueIds.has(cue.id);
                  const hasWarn = (cue.warnings || []).length > 0;
                  return (
                    <tr
                      key={cue.id}
                      className={`border-b border-zinc-800/80 align-top ${
                        excluded ? 'opacity-40' : ''
                      } ${hasWarn ? 'bg-amber-950/10' : 'bg-zinc-950'}`}
                    >
                      {showCheckboxes && (
                        <td className="px-2 py-2.5 text-center border-r border-zinc-800/80">
                          <input
                            type="checkbox"
                            checked={!excluded}
                            onChange={(e) => onToggleCue?.(cue.id, e.target.checked)}
                            className="accent-[#0A84FF]"
                          />
                        </td>
                      )}

                      <td className="px-3 py-2.5 border-r border-zinc-800/80 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-[11px] font-bold text-white tabular-nums">
                            Q{cue.num}
                          </span>
                          {cue.isAutoClosingCue && (
                            <span className="px-1.5 py-[1px] rounded bg-rose-500/15 border border-rose-500/35 text-[9.5px] font-bold text-rose-200 uppercase">
                              {t('importModule.previewAutoCueBadge')}
                            </span>
                          )}
                          {cue.timecode && (
                            <span className="font-mono text-[11px] text-zinc-300 tabular-nums">
                              {cue.timecode}
                            </span>
                          )}
                          {cue.isVisual && (
                            <span className="px-1.5 py-[1px] rounded bg-violet-500/20 border border-violet-500/35 text-[9.5px] font-bold text-violet-200 uppercase">
                              VISUAL
                            </span>
                          )}
                          {cue.lxQ && (
                            <span className="ml-auto inline-flex items-center rounded border border-zinc-700 overflow-hidden text-[10px] font-mono tabular-nums">
                              <span className="bg-zinc-800 text-zinc-400 px-1 py-[1px]">LX</span>
                              <span className="bg-zinc-950 text-zinc-200 px-1.5 py-[1px]">
                                {cue.lxQ}
                              </span>
                            </span>
                          )}
                        </div>
                        {cue.trigger && (
                          <div className="text-[11.5px] text-zinc-200 leading-snug">
                            {cue.trigger}
                          </div>
                        )}
                        {cue.notes && (
                          <div className="text-[10.5px] text-zinc-400 leading-snug">
                            <span className="font-semibold text-zinc-500">
                              {t('importModule.previewGeneralNote')}:
                            </span>{' '}
                            {cue.notes}
                          </div>
                        )}
                      </td>

                      {spots.map((sp) => {
                        const act = cue.spots?.[sp.key];
                        if (!act) {
                          return (
                            <td
                              key={sp.key}
                              className="px-3 py-2.5 border-r border-zinc-800/80 last:border-r-0 text-zinc-700 text-[11px]"
                            >
                              —
                            </td>
                          );
                        }
                        if (act.noSpotQuiet) {
                          return (
                            <td
                              key={sp.key}
                              className="px-3 py-2.5 border-r border-zinc-800/80 last:border-r-0"
                            >
                              <span className="text-[11px] text-zinc-600">
                                {t('importModule.previewNoSpotQuiet')}
                              </span>
                            </td>
                          );
                        }
                        if (act.tracking) {
                          return (
                            <td
                              key={sp.key}
                              className="px-3 py-2.5 border-r border-zinc-800/80 last:border-r-0"
                            >
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
                                <span>↳</span>
                                <span>{t('importModule.previewTracking')}</span>
                              </span>
                            </td>
                          );
                        }

                        const meta = act.cmd ? COMMANDS_META[act.cmd] : null;
                        const gelWarn = act.missingGel && !addMissingGels;
                        const isNewCharSelected =
                          act.target && selectedCharacterSet.has(act.target);
                        const modList = act.modifiersList || [];

                        return (
                          <td
                            key={sp.key}
                            className="px-3 py-2.5 border-r border-zinc-800/80 last:border-r-0 space-y-1.5"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {act.cmd && meta && (
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
                                >
                                  <CommandIcon cmd={act.cmd} className="w-3 h-3 shrink-0" />
                                  <span>{t(`commands.${act.cmd}`)}</span>
                                </span>
                              )}
                              {act.autoOff && (
                                <span className="px-1.5 py-[1px] rounded bg-rose-500/15 border border-rose-500/40 text-[9.5px] font-bold text-rose-200">
                                  {t('importModule.previewAutoOffBadge')}
                                </span>
                              )}
                              {act.time && (
                                <span className="font-mono text-[10.5px] text-zinc-300 tabular-nums">
                                  {act.time}
                                </span>
                              )}
                              {act.convertedFromFade && (
                                <span className="px-1 py-[1px] rounded bg-amber-500/20 border border-amber-500/40 text-[9.5px] font-semibold text-amber-300">
                                  0s → Snap
                                </span>
                              )}
                            </div>

                            {act.target && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-zinc-100">{act.target}</span>
                                {isNewCharSelected && (
                                  <span className="px-1 py-[1px] rounded bg-sky-500/20 border border-sky-500/35 text-[9px] font-bold text-sky-300 uppercase">
                                    {t('importModule.previewNewCharBadge')}
                                  </span>
                                )}
                              </div>
                            )}

                            {(act.pos || act.intensity || act.size) && (
                              <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono tabular-nums text-zinc-300">
                                {act.pos && <span className="text-zinc-200">{act.pos}</span>}
                                {act.intensity && <span>{act.intensity}</span>}
                                {act.size && (
                                  <span className="font-sans text-zinc-400">{act.size}</span>
                                )}
                              </div>
                            )}

                            {(act.color || modList.length > 0) && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {act.color && (
                                  <span
                                    className={`inline-flex items-center gap-1 px-1.5 py-[1px] rounded border text-[10.5px] font-mono ${
                                      gelWarn
                                        ? 'bg-amber-950/50 border-amber-500/50 text-amber-200'
                                        : 'bg-zinc-900 border-zinc-700/80 text-zinc-200'
                                    }`}
                                  >
                                    <FrameSwatch
                                      hex={lookupGelHex(act.color, sp.matchedSpotFrames)}
                                      sizeClass="w-3 h-3"
                                    />
                                    <span>{act.color}</span>
                                    {gelWarn && <span>!</span>}
                                  </span>
                                )}
                                {modList.map((mod) =>
                                  mod === 'FROST' ? (
                                    <span
                                      key={mod}
                                      className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded bg-slate-800 border border-slate-600/60 text-[10px] font-semibold text-slate-200"
                                    >
                                      <FrameSwatch
                                        hex="#E2E8F0"
                                        diffused
                                        sizeClass="w-2.5 h-2.5"
                                      />
                                      <span>FROST</span>
                                    </span>
                                  ) : mod === 'CTO' ? (
                                    <span
                                      key={mod}
                                      className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded bg-amber-950/60 border border-amber-500/40 text-[10px] font-semibold text-amber-200"
                                    >
                                      <FrameSwatch hex="#FFD29D" sizeClass="w-2.5 h-2.5" />
                                      <span>CTO</span>
                                    </span>
                                  ) : (
                                    <span
                                      key={mod}
                                      className="px-1.5 py-[1px] rounded bg-zinc-800 border border-zinc-700 text-[10px] font-semibold text-zinc-200"
                                    >
                                      {mod}
                                    </span>
                                  )
                                )}
                              </div>
                            )}

                            {act.spotNotes && (
                              <div className="text-[10.5px] text-zinc-400 leading-snug pt-0.5">
                                <span className="font-semibold text-zinc-500">
                                  {t('importModule.previewSpotNote')}:
                                </span>{' '}
                                {act.spotNotes}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </React.Fragment>
            );
          })}
          {filterMode !== 'all' && visibleCues.length === 0 && (
            <tr>
              <td
                colSpan={spots.length + (showCheckboxes ? 2 : 1)}
                className="px-4 py-8 text-center text-zinc-500 text-xs"
              >
                {t('importModule.previewEmptyFilter')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function ImportPreviewStep({
  normalized,
  activeProject,
  existingFolders = [],
  options,
  onChangeOptions,
  excludedCueIds,
  onToggleSection,
  onToggleCue,
  selectedCharacterNames,
  onChangeSelectedCharacters,
  destMode,
  onChangeDestMode,
  newTitle,
  onChangeNewTitle,
  newVenue,
  onChangeNewVenue,
  newFolder,
  onChangeNewFolder,
  appendNumbering,
  onChangeAppendNumbering,
  replaceConfirmed,
  onChangeReplaceConfirmed,
  onBack,
  onConfirm
}) {
  const { t } = useLang();
  const [filterMode, setFilterMode] = React.useState('all');

  const cues = normalized?.cues || [];
  const sections = normalized?.sections || [];
  const spots = normalized?.spots || [];
  const newChars = normalized?.newCharacters || [];

  const selectedCharSet = useMemo(
    () => new Set(selectedCharacterNames),
    [selectedCharacterNames]
  );

  const selectedCuesCount = useMemo(
    () => cues.filter((c) => !excludedCueIds.has(c.id)).length,
    [cues, excludedCueIds]
  );
  const activeCuesCount = useMemo(
    () => cues.filter((c) => c.hasActiveAction).length,
    [cues]
  );
  const warningCuesCount = useMemo(
    () => cues.filter((c) => (c.warnings || []).length > 0).length,
    [cues]
  );

  const nonCutWarnings = useMemo(() => {
    const out = [];
    cues.forEach((c) => {
      (c.warnings || []).forEach((w) => {
        if (w.kind === 'no_spot_cut') return;
        if (w.kind === 'consecutive_fade_in' && options.addSectionClosingOut) return;
        out.push({ cueNum: c.num, ...w });
      });
    });
    return out;
  }, [cues, options.addSectionClosingOut]);

  const totalWarningCount = useMemo(() => {
    return cues.reduce((sum, c) => sum + (c.warnings || []).length, 0);
  }, [cues]);

  const hasAdjustmentsBox =
    normalized.emptyCueCount > 0 ||
    normalized.implicitOutCount > 0 ||
    normalized.consecutiveFadeInSectionsCount > 0 ||
    normalized.fillerZeroDetected ||
    normalized.missingGelCount > 0 ||
    nonCutWarnings.length > 0;

  const effectiveDestMode = activeProject ? destMode : 'new';
  const isReplace = effectiveDestMode === 'replace';
  const canConfirm = selectedCuesCount > 0 && (!isReplace || replaceConfirmed);
  const existingCueCount = activeProject?.cues?.length || 0;

  const folderChoices = useMemo(() => {
    const set = new Set(['Season 2026', 'Repertory', ...(existingFolders || [])]);
    if (newFolder) set.add(newFolder);
    return Array.from(set).filter(Boolean);
  }, [existingFolders, newFolder]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* Metrics + Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            [t('importModule.metricSections'), sections.length, 'text-zinc-100'],
            [
              t('importModule.metricCues'),
              `${selectedCuesCount}/${cues.length}`,
              'text-zinc-100'
            ],
            [t('importModule.metricSpots'), spots.length, 'text-zinc-100'],
            [
              t('importModule.metricNewChars'),
              `${selectedCharSet.size}/${newChars.length}`,
              selectedCharSet.size > 0 ? 'text-sky-300' : 'text-zinc-400'
            ],
            [
              t('importModule.metricWarnings'),
              totalWarningCount,
              totalWarningCount > 0 ? 'text-amber-300' : 'text-emerald-300'
            ]
          ].map(([label, val, cls]) => (
            <div
              key={label}
              className="inline-flex items-baseline gap-2 px-3 py-1 rounded-lg bg-zinc-900 border border-zinc-800"
            >
              <span className="text-[11px] text-zinc-400">{label}</span>
              <span className={`text-sm font-bold font-mono tabular-nums ${cls}`}>{val}</span>
            </div>
          ))}

          <div className="ml-auto">
            <SegmentedControl
              size="sm"
              value={filterMode}
              onChange={setFilterMode}
              options={[
                { value: 'all', label: `${t('importModule.filterAll')} (${cues.length})` },
                {
                  value: 'active',
                  label: `${t('importModule.filterActive')} (${activeCuesCount})`,
                  activeClass: 'bg-emerald-600 text-white shadow-sm'
                },
                {
                  value: 'warnings',
                  label: `${t('importModule.filterWarnings')} (${warningCuesCount})`,
                  activeClass: 'bg-amber-500 text-zinc-950 shadow-sm'
                }
              ]}
            />
          </div>
        </div>

        {/* Adjustments & Warnings */}
        {hasAdjustmentsBox ? (
          <div className="rounded-xl bg-amber-950/25 border border-amber-500/35 p-3 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t('importModule.warningsTitle')}</span>
            </div>

            <div className="space-y-1.5 text-[11.5px]">
              {normalized.emptyCueCount > 0 && (
                <label className="flex items-start gap-2.5 cursor-pointer select-none bg-zinc-950/50 border border-amber-500/25 rounded-lg px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={options.omitEmptyCues}
                    onChange={(e) =>
                      onChangeOptions({ ...options, omitEmptyCues: e.target.checked })
                    }
                    className="mt-0.5 accent-[#0A84FF]"
                  />
                  <span>
                    <span className="font-semibold text-zinc-100">
                      {t('importModule.omitEmptyLabel')}
                    </span>
                    <span className="block text-amber-100/80">
                      {t('importModule.omitEmptyDesc', {
                        count: normalized.emptyCueCount,
                        emptySecs: normalized.emptySectionsKeptCount
                      })}
                    </span>
                  </span>
                </label>
              )}

              {normalized.implicitOutCount > 0 && (
                <div className="bg-zinc-950/50 border border-amber-500/25 rounded-lg px-3 py-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-semibold text-zinc-100">
                      {t('importModule.autoCutModeLabel')}
                    </span>
                    <SegmentedControl
                      size="sm"
                      value={options.autoCutMode}
                      onChange={(val) =>
                        onChangeOptions({ ...options, autoCutMode: val })
                      }
                      options={[
                        { value: 'new_cue', label: t('importModule.autoCutNewCue') },
                        { value: 'next_cue', label: t('importModule.autoCutNextCue') },
                        { value: 'off', label: t('importModule.autoCutOff') }
                      ]}
                    />
                  </div>
                  <p className="text-amber-100/80 leading-snug">
                    {options.autoCutMode === 'new_cue'
                      ? t('importModule.autoCutHelpNewCue')
                      : options.autoCutMode === 'next_cue'
                        ? t('importModule.autoCutHelpNextCue')
                        : t('importModule.autoCutHelpOff')}{' '}
                    ({t('importModule.autoCutNoSpotDesc', {
                      count: normalized.implicitOutCount,
                      cues: normalized.implicitOutCueCount
                    })})
                  </p>
                </div>
              )}

              {normalized.consecutiveFadeInSectionsCount > 0 && (
                <label className="flex items-start gap-2.5 cursor-pointer select-none bg-zinc-950/50 border border-amber-500/25 rounded-lg px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={options.addSectionClosingOut}
                    onChange={(e) =>
                      onChangeOptions({ ...options, addSectionClosingOut: e.target.checked })
                    }
                    className="mt-0.5 accent-[#0A84FF]"
                  />
                  <span>
                    <span className="font-semibold text-zinc-100">
                      {t('importModule.sectionClosingOutLabel')}
                    </span>
                    <span className="block text-amber-100/80">
                      {t('importModule.sectionClosingOutDesc', {
                        count: normalized.consecutiveFadeInSectionsCount
                      })}
                    </span>
                  </span>
                </label>
              )}

              {normalized.fillerZeroDetected && (
                <label className="flex items-start gap-2.5 cursor-pointer select-none bg-zinc-950/50 border border-amber-500/25 rounded-lg px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={options.stripFillerZeroTime}
                    onChange={(e) =>
                      onChangeOptions({ ...options, stripFillerZeroTime: e.target.checked })
                    }
                    className="mt-0.5 accent-[#0A84FF]"
                  />
                  <span>
                    <span className="font-semibold text-zinc-100">
                      {t('importModule.stripZeroTimeLabel')}
                    </span>
                    <span className="block text-amber-100/80">
                      {t('importModule.stripZeroTimeDesc', {
                        zero: normalized.zeroTimeCount,
                        total: normalized.totalRawCues
                      })}
                    </span>
                  </span>
                </label>
              )}

              {normalized.missingGelCount > 0 && (
                <label className="flex items-center gap-2.5 cursor-pointer select-none bg-zinc-950/50 border border-amber-500/25 rounded-lg px-3 py-1.5">
                  <input
                    type="checkbox"
                    checked={options.addMissingGels}
                    onChange={(e) =>
                      onChangeOptions({ ...options, addMissingGels: e.target.checked })
                    }
                    className="accent-[#0A84FF]"
                  />
                  <span className="font-semibold text-zinc-100">
                    {t('importModule.addMissingGelsLabel', {
                      count: normalized.missingGelCount
                    })}
                  </span>
                </label>
              )}

              {nonCutWarnings.length > 0 && (
                <ul className="space-y-1 pt-0.5 text-amber-100/90">
                  {nonCutWarnings.slice(0, 12).map((w, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="px-1.5 py-[1px] rounded bg-amber-500/20 border border-amber-500/30 font-mono text-[10px] text-amber-200 tabular-nums shrink-0">
                        Q{w.cueNum} · {w.spotLabel}
                      </span>
                      <span>
                        {w.kind === 'missing_gel'
                          ? t('importModule.warnMissingGel', {
                              gel: w.gelCode,
                              spot: w.targetSpotName || w.spotLabel
                            })
                          : w.kind === 'consecutive_fade_in'
                            ? t('importModule.warnConsecutiveFadeIn', {
                                spot: w.spotLabel,
                                prev: w.prevSectionTitle || ''
                              })
                            : t('importModule.warnFadeZero', {
                                from: t(`commands.${w.from}`),
                                to: t(`commands.${w.to}`)
                              })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-emerald-950/25 border border-emerald-500/35 px-3.5 py-2 text-xs text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{t('importModule.warningsNone')}</span>
          </div>
        )}

        {/* New Characters selector */}
        {newChars.length > 0 && (
          <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-bold text-zinc-100">
                {t('importModule.charsPanelTitle')}
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-sky-300">
                {t('importModule.charsSelectedCount', {
                  selected: selectedCharSet.size,
                  total: newChars.length
                })}
              </span>
              <div className="ml-auto flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onChangeSelectedCharacters(newChars.map((c) => c.name))}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                >
                  {t('importModule.charsSelectAll')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSelectedCharacters(
                      newChars.filter((c) => !c.isNumeric).map((c) => c.name)
                    )
                  }
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                >
                  {t('importModule.charsSelectText')}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSelectedCharacters([])}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400"
                >
                  {t('importModule.charsSelectNone')}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-zinc-400">{t('importModule.charsPanelHelp')}</p>
            <div className="flex flex-wrap gap-1.5">
              {newChars.map((ch) => {
                const checked = selectedCharSet.has(ch.name);
                return (
                  <label
                    key={ch.name}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs cursor-pointer select-none transition-colors ${
                      checked
                        ? 'bg-sky-500/15 border-sky-500/45 text-sky-100 font-semibold'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = new Set(selectedCharSet);
                        if (e.target.checked) next.add(ch.name);
                        else next.delete(ch.name);
                        onChangeSelectedCharacters(Array.from(next));
                      }}
                      className="accent-[#0A84FF]"
                    />
                    <span>{ch.name}</span>
                    {ch.isNumeric && (
                      <span className="text-[9.5px] px-1 rounded bg-zinc-800 text-zinc-400 uppercase font-mono">
                        {t('importModule.charsNumericHint')}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <ImportCuePreviewTable
          normalized={normalized}
          showCheckboxes
          excludedCueIds={excludedCueIds}
          selectedCharacterSet={selectedCharSet}
          addMissingGels={options.addMissingGels}
          filterMode={filterMode}
          onToggleSection={onToggleSection}
          onToggleCue={onToggleCue}
        />
      </div>

      {/* Destination Footer */}
      <div className="shrink-0 border-t border-zinc-800 bg-zinc-900/95 px-5 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            {t('importModule.destTitle')}
          </span>
          <SegmentedControl
            size="sm"
            value={effectiveDestMode}
            onChange={(val) => {
              onChangeDestMode(val);
              onChangeReplaceConfirmed(false);
            }}
            options={[
              { value: 'new', label: t('importModule.destNew') },
              {
                value: 'append',
                label: t('importModule.destAppend'),
                disabled: !activeProject
              },
              {
                value: 'replace',
                label: t('importModule.destReplace'),
                disabled: !activeProject,
                activeClass: 'bg-amber-500 text-zinc-950 shadow-sm'
              }
            ]}
          />
          <span className="ml-auto text-xs font-mono tabular-nums text-zinc-400">
            {t('importModule.previewSelectedInfo', {
              selected: selectedCuesCount,
              total: cues.length
            })}
          </span>
        </div>

        {!activeProject && (
          <p className="text-[11px] text-zinc-400">{t('importModule.destNoActiveShow')}</p>
        )}

        {effectiveDestMode === 'new' ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('importModule.destNewTitleLabel')}
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => onChangeNewTitle(e.target.value)}
                className="h-8 w-56 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('importModule.destNewVenueLabel')}
              </label>
              <input
                type="text"
                value={newVenue}
                onChange={(e) => onChangeNewVenue(e.target.value)}
                className="h-8 w-48 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('importModule.destNewFolderLabel')}
              </label>
              <input
                type="text"
                list="spotcue-import-folders"
                value={newFolder}
                onChange={(e) => onChangeNewFolder(e.target.value)}
                className="h-8 w-40 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
              <datalist id="spotcue-import-folders">
                {folderChoices.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="h-8 px-3 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200"
              >
                {t('importModule.previewBackBtn')}
              </button>
              <button
                type="button"
                disabled={!canConfirm}
                onClick={onConfirm}
                className="h-8 px-4 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white"
              >
                {t('importModule.confirmImportBtn')}
              </button>
            </div>
          </div>
        ) : effectiveDestMode === 'append' ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-semibold text-zinc-400">
              {t('importModule.destAppendModeLabel')}:
            </span>
            <SegmentedControl
              size="sm"
              value={appendNumbering}
              onChange={onChangeAppendNumbering}
              options={[
                { value: 'keep', label: t('importModule.destAppendKeep') },
                { value: 'renumber', label: t('importModule.destAppendRenumber') }
              ]}
            />
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="h-8 px-3 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200"
              >
                {t('importModule.previewBackBtn')}
              </button>
              <button
                type="button"
                disabled={!canConfirm}
                onClick={onConfirm}
                className="h-8 px-4 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white"
              >
                {t('importModule.confirmImportBtn')}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 p-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[260px] space-y-1.5">
              <p className="text-xs font-bold text-amber-300">
                {t('importModule.destReplaceWarnTitle')}
              </p>
              <p className="text-[11px] text-amber-100/90">
                {t('importModule.destReplaceWarnBody', {
                  existing: existingCueCount,
                  show: activeProject?.title || '',
                  incoming: selectedCuesCount
                })}
              </p>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={replaceConfirmed}
                  onChange={(e) => onChangeReplaceConfirmed(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>
                  {t('importModule.destReplaceConfirm', {
                    existing: existingCueCount,
                    show: activeProject?.title || ''
                  })}
                </span>
              </label>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onBack}
                className="h-8 px-3 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200"
              >
                {t('importModule.previewBackBtn')}
              </button>
              <button
                type="button"
                disabled={!canConfirm}
                onClick={onConfirm}
                className="h-8 px-4 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-zinc-950"
              >
                {t('importModule.confirmReplaceBtn')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
