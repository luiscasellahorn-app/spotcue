import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, RotateCcw, Plus, Star, Check, X, GripVertical } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { formatIntensityValue } from '../../utils/intensity.js';
import { isFrostItem } from '../../utils/tracking.js';
import { generateId } from '../../utils/storage.js';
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
import GelCatalogGrid3Col from '../followspots/GelCatalogGrid3Col.jsx';
import CustomFilterModal from '../followspots/CustomFilterModal.jsx';
import { MicroLayoutIcon, MicroFlowIcon } from '../print/PrintOptionSchematics.jsx';

const INTENSITY_CARDS = [
  {
    value: 'off_full',
    title: 'OFF / FULL',
    steps: [
      { label: 'FULL', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold' },
      { label: '75%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-200' },
      { label: '50%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-300' },
      { label: '25%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-400' },
      { label: 'OFF', cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold' }
    ]
  },
  {
    value: 'percent',
    title: '0% / 100%',
    steps: [
      { label: '100%', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold' },
      { label: '75%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-200' },
      { label: '50%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-300' },
      { label: '25%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-400' },
      { label: '0%', cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold' }
    ]
  }
];

function computeReorderInsertIndex(fromIdx, toIdx, pos = 'before') {
  const rawIdx = pos === 'after' ? toIdx + 1 : toIdx;
  return fromIdx < rawIdx ? rawIdx - 1 : rawIdx;
}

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

  // 2-column Base Color Frames builder state (same UX as SpotsBoomerangTab)
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customGels, setCustomGels] = useState(() =>
    (committedPresets.colorFrames.frames || [])
      .filter((f) => String(f.brand || '').toLowerCase() === 'custom')
      .map((f) => ({
        code: f.code,
        brand: 'Custom',
        name: f.name,
        hex: f.hex,
        ...(f.hex2 ? { hex2: f.hex2 } : {}),
        ...(f.refImage ? { refImage: f.refImage } : {})
      }))
  );
  const [dropZoneActive, setDropZoneActive] = useState(false);
  const [dragFrameIdx, setDragFrameIdx] = useState(null);
  const [frameDragOver, setFrameDragOver] = useState(null);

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

  const targetPreviewDisplay = useMemo(() => {
    if (draft.castTargetDisplayMode === 'character') return 'Host';
    if (draft.castTargetDisplayMode === 'actor') return 'Arthur Pendelton';
    return 'Host (Arthur Pendelton)';
  }, [draft.castTargetDisplayMode]);

  // --- Base Color Frames Handlers (matching SpotsBoomerangTab) ---
  const handleAddGelToPreset = (gel, insertAtIdx = null) => {
    if (!gel?.code) return;
    setDraft((prev) => {
      const frames = [...(prev.colorFrames.frames || [])];
      const newFrame = {
        id: generateId(),
        slot: 'F1',
        code: gel.code,
        brand: gel.brand || 'Custom',
        name: gel.name || gel.code,
        hex: gel.hex || '#FFFFFF',
        ...(gel.hex2 ? { hex2: gel.hex2 } : {}),
        ...(gel.refImage ? { refImage: gel.refImage } : {})
      };
      if (typeof insertAtIdx === 'number') {
        const clamped = Math.max(0, Math.min(frames.length, insertAtIdx));
        frames.splice(clamped, 0, newFrame);
      } else {
        frames.push(newFrame);
      }
      const nextFrames = renumberPresetFrames(frames);
      const nextDefaultColor =
        nextFrames.length === 1 ? nextFrames[0].code : prev.spotCueDefaults.defaultColor;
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

  const handleSaveCustomFilter = (gelData) => {
    if (!gelData?.code) return;
    setCustomGels((prev) => {
      const exists = prev.some(
        (g) => String(g.code).trim().toLowerCase() === String(gelData.code).trim().toLowerCase()
      );
      if (exists) return prev;
      return [gelData, ...prev];
    });
    handleAddGelToPreset(gelData);
    setCustomModalOpen(false);
  };

  const handleReorderFrame = (fromIdx, toIdx, pos = 'before') => {
    if (fromIdx === null || fromIdx === toIdx) return;
    setDraft((prev) => {
      const list = [...(prev.colorFrames.frames || [])];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) return prev;
      const insertIdx = computeReorderInsertIndex(fromIdx, toIdx, pos);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      const nextFrames = renumberPresetFrames(list);
      return {
        ...prev,
        colorFrames: {
          ...prev.colorFrames,
          frames: nextFrames
        }
      };
    });
  };

  const handleDeleteFrame = (idx) => {
    setDraft((prev) => {
      const list = [...(prev.colorFrames.frames || [])];
      if (list.length <= 1) return prev;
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

  // --- Base Dictionaries Handlers ---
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
  const framesList = draft.colorFrames.frames || [];
  const frameShortcuts = Boolean(draft.colorFrames.frameNumericShortcuts);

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
        {/* 1. NEW SHOW & FORMATS (with visual previews matching ShowGeneralTab) */}
        <div className="space-y-4">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udNewShowTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udNewShowDesc')}</p>
          </div>

          {/* Top compact row: Initial Followspots + Default Folder */}
          <div className="flex flex-wrap items-end gap-5">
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

            <div className="space-y-1.5 w-64 max-w-full">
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

          {/* 3 Visual Preview Cards (items-start prevents vertical stretching gaps) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-start">
            {/* (a) Default Time Mode */}
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3.5 space-y-3">
              <div className="space-y-2">
                <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-300">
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

              <div className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-zinc-100 tabular-nums">
                    01:30
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                      draft.showFormats.defaultTimeMode === 'tc'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                    }`}
                  >
                    {draft.showFormats.defaultTimeMode.toUpperCase()}
                  </span>
                </div>
                <p className="text-[10.5px] text-zinc-500 leading-snug">
                  {draft.showFormats.defaultTimeMode === 'tc'
                    ? t('settings.timeModeTcDesc')
                    : t('settings.timeModeRelDesc')}
                </p>
              </div>
            </div>

            {/* (b) Intensity Format (2 compact vertical scale preview cards) */}
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3.5 space-y-2.5">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-300">
                {t('settings.intensityFormatLabel')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {INTENSITY_CARDS.map((card) => {
                  const active = draft.showFormats.intensityFormat === card.value;
                  return (
                    <button
                      key={card.value}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          showFormats: { ...prev.showFormats, intensityFormat: card.value }
                        }))
                      }
                      className={`rounded-lg border p-2 transition-all space-y-2 ${
                        active
                          ? 'border-[#0A84FF] bg-[#0A84FF]/[0.08] ring-1 ring-[#0A84FF]/40'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-zinc-200 whitespace-nowrap">
                          {card.title}
                        </span>
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            active
                              ? 'border-[#0A84FF] bg-[#0A84FF] text-white'
                              : 'border-zinc-600 bg-zinc-900'
                          }`}
                        >
                          {active && <Check className="w-2 h-2 stroke-[3]" />}
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1">
                        {card.steps.map((step) => (
                          <span
                            key={step.label}
                            className={`w-full max-w-[74px] text-center py-0.5 rounded border font-mono text-[10.5px] leading-tight tabular-nums ${step.cls}`}
                          >
                            {step.label}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* (c) Target Display Mode + Live Cue Sheet Preview */}
            <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3.5 space-y-3">
              <div className="space-y-2">
                <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-300">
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

              <div className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {t('settings.targetPreviewLabel')}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono truncate">
                    Cast A · {t('settings.targetPreviewSampleNote')}
                  </span>
                </div>
                <div
                  data-testid="ud-target-preview"
                  className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-100 truncate"
                >
                  {targetPreviewDisplay}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Followspot Cue Defaults */}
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
              checked={frameShortcuts}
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

        {/* 3. BASE COLOR FRAMES — 2-column builder matching SpotsBoomerangTab */}
        <div className="pt-5 space-y-3">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udFramesTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udFramesDesc')}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Column: Gel Catalog */}
            <div className="lg:col-span-7">
              <GelCatalogGrid3Col
                compact
                loadedFrames={framesList}
                customGels={customGels}
                onOpenCustomModal={() => setCustomModalOpen(true)}
                onAddGel={handleAddGelToPreset}
              />
            </div>

            {/* Right Column: Base Palette (aligned top-for-top with Left Column) */}
            <div
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('application/x-spotcue-gel')) {
                  e.preventDefault();
                  setDropZoneActive(true);
                }
              }}
              onDragLeave={() => setDropZoneActive(false)}
              onDrop={(e) => {
                setDropZoneActive(false);
                const raw = e.dataTransfer.getData('application/x-spotcue-gel');
                if (raw) {
                  e.preventDefault();
                  try {
                    const gel = JSON.parse(raw);
                    if (gel?.code) handleAddGelToPreset(gel);
                  } catch {
                    // Ignore malformed drag payload
                  }
                }
              }}
              className={`lg:col-span-5 lg:border-l lg:border-zinc-800 lg:pl-4 space-y-2 rounded-lg transition-colors ${
                dropZoneActive ? 'ring-2 ring-[#0A84FF]/60 bg-[#0A84FF]/5 p-1 -m-1' : ''
              }`}
            >
              <div className="h-5 flex items-center justify-between gap-2">
                <span
                  data-testid="ud-base-palette-title"
                  className="text-[11px] font-bold uppercase tracking-wider text-zinc-400"
                >
                  {t('settings.udBasePaletteColumn', { count: framesList.length })}
                </span>
              </div>

              <div className="h-[30px] flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                <span className="truncate">{t('followspots.dragOrClickHint')}</span>
                <span className="text-[10px] font-semibold text-amber-400/90 shrink-0">
                  {t('followspots.defaultStarHint')}
                </span>
              </div>

              <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-[300px] overflow-y-auto">
                {framesList.map((frame, idx) => {
                  const isOpenSlot =
                    String(frame.brand || '').toLowerCase() === 'open' ||
                    String(frame.slot || '').toLowerCase() === 'open';
                  const isDefault =
                    String(draft.spotCueDefaults.defaultColor ?? '').trim().toLowerCase() ===
                    String(frame.code || '').trim().toLowerCase();
                  const showCode =
                    frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();
                  const numKey = isOpenSlot ? '0' : frame.slot.replace(/^F/i, '');
                  const canDeleteFrame = framesList.length > 1;
                  const frameDropPos = frameDragOver?.idx === idx ? frameDragOver.pos : null;

                  return (
                    <div
                      key={frame.id || `${frame.slot}-${frame.code}-${idx}`}
                      draggable
                      onDragStart={(e) => {
                        setDragFrameIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragOver={(e) => {
                        const isGelDrag = e.dataTransfer.types.includes('application/x-spotcue-gel');
                        if (dragFrameIdx === null && !isGelDrag) return;
                        if (dragFrameIdx === idx) return;
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                        setFrameDragOver({ idx, pos });
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) {
                          setFrameDragOver((prev) => (prev?.idx === idx ? null : prev));
                        }
                      }}
                      onDrop={(e) => {
                        const dropPos = frameDragOver?.idx === idx ? frameDragOver.pos : 'before';
                        const rawGel = e.dataTransfer.getData('application/x-spotcue-gel');
                        if (rawGel) {
                          e.preventDefault();
                          e.stopPropagation();
                          setDropZoneActive(false);
                          setFrameDragOver(null);
                          try {
                            const gel = JSON.parse(rawGel);
                            if (gel?.code) {
                              handleAddGelToPreset(gel, dropPos === 'after' ? idx + 1 : idx);
                            }
                          } catch {
                            // Ignore malformed drag payload
                          }
                          return;
                        }
                        if (dragFrameIdx !== null) {
                          e.preventDefault();
                          handleReorderFrame(dragFrameIdx, idx, dropPos);
                          setDragFrameIdx(null);
                        }
                        setFrameDragOver(null);
                      }}
                      onDragEnd={() => {
                        setDragFrameIdx(null);
                        setFrameDragOver(null);
                      }}
                      className={`relative flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                        dragFrameIdx === idx ? 'opacity-50' : ''
                      }`}
                    >
                      {frameDropPos === 'before' && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                        />
                      )}
                      {frameDropPos === 'after' && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                        />
                      )}
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                        {frameShortcuts && (
                          <span className="w-4 h-4 rounded bg-zinc-900 border border-zinc-700/80 font-mono text-[10px] font-bold text-zinc-400 flex items-center justify-center shrink-0">
                            {numKey}
                          </span>
                        )}
                        <FrameSwatch
                          hex={frame.hex}
                          hex2={frame.hex2 || ''}
                          refImage={frame.refImage || ''}
                          diffused={isFrostItem(frame)}
                          sizeClass="w-3.5 h-3.5"
                        />
                        <span className="ml-0.5 inline-flex items-center gap-1.5 min-w-0">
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
                        <div className="min-w-[24px] flex items-center justify-end">
                          <InlineConfirmDelete
                            disabled={!canDeleteFrame}
                            confirmLabel={t('cueSheet.confirm')}
                            onConfirm={() => handleDeleteFrame(idx)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 4. BASE DICTIONARIES — Straight tabular vertical lists (NO flex-wrap, NO internal scroll) */}
        <div className="pt-5 space-y-3.5">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.udDictionariesTitle')}
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">{t('settings.udDictionariesDesc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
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

              <div
                data-testid="ud-pos-list"
                className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden"
              >
                {draft.stagePositions.map((p, idx) => (
                  <div
                    key={`${p.code}-${idx}`}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-zinc-900/50 transition-colors"
                  >
                    <span className="w-16 shrink-0 text-center font-mono font-bold text-[11px] text-zinc-100 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                      {p.code}
                    </span>
                    <span className="flex-1 min-w-0 truncate text-xs text-zinc-300">
                      {p.label}
                    </span>
                    <div className="shrink-0 flex items-center justify-end">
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
                  </div>
                ))}
              </div>

              {addingPos ? (
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-950">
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
                    className="w-16 shrink-0 h-[28px] bg-zinc-900 border border-zinc-700 rounded px-1.5 font-mono text-[11px] font-bold uppercase text-center text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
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
                    className="flex-1 min-w-0 h-[28px] bg-zinc-900 border border-zinc-700 rounded px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPosition}
                    aria-label={t('cueSheet.confirm')}
                    className="h-[28px] px-2 rounded bg-[#0A84FF] hover:bg-[#409CFF] text-white shrink-0"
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
                    className="h-[28px] px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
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

              <div
                data-testid="ud-beam-list"
                className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden"
              >
                {draft.beamLibrary.map((b, idx) => (
                  <div
                    key={`${b.code}-${idx}`}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-zinc-900/50 transition-colors"
                  >
                    <span className="w-16 shrink-0 text-center font-mono font-bold text-[11px] text-zinc-100 py-0.5 rounded bg-zinc-900 border border-zinc-800">
                      {b.code}
                    </span>
                    <span className="flex-1 min-w-0 truncate text-xs text-zinc-300">
                      {b.label}
                    </span>
                    <div className="shrink-0 flex items-center justify-end">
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
                  </div>
                ))}
              </div>

              {addingBeam ? (
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-950">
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
                    className="w-16 shrink-0 h-[28px] bg-zinc-900 border border-zinc-700 rounded px-1.5 font-mono text-[11px] font-bold uppercase text-center text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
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
                    className="flex-1 min-w-0 h-[28px] bg-zinc-900 border border-zinc-700 rounded px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBeamSize}
                    aria-label={t('cueSheet.confirm')}
                    className="h-[28px] px-2 rounded bg-[#0A84FF] hover:bg-[#409CFF] text-white shrink-0"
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
                    className="h-[28px] px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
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

        {/* 5. DEFAULT PRINT SETUP (with SVG schematics matching PrintLeftRail) */}
        <div className="pt-5 space-y-4">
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
          </div>

          {/* 3 Visual Stacked Schematic Pickers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-start">
            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.spotLayout')}
              </label>
              <SegmentedControl
                fullWidth
                size="stacked"
                value={draft.printOptions.masterLayoutMode || 'autofit'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, masterLayoutMode: val }
                  }))
                }
                options={[
                  {
                    value: 'autofit',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <MicroLayoutIcon mode="autofit" />
                        <span className="text-[10.5px] font-semibold truncate max-w-full">
                          {t('print.layoutAutoFit')}
                        </span>
                      </span>
                    )
                  },
                  {
                    value: 'split',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <MicroLayoutIcon mode="split" />
                        <span className="text-[10.5px] font-semibold truncate max-w-full">
                          {t('print.layoutSplit')}
                        </span>
                      </span>
                    )
                  }
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.sectionFlowLabel')}
              </label>
              <SegmentedControl
                fullWidth
                size="stacked"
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
                  {
                    value: 'continuous',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <MicroFlowIcon mode="continuous" />
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.flowContinuous')}
                        </span>
                      </span>
                    )
                  },
                  {
                    value: 'keep_together',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <MicroFlowIcon mode="keep_together" />
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.flowKeepTogether')}
                        </span>
                      </span>
                    )
                  },
                  {
                    value: 'per_section',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <MicroFlowIcon mode="per_section" />
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.flowPerSection')}
                        </span>
                      </span>
                    )
                  }
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.colorFormat')}
              </label>
              <SegmentedControl
                fullWidth
                size="stacked"
                value={draft.printOptions.colorFormat || 'swatch_frame_code'}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    printOptions: { ...prev.printOptions, colorFormat: val }
                  }))
                }
                options={[
                  {
                    value: 'frame',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <span className="inline-flex items-center px-1.5 py-[3px] rounded bg-black/25 font-mono text-[9.5px] leading-none text-zinc-100">
                          F1
                        </span>
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.colorFrameOnly')}
                        </span>
                      </span>
                    )
                  },
                  {
                    value: 'frame_code',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <span className="inline-flex items-center px-1.5 py-[3px] rounded bg-black/25 font-mono text-[9.5px] leading-none text-zinc-100">
                          F1 · L201
                        </span>
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.colorFrameCode')}
                        </span>
                      </span>
                    )
                  },
                  {
                    value: 'swatch_frame_code',
                    label: (
                      <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                        <span className="inline-flex items-center gap-1 px-1.5 py-[3px] rounded bg-black/25 font-mono text-[9.5px] leading-none text-zinc-100">
                          <span
                            className="inline-block w-2 h-2 rounded-full border border-white/60 shrink-0"
                            style={{ backgroundColor: '#5B9BD5' }}
                          />
                          <span>F1 · L201</span>
                        </span>
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {t('print.colorSwatchFull')}
                        </span>
                      </span>
                    )
                  }
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-semibold text-zinc-400 whitespace-nowrap">
                {t('print.coverStyleLabel')}
              </span>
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

      <CustomFilterModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onSave={handleSaveCustomFilter}
      />
    </section>
  );
}
