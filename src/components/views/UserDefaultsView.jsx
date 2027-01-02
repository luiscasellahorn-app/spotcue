import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, RotateCcw, Plus, Star, Check, X } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { ALL_GEL_CATALOG } from '../../data/defaults.js';
import { formatIntensityValue } from '../../utils/intensity.js';
import { isFrostItem } from '../../utils/tracking.js';
import {
  resolveDefaultPresets,
  arePresetsEqual,
  isAtFactoryDefaults,
  stripPresetIdsForStorage,
  extractUserDefaultsFromProject,
  renumberPresetFrames
} from '../../utils/defaultPresets.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

export default function UserDefaultsView({
  appPreferences,
  activeProject,
  onUpdatePreferences
}) {
  const { t, resolveBeamSize } = useLang();

  const committedPresets = useMemo(
    () => resolveDefaultPresets(appPreferences?.userDefaults),
    [appPreferences?.userDefaults]
  );

  const [draft, setDraft] = useState(() => committedPresets);
  const [selectedGelCode, setSelectedGelCode] = useState('');

  // Button-first inline add forms for Base Dictionaries
  const [addingPos, setAddingPos] = useState(false);
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosLabel, setNewPosLabel] = useState('');
  const [addingBeam, setAddingBeam] = useState(false);
  const [newBeamCode, setNewBeamCode] = useState('');
  const [newBeamLabel, setNewBeamLabel] = useState('');

  useEffect(() => {
    setDraft(resolveDefaultPresets(appPreferences?.userDefaults));
  }, [appPreferences?.userDefaults]);

  const isDirty = useMemo(
    () => !arePresetsEqual(draft, committedPresets),
    [draft, committedPresets]
  );
  const isDraftAtFactory = useMemo(() => isAtFactoryDefaults(draft), [draft]);

  const handleApply = () => {
    if (isAtFactoryDefaults(draft)) {
      onUpdatePreferences({ userDefaults: null });
    } else {
      onUpdatePreferences({ userDefaults: stripPresetIdsForStorage(draft) });
    }
  };

  const handleDiscard = () => {
    setDraft(resolveDefaultPresets(appPreferences?.userDefaults));
  };

  const catalogByCode = useMemo(
    () => new Map(ALL_GEL_CATALOG.map((g) => [g.code, g])),
    []
  );

  const gelOptions = useMemo(
    () =>
      ALL_GEL_CATALOG.map((g) => ({
        value: g.code,
        label: `${g.code} · ${g.name}`,
        sublabel: g.brand,
        dotColor: g.hex,
        dotDiffused: isFrostItem(g)
      })),
    []
  );

  const defaultIntOptions = useMemo(
    () => [
      { value: '', label: t('followspots.noneDefault') },
      ...['100', '75', '50', '25'].map((val) => ({
        value: val,
        label: formatIntensityValue(val, draft.showFormats.intensityFormat || 'off_full')
      }))
    ],
    [t, draft.showFormats.intensityFormat]
  );

  const defaultSizeOptions = useMemo(
    () => [
      { value: '', label: t('followspots.noneDefault') },
      ...(draft.beamLibrary || []).map((sz) => {
        const item = resolveBeamSize(sz, draft.beamLibrary);
        return { value: item.value, label: `${item.code} · ${item.label}` };
      })
    ],
    [t, draft.beamLibrary, resolveBeamSize]
  );

  const defaultColorOptions = useMemo(
    () => [
      { value: '', label: t('followspots.noneDefault') },
      ...(draft.colorFrames.frames || []).map((f) => {
        const showCode = f.code.trim().toLowerCase() !== f.slot.trim().toLowerCase();
        return {
          value: f.code,
          label: showCode ? `${f.slot} · ${f.code} (${f.name})` : `${f.slot} (${f.name})`,
          dotColor: f.hex,
          dotDiffused: isFrostItem(f)
        };
      })
    ],
    [t, draft.colorFrames.frames]
  );

  const handleAddGel = () => {
    if (!selectedGelCode) return;
    const gel = catalogByCode.get(selectedGelCode);
    if (!gel) return;
    setDraft((prev) => {
      const nextFrames = renumberPresetFrames([
        ...(prev.colorFrames.frames || []),
        {
          code: gel.code,
          brand: gel.brand,
          name: gel.name,
          hex: gel.hex
        }
      ]);
      return {
        ...prev,
        colorFrames: {
          ...prev.colorFrames,
          frames: nextFrames
        }
      };
    });
    setSelectedGelCode('');
  };

  const handleDeleteFrame = (idx) => {
    setDraft((prev) => {
      const list = [...(prev.colorFrames.frames || [])];
      if (idx === 0 && list[0]?.brand === 'Open') return prev;
      const [removed] = list.splice(idx, 1);
      const nextFrames = renumberPresetFrames(list);
      const removedLower = String(removed?.code || '').trim().toLowerCase();
      const activeLower = String(prev.spotCueDefaults.defaultColor || '').trim().toLowerCase();
      const nextDefaultColor =
        nextFrames.length <= 1 || (removedLower && removedLower === activeLower)
          ? nextFrames[0]?.code || 'Open'
          : prev.spotCueDefaults.defaultColor;
      return {
        ...prev,
        colorFrames: {
          ...prev.colorFrames,
          frames: nextFrames,
          defaultColor: nextDefaultColor
        },
        spotCueDefaults: {
          ...prev.spotCueDefaults,
          defaultColor: nextDefaultColor
        }
      };
    });
  };

  const handleAddPosition = () => {
    const code = newPosCode.trim().toUpperCase().slice(0, 8);
    const label = newPosLabel.trim() || code;
    if (!code) return;
    if ((draft.stagePositions || []).some((p) => p.code.toUpperCase() === code)) {
      setNewPosCode('');
      setNewPosLabel('');
      setAddingPos(false);
      return;
    }
    setDraft((prev) => ({
      ...prev,
      stagePositions: [...(prev.stagePositions || []), { code, label }]
    }));
    setNewPosCode('');
    setNewPosLabel('');
    setAddingPos(false);
  };

  const handleAddBeamSize = () => {
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;
    if (
      (draft.beamLibrary || []).some(
        (b) =>
          b.code.toUpperCase() === finalCode ||
          b.label.toLowerCase() === finalLabel.toLowerCase()
      )
    ) {
      setNewBeamCode('');
      setNewBeamLabel('');
      setAddingBeam(false);
      return;
    }
    setDraft((prev) => {
      const nextLib = [...(prev.beamLibrary || []), { code: finalCode, label: finalLabel }];
      return {
        ...prev,
        beamLibrary: nextLib,
        spotBeamSizes: {
          ...prev.spotBeamSizes,
          beamSizes: nextLib
        }
      };
    });
    setNewBeamCode('');
    setNewBeamLabel('');
    setAddingBeam(false);
  };

  const spotCount = Math.max(1, Math.min(12, Number(draft.newShow.spotCount) || 4));

  return (
    <section className="space-y-2.5">
      {/* Staggered linear block header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5 max-w-xl">
          <h2 className="text-[13px] font-bold text-zinc-100">
            {t('settings.newShowDefaultsTitle')}
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {t('settings.newShowDefaultsDesc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeProject && (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => extractUserDefaultsFromProject(activeProject, prev))
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11.5px] font-semibold text-zinc-200 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>{t('settings.captureFromShowBtn', { title: activeProject.title })}</span>
            </button>
          )}
          <button
            type="button"
            disabled={isDraftAtFactory}
            title={
              isDraftAtFactory
                ? t('settings.atDefaultsTitle')
                : t('settings.resetFactoryTitle')
            }
            onClick={() => setDraft(resolveDefaultPresets(null))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-[11.5px] font-semibold text-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('settings.resetFactoryBtn')}</span>
          </button>
        </div>
      </div>

      {/* Unified Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 text-xs space-y-5 divide-y divide-zinc-800/80">
        {/* (a) New Show & Formats */}
        <div className="space-y-3.5">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udNewShowTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udNewShowDesc')}</p>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.spotCount')}
              </label>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center h-[31px] bg-zinc-950 border border-zinc-800 rounded-md overflow-hidden">
                  <button
                    type="button"
                    disabled={spotCount <= 1}
                    aria-label="Decrease followspots"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        newShow: {
                          ...prev.newShow,
                          spotCount: Math.max(1, spotCount - 1)
                        }
                      }))
                    }
                    className="w-7 h-full flex items-center justify-center text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                  >
                    −
                  </button>
                  <span
                    data-testid="ud-spot-count-value"
                    className="min-w-[34px] text-center font-mono text-xs font-bold tabular-nums text-zinc-100 border-x border-zinc-800 leading-[29px]"
                  >
                    {spotCount}
                  </span>
                  <button
                    type="button"
                    disabled={spotCount >= 12}
                    aria-label="Increase followspots"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        newShow: {
                          ...prev.newShow,
                          spotCount: Math.min(12, spotCount + 1)
                        }
                      }))
                    }
                    className="w-7 h-full flex items-center justify-center text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                  >
                    +
                  </button>
                </div>
                <span className="font-mono text-[10.5px] text-zinc-500">1–12</span>
              </div>
            </div>

            <div className="space-y-1.5 w-48">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.folderLabel')}
              </label>
              <input
                type="text"
                value={draft.newShow.defaultFolder}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    newShow: { ...prev.newShow, defaultFolder: e.target.value }
                  }))
                }
                placeholder="Season 2026"
                className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.defaultTimeModeLabel')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.showFormats.defaultTimeMode}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    showFormats: { ...prev.showFormats, defaultTimeMode: val }
                  }))
                }
                options={[
                  { value: 'tc', label: 'TC', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                  { value: 'rel', label: 'REL' }
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.intensityFormatLabel')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.showFormats.intensityFormat}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    showFormats: { ...prev.showFormats, intensityFormat: val }
                  }))
                }
                options={[
                  { value: 'off_full', label: 'OFF / FULL' },
                  { value: 'percent', label: '0% / 100%' }
                ]}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('cast.targetDisplayMode')}
            </label>
            <div>
              <SegmentedControl
                size="sm"
                value={draft.castTargetDisplayMode}
                onChange={(val) =>
                  setDraft((prev) => ({ ...prev, castTargetDisplayMode: val }))
                }
                options={[
                  { value: 'character', label: t('cast.modeCharacter') },
                  { value: 'actor', label: t('cast.modeActor') },
                  { value: 'both', label: t('cast.modeBoth') }
                ]}
              />
            </div>
          </div>
        </div>

        {/* (b) Followspot Cue Defaults */}
        <div className="pt-5 space-y-3.5">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udSpotDefaultsTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udSpotDefaultsDesc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('followspots.defaultInt')}
              </label>
              <SelectPopover
                value={draft.spotCueDefaults.defaultIntensity ?? '100'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    spotCueDefaults: { ...prev.spotCueDefaults, defaultIntensity: val }
                  }))
                }
                options={defaultIntOptions}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('followspots.defaultSize')}
              </label>
              <SelectPopover
                value={draft.spotCueDefaults.defaultSize ?? 'Half Body'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    spotCueDefaults: { ...prev.spotCueDefaults, defaultSize: val },
                    spotBeamSizes: { ...prev.spotBeamSizes, defaultSize: val }
                  }))
                }
                options={defaultSizeOptions}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('followspots.defaultColor')}
              </label>
              <SelectPopover
                value={draft.spotCueDefaults.defaultColor ?? 'Open'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    spotCueDefaults: { ...prev.spotCueDefaults, defaultColor: val },
                    colorFrames: { ...prev.colorFrames, defaultColor: val }
                  }))
                }
                options={defaultColorOptions}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-zinc-400">
                {t('followspots.cuePlacementLabel')}
              </span>
              <SegmentedControl
                size="sm"
                value={draft.opticalSwitches.modifiersPlacement}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    opticalSwitches: { ...prev.opticalSwitches, modifiersPlacement: val }
                  }))
                }
                options={[
                  { value: 'color', label: t('followspots.placementInColor') },
                  { value: 'separate', label: t('followspots.placementSeparate') }
                ]}
              />
            </div>

            <ToggleSwitch
              checked={draft.colorFrames.frameNumericShortcuts}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  colorFrames: { ...prev.colorFrames, frameNumericShortcuts: val }
                }))
              }
              label={t('followspots.frameNumericShortcutsToggle')}
            />
            <ToggleSwitch
              checked={draft.spotBeamSizes.beamNumericShortcuts}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  spotBeamSizes: { ...prev.spotBeamSizes, beamNumericShortcuts: val }
                }))
              }
              label={t('followspots.numericShortcutsToggle')}
            />
          </div>
        </div>

        {/* (c) Base Color Frames */}
        <div className="pt-5 space-y-3">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udFramesTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udFramesDesc')}</p>
          </div>

          <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden">
            {(draft.colorFrames.frames || []).map((frame, idx) => {
              const isOpenSlot = frame.brand === 'Open' && idx === 0;
              const isDefault =
                String(draft.spotCueDefaults.defaultColor ?? '').trim().toLowerCase() ===
                String(frame.code || '').trim().toLowerCase();
              const showCode =
                frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();
              return (
                <div
                  key={`${frame.slot}-${frame.code}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FrameSwatch
                      hex={frame.hex}
                      hex2={frame.hex2 || ''}
                      diffused={isFrostItem(frame)}
                      sizeClass="w-3.5 h-3.5"
                    />
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-xs font-extrabold text-zinc-100 shrink-0">
                        {frame.slot}
                      </span>
                      {showCode && (
                        <span className="font-mono text-xs font-semibold text-zinc-200 shrink-0">
                          {frame.code}
                        </span>
                      )}
                      <span className="text-xs text-zinc-400 truncate">{frame.name}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title={
                        isDefault
                          ? t('followspots.defaultBadge')
                          : t('followspots.setAsDefault')
                      }
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          spotCueDefaults: {
                            ...prev.spotCueDefaults,
                            defaultColor: frame.code
                          },
                          colorFrames: { ...prev.colorFrames, defaultColor: frame.code }
                        }))
                      }
                      className={`p-1 rounded transition-colors ${
                        isDefault ? 'text-amber-400' : 'text-zinc-600 hover:text-amber-300'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" fill={isDefault ? 'currentColor' : 'none'} />
                    </button>
                    <InlineConfirmDelete
                      disabled={isOpenSlot}
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() => handleDeleteFrame(idx)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 max-w-lg">
            <SelectPopover
              searchable
              className="flex-1 min-w-0"
              value={selectedGelCode}
              onChange={setSelectedGelCode}
              placeholder={t('settings.udAddGelPlaceholder')}
              searchPlaceholder={t('followspots.searchGelShortPlaceholder')}
              options={gelOptions}
            />
            <button
              type="button"
              disabled={!selectedGelCode}
              onClick={handleAddGel}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white disabled:opacity-40 transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('settings.udAddGelBtn')}</span>
            </button>
          </div>
        </div>

        {/* (d) Base Dictionaries — NO max-h, NO internal scroll clipping, button-first add */}
        <div className="pt-5 space-y-3.5">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udDictionariesTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udDictionariesDesc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Stage Positions */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('settings.positionsTitle')}
                </span>
                <span
                  data-testid="ud-pos-count"
                  className="px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10px] tabular-nums text-zinc-300"
                >
                  {draft.stagePositions.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {draft.stagePositions.map((p, idx) => (
                  <span
                    key={`${p.code}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-[11px]"
                  >
                    <span className="font-mono font-bold text-zinc-100">{p.code}</span>
                    <span className="text-zinc-400">{p.label}</span>
                    <button
                      type="button"
                      disabled={draft.stagePositions.length <= 1}
                      aria-label={`Remove ${p.code}`}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          stagePositions: prev.stagePositions.filter((_, i) => i !== idx)
                        }))
                      }
                      className="text-zinc-600 hover:text-rose-400 disabled:opacity-30 leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              {addingPos ? (
                <div className="flex items-center gap-1.5 pt-0.5">
                  <input
                    type="text"
                    autoFocus
                    maxLength={8}
                    value={newPosCode}
                    onChange={(e) => setNewPosCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddPosition();
                      if (e.key === 'Escape') {
                        setAddingPos(false);
                        setNewPosCode('');
                        setNewPosLabel('');
                      }
                    }}
                    placeholder={t('settings.posCodePlaceholder')}
                    className="w-20 shrink-0 h-[29px] bg-zinc-950 border border-zinc-700 rounded-md px-2 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    value={newPosLabel}
                    onChange={(e) => setNewPosLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddPosition();
                      if (e.key === 'Escape') {
                        setAddingPos(false);
                        setNewPosCode('');
                        setNewPosLabel('');
                      }
                    }}
                    placeholder={t('settings.posLabelPlaceholder')}
                    className="flex-1 min-w-0 h-[29px] bg-zinc-950 border border-zinc-700 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPosition}
                    aria-label={t('cueSheet.confirm')}
                    className="h-[29px] px-2 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-white shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingPos(false);
                      setNewPosCode('');
                      setNewPosLabel('');
                    }}
                    aria-label={t('cueSheet.cancel')}
                    className="h-[29px] px-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingPos(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-dashed border-zinc-700 hover:border-[#0A84FF] hover:bg-[#0A84FF]/10 text-[11px] font-semibold text-[#60A5FA] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('settings.addPosBtn')}</span>
                </button>
              )}
            </div>

            {/* Beam Sizes */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('settings.beamLibraryTitle')}
                </span>
                <span
                  data-testid="ud-beam-count"
                  className="px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10px] tabular-nums text-zinc-300"
                >
                  {draft.beamLibrary.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {draft.beamLibrary.map((b, idx) => (
                  <span
                    key={`${b.code}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-[11px]"
                  >
                    <span className="font-mono font-bold text-zinc-100">{b.code}</span>
                    <span className="text-zinc-400">{b.label}</span>
                    <button
                      type="button"
                      disabled={draft.beamLibrary.length <= 1}
                      aria-label={`Remove ${b.code}`}
                      onClick={() =>
                        setDraft((prev) => {
                          const nextLib = prev.beamLibrary.filter((_, i) => i !== idx);
                          return {
                            ...prev,
                            beamLibrary: nextLib,
                            spotBeamSizes: {
                              ...prev.spotBeamSizes,
                              beamSizes: nextLib
                            }
                          };
                        })
                      }
                      className="text-zinc-600 hover:text-rose-400 disabled:opacity-30 leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              {addingBeam ? (
                <div className="flex items-center gap-1.5 pt-0.5">
                  <input
                    type="text"
                    autoFocus
                    maxLength={6}
                    value={newBeamCode}
                    onChange={(e) => setNewBeamCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddBeamSize();
                      if (e.key === 'Escape') {
                        setAddingBeam(false);
                        setNewBeamCode('');
                        setNewBeamLabel('');
                      }
                    }}
                    placeholder={t('followspots.beamCodePlaceholder')}
                    className="w-20 shrink-0 h-[29px] bg-zinc-950 border border-zinc-700 rounded-md px-2 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    value={newBeamLabel}
                    onChange={(e) => setNewBeamLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddBeamSize();
                      if (e.key === 'Escape') {
                        setAddingBeam(false);
                        setNewBeamCode('');
                        setNewBeamLabel('');
                      }
                    }}
                    placeholder={t('followspots.addBeamPlaceholder')}
                    className="flex-1 min-w-0 h-[29px] bg-zinc-950 border border-zinc-700 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBeamSize}
                    aria-label={t('cueSheet.confirm')}
                    className="h-[29px] px-2 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-white shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingBeam(false);
                      setNewBeamCode('');
                      setNewBeamLabel('');
                    }}
                    aria-label={t('cueSheet.cancel')}
                    className="h-[29px] px-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingBeam(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-dashed border-zinc-700 hover:border-[#0A84FF] hover:bg-[#0A84FF]/10 text-[11px] font-semibold text-[#60A5FA] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('followspots.addSizeBtn')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* (e) Initial Print Setup (FULL labels: Master | Individual | Guion de Llamada / Calling Script) */}
        <div className="pt-5 space-y-3.5">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udPrintTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udPrintDesc')}</p>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.documentType')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.docType}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, docType: val }
                  }))
                }
                options={[
                  { value: 'master', label: 'Master' },
                  { value: 'individual', label: 'Individual' },
                  { value: 'calling', label: t('print.callingScriptTab') }
                ]}
              />
            </div>

            <div className="space-y-1 w-36">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.paperSize')}
              </label>
              <SelectPopover
                value={draft.printOptions.paperSize}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, paperSize: val }
                  }))
                }
                options={[
                  { value: 'a4', label: 'A4', sublabel: '210 × 297 mm' },
                  { value: 'letter', label: 'Letter', sublabel: '8.5 × 11 in' },
                  { value: 'legal', label: 'Legal', sublabel: '8.5 × 14 in' },
                  { value: 'oficio', label: 'Oficio', sublabel: '216 × 330 mm' },
                  { value: 'a3', label: 'A3', sublabel: '297 × 420 mm' }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.orientation')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.orientation}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, orientation: val }
                  }))
                }
                options={[
                  { value: 'landscape', label: t('print.landscape') },
                  { value: 'portrait', label: t('print.portrait') }
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.fontSize')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.fontScale}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, fontScale: val }
                  }))
                }
                options={[
                  { value: 'compact', label: t('print.fontCompact') },
                  { value: 'normal', label: t('print.fontNormal') },
                  { value: 'large', label: t('print.fontLarge') }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.spotLayout')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.masterLayoutMode || 'autofit'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, masterLayoutMode: val }
                  }))
                }
                options={[
                  { value: 'autofit', label: t('print.layoutAutoFit') },
                  { value: 'split', label: t('print.layoutSplit') }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.colorFormat')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.colorFormat || 'swatch_frame_code'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, colorFormat: val }
                  }))
                }
                options={[
                  { value: 'frame', label: t('print.colorFrameOnly') },
                  { value: 'frame_code', label: t('print.colorFrameCode') },
                  { value: 'swatch_frame_code', label: t('print.colorSwatchFull') }
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.sectionFlowLabel')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.sectionFlow || 'keep_together'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: {
                      ...prev.printOptions,
                      sectionFlow: val,
                      breakPerSection: val === 'per_section'
                    }
                  }))
                }
                options={[
                  { value: 'continuous', label: t('print.flowContinuous') },
                  { value: 'keep_together', label: t('print.flowKeepTogether') },
                  { value: 'per_section', label: t('print.flowPerSection') }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('print.coverStyleLabel')}
              </label>
              <SegmentedControl
                size="sm"
                value={draft.printOptions.coverLayout || 'visual'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, coverLayout: val }
                  }))
                }
                options={[
                  { value: 'visual', label: t('print.coverLayoutVisual') },
                  { value: 'dossier', label: t('print.coverLayoutDossier') },
                  { value: 'header', label: t('print.coverLayoutHeader') }
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <ToggleSwitch
              checked={draft.printOptions.includeCoverPage}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  printOptions: { ...prev.printOptions, includeCoverPage: val }
                }))
              }
              label={t('print.includeCoverPage')}
            />
            <ToggleSwitch
              checked={draft.printOptions.includeTechSheet}
              onChange={(val) =>
                setDraft((prev) => ({
                  ...prev,
                  printOptions: { ...prev.printOptions, includeTechSheet: val }
                }))
              }
              label={t('print.includeTechSheet')}
            />
          </div>
        </div>

        {/* Apply/Discard ONLY visible when dirty */}
        <BlockApplyFooter
          isDirty={isDirty}
          onApply={handleApply}
          onDiscard={handleDiscard}
        />
      </div>
    </section>
  );
}
