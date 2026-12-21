import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, RotateCcw, Plus, Star } from 'lucide-react';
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
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

export default function UserDefaultsView({
  appPreferences,
  activeProject,
  onUpdatePreferences,
  onSelectView
}) {
  const { t, resolveBeamSize } = useLang();

  const committedPresets = useMemo(
    () => resolveDefaultPresets(appPreferences?.userDefaults),
    [appPreferences?.userDefaults]
  );

  const [draft, setDraft] = useState(() => committedPresets);
  const [selectedGelCode, setSelectedGelCode] = useState('');
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosLabel, setNewPosLabel] = useState('');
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
  const hasSavedCustom = useMemo(
    () => !isAtFactoryDefaults(committedPresets),
    [committedPresets]
  );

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

  const appSubTabs = onSelectView
    ? [
        { value: 'preferences', label: t('nav.preferences') },
        { value: 'userDefaults', label: t('settings.userDefaultsTab') },
        { value: 'backups', label: t('nav.backups') },
        { value: 'account', label: t('nav.account') }
      ]
    : null;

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
      return;
    }
    setDraft((prev) => ({
      ...prev,
      stagePositions: [...(prev.stagePositions || []), { code, label }]
    }));
    setNewPosCode('');
    setNewPosLabel('');
  };

  const handleAddBeamSize = () => {
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;
    if (
      (draft.beamLibrary || []).some(
        (b) => b.code.toUpperCase() === finalCode || b.label.toLowerCase() === finalLabel.toLowerCase()
      )
    ) {
      setNewBeamCode('');
      setNewBeamLabel('');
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
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="structured"
        title={t('settings.userDefaultsTitle')}
        subtitle={t('settings.userDefaultsSubtitle')}
        badge={
          hasSavedCustom ? (
            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-[10.5px] font-semibold text-sky-300">
              {t('settings.customPresetBadge')}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-[10.5px] font-semibold text-zinc-400">
              {t('settings.factoryPresetBadge')}
            </span>
          )
        }
        subTabs={appSubTabs}
        activeSubTab="userDefaults"
        onChangeSubTab={onSelectView}
        actions={
          <>
            {activeProject && (
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => extractUserDefaultsFromProject(activeProject, prev))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {t('settings.captureFromShowBtn', { title: activeProject.title })}
                </span>
              </button>
            )}
            <button
              type="button"
              disabled={isDraftAtFactory}
              title={t('settings.resetFactoryTitle')}
              onClick={() => setDraft(resolveDefaultPresets(null))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-default border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('settings.resetFactoryBtn')}</span>
            </button>
          </>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto">
          {/* 1. New Show & Formats */}
          <SettingsSection
            title={t('settings.udNewShowTitle')}
            description={t('settings.udNewShowDesc')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('projects.spotCount')}
                </label>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={String(draft.newShow.spotCount)}
                  onChange={(val) =>
                    setDraft((prev) => ({
                      ...prev,
                      newShow: { ...prev.newShow, spotCount: Number(val) }
                    }))
                  }
                  options={[1, 2, 3, 4, 5, 6].map((n) => ({
                    value: String(n),
                    label: String(n)
                  }))}
                />
              </div>

              <div className="space-y-1.5">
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-800">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.defaultTimeModeLabel')}
                </label>
                <SegmentedControl
                  fullWidth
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
                  fullWidth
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

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('cast.targetDisplayMode')}
                </label>
                <SegmentedControl
                  fullWidth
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
          </SettingsSection>

          {/* 2. Followspot Cue Defaults */}
          <SettingsSection
            title={t('settings.udSpotDefaultsTitle')}
            description={t('settings.udSpotDefaultsDesc')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-zinc-400">
                  {t('followspots.cuePlacementLabel')}:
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

              <div className="flex items-center gap-4 flex-wrap">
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
          </SettingsSection>

          {/* 3. Base Color Frames */}
          <SettingsSection
            title={t('settings.udFramesTitle')}
            description={t('settings.udFramesDesc')}
          >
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
                        <span className="text-xs font-normal text-zinc-400 truncate">
                          {frame.name}
                        </span>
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
                            spotCueDefaults: { ...prev.spotCueDefaults, defaultColor: frame.code },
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

            <div className="flex items-center gap-2">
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
                <span>{t('followspots.saveFilter')}</span>
              </button>
            </div>
          </SettingsSection>

          {/* 4. Base Dictionaries (Stage Positions & Beam Sizes) */}
          <SettingsSection
            title={t('settings.udDictionariesTitle')}
            description={t('settings.udDictionariesDesc')}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Stage Positions */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('settings.positionsTitle')} ({draft.stagePositions.length})
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                  {draft.stagePositions.map((p, idx) => (
                    <div
                      key={`${p.code}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-[11px] text-zinc-100 shrink-0">
                          {p.code}
                        </span>
                        <span className="text-zinc-400 truncate">{p.label}</span>
                      </div>
                      <InlineConfirmDelete
                        disabled={draft.stagePositions.length <= 1}
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() =>
                          setDraft((prev) => ({
                            ...prev,
                            stagePositions: prev.stagePositions.filter((_, i) => i !== idx)
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={8}
                    value={newPosCode}
                    onChange={(e) => setNewPosCode(e.target.value.toUpperCase())}
                    placeholder={t('settings.posCodePlaceholder')}
                    className="w-20 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    value={newPosLabel}
                    onChange={(e) => setNewPosLabel(e.target.value)}
                    placeholder={t('settings.posLabelPlaceholder')}
                    className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPosition}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('settings.addPosBtn')}</span>
                  </button>
                </div>
              </div>

              {/* Beam Sizes */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('settings.beamLibraryTitle')} ({draft.beamLibrary.length})
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                  {draft.beamLibrary.map((b, idx) => (
                    <div
                      key={`${b.code}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-[11px] text-zinc-100 shrink-0">
                          {b.code}
                        </span>
                        <span className="text-zinc-400 truncate">{b.label}</span>
                      </div>
                      <InlineConfirmDelete
                        disabled={draft.beamLibrary.length <= 1}
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() =>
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
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={6}
                    value={newBeamCode}
                    onChange={(e) => setNewBeamCode(e.target.value.toUpperCase())}
                    placeholder={t('followspots.beamCodePlaceholder')}
                    className="w-20 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    value={newBeamLabel}
                    onChange={(e) => setNewBeamLabel(e.target.value)}
                    placeholder={t('followspots.addBeamPlaceholder')}
                    className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBeamSize}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('followspots.addSizeBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </SettingsSection>

          {/* 5. Default Print Setup */}
          <SettingsSection
            title={t('settings.udPrintTitle')}
            description={t('settings.udPrintDesc')}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('print.documentType')}
                </label>
                <SegmentedControl
                  fullWidth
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
                    { value: 'individual', label: 'Indiv.' }
                  ]}
                />
              </div>

              <div className="space-y-1">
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
                  fullWidth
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

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('print.fontSize')}
                </label>
                <SegmentedControl
                  fullWidth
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('print.spotLayout')}
                </label>
                <SegmentedControl
                  fullWidth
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
                  fullWidth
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('print.sectionFlowLabel')}
                </label>
                <SegmentedControl
                  fullWidth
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
                    { value: 'keep_together', label: t('print.flowKeepTogether') },
                    { value: 'continuous', label: t('print.flowContinuous') },
                    { value: 'per_section', label: t('print.flowPerSection') }
                  ]}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('print.coverStyleLabel')}
                </label>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={draft.printOptions.coverLayout || 'poster'}
                  onChange={(val) =>
                    setDraft((prev) => ({
                      ...prev,
                      printOptions: { ...prev.printOptions, coverLayout: val }
                    }))
                  }
                  options={[
                    { value: 'poster', label: t('print.coverLayoutPoster') },
                    { value: 'editorial', label: t('print.coverLayoutEditorial') }
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-800">
              <div className="flex flex-wrap items-center gap-5">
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

              <div className="flex items-center gap-2">
                <label className="text-[11px] font-semibold text-zinc-400">
                  {t('print.printThemeLabel')}
                </label>
                <div className="w-[144px]">
                  <SegmentedControl
                    fullWidth
                    size="sm"
                    value={draft.printOptions.printTheme || 'color'}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        printOptions: { ...prev.printOptions, printTheme: val }
                      }))
                    }
                    options={[
                      { value: 'color', label: t('print.themeColor') },
                      { value: 'mono', label: t('print.themeMono') }
                    ]}
                  />
                </div>
              </div>
            </div>
          </SettingsSection>
        </div>
      </div>

      <SettingsApplyBar
        isDirty={isDirty}
        onApply={handleApply}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
