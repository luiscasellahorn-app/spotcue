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
    portrait: { widthPx: 794, heightPx: 1123, cssSize: 'A4 portrait', baseUnits: 28.5, maxSpots: 2 },
    landscape: { widthPx: 1123, heightPx: 794, cssSize: 'A4 landscape', baseUnits: 19.2, maxSpots: 4 }
  },
  {
    id: 'letter',
    label: 'Letter',
    dimLabel: '8.5 × 11 in',
    portrait: { widthPx: 816, heightPx: 1056, cssSize: 'letter portrait', baseUnits: 26.5, maxSpots: 2 },
    landscape: { widthPx: 1056, heightPx: 816, cssSize: 'letter landscape', baseUnits: 19.8, maxSpots: 4 }
  },
  {
    id: 'legal',
    label: 'Legal',
    dimLabel: '8.5 × 14 in',
    portrait: { widthPx: 816, heightPx: 1344, cssSize: 'legal portrait', baseUnits: 34.5, maxSpots: 2 },
    landscape: { widthPx: 1344, heightPx: 816, cssSize: 'legal landscape', baseUnits: 19.8, maxSpots: 5 }
  },
  {
    id: 'oficio',
    label: 'Oficio',
    dimLabel: '216 × 330 mm',
    portrait: { widthPx: 816, heightPx: 1247, cssSize: '216mm 330mm', baseUnits: 31.8, maxSpots: 2 },
    landscape: { widthPx: 1247, heightPx: 816, cssSize: '330mm 216mm', baseUnits: 19.8, maxSpots: 5 }
  },
  {
    id: 'a3',
    label: 'A3',
    dimLabel: '297 × 420 mm',
    portrait: { widthPx: 1123, heightPx: 1587, cssSize: 'A3 portrait', baseUnits: 41.0, maxSpots: 4 },
    landscape: { widthPx: 1587, heightPx: 1123, cssSize: 'A3 landscape', baseUnits: 28.5, maxSpots: 6 }
  }
]);

export const PAPER_SPECS = Object.freeze(
  Object.fromEntries(PAPER_SIZES.map((spec) => [spec.id, spec]))
);

export const VALID_PAPER_IDS = Object.freeze(PAPER_SIZES.map((p) => p.id));

export const SECTION_FLOW_MODES = Object.freeze([
  'keep_together',
  'continuous',
  'per_section'
]);

export const COVER_STYLE_MODES = Object.freeze(['poster', 'editorial']);

/**
 * Formats a version label as a standalone badge token (e.g. 'v1.1', 'Draft')
 * without ever duplicating the word "Version".
 */
export function formatPrintVersionBadge(versionLabel) {
  const s = String(versionLabel || '').trim();
  if (!s) return 'v1.0';
  if (/^[vV]\d/.test(s)) return `v${s.slice(1)}`;
  if (/^\d/.test(s)) return `v${s}`;
  return s;
}

/**
 * Strips a leading 'v'/'V' when followed by a digit (e.g. 'v1.1' -> '1.1')
 * so labels preceded by "Version:" never read "Version: v1.1".
 */
export function stripVersionPrefix(versionLabel) {
  const s = String(versionLabel || '').trim();
  if (!s) return '1.0';
  return /^[vV]\d/.test(s) ? s.slice(1) : s;
}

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
 * Paginates ordered cues into discrete pages sized to paper dimensions, font scale,
 * and Section Flow mode ('keep_together' | 'continuous' | 'per_section').
 */
export function paginateCuesForPrint({
  cues = [],
  sections = [],
  spots = [],
  paperSize = 'a4',
  orientation = 'landscape',
  fontScale = 'normal',
  docType = 'master',
  sectionFlow = 'keep_together',
  breakPerSection = false,
  cols = {}
}) {
  const effectiveFlow = SECTION_FLOW_MODES.includes(sectionFlow)
    ? sectionFlow
    : breakPerSection
      ? 'per_section'
      : 'keep_together';

  const { baseUnits } = getPaperDimensions(paperSize, orientation);
  const maxUnits = baseUnits;
  const rowScale = fontScale === 'compact' ? 0.8 : fontScale === 'large' ? 1.28 : 1.0;
  const firstHeaderCost = docType === 'individual' ? 3.8 : 2.4;
  const runningHeaderCost = 1.55;
  const secHeaderCost = 0.78 * rowScale;

  const computeCueCost = (cue) => {
    const hasNotes = cols.notes && Boolean(cue.notes);
    const hasSpotNote =
      cols.fsNote && (spots || []).some((s) => Boolean(cue.spots?.[s.id]?.spotNotes));
    const triggerLong = Boolean(cue.trigger && cue.trigger.length > 44);
    return (
      (1.12 + (hasNotes ? 0.4 : 0) + (hasSpotNote ? 0.34 : 0) + (triggerLong ? 0.24 : 0)) *
      rowScale
    );
  };

  // Group contiguous cues by sectionId for whole-section lookahead
  const sectionById = Object.fromEntries((sections || []).map((s) => [s.id, s]));
  const blocks = [];
  (cues || []).forEach((cue) => {
    const last = blocks[blocks.length - 1];
    if (last && last.sectionId === cue.sectionId) {
      last.cues.push(cue);
    } else {
      blocks.push({
        sectionId: cue.sectionId,
        section: sectionById[cue.sectionId] || null,
        cues: [cue]
      });
    }
  });

  const pages = [];
  let currentItems = [];
  let usedUnits = firstHeaderCost;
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

  blocks.forEach((block, blockIdx) => {
    const sec = block.section;

    // Decide whether to start this section on a fresh page
    if (blockIdx > 0 && currentItems.length > 0) {
      if (effectiveFlow === 'per_section' || sec?.pageBreakBefore) {
        pushPage();
      } else if (effectiveFlow === 'keep_together') {
        // Compute cost of section header + cues up to any internal manual cue break
        let wholeCost = sec ? secHeaderCost : 0;
        for (let i = 0; i < block.cues.length; i += 1) {
          if (i > 0 && block.cues[i].pageBreakBefore) break;
          wholeCost += computeCueCost(block.cues[i]);
        }
        if (usedUnits + wholeCost > maxUnits) {
          pushPage();
        }
      } else {
        // 'continuous': anti-orphan guard so section header never sits alone without its first cue
        const firstCueCost = block.cues[0] ? computeCueCost(block.cues[0]) : 0;
        if (usedUnits + (sec ? secHeaderCost : 0) + firstCueCost > maxUnits) {
          pushPage();
        }
      }
    }

    if (sec) {
      currentItems.push({
        type: 'section',
        section: sec,
        continued: false
      });
      usedUnits += secHeaderCost;
    }

    block.cues.forEach((cue, cueIdx) => {
      const rowCost = computeCueCost(cue);

      if (cueIdx > 0 && cue.pageBreakBefore && currentItems.length > 0) {
        pushPage();
        if (sec) {
          currentItems.push({
            type: 'section',
            section: sec,
            continued: true
          });
          usedUnits += secHeaderCost;
        }
      } else if (
        currentItems.length > 0 &&
        !(cueIdx === 0 && currentItems.length === 1 && currentItems[0].type === 'section') &&
        usedUnits + rowCost > maxUnits
      ) {
        pushPage();
        if (sec) {
          currentItems.push({
            type: 'section',
            section: sec,
            continued: true
          });
          usedUnits += secHeaderCost;
        }
      }

      currentItems.push({
        type: 'cue',
        cue
      });
      usedUnits += rowCost;
    });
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
