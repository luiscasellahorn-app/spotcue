import {
  DEFAULT_BEAM_SIZES,
  DEFAULT_STAGE_POSITIONS,
  createDefaultBoomerang
} from '../data/defaults.js';
import { DEFAULT_SPOT_MODIFIERS, normalizeSpotModifiers } from './tracking.js';

export const DEFAULT_PRINT_VISIBLE_COLS = Object.freeze({
  time: true,
  lx: true,
  trigger: true,
  notes: true,
  pos: true,
  int: true,
  size: true,
  color: true,
  fsNote: true
});

export function resolveDefaultPresets(userDefaults = null) {
  const ud = userDefaults && typeof userDefaults === 'object' ? userDefaults : {};

  return {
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
      frames: Array.isArray(ud.colorFrames?.frames)
        ? ud.colorFrames.frames.map((f) => ({ ...f }))
        : createDefaultBoomerang(),
      defaultColor: ud.colorFrames?.defaultColor ?? 'Open',
      frameNumericShortcuts:
        ud.colorFrames?.frameNumericShortcuts !== undefined
          ? Boolean(ud.colorFrames.frameNumericShortcuts)
          : true
    },
    spotBeamSizes: {
      beamSizes: Array.isArray(ud.spotBeamSizes?.beamSizes)
        ? ud.spotBeamSizes.beamSizes.map((b) => ({ ...b }))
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
    stagePositions: Array.isArray(ud.stagePositions)
      ? ud.stagePositions.map((p) => ({ ...p }))
      : DEFAULT_STAGE_POSITIONS.map((p) => ({ ...p })),
    beamLibrary: Array.isArray(ud.beamLibrary)
      ? ud.beamLibrary.map((b) => ({ ...b }))
      : DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    castTargetDisplayMode: ud.castTargetDisplayMode || 'both',
    printOptions: {
      docType: ud.printOptions?.docType === 'individual' ? 'individual' : 'master',
      individualMode: ud.printOptions?.individualMode === 'aligned' ? 'aligned' : 'compact',
      paperSize: ud.printOptions?.paperSize === 'letter' ? 'letter' : 'a4',
      orientation: ud.printOptions?.orientation === 'portrait' ? 'portrait' : 'landscape',
      fontScale: ud.printOptions?.fontScale || 'normal',
      includeCoverPage: Boolean(ud.printOptions?.includeCoverPage),
      includeTechSheet: Boolean(ud.printOptions?.includeTechSheet),
      breakPerSection: Boolean(ud.printOptions?.breakPerSection),
      includeInternalContacts: Boolean(ud.printOptions?.includeInternalContacts),
      visiblePrintCols: {
        ...DEFAULT_PRINT_VISIBLE_COLS,
        ...(ud.printOptions?.visiblePrintCols || {})
      }
    },
    appPreferences: {
      lang: ud.appPreferences?.lang === 'es' ? 'es' : 'en',
      sidebarCollapsed: Boolean(ud.appPreferences?.sidebarCollapsed),
      showTooltips:
        ud.appPreferences?.showTooltips !== undefined
          ? Boolean(ud.appPreferences.showTooltips)
          : true
    }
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
