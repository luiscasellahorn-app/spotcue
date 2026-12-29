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
    portrait: { widthPx: 794, heightPx: 1123, cssSize: 'A4 portrait', cssWidth: '210mm', cssHeight: '297mm', baseUnits: 27.2, maxSpots: 2 },
    landscape: { widthPx: 1123, heightPx: 794, cssSize: 'A4 landscape', cssWidth: '297mm', cssHeight: '210mm', baseUnits: 18.2, maxSpots: 4 }
  },
  {
    id: 'letter',
    label: 'Letter',
    dimLabel: '8.5 × 11 in',
    portrait: { widthPx: 816, heightPx: 1056, cssSize: 'letter portrait', cssWidth: '8.5in', cssHeight: '11in', baseUnits: 25.2, maxSpots: 2 },
    landscape: { widthPx: 1056, heightPx: 816, cssSize: 'letter landscape', cssWidth: '11in', cssHeight: '8.5in', baseUnits: 18.8, maxSpots: 4 }
  },
  {
    id: 'legal',
    label: 'Legal',
    dimLabel: '8.5 × 14 in',
    portrait: { widthPx: 816, heightPx: 1344, cssSize: 'legal portrait', cssWidth: '8.5in', cssHeight: '14in', baseUnits: 33.0, maxSpots: 2 },
    landscape: { widthPx: 1344, heightPx: 816, cssSize: 'legal landscape', cssWidth: '14in', cssHeight: '8.5in', baseUnits: 18.8, maxSpots: 5 }
  },
  {
    id: 'oficio',
    label: 'Oficio',
    dimLabel: '216 × 330 mm',
    portrait: { widthPx: 816, heightPx: 1247, cssSize: '216mm 330mm', cssWidth: '216mm', cssHeight: '330mm', baseUnits: 30.4, maxSpots: 2 },
    landscape: { widthPx: 1247, heightPx: 816, cssSize: '330mm 216mm', cssWidth: '330mm', cssHeight: '216mm', baseUnits: 18.8, maxSpots: 5 }
  },
  {
    id: 'a3',
    label: 'A3',
    dimLabel: '297 × 420 mm',
    portrait: { widthPx: 1123, heightPx: 1587, cssSize: 'A3 portrait', cssWidth: '297mm', cssHeight: '420mm', baseUnits: 39.4, maxSpots: 4 },
    landscape: { widthPx: 1587, heightPx: 1123, cssSize: 'A3 landscape', cssWidth: '420mm', cssHeight: '297mm', baseUnits: 27.2, maxSpots: 6 }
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

export const MARGIN_PRESETS = Object.freeze({
  narrow: { id: 'narrow', px: 23, mm: 6 },
  normal: { id: 'normal', px: 38, mm: 10 },
  wide: { id: 'wide', px: 53, mm: 14 }
});

const BINDING_EXTRA_PX = 30;

export const COVER_STYLE_MODES = Object.freeze(['visual', 'dossier', 'header']);

export const SPAN_LABELS = Object.freeze({
  4: '1/3',
  6: '1/2',
  8: '2/3',
  12: '100%'
});

export function getSheetPadding(marginPreset = 'normal', bindingEdge = 'none') {
  const base = MARGIN_PRESETS[marginPreset]?.px ?? MARGIN_PRESETS.normal.px;
  const top = bindingEdge === 'top' ? base + BINDING_EXTRA_PX : base;
  const right = base;
  const bottom = base;
  const left = bindingEdge === 'left' ? base + BINDING_EXTRA_PX : base;
  return { top, right, bottom, left, base };
}

export function computeLayoutMetrics(
  paperSize = 'a4',
  orientation = 'landscape',
  marginPreset = 'normal',
  bindingEdge = 'none'
) {
  const paperDims = getPaperDimensions(paperSize, orientation);
  const pad = getSheetPadding(marginPreset, bindingEdge);
  const usableW = paperDims.widthPx - pad.left - pad.right;
  const usableH = paperDims.heightPx - pad.top - pad.bottom - 52 - 34;
  const isWide = usableW >= 880;
  return { paperDims, pad, usableW, usableH, isWide };
}

/**
 * Normalizes legacy coverLayout values ('poster' -> 'visual', 'editorial' -> 'dossier')
 * into the v7 presets: 'visual' | 'dossier' | 'header'.
 */
export function normalizeCoverLayout(raw = 'visual') {
  if (raw === 'visual' || raw === 'dossier' || raw === 'header') return raw;
  if (raw === 'editorial') return 'dossier';
  return 'visual';
}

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
    cssWidth: dims.cssWidth,
    cssHeight: dims.cssHeight,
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

function getSpotZoneKey(spot) {
  const explicit = String(spot?.zone || '').trim();
  if (explicit) return explicit;
  const loc = String(spot?.location || '').trim();
  if (!loc) return 'General';
  // Extract leading location token (e.g. "FOH Port" -> "FOH", "Balcony Left" -> "Balcony")
  const firstToken = loc.split(/[\s·/\-–]+/)[0];
  return firstToken || loc;
}

/**
 * Partitions selected Master spots into 1 group (Auto-Fit) or split spreads
 * supporting 'balanced' (even split), 'zone' (by location), and 'manual' (scissors).
 */
export function buildMasterSpotGroups(
  spots = [],
  paperSize = 'a4',
  orientation = 'landscape',
  masterLayoutMode = 'autofit',
  splitStrategy = 'balanced',
  manualColBreaks = []
) {
  const list = Array.isArray(spots) ? spots : [];
  if (list.length === 0) return [[]];
  if (masterLayoutMode !== 'split' || list.length <= 1) return [list];

  if (splitStrategy === 'zone') {
    const grouped = [];
    list.forEach((sp) => {
      const z = getSpotZoneKey(sp);
      const last = grouped[grouped.length - 1];
      if (last && last.zone === z) last.spots.push(sp);
      else grouped.push({ zone: z, spots: [sp] });
    });
    return grouped.map((g) => g.spots);
  }

  if (splitStrategy === 'manual') {
    const sorted = [...(Array.isArray(manualColBreaks) ? manualColBreaks : [])]
      .filter((i) => Number.isInteger(i) && i >= 0 && i < list.length - 1)
      .sort((a, b) => a - b);
    if (sorted.length === 0) return [list];
    const groups = [];
    let start = 0;
    sorted.forEach((brk) => {
      groups.push(list.slice(start, brk + 1));
      start = brk + 1;
    });
    groups.push(list.slice(start));
    return groups.filter((g) => g.length > 0);
  }

  // 'balanced': distribute evenly across ceil(n / maxSpotsPerSheet) sheets
  const { maxSpotsPerSheet } = getPaperDimensions(paperSize, orientation);
  const perSheet = Math.max(1, maxSpotsPerSheet);
  if (list.length <= perSheet) return [list];

  const numSheets = Math.ceil(list.length / perSheet);
  const base = Math.floor(list.length / numSheets);
  const rem = list.length % numSheets;
  const groups = [];
  let idx = 0;
  for (let i = 0; i < numSheets; i += 1) {
    const size = base + (i < rem ? 1 : 0);
    groups.push(list.slice(idx, idx + size));
    idx += size;
  }
  return groups;
}

/**
 * Groups followspots that share identical boomerang frame loads.
 */
export function groupBoomerangs(spots = []) {
  const groups = [];
  (Array.isArray(spots) ? spots : []).forEach((sp) => {
    const frames = Array.isArray(sp?.frames) ? sp.frames : [];
    const sig = JSON.stringify(
      frames.map((f) => `${f.slot || ''}:${f.code || ''}:${f.hex || ''}:${f.hex2 || ''}:${f.refImage || ''}`)
    );
    const match = groups.find((g) => g.sig === sig);
    if (match) match.spots.push(sp);
    else groups.push({ sig, spots: [sp], frames });
  });
  return groups;
}

/**
 * Decides whether Cast & Visual Reference should be printed as a dedicated page after Cover.
 */
export function resolveCastSeparate({
  project,
  includeCoverPage = true,
  coverPreset = 'visual',
  coverCustomEdit = false,
  coverBlocks = {},
  castPlacement = 'auto',
  orientation = 'landscape'
}) {
  const hasSeparateCover = includeCoverPage && coverPreset !== 'header';
  const charCount = Array.isArray(project?.characters) ? project.characters.length : 0;
  if (!hasSeparateCover || charCount === 0) return false;
  if (coverPreset === 'visual' && !coverCustomEdit) return true;
  if (coverBlocks.cast === false) return false;
  if (castPlacement === 'cover') return false;
  if (castPlacement === 'separate') return true;
  return charCount > (orientation === 'portrait' ? 6 : 8);
}

/**
 * Height-aware single-page estimator calibrated to real Tech Sheet rendered row heights.
 */
export function estimateTechSinglePageHeight({
  activeSpots = [],
  metrics,
  techBlocks = {},
  boomerangMode = 'grouped',
  techLayoutMode = 'optimal',
  isEnrichedFirst = false
}) {
  let h = isEnrichedFirst ? 52 : 0;
  const gap = 14;
  if (techBlocks.fixtures !== false) {
    h += 48 + activeSpots.length * (metrics.isWide ? 34 : 38) + gap;
  }
  const boomGroups = groupBoomerangs(activeSpots);
  if (techBlocks.boomerang !== false && boomGroups.length > 0) {
    const maxFrames = Math.max(...boomGroups.map((g) => g.frames.length), 3);
    const boomH =
      boomerangMode === 'grouped'
        ? 52 + maxFrames * 22
        : 46 + activeSpots.length * 26;
    h += boomH + gap;
  }
  const houseStacked =
    techLayoutMode === 'linear' ||
    !(boomGroups.length === 1 && techBlocks.boomerang !== false && metrics.isWide);
  if (techBlocks.houseNotes !== false && houseStacked) {
    h += 48 + gap;
  }
  if (techBlocks.glossary) h += 42 + gap;
  if (techBlocks.customText) h += 48 + gap;
  return h + 24;
}

export function resolveTechTwoPages({
  techPages = 'auto',
  activeSpots = [],
  metrics,
  techBlocks = {},
  boomerangMode = 'grouped',
  techLayoutMode = 'optimal',
  isEnrichedFirst = false
}) {
  if (techPages === '1') return false;
  if (techPages === '2') return true;
  const estH = estimateTechSinglePageHeight({
    activeSpots,
    metrics,
    techBlocks,
    boomerangMode,
    techLayoutMode,
    isEnrichedFirst
  });
  return estH > metrics.usableH;
}

/**
 * Constrained 12-column modular widget specifications (ADR-14).
 */
export function getWidgetSpec(
  scope,
  id,
  {
    project,
    activeSpots = [],
    isWide = true,
    boomerangMode = 'grouped',
    techBlocks = {},
    coverBlocks = {},
    castSeparate = false,
    labels = {}
  }
) {
  const lbl = (key, fallback) => labels[key] || fallback;
  if (scope === 'tech') {
    const boomCount = groupBoomerangs(activeSpots).length;
    if (id === 'fixtures') {
      return {
        label: lbl('fixtures', 'Equipos'),
        allowedSpans: [12],
        defaultSpan: 12,
        lockedReason: lbl('lockFixtures', 'Fijo 100% por cantidad de columnas')
      };
    }
    if (id === 'boomerang') {
      if (boomerangMode === 'grouped' && boomCount === 1) {
        return {
          label: lbl('boomerang', 'Boomerang'),
          allowedSpans: isWide ? [4, 6, 12] : [6, 12],
          defaultSpan: isWide ? 4 : 6,
          lockedReason: ''
        };
      }
      if (boomerangMode === 'grouped' && boomCount === 2) {
        return {
          label: lbl('boomerang', 'Boomerang'),
          allowedSpans: isWide ? [6, 8, 12] : [12],
          defaultSpan: isWide ? 8 : 12,
          lockedReason: isWide ? '' : lbl('lockBoom2V', 'Fijo 100% en vertical para 2 sets')
        };
      }
      return {
        label: lbl('boomerang', 'Boomerang'),
        allowedSpans: [12],
        defaultSpan: 12,
        lockedReason: lbl('lockBoomSets', 'Fijo 100% por sets de color')
      };
    }
    if (id === 'houseNotes') {
      const singleBoomOn =
        boomCount === 1 && techBlocks.boomerang !== false && boomerangMode === 'grouped';
      return {
        label: lbl('houseNotes', 'Notas de Sala'),
        allowedSpans: isWide ? [4, 6, 8, 12] : [6, 12],
        defaultSpan: singleBoomOn ? (isWide ? 8 : 6) : 12,
        lockedReason: ''
      };
    }
    if (id === 'customText') {
      return {
        label: lbl('customText', 'Texto libre'),
        allowedSpans: isWide ? [4, 6, 8, 12] : [6, 12],
        defaultSpan: 12,
        lockedReason: ''
      };
    }
    return {
      label: lbl('glossary', 'Glosario'),
      allowedSpans: isWide ? [6, 12] : [12],
      defaultSpan: 12,
      lockedReason: isWide ? '' : lbl('lockVertical', 'Fijo 100% en vertical')
    };
  }

  // scope === 'cover'
  const chars = project?.characters || [];
  const team = project?.creativeTeam || [];
  const showCastInline = coverBlocks.cast !== false && chars.length > 0 && !castSeparate;
  const mainCount =
    (coverBlocks.team !== false ? 1 : 0) +
    (coverBlocks.operators !== false ? 1 : 0) +
    (showCastInline ? 1 : 0);

  if (id === 'team') {
    if (!isWide) {
      return {
        label: lbl('team', 'Equipo'),
        allowedSpans: team.length > 3 ? [12] : [6, 12],
        defaultSpan: team.length > 3 ? 12 : 6,
        lockedReason: team.length > 3 ? lbl('lockVertical', 'Fijo 100% en vertical') : ''
      };
    }
    return {
      label: lbl('team', 'Equipo'),
      allowedSpans: [4, 6, 12],
      defaultSpan: mainCount === 3 ? 4 : mainCount === 2 ? 6 : 12,
      lockedReason: ''
    };
  }
  if (id === 'operators') {
    if (activeSpots.length >= 6) {
      if (!isWide) {
        return {
          label: lbl('operators', 'Operadores'),
          allowedSpans: [12],
          defaultSpan: 12,
          lockedReason: lbl('lockOps6', 'Fijo 100% para 6+ seguidores')
        };
      }
      return {
        label: lbl('operators', 'Operadores'),
        allowedSpans: [8, 12],
        defaultSpan: coverBlocks.team !== false ? 8 : 12,
        lockedReason: ''
      };
    }
    if (!isWide) {
      return {
        label: lbl('operators', 'Operadores'),
        allowedSpans: [6, 12],
        defaultSpan: activeSpots.length >= 4 ? 12 : 6,
        lockedReason: ''
      };
    }
    return {
      label: lbl('operators', 'Operadores'),
      allowedSpans: [4, 6, 8, 12],
      defaultSpan: mainCount === 3 ? 4 : mainCount === 2 ? 6 : 12,
      lockedReason: ''
    };
  }
  if (id === 'cast') {
    if (!isWide) {
      return {
        label: lbl('cast', 'Elenco'),
        allowedSpans: [12],
        defaultSpan: 12,
        lockedReason: lbl('lockVertical', 'Fijo 100% en vertical')
      };
    }
    return {
      label: lbl('cast', 'Elenco'),
      allowedSpans: [4, 6, 12],
      defaultSpan: mainCount === 3 ? 4 : mainCount === 2 ? 6 : 12,
      lockedReason: ''
    };
  }
  if (id === 'customText') {
    return {
      label: lbl('customText', 'Texto libre'),
      allowedSpans: isWide ? [4, 6, 8, 12] : [6, 12],
      defaultSpan: 12,
      lockedReason: ''
    };
  }
  return {
    label: lbl('houseNotes', 'Notas de Sala'),
    allowedSpans: isWide ? [6, 12] : [12],
    defaultSpan: 12,
    lockedReason: isWide ? '' : lbl('lockVertical', 'Fijo 100% en vertical')
  };
}

export function resolveWidgetSpan(
  scope,
  id,
  spec,
  { techLayoutMode = 'optimal', techSpans = {}, coverSpans = {} } = {}
) {
  if (scope === 'tech' && techLayoutMode === 'linear') return 12;
  if (scope === 'tech' && techLayoutMode === 'optimal') return spec.defaultSpan;
  const overrides = scope === 'tech' ? techSpans : coverSpans;
  const desired = overrides?.[id] ?? spec.defaultSpan;
  if (spec.allowedSpans.includes(desired)) return desired;
  return spec.allowedSpans.reduce(
    (best, s) => (Math.abs(s - desired) < Math.abs(best - desired) ? s : best),
    spec.allowedSpans[spec.allowedSpans.length - 1]
  );
}

/**
 * Computes content-fitted percentage column widths for the separated Fixtures table
 * with safe minimums so no technical column clips on Landscape or Portrait.
 */
export function buildFixtureColsSpec(
  activeSpots = [],
  isWide = true,
  { anyMods = false, anyDmx = false, anyComms = false, anyNotes = false, customWidths = null, tableWidthPx = null } = {},
  opNameById = () => '',
  colLabels = {}
) {
  const effectiveTableW = Number(tableWidthPx) > 200 ? Number(tableWidthPx) : isWide ? 1047 : 718;
  const charPx = isWide ? 5.8 : 5.5;
  const cellPadPx = isWide ? 14 : 11;

  const dataMaxLen = (fn) =>
    Math.max(0, ...activeSpots.map((s) => String(fn(s) || '').trim().length));
  const opUnassignedLen = String(colLabels.unassigned || 'Unassigned').trim().length;
  const opMaxLen = Math.max(
    0,
    ...activeSpots.map((s) => {
      const name = String(opNameById(s.operatorId) || '').trim();
      return name ? name.length : opUnassignedLen;
    })
  );

  const calcHeaderMinPct = (label, structuralMin, allowWordWrap = false) => {
    const clean = String(label || '').trim();
    const targetLen = allowWordWrap
      ? Math.max(...clean.split(/\s+/).map((w) => w.length), 6)
      : clean.length;
    const headerMinPct = ((targetLen * charPx + cellPadPx) / effectiveTableW) * 100;
    return Math.max(structuralMin, Math.ceil(headerMinPct * 10) / 10);
  };

  const makeDef = ({ key, label, align, structuralMin, dataLen, factor = 1.0, allowWordWrap = false }) => {
    const min = calcHeaderMinPct(label, structuralMin, allowWordWrap);
    const labelLen = allowWordWrap
      ? Math.max(...String(label || '').trim().split(/\s+/).map((w) => w.length), 6)
      : String(label || '').trim().length;
    const w = Math.max(labelLen * 0.9, dataLen) * factor;
    return { key, label, align, min, w };
  };

  const defs = [
    makeDef({
      key: 'spot',
      label: colLabels.spot || 'Spot',
      align: 'left',
      structuralMin: isWide ? 4.2 : 5.0,
      dataLen: Math.max(4, dataMaxLen((s) => s.name)) + 2,
      factor: 1.05
    }),
    makeDef({
      key: 'location',
      label: colLabels.location || 'Posición',
      align: 'left',
      structuralMin: isWide ? 7.0 : 7.7,
      dataLen: dataMaxLen((s) => s.location),
      factor: 1.0
    }),
    makeDef({
      key: 'operator',
      label: colLabels.operator || 'Operador',
      align: 'left',
      structuralMin: isWide ? 9.0 : 8.8,
      dataLen: opMaxLen,
      factor: 0.95
    }),
    makeDef({
      key: 'fixture',
      label: colLabels.fixture || 'Equipo',
      align: 'left',
      structuralMin: isWide ? 11.5 : 10.5,
      dataLen: dataMaxLen((s) => s.fixtureModel),
      factor: 1.05
    }),
    makeDef({
      key: 'lens',
      label: colLabels.lens || 'Óptica',
      align: 'center',
      structuralMin: isWide ? 5.6 : 6.0,
      dataLen: dataMaxLen((s) => s.lensSetup),
      factor: 1.0
    })
  ];
  if (anyMods) {
    defs.push(
      makeDef({
        key: 'mods',
        label: colLabels.mods || 'Mod.',
        align: 'center',
        structuralMin: isWide ? 4.6 : 5.0,
        dataLen: dataMaxLen((s) =>
          Array.isArray(s.modifiers)
            ? s.modifiers.filter((m) => m.enabled).map((m) => m.code).join(' ')
            : ''
        ),
        factor: 0.95
      })
    );
  }
  defs.push(
    makeDef({
      key: 'throw',
      label: colLabels.throw || 'Tiro',
      align: 'center',
      structuralMin: isWide ? 4.0 : 4.5,
      dataLen: dataMaxLen((s) => s.throwDistance),
      factor: 0.95
    }),
    makeDef({
      key: 'trim',
      label: colLabels.trim || 'Alt.',
      align: 'center',
      structuralMin: isWide ? 4.0 : 4.5,
      dataLen: dataMaxLen((s) => s.trimHeight),
      factor: 0.95
    }),
    makeDef({
      key: 'angle',
      label: colLabels.angle || 'Áng.',
      align: 'center',
      structuralMin: isWide ? 3.8 : 4.2,
      dataLen: dataMaxLen((s) => s.beamAngle),
      factor: 0.95
    }),
    makeDef({
      key: 'power',
      label: colLabels.power || 'Energía',
      align: 'left',
      structuralMin: isWide ? 5.0 : 5.2,
      dataLen: dataMaxLen((s) => s.powerCircuit),
      factor: 0.9
    })
  );
  if (anyDmx) {
    defs.push(
      makeDef({
        key: 'dmx',
        label: colLabels.dmx || 'DMX',
        align: 'center',
        structuralMin: isWide ? 5.0 : 5.4,
        dataLen: dataMaxLen((s) => (s.dmxAddress && s.dmxAddress !== '—' ? s.dmxAddress : '')),
        factor: 1.05
      })
    );
  }
  if (anyComms) {
    defs.push(
      makeDef({
        key: 'comms',
        label: colLabels.comms || 'Comms',
        align: 'left',
        structuralMin: isWide ? 7.8 : 8.5,
        dataLen: dataMaxLen((s) => s.intercomChannel),
        factor: 0.95
      })
    );
  }
  if (anyNotes) {
    defs.push(
      makeDef({
        key: 'notes',
        label: colLabels.notes || 'Notas de Cabina',
        align: 'left',
        structuralMin: isWide ? 10.5 : 9.8,
        dataLen: Math.min(32, dataMaxLen((s) => s.boothNotes)),
        factor: 0.88,
        allowWordWrap: true
      })
    );
  }

  // Clamp proportional minimums if an extreme narrow sheet exceeds 100%
  const rawMinSum = defs.reduce((acc, d) => acc + d.min, 0);
  if (rawMinSum > 100) {
    const scaleFactor = 100 / rawMinSum;
    defs.forEach((d) => {
      d.min = Math.round(d.min * scaleFactor * 10) / 10;
    });
  }

  if (Array.isArray(customWidths) && customWidths.length === defs.length) {
    return defs.map((d, i) => ({ ...d, width: customWidths[i] }));
  }

  const minSum = defs.reduce((acc, d) => acc + d.min, 0);
  const remain = Math.max(0, 100 - minSum);
  const weightSum = defs.reduce((acc, d) => acc + Math.max(1, d.w), 0);
  const raw = defs.map((d) => d.min + remain * (Math.max(1, d.w) / weightSum));
  const rounded = raw.map((v) => Math.round(v * 10) / 10);
  const diff = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10) / 10;
  rounded[rounded.length - 1] = Math.round((rounded[rounded.length - 1] + diff) * 10) / 10;
  return defs.map((d, i) => ({ ...d, width: rounded[i] }));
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
  marginPreset = 'normal',
  bindingEdge = 'none',
  isEnrichedFirst = false,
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
  const marginFactor = marginPreset === 'wide' ? 0.92 : marginPreset === 'narrow' ? 1.06 : 1.0;
  const maxUnits = Math.max(8, baseUnits * marginFactor - (bindingEdge === 'top' ? 1.0 : 0));
  const rowScale = fontScale === 'compact' ? 0.8 : fontScale === 'large' ? 1.28 : 1.0;
  const firstHeaderCost = (docType === 'individual' ? 3.8 : 2.4) + (isEnrichedFirst ? 1.35 : 0);
  const runningHeaderCost = 1.55;
  const secHeaderCost = 0.95 * rowScale;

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
