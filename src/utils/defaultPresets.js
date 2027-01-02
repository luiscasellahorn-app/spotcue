import {
  DEFAULT_BEAM_SIZES,
  DEFAULT_STAGE_POSITIONS,
  createDefaultBoomerang,
  createFollowspotTemplate
} from '../data/defaults.js';
import { DEFAULT_SPOT_MODIFIERS, normalizeSpotModifiers } from './tracking.js';
import {
  DEFAULT_CALLING_OPTIONS,
  normalizeCallingOptions
} from './callingScript.js';
import { generateId } from './storage.js';

export { DEFAULT_CALLING_OPTIONS };

export const DEFAULT_PRINT_VISIBLE_COLS = Object.freeze({
  time: true,
  lx: true,
  trigger: true,
  notes: true,
  pos: true,
  int: true,
  dur: true,
  size: true,
  color: true,
  fsNote: true
});

export const DEFAULT_PRINT_COVER_BLOCKS = Object.freeze({
  logo: true,
  team: true,
  operators: true,
  cast: true,
  notes: false,
  customText: false
});

export const DEFAULT_PRINT_TECH_BLOCKS = Object.freeze({
  fixtures: true,
  boomerang: true,
  houseNotes: true,
  glossary: false,
  customText: false
});

export function renumberPresetFrames(rawFrames = []) {
  const list = Array.isArray(rawFrames) && rawFrames.length > 0 ? rawFrames : createDefaultBoomerang();
  let slotNum = 1;
  return list.map((f) => {
    const isOpen =
      String(f?.brand || '').toLowerCase() === 'open' ||
      String(f?.slot || '').toLowerCase() === 'open' ||
      String(f?.code || '').toLowerCase() === 'open';
    const slot = isOpen ? 'Open' : `F${slotNum++}`;
    return {
      id: f?.id || generateId(),
      slot,
      code: String(f?.code || (isOpen ? 'Open' : slot)),
      brand: String(f?.brand || (isOpen ? 'Open' : 'Custom')),
      name: String(f?.name || f?.code || slot),
      hex: String(f?.hex || '#FFFFFF'),
      ...(f?.hex2 ? { hex2: String(f.hex2) } : {}),
      ...(f?.refImage ? { refImage: String(f.refImage) } : {})
    };
  });
}

export function resolveDefaultPresets(userDefaults = null) {
  const ud = userDefaults && typeof userDefaults === 'object' ? userDefaults : {};

  return {
    newShow: {
      spotCount: Math.max(1, Math.min(12, Number(ud.newShow?.spotCount) || 4)),
      defaultFolder: String(ud.newShow?.defaultFolder || 'Season 2026').trim() || 'Season 2026'
    },
    opticalSwitches: {
      modifiersPlacement:
        ud.opticalSwitches?.modifiersPlacement === 'separate' ? 'separate' : 'color',
      modifiers: Array.isArray(ud.opticalSwitches?.modifiers)
        ? normalizeSpotModifiers(ud.opticalSwitches.modifiers)
        : DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m }))
    },
    spotCueDefaults: {
      defaultIntensity: ud.spotCueDefaults?.defaultIntensity ?? '100',
      defaultSize: ud.spotCueDefaults?.defaultSize ?? 'Half Body',
      defaultColor: ud.spotCueDefaults?.defaultColor ?? 'Open',
      defaultModifiers: String(ud.spotCueDefaults?.defaultModifiers || '')
    },
    colorFrames: {
      frames:
        Array.isArray(ud.colorFrames?.frames) && ud.colorFrames.frames.length > 0
          ? renumberPresetFrames(ud.colorFrames.frames)
          : createDefaultBoomerang(),
      defaultColor: ud.colorFrames?.defaultColor ?? 'Open',
      frameNumericShortcuts:
        ud.colorFrames?.frameNumericShortcuts !== undefined
          ? Boolean(ud.colorFrames.frameNumericShortcuts)
          : true
    },
    spotBeamSizes: {
      beamSizes:
        Array.isArray(ud.spotBeamSizes?.beamSizes) && ud.spotBeamSizes.beamSizes.length > 0
          ? ud.spotBeamSizes.beamSizes.map((b) => ({
              code: String(b?.code || ''),
              label: String(b?.label || b?.code || '')
            }))
          : DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
      defaultSize: ud.spotBeamSizes?.defaultSize ?? 'Half Body',
      beamNumericShortcuts:
        ud.spotBeamSizes?.beamNumericShortcuts !== undefined
          ? Boolean(ud.spotBeamSizes.beamNumericShortcuts)
          : true
    },
    showFormats: {
      defaultTimeMode: ud.showFormats?.defaultTimeMode === 'rel' ? 'rel' : 'tc',
      intensityFormat: ud.showFormats?.intensityFormat === 'percent' ? 'percent' : 'off_full'
    },
    stagePositions:
      Array.isArray(ud.stagePositions) && ud.stagePositions.length > 0
        ? ud.stagePositions.map((p) => ({
            code: String(p?.code || ''),
            label: String(p?.label || p?.code || '')
          }))
        : DEFAULT_STAGE_POSITIONS.map((p) => ({ ...p })),
    beamLibrary:
      Array.isArray(ud.beamLibrary) && ud.beamLibrary.length > 0
        ? ud.beamLibrary.map((b) => ({
            code: String(b?.code || ''),
            label: String(b?.label || b?.code || '')
          }))
        : DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    castTargetDisplayMode: ud.castTargetDisplayMode || 'both',
    printOptions: {
      docType: ['master', 'individual', 'calling'].includes(ud.printOptions?.docType)
        ? ud.printOptions.docType
        : 'master',
      individualMode: ud.printOptions?.individualMode === 'aligned' ? 'aligned' : 'compact',
      masterLayoutMode: ud.printOptions?.masterLayoutMode === 'split' ? 'split' : 'autofit',
      splitStrategy: ['balanced', 'zone', 'manual'].includes(ud.printOptions?.splitStrategy)
        ? ud.printOptions.splitStrategy
        : 'balanced',
      paperSize: ['a4', 'letter', 'legal', 'oficio', 'a3'].includes(ud.printOptions?.paperSize)
        ? ud.printOptions.paperSize
        : 'a4',
      orientation: ud.printOptions?.orientation === 'portrait' ? 'portrait' : 'landscape',
      marginPreset: ['narrow', 'normal', 'wide'].includes(ud.printOptions?.marginPreset)
        ? ud.printOptions.marginPreset
        : 'normal',
      bindingEdge: ['none', 'left', 'top'].includes(ud.printOptions?.bindingEdge)
        ? ud.printOptions.bindingEdge
        : 'none',
      fontScale: ud.printOptions?.fontScale || 'normal',
      colorFormat: ['frame', 'frame_code', 'swatch_frame_code'].includes(
        ud.printOptions?.colorFormat
      )
        ? ud.printOptions.colorFormat
        : 'swatch_frame_code',
      coverLayout:
        ud.printOptions?.coverLayout === 'dossier' || ud.printOptions?.coverLayout === 'header'
          ? ud.printOptions.coverLayout
          : ud.printOptions?.coverLayout === 'editorial'
            ? 'dossier'
            : 'visual',
      castPlacement: ['auto', 'cover', 'separate'].includes(ud.printOptions?.castPlacement)
        ? ud.printOptions.castPlacement
        : 'auto',
      boomerangMode: ud.printOptions?.boomerangMode === 'individual' ? 'individual' : 'grouped',
      techPages: ['auto', '1', '2'].includes(ud.printOptions?.techPages)
        ? ud.printOptions.techPages
        : 'auto',
      techLayoutMode: ['optimal', 'linear', 'custom'].includes(ud.printOptions?.techLayoutMode)
        ? ud.printOptions.techLayoutMode
        : 'optimal',
      coverBlocks: {
        ...DEFAULT_PRINT_COVER_BLOCKS,
        ...(ud.printOptions?.coverBlocks || {})
      },
      techBlocks: {
        ...DEFAULT_PRINT_TECH_BLOCKS,
        ...(ud.printOptions?.techBlocks || {})
      },
      sectionFlow: ['keep_together', 'continuous', 'per_section'].includes(
        ud.printOptions?.sectionFlow
      )
        ? ud.printOptions.sectionFlow
        : ud.printOptions?.breakPerSection === true
          ? 'per_section'
          : 'keep_together',
      includeCoverPage:
        ud.printOptions?.includeCoverPage !== undefined
          ? Boolean(ud.printOptions.includeCoverPage)
          : true,
      includeTechSheet:
        ud.printOptions?.includeTechSheet !== undefined
          ? Boolean(ud.printOptions.includeTechSheet)
          : true,
      breakPerSection:
        ud.printOptions?.sectionFlow === 'per_section' ||
        (!ud.printOptions?.sectionFlow && Boolean(ud.printOptions?.breakPerSection)),
      includeInternalContacts: Boolean(ud.printOptions?.includeInternalContacts),
      visiblePrintCols: {
        ...DEFAULT_PRINT_VISIBLE_COLS,
        ...(ud.printOptions?.visiblePrintCols || {})
      },
      callingOptions: normalizeCallingOptions(ud.printOptions?.callingOptions)
    },
    appPreferences: {
      lang: ud.appPreferences?.lang === 'es' ? 'es' : 'en',
      sidebarCollapsed: Boolean(ud.appPreferences?.sidebarCollapsed),
      showTooltips:
        ud.appPreferences?.showTooltips !== undefined
          ? Boolean(ud.appPreferences.showTooltips)
          : true,
      warnTrackingCollisions:
        ud.appPreferences?.warnTrackingCollisions !== undefined
          ? Boolean(ud.appPreferences.warnTrackingCollisions)
          : true
    }
  };
}

export function serializePresetsForComparison(presets) {
  const p = resolveDefaultPresets(presets);
  return JSON.stringify({
    newShow: p.newShow,
    opticalSwitches: p.opticalSwitches,
    spotCueDefaults: p.spotCueDefaults,
    colorFrames: {
      ...p.colorFrames,
      frames: p.colorFrames.frames.map(({ id: _omit, ...rest }) => rest)
    },
    spotBeamSizes: p.spotBeamSizes,
    showFormats: p.showFormats,
    stagePositions: p.stagePositions,
    beamLibrary: p.beamLibrary,
    castTargetDisplayMode: p.castTargetDisplayMode,
    printOptions: p.printOptions
  });
}

export function arePresetsEqual(a, b) {
  return serializePresetsForComparison(a) === serializePresetsForComparison(b);
}

export function isAtFactoryDefaults(presets) {
  return arePresetsEqual(presets, resolveDefaultPresets(null));
}

export function stripPresetIdsForStorage(presets) {
  const p = resolveDefaultPresets(presets);
  return {
    newShow: p.newShow,
    opticalSwitches: p.opticalSwitches,
    spotCueDefaults: p.spotCueDefaults,
    colorFrames: {
      ...p.colorFrames,
      frames: p.colorFrames.frames.map(({ id: _omit, ...rest }) => rest)
    },
    spotBeamSizes: p.spotBeamSizes,
    showFormats: p.showFormats,
    stagePositions: p.stagePositions,
    beamLibrary: p.beamLibrary,
    castTargetDisplayMode: p.castTargetDisplayMode,
    printOptions: p.printOptions
  };
}

export function extractUserDefaultsFromProject(project, basePresets = resolveDefaultPresets(null)) {
  const base = resolveDefaultPresets(basePresets);
  if (!project || typeof project !== 'object') return base;
  const firstSpot = Array.isArray(project.spots) && project.spots[0] ? project.spots[0] : null;

  const stagePositions =
    Array.isArray(project.stagePositions) && project.stagePositions.length > 0
      ? project.stagePositions.map((p) =>
          typeof p === 'object'
            ? { code: String(p.code || ''), label: String(p.label || p.code || '') }
            : { code: String(p), label: String(p) }
        )
      : base.stagePositions;

  const beamLibrary =
    Array.isArray(project.beamSizes) && project.beamSizes.length > 0
      ? project.beamSizes.map((b) =>
          typeof b === 'object'
            ? { code: String(b.code || ''), label: String(b.label || b.code || '') }
            : { code: String(b).slice(0, 5).toUpperCase(), label: String(b) }
        )
      : base.beamLibrary;

  return resolveDefaultPresets({
    ...base,
    newShow: {
      spotCount: Math.max(1, Math.min(12, (project.spots || []).length || base.newShow.spotCount)),
      defaultFolder: String(project.folder || base.newShow.defaultFolder).trim() || 'Season 2026'
    },
    showFormats: {
      defaultTimeMode: project.defaultTimeMode === 'rel' ? 'rel' : 'tc',
      intensityFormat: project.intensityFormat === 'percent' ? 'percent' : 'off_full'
    },
    castTargetDisplayMode: project.targetDisplayMode || base.castTargetDisplayMode,
    stagePositions,
    beamLibrary,
    opticalSwitches: firstSpot
      ? {
          modifiersPlacement: firstSpot.modifiersPlacement === 'separate' ? 'separate' : 'color',
          modifiers: normalizeSpotModifiers(firstSpot.modifiers)
        }
      : base.opticalSwitches,
    spotCueDefaults: firstSpot
      ? {
          defaultIntensity: firstSpot.defaultIntensity ?? '100',
          defaultSize: firstSpot.defaultSize ?? 'Half Body',
          defaultColor: firstSpot.defaultColor ?? 'Open',
          defaultModifiers: String(firstSpot.defaultModifiers || '')
        }
      : base.spotCueDefaults,
    colorFrames: firstSpot
      ? {
          frames:
            Array.isArray(firstSpot.frames) && firstSpot.frames.length > 0
              ? renumberPresetFrames(firstSpot.frames)
              : base.colorFrames.frames,
          defaultColor: firstSpot.defaultColor ?? base.colorFrames.defaultColor,
          frameNumericShortcuts: project.frameNumericShortcuts !== false
        }
      : base.colorFrames,
    spotBeamSizes: firstSpot
      ? {
          beamSizes:
            Array.isArray(firstSpot.beamSizes) && firstSpot.beamSizes.length > 0
              ? firstSpot.beamSizes.map((b) =>
                  typeof b === 'object'
                    ? { code: String(b.code || ''), label: String(b.label || b.code || '') }
                    : { code: String(b).slice(0, 5).toUpperCase(), label: String(b) }
                )
              : beamLibrary,
          defaultSize: firstSpot.defaultSize ?? base.spotBeamSizes.defaultSize,
          beamNumericShortcuts: project.beamNumericShortcuts !== false
        }
      : base.spotBeamSizes
  });
}

export function buildFollowspotFromPresets(index, operatorId = '', userDefaults = null) {
  const presets = resolveDefaultPresets(userDefaults);
  const base = createFollowspotTemplate(index, operatorId);
  return {
    ...base,
    modifiers: presets.opticalSwitches.modifiers.map((m) => ({ ...m })),
    modifiersPlacement: presets.opticalSwitches.modifiersPlacement,
    defaultModifiers: presets.spotCueDefaults.defaultModifiers,
    defaultIntensity: presets.spotCueDefaults.defaultIntensity,
    defaultSize: presets.spotCueDefaults.defaultSize,
    defaultColor: presets.spotCueDefaults.defaultColor,
    beamSizes: presets.spotBeamSizes.beamSizes.map((b) => ({ ...b })),
    frames: renumberPresetFrames(presets.colorFrames.frames)
  };
}

export function areSwitchesAtDefaults(
  spot,
  preset = resolveDefaultPresets().opticalSwitches
) {
  const placement = (spot?.modifiersPlacement || 'color') === 'separate' ? 'separate' : 'color';
  if (placement !== preset.modifiersPlacement) return false;

  const sig = (list) =>
    normalizeSpotModifiers(list)
      .map(
        (m) =>
          `${String(m.id || '').toLowerCase()}|${String(m.code || '').toUpperCase()}|${
            m.enabled ? 1 : 0
          }|${m.mode === 'fixed_on' ? 'fixed_on' : 'cue'}`
      )
      .join(';');

  return sig(spot?.modifiers) === sig(preset.modifiers);
}

export function areSpotCueDefaultsAtDefaults(
  spot,
  preset = resolveDefaultPresets().spotCueDefaults
) {
  return (
    String(spot?.defaultIntensity ?? '100') === String(preset.defaultIntensity) &&
    String(spot?.defaultSize ?? 'Half Body').trim().toLowerCase() ===
      String(preset.defaultSize).trim().toLowerCase() &&
    String(spot?.defaultColor ?? 'Open').trim().toLowerCase() ===
      String(preset.defaultColor).trim().toLowerCase() &&
    String(spot?.defaultModifiers || '').trim() === String(preset.defaultModifiers || '').trim()
  );
}

export function areColorFramesAtDefaults(
  frames = [],
  defaultColor = 'Open',
  frameShortcuts = true,
  preset = resolveDefaultPresets().colorFrames
) {
  if (Boolean(frameShortcuts) !== Boolean(preset.frameNumericShortcuts)) return false;
  if (
    String(defaultColor ?? 'Open').trim().toLowerCase() !==
    String(preset.defaultColor).trim().toLowerCase()
  ) {
    return false;
  }
  const sig = (list) =>
    (Array.isArray(list) ? list : [])
      .map(
        (f) =>
          `${String(f?.slot || '').trim().toLowerCase()}|${String(f?.code || '')
            .trim()
            .toLowerCase()}|${String(f?.brand || '').trim().toLowerCase()}|${String(
            f?.hex || ''
          )
            .trim()
            .toLowerCase()}`
      )
      .join(';');
  return sig(frames) === sig(preset.frames);
}

export function areCodeLabelListsEqual(listA = [], listB = []) {
  const arrA = Array.isArray(listA) ? listA : [];
  const arrB = Array.isArray(listB) ? listB : [];
  if (arrA.length !== arrB.length) return false;
  for (let i = 0; i < arrA.length; i += 1) {
    const a = arrA[i];
    const b = arrB[i];
    const aCode = (typeof a === 'object' ? a?.code : a) || '';
    const aLabel = (typeof a === 'object' ? a?.label : a) || '';
    const bCode = (typeof b === 'object' ? b?.code : b) || '';
    const bLabel = (typeof b === 'object' ? b?.label : b) || '';
    if (
      String(aCode).trim().toLowerCase() !== String(bCode).trim().toLowerCase() ||
      String(aLabel).trim().toLowerCase() !== String(bLabel).trim().toLowerCase()
    ) {
      return false;
    }
  }
  return true;
}
