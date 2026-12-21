import { formatIntensityValue, parseIntensityNumeric } from './intensity.js';
import {
  findFrameForCode,
  formatFrameLabel,
  hasActiveFrost,
  parseModifiersString
} from './tracking.js';

export const PAPER_SIZES = Object.freeze([
  {
    id: 'a4',
    label: 'A4',
    dimLabel: '210 × 297 mm',
    portrait: { widthPx: 794, heightPx: 1123, cssSize: 'A4 portrait', baseUnits: 34, maxSpots: 2 },
    landscape: { widthPx: 1123, heightPx: 794, cssSize: 'A4 landscape', baseUnits: 22, maxSpots: 4 }
  },
  {
    id: 'letter',
    label: 'Letter',
    dimLabel: '8.5 × 11 in',
    portrait: { widthPx: 816, heightPx: 1056, cssSize: 'letter portrait', baseUnits: 32, maxSpots: 2 },
    landscape: { widthPx: 1056, heightPx: 816, cssSize: 'letter landscape', baseUnits: 21, maxSpots: 4 }
  },
  {
    id: 'legal',
    label: 'Legal',
    dimLabel: '8.5 × 14 in',
    portrait: { widthPx: 816, heightPx: 1344, cssSize: 'legal portrait', baseUnits: 42, maxSpots: 2 },
    landscape: { widthPx: 1344, heightPx: 816, cssSize: 'legal landscape', baseUnits: 21, maxSpots: 5 }
  },
  {
    id: 'oficio',
    label: 'Oficio',
    dimLabel: '216 × 330 mm',
    portrait: { widthPx: 816, heightPx: 1247, cssSize: '216mm 330mm', baseUnits: 39, maxSpots: 2 },
    landscape: { widthPx: 1247, heightPx: 816, cssSize: '330mm 216mm', baseUnits: 21, maxSpots: 5 }
  },
  {
    id: 'a3',
    label: 'A3',
    dimLabel: '297 × 420 mm',
    portrait: { widthPx: 1123, heightPx: 1587, cssSize: 'A3 portrait', baseUnits: 48, maxSpots: 4 },
    landscape: { widthPx: 1587, heightPx: 1123, cssSize: 'A3 landscape', baseUnits: 32, maxSpots: 6 }
  }
]);

export const PAPER_SPECS = Object.freeze(
  Object.fromEntries(PAPER_SIZES.map((spec) => [spec.id, spec]))
);

export const VALID_PAPER_IDS = Object.freeze(PAPER_SIZES.map((p) => p.id));

export function getPaperDimensions(paperSize = 'a4', orientation = 'landscape') {
  const spec = PAPER_SPECS[paperSize] || PAPER_SPECS.a4;
  const orientKey = orientation === 'portrait' ? 'portrait' : 'landscape';
  const dims = spec[orientKey];
  return {
    spec,
    widthPx: dims.widthPx,
    heightPx: dims.heightPx,
    cssSize: dims.cssSize,
    baseUnits: dims.baseUnits,
    maxSpotsPerSheet: dims.maxSpots
  };
}

export const COLOR_FORMAT_MODES = Object.freeze([
  'frame',
  'frame_code',
  'swatch_frame_code'
]);

/**
 * Formats followspot color + optical modifiers for Print & CSV according to colorFormat.
 */
export function formatPrintColor(
  spot,
  colorCode = '',
  modifiersStr = '',
  colorFormat = 'swatch_frame_code'
) {
  const cleanCode = String(colorCode || '').trim();
  const mods = parseModifiersString(modifiersStr);
  const modSuffix = mods.length > 0 ? mods.map((m) => `+${m}`).join(' ') : '';
  const frame = cleanCode ? findFrameForCode(spot, cleanCode) : null;

  let text = '';
  if (colorFormat === 'frame') {
    const base = frame ? frame.slot : cleanCode;
    text = [base, modSuffix].filter(Boolean).join(' ');
  } else {
    text = formatFrameLabel(spot, cleanCode, modifiersStr);
  }

  const showSwatch =
    colorFormat === 'swatch_frame_code' && Boolean(cleanCode || frame);
  const isOpen =
    !frame &&
    (cleanCode.toLowerCase() === 'open' || cleanCode === '');
  const hex = frame?.hex || (isOpen ? '#FFFFFF' : '#E4E4E7');
  const hex2 = frame?.hex2 || '';
  const refImage = frame?.refImage || '';
  const diffused = hasActiveFrost(spot, frame || cleanCode, modifiersStr);

  return {
    text,
    showSwatch,
    hex,
    hex2,
    refImage,
    diffused
  };
}

/**
 * Partitions selected Master spots into 1 group (Auto-Fit) or paired spread slices (Split).
 */
export function buildMasterSpotGroups(
  spots = [],
  paperSize = 'a4',
  orientation = 'landscape',
  masterLayoutMode = 'autofit'
) {
  const list = Array.isArray(spots) ? spots : [];
  if (list.length === 0) return [[]];
  if (masterLayoutMode !== 'split') return [list];

  const { maxSpotsPerSheet } = getPaperDimensions(paperSize, orientation);
  const perSheet = Math.max(1, maxSpotsPerSheet);
  if (list.length <= perSheet) return [list];

  const groups = [];
  for (let i = 0; i < list.length; i += perSheet) {
    groups.push(list.slice(i, i + perSheet));
  }
  return groups;
}

function normStr(val) {
  return String(val || '').trim().toLowerCase();
}

function normMods(val) {
  return parseModifiersString(val).sort().join(',');
}

function isNonZeroTime(timeStr) {
  const clean = String(timeStr || '').trim();
  if (!clean) return false;
  if (/^0(\.0+)?s?$/i.test(clean)) return false;
  return true;
}

/**
 * Computes Smart Exit / Change / Entry diff state for printing a followspot cue cell.
 */
export function computePrintSpotCellState(
  spot,
  act = {},
  cell = {},
  intensityFormat = 'off_full'
) {
  const cmd = String(act?.cmd || '').trim();
  const prev = cell?.previousEffective || {};
  const eff = cell?.effective || {};
  const time = isNonZeroTime(act?.time) ? String(act.time).trim() : '';
  const spotNotes = String(act?.spotNotes || '').trim();

  const resolveDisplayMods = (rawActMods, fallbackMods) => {
    if (String(rawActMods || '').trim().toUpperCase() === 'NONE') return '';
    const list = parseModifiersString(rawActMods);
    if (list.length > 0) return list.join(',');
    return fallbackMods || '';
  };

  // Empty or Tracked
  if (!cmd) {
    if (cell?.isTracked) {
      return {
        kind: 'tracked',
        cmd: '',
        time: '',
        target: eff.target || '',
        pos: eff.pos || '',
        intensity: eff.intensity ? formatIntensityValue(eff.intensity, intensityFormat) : '',
        size: eff.size || '',
        color: eff.color || '',
        modifiers: eff.modifiers || '',
        spotNotes,
        effective: eff,
        changed: {
          target: false,
          pos: false,
          intensity: false,
          size: false,
          color: false,
          modifiers: false
        }
      };
    }
    return {
      kind: 'empty',
      cmd: '',
      time: '',
      target: '',
      pos: '',
      intensity: '',
      size: '',
      color: '',
      modifiers: '',
      spotNotes,
      effective: eff,
      changed: {
        target: false,
        pos: false,
        intensity: false,
        size: false,
        color: false,
        modifiers: false
      }
    };
  }

  // Exit cues: fade_out, snap_out, iris_out -> ONLY exit command + non-0s time + notes (+ explicit target if entered)
  if (cmd === 'fade_out' || cmd === 'snap_out' || cmd === 'iris_out') {
    const explicitTarget = String(act?.target || '').trim();
    return {
      kind: 'exit',
      cmd,
      time,
      target: explicitTarget,
      pos: '',
      intensity: '',
      size: '',
      color: '',
      modifiers: '',
      spotNotes,
      effective: eff,
      changed: {
        target: Boolean(explicitTarget),
        pos: false,
        intensity: false,
        size: false,
        color: false,
        modifiers: false
      }
    };
  }

  // Entry cues: fade_in, snap_in, iris_in -> full call
  if (cmd === 'fade_in' || cmd === 'snap_in' || cmd === 'iris_in') {
    const target = act?.target || eff.target || '';
    const pos = act?.pos || eff.pos || '';
    const rawInt = act?.intensity || eff.intensity || '';
    const intensity = rawInt ? formatIntensityValue(rawInt, intensityFormat) : '';
    const size = act?.size || eff.size || '';
    const color = act?.color || eff.color || '';
    const modifiers = resolveDisplayMods(act?.modifiers, eff.modifiers);

    return {
      kind: 'entry',
      cmd,
      time,
      target,
      pos,
      intensity,
      size,
      color,
      modifiers,
      spotNotes,
      effective: eff,
      changed: {
        target: Boolean(target),
        pos: Boolean(pos),
        intensity: Boolean(intensity),
        size: Boolean(size),
        color: Boolean(color),
        modifiers: Boolean(modifiers)
      }
    };
  }

  // Standby cue -> prep call (never intensity or fade time)
  if (cmd === 'standby') {
    const target = act?.target || eff.target || '';
    const pos = act?.pos || eff.pos || '';
    const size = act?.size || eff.size || '';
    const color = act?.color || eff.color || '';
    const modifiers = resolveDisplayMods(act?.modifiers, eff.modifiers);

    return {
      kind: 'standby',
      cmd,
      time: '',
      target,
      pos,
      intensity: '',
      size,
      color,
      modifiers,
      spotNotes,
      effective: eff,
      changed: {
        target: Boolean(target),
        pos: Boolean(pos),
        intensity: false,
        size: Boolean(size),
        color: Boolean(color),
        modifiers: Boolean(modifiers)
      }
    };
  }

  // Change cues: slide & adjust -> diff against previousEffective
  const currTarget = act?.target || eff.target || '';
  const currPos = act?.pos || eff.pos || '';
  const currIntRaw = act?.intensity || eff.intensity || '';
  const currInt = currIntRaw ? formatIntensityValue(currIntRaw, intensityFormat) : '';
  const currSize = act?.size || eff.size || '';
  const currColor = act?.color || eff.color || '';
  const currMods = resolveDisplayMods(act?.modifiers, eff.modifiers);

  const prevIntNum = parseIntensityNumeric(prev.intensity);
  const currIntNum = parseIntensityNumeric(currIntRaw);

  const targetChanged = Boolean(currTarget) && normStr(currTarget) !== normStr(prev.target);
  const posChanged = Boolean(currPos) && normStr(currPos) !== normStr(prev.pos);
  const intChanged =
    Boolean(currInt) &&
    (prevIntNum !== null && currIntNum !== null
      ? prevIntNum !== currIntNum
      : normStr(currIntRaw) !== normStr(prev.intensity));
  const sizeChanged = Boolean(currSize) && normStr(currSize) !== normStr(prev.size);
  const colorChanged = Boolean(currColor) && normStr(currColor) !== normStr(prev.color);
  const modsChanged = normMods(currMods) !== normMods(prev.modifiers);

  if (cmd === 'slide') {
    const showTarget = Boolean(String(act?.target || '').trim()) || targetChanged;
    const showPos = Boolean(String(act?.pos || '').trim()) || posChanged;

    return {
      kind: 'change',
      cmd,
      time,
      target: showTarget ? currTarget : '',
      pos: showPos ? currPos : '',
      intensity: intChanged ? currInt : '',
      size: sizeChanged ? currSize : '',
      color: colorChanged ? currColor : '',
      modifiers: modsChanged ? currMods : '',
      spotNotes,
      effective: eff,
      changed: {
        target: showTarget,
        pos: showPos,
        intensity: intChanged,
        size: sizeChanged,
        color: colorChanged,
        modifiers: modsChanged
      }
    };
  }

  // adjust: show ONLY fields that actually changed from prev; if none differ, fall back to explicit act fields
  const anyDiff =
    targetChanged || posChanged || intChanged || sizeChanged || colorChanged || modsChanged;

  const showTarget = anyDiff ? targetChanged : Boolean(String(act?.target || '').trim());
  const showPos = anyDiff ? posChanged : Boolean(String(act?.pos || '').trim());
  const showInt = anyDiff ? intChanged : Boolean(String(act?.intensity || '').trim());
  const showSize = anyDiff ? sizeChanged : Boolean(String(act?.size || '').trim());
  const showColor = anyDiff ? colorChanged : Boolean(String(act?.color || '').trim());
  const showMods = anyDiff
    ? modsChanged
    : Boolean(String(act?.modifiers || '').trim() && String(act?.modifiers).toUpperCase() !== 'NONE');

  return {
    kind: 'change',
    cmd,
    time,
    target: showTarget ? currTarget : '',
    pos: showPos ? currPos : '',
    intensity: showInt ? currInt : '',
    size: showSize ? currSize : '',
    color: showColor ? currColor : '',
    modifiers: showMods ? currMods : '',
    spotNotes,
    effective: eff,
    changed: {
      target: showTarget,
      pos: showPos,
      intensity: showInt,
      size: showSize,
      color: showColor,
      modifiers: showMods
    }
  };
}

/**
 * Paginates ordered cues into discrete pages sized to paper dimensions and font scale.
 */
export function paginateCuesForPrint({
  cues = [],
  sections = [],
  spots = [],
  paperSize = 'a4',
  orientation = 'landscape',
  fontScale = 'normal',
  docType = 'master',
  breakPerSection = false,
  cols = {}
}) {
  const { baseUnits } = getPaperDimensions(paperSize, orientation);
  const scaleMult = fontScale === 'compact' ? 1.22 : fontScale === 'large' ? 0.78 : 1.0;
  const maxUnits = baseUnits * scaleMult;
  const firstHeaderCost = docType === 'individual' ? 6.5 : 4.5;
  const runningHeaderCost = 1.6;

  const pages = [];
  let currentItems = [];
  let usedUnits = firstHeaderCost;
  let lastSectionId = null;
  let isFirstCuePage = true;

  const pushPage = () => {
    if (currentItems.length === 0) return;
    pages.push({
      kind: 'cues',
      isFirstCuePage,
      items: currentItems
    });
    currentItems = [];
    isFirstCuePage = false;
    usedUnits = runningHeaderCost;
  };

  const sectionById = Object.fromEntries((sections || []).map((s) => [s.id, s]));

  (cues || []).forEach((cue, idx) => {
    const sec = sectionById[cue.sectionId];
    const isNewSection = cue.sectionId !== lastSectionId;

    if (
      idx > 0 &&
      isNewSection &&
      (breakPerSection || sec?.pageBreakBefore) &&
      currentItems.length > 0
    ) {
      pushPage();
    } else if (idx > 0 && cue.pageBreakBefore && currentItems.length > 0) {
      pushPage();
    }

    const secHeaderCost = isNewSection ? 1.25 : 0;
    const hasNotes = cols.notes && Boolean(cue.notes);
    const hasSpotNote =
      cols.fsNote &&
      (spots || []).some((s) => Boolean(cue.spots?.[s.id]?.spotNotes));
    const triggerLong = Boolean(cue.trigger && cue.trigger.length > 42);
    const rowCost =
      1.25 +
      (hasNotes ? 0.55 : 0) +
      (hasSpotNote ? 0.45 : 0) +
      (triggerLong ? 0.3 : 0);

    if (currentItems.length > 0 && usedUnits + secHeaderCost + rowCost > maxUnits) {
      pushPage();
      if (sec) {
        currentItems.push({
          type: 'section',
          section: sec,
          continued: true
        });
        usedUnits += 1.25;
      }
    } else if (isNewSection && sec) {
      currentItems.push({
        type: 'section',
        section: sec,
        continued: false
      });
      usedUnits += 1.25;
    }

    lastSectionId = cue.sectionId;
    currentItems.push({
      type: 'cue',
      cue
    });
    usedUnits += rowCost;
  });

  if (currentItems.length > 0 || pages.length === 0) {
    pages.push({
      kind: 'cues',
      isFirstCuePage,
      items: currentItems
    });
  }

  return pages;
}
