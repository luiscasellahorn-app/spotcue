// Universal SpotCue import normalizer & external AI prompt builder (v2).
// Pure JS module — no DOM, no React, no storage, no JSON imports.

import { formatIntensityValue } from './intensity.js';
import { COMMANDS_META } from './tracking.js';
import { normalizeTimecodeInput, parseDurationSeconds, formatDurationSeconds } from './timecode.js';

const CMD_ALIASES = {
  fade_in: 'fade_in',
  'fade in': 'fade_in',
  fi: 'fade_in',
  in: 'fade_in',
  entrada: 'fade_in',
  entrar: 'fade_in',
  sube: 'fade_in',
  subir: 'fade_in',
  'fundido entrada': 'fade_in',
  'fundido in': 'fade_in',
  snap_in: 'snap_in',
  'snap in': 'snap_in',
  si: 'snap_in',
  corte: 'snap_in',
  'corte entrada': 'snap_in',
  'corte in': 'snap_in',
  'golpe in': 'snap_in',
  'prende directo': 'snap_in',
  iris_in: 'iris_in',
  'iris in': 'iris_in',
  ii: 'iris_in',
  'abre iris': 'iris_in',
  'abrir iris': 'iris_in',
  adjust: 'adjust',
  adj: 'adjust',
  change: 'adjust',
  cambio: 'adjust',
  cambiar: 'adjust',
  ajuste: 'adjust',
  ajustar: 'adjust',
  mover: 'adjust',
  fade_out: 'fade_out',
  'fade out': 'fade_out',
  fo: 'fade_out',
  out: 'fade_out',
  salida: 'fade_out',
  salir: 'fade_out',
  baja: 'fade_out',
  bajar: 'fade_out',
  apaga: 'fade_out',
  apagar: 'fade_out',
  'fundido salida': 'fade_out',
  'fundido out': 'fade_out',
  snap_out: 'snap_out',
  'snap out': 'snap_out',
  so: 'snap_out',
  bo: 'snap_out',
  blackout: 'snap_out',
  'black out': 'snap_out',
  apagon: 'snap_out',
  'apagón': 'snap_out',
  'corte salida': 'snap_out',
  'corte out': 'snap_out',
  iris_out: 'iris_out',
  'iris out': 'iris_out',
  io: 'iris_out',
  'cierra iris': 'iris_out',
  'cerrar iris': 'iris_out',
  slide: 'slide',
  deslizar: 'slide',
  pase: 'slide',
  pasar: 'slide',
  cruce: 'slide',
  cruzar: 'slide',
  traslado: 'slide',
  standby: 'standby',
  'stand by': 'standby',
  sb: 'standby',
  prevenido: 'standby',
  preparar: 'standby',
  preparado: 'standby',
  lista: 'standby',
  listo: 'standby'
};

const BEAM_SIZE_ALIASES = {
  pin: 'Pinspot',
  pinspot: 'Pinspot',
  'pin spot': 'Pinspot',
  'punto fino': 'Pinspot',
  head: 'Head',
  cabeza: 'Head',
  'h&s': 'Head & Shoulders',
  hs: 'Head & Shoulders',
  'head & shoulders': 'Head & Shoulders',
  'head and shoulders': 'Head & Shoulders',
  'cabeza y hombros': 'Head & Shoulders',
  bust: 'Bust',
  busto: 'Bust',
  hb: 'Half Body',
  'half body': 'Half Body',
  'half-body': 'Half Body',
  'medio cuerpo': 'Half Body',
  '1/2': 'Half Body',
  '1/2 cuerpo': 'Half Body',
  wst: 'Waist',
  waist: 'Waist',
  cintura: 'Waist',
  '3/4': 'Three-Quarter',
  'three-quarter': 'Three-Quarter',
  'three quarter': 'Three-Quarter',
  'tres cuartos': 'Three-Quarter',
  fb: 'Full Body',
  'full body': 'Full Body',
  'full-body': 'Full Body',
  'cuerpo entero': 'Full Body',
  'cuerpo completo': 'Full Body',
  stage: 'Full Stage',
  'full stage': 'Full Stage',
  'escenario completo': 'Full Stage',
  abierto: 'Full Stage'
};

const TRACK_MARKER_RE = /^(?:->\s*)?(?:track|tracking|seguir|seguimiento|hold|sigue|continuar|cont\.?)$/i;
const NO_SPOT_RE = /\bno\s*spot\b|\bsin\s*seguidor\b|\bning[uú]n\s*seguidor\b|\bnot\s*used\b/i;

export function isNumericTargetName(name) {
  return /^\d+$/.test(String(name || '').trim());
}

export function normalizeCommand(rawCmd, rawTime) {
  const cleanedRaw = String(rawCmd || '').trim();
  if (!cleanedRaw) return { cmd: '', convertedFromFade: null };
  const key = cleanedRaw.toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
  const mapped = CMD_ALIASES[key] || CMD_ALIASES[cleanedRaw.toLowerCase()] || '';
  if (!mapped) return { cmd: '', convertedFromFade: null };

  const numDur = parseDurationSeconds(rawTime);
  if (numDur !== null && numDur <= 0) {
    if (mapped === 'fade_in') return { cmd: 'snap_in', convertedFromFade: 'fade_in' };
    if (mapped === 'fade_out') return { cmd: 'snap_out', convertedFromFade: 'fade_out' };
  }
  return { cmd: mapped, convertedFromFade: null };
}

function normalizeBeamSize(rawSize, targetBeamSizes = []) {
  const clean = String(rawSize || '').trim();
  if (!clean) return '';
  const low = clean.toLowerCase();

  if (Array.isArray(targetBeamSizes) && targetBeamSizes.length > 0) {
    const exact = targetBeamSizes.find(
      (b) =>
        String(b?.label || '').trim().toLowerCase() === low ||
        String(b?.code || '').trim().toLowerCase() === low
    );
    if (exact) return exact.label || exact.code;
  }

  return BEAM_SIZE_ALIASES[low] || clean;
}

function normalizeGelCode(rawCode, gelCatalog = []) {
  const clean = String(rawCode || '').trim();
  if (!clean) return { code: '', matchedCatalog: null };
  if (/^(open|open\s*white|ow|blanco|abierto|libre|clear|nc|n\/c|no\s*colou?r)$/i.test(clean)) {
    return { code: 'Open', matchedCatalog: null };
  }

  const upper = clean.toUpperCase().replace(/\s+/g, '');
  if (Array.isArray(gelCatalog) && gelCatalog.length > 0) {
    // Direct code match (e.g. L201, R302)
    const direct = gelCatalog.find(
      (g) => String(g.code || '').trim().toUpperCase().replace(/\s+/g, '') === upper
    );
    if (direct) return { code: direct.code, matchedCatalog: direct };

    // Numeric-only LEE/Rosco shorthand (e.g. "201" -> "L201")
    if (/^\d{2,4}$/.test(upper)) {
      const asLee = gelCatalog.find(
        (g) => String(g.code || '').trim().toUpperCase() === `L${upper}`
      );
      if (asLee) return { code: asLee.code, matchedCatalog: asLee };
      const asRosco = gelCatalog.find(
        (g) => String(g.code || '').trim().toUpperCase() === `R${upper}`
      );
      if (asRosco) return { code: asRosco.code, matchedCatalog: asRosco };
    }

    // Name match
    const byName = gelCatalog.find(
      (g) => String(g.name || '').trim().toLowerCase() === clean.toLowerCase()
    );
    if (byName) return { code: byName.code, matchedCatalog: byName };
  }

  // Fallback shorthand for pure 3-digit LEE codes even without catalog
  if (/^\d{3}$/.test(upper)) {
    return { code: `L${upper}`, matchedCatalog: null };
  }
  return { code: clean, matchedCatalog: null };
}

function parseColorAndModifiers(rawColor, rawModifiers, gelCatalog = []) {
  const modsSet = new Set();

  const ingestModToken = (tok) => {
    const clean = String(tok || '').trim().toUpperCase();
    if (!clean || clean === 'NONE' || clean === 'OFF') return;
    if (clean === 'DIF' || clean === 'DIFUSO' || clean === 'DIFF') modsSet.add('FROST');
    else if (clean === 'FR' || clean === 'FROST') modsSet.add('FROST');
    else if (clean === 'CTO' || clean === 'CALIDO' || clean === 'CÁLIDO') modsSet.add('CTO');
    else modsSet.add(clean.slice(0, 6));
  };

  if (Array.isArray(rawModifiers)) {
    rawModifiers.forEach(ingestModToken);
  } else if (typeof rawModifiers === 'string' && rawModifiers.trim()) {
    rawModifiers.split(/[,+/]/).forEach(ingestModToken);
  }

  let colorToken = String(rawColor || '').trim();
  if (colorToken && colorToken.includes('+')) {
    const parts = colorToken.split('+').map((p) => p.trim()).filter(Boolean);
    const primaryParts = [];
    parts.forEach((p) => {
      const up = p.toUpperCase();
      if (['FROST', 'CTO', 'DIF', 'DIFUSO', 'DIFF'].includes(up)) {
        ingestModToken(up);
      } else {
        primaryParts.push(p);
      }
    });
    colorToken = primaryParts.join(' + ');
  }

  const { code, matchedCatalog } = normalizeGelCode(colorToken, gelCatalog);
  const modList = Array.from(modsSet);
  return {
    color: code,
    matchedCatalog,
    modifiers: modList.join(','),
    modifiersList: modList
  };
}

/**
 * Generates the v2 offline extraction prompt for ChatGPT, Gemini, or Claude.
 */
export function buildExternalAiExtractionPrompt(project = null, options = {}) {
  // Support legacy signature buildExternalAiExtractionPrompt(project, extraNotesString)
  const opts = typeof options === 'string' ? { extraNotes: options } : options || {};
  const lang = opts.lang === 'es' ? 'es' : 'en';
  const includeBoomerang = opts.includeBoomerang !== false;
  const includeCast = opts.includeCast !== false;
  const extraNotes = String(opts.extraNotes || '').trim();

  const isEs = lang === 'es';
  const spotsList = (project?.spots || []).map((s, idx) => ({
    key: `FS${idx + 1}`,
    name: s.name,
    location: s.location || '',
    frames: (s.frames || []).map((f) => f.code).filter(Boolean).join(', ')
  }));

  const lines = [];
  if (isEs) {
    lines.push('Sos un parser técnico de guiones de seguidores teatrales para SpotCue.');
    lines.push('Extraé todas las secciones y cues del archivo adjunto (Word, PDF o foto manuscrita) en un único objeto JSON válido.');
    if (project) {
      lines.push(`\nObra destino: "${project.title}" (${project.venue || 'Sala a definir'})`);
      lines.push('Seguidores:');
      spotsList.forEach((s) => {
        const boom = includeBoomerang && s.frames ? ` [Boomerang: ${s.frames}]` : '';
        const loc = s.location ? ` (${s.location})` : '';
        lines.push(`- ${s.key}: ${s.name}${loc}${boom}`);
      });
      if (includeCast) {
        const posCodes = (project.stagePositions || []).map((p) => p.code || p).filter(Boolean);
        const charNames = (project.characters || []).map((c) => c.name).filter(Boolean);
        if (posCodes.length > 0) lines.push(`Posiciones: ${posCodes.join(', ')}`);
        if (charNames.length > 0) lines.push(`Personajes existentes: ${charNames.join(', ')}`);
      }
    } else {
      lines.push('\nObra destino: Proyecto nuevo (usá exactamente la cantidad real de seguidores del guion: FS1, FS2, FS3... sin límite).');
    }
    if (extraNotes) {
      lines.push(`\nIndicaciones adicionales:\n${extraNotes}`);
    }
    lines.push('\nReglas estrictas:');
    lines.push('- Valores válidos de "cmd": "fade_in", "snap_in", "iris_in", "fade_out", "snap_out", "iris_out", "slide", "standby", "adjust" (o "" si no hay acción).');
    lines.push('- Si una sección o canción NO tiene cues de seguidor (por ejemplo todo dice "NO SPOT"), creá igual la sección con "cues": [] (array vacío). No inventes cues vacíos.');
    lines.push('- Si un seguidor estaba encendido y en el cue siguiente pasa a "NO SPOT" o apagado, usá "cmd": "fade_out" (o "snap_out" si es corte seco).');
    lines.push('- Si el documento original no trae timecode ni tiempos, dejá "timecode": "" (no pongas "00:00" de relleno).');
    lines.push('- Si un fade tiene duración 0s, usá "snap_in" o "snap_out".');
    lines.push('- "intensity": "OFF", "FULL" o porcentaje como "75%" (o "" si no cambia).');
    lines.push('- "time": duración del fade como "2s", "0.5s", "0s".');
    lines.push('- "modifiers": array opcional con "FROST" y/o "CTO" si aparecen indicados; si no, [].');
    lines.push('- "flag": "none", "attention" o "critical".');
    lines.push('- Si hay hojas separadas por seguidor (FS1, FS2), unificá ambos seguidores dentro del mismo número de cue.');
    lines.push('- Devolvé únicamente JSON válido sin texto fuera del objeto.');
  } else {
    lines.push('You are a theatrical followspot cue sheet parser for SpotCue.');
    lines.push('Extract every section and cue from the attached file (Word, PDF, or handwritten photo) into a single valid JSON object.');
    if (project) {
      lines.push(`\nTarget show: "${project.title}" (${project.venue || 'Venue TBD'})`);
      lines.push('Followspots:');
      spotsList.forEach((s) => {
        const boom = includeBoomerang && s.frames ? ` [Boomerang: ${s.frames}]` : '';
        const loc = s.location ? ` (${s.location})` : '';
        lines.push(`- ${s.key}: ${s.name}${loc}${boom}`);
      });
      if (includeCast) {
        const posCodes = (project.stagePositions || []).map((p) => p.code || p).filter(Boolean);
        const charNames = (project.characters || []).map((c) => c.name).filter(Boolean);
        if (posCodes.length > 0) lines.push(`Positions: ${posCodes.join(', ')}`);
        if (charNames.length > 0) lines.push(`Existing characters: ${charNames.join(', ')}`);
      }
    } else {
      lines.push('\nTarget show: New project (use the exact followspot count in the script: FS1, FS2, FS3... with no limit).');
    }
    if (extraNotes) {
      lines.push(`\nAdditional notes:\n${extraNotes}`);
    }
    lines.push('\nStrict rules:');
    lines.push('- Valid "cmd" values: "fade_in", "snap_in", "iris_in", "fade_out", "snap_out", "iris_out", "slide", "standby", "adjust" (or "" if no action).');
    lines.push('- If a section or song has NO followspot cues (for example everything says "NO SPOT"), still include the section with "cues": [] (empty array). Do not invent empty cues.');
    lines.push('- When an active followspot turns to "NO SPOT" or off in a following cue, use "cmd": "fade_out" (or "snap_out" for a hard cut).');
    lines.push('- If the source document has no timecode or timings, leave "timecode": "" (do not use filler "00:00").');
    lines.push('- If a fade has 0s duration, use "snap_in" or "snap_out".');
    lines.push('- "intensity": "OFF", "FULL", or a percentage like "75%" (or "" if unchanged).');
    lines.push('- "time": fade duration like "2s", "0.5s", "0s".');
    lines.push('- "modifiers": optional array with "FROST" and/or "CTO" if indicated; otherwise [].');
    lines.push('- "flag": "none", "attention", or "critical".');
    lines.push('- If separate sheets exist per followspot (FS1, FS2), merge them into the same cue number.');
    lines.push('- Output only valid JSON with no commentary outside the object.');
  }

  const schemaTitle = project ? project.title : isEs ? 'Título de la obra' : 'Show title';
  lines.push(`
{
  "title": "${schemaTitle}",
  "venue": "${project?.venue || ''}",
  "sections": [
    {
      "title": "01 - ACT I",
      "cues": [
        {
          "num": "1",
          "timecode": "",
          "timeMode": "tc",
          "lxQ": "",
          "isVisual": false,
          "trigger": "...",
          "flag": "none",
          "notes": "",
          "spots": {
            "FS1": {
              "cmd": "fade_in",
              "target": "Protagonist",
              "pos": "DSC",
              "intensity": "FULL",
              "time": "2s",
              "size": "Half Body",
              "color": "L201",
              "modifiers": ["FROST"],
              "spotNotes": ""
            }
          }
        }
      ]
    }
  ]
}`);

  return lines.join('\n');
}

export function extractJsonBlock(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Parses an external AI JSON payload into the universal SpotCue rawDraft.
 * Also detects full .spotcue packages and workspace backups.
 */
export function parseAiJsonToRawDraft(rawText) {
  const parsed = extractJsonBlock(rawText);
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'INVALID_JSON' };
  }

  if (parsed.format === 'spotcue-workspace-backup') {
    return { ok: false, error: 'IS_WORKSPACE_BACKUP' };
  }

  if (
    parsed.format === 'spotcue-project' ||
    (parsed.project && Array.isArray(parsed.project.sections) && Array.isArray(parsed.project.cues))
  ) {
    return { ok: false, error: 'IS_SPOTCUE_PACKAGE', rawText: JSON.stringify(parsed) };
  }

  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  if (rawSections.length === 0 && !Array.isArray(parsed.cues)) {
    return { ok: false, error: 'NO_SECTIONS_OR_CUES' };
  }

  const sectionsToProcess =
    rawSections.length > 0
      ? rawSections
      : [{ title: '01 - IMPORTED CUES', cues: parsed.cues || [] }];

  // Collect exact spot keys without any 8-spot limit (ADR-11)
  const spotKeySet = new Set();
  sectionsToProcess.forEach((sec) => {
    (sec?.cues || []).forEach((c) => {
      Object.keys(c?.spots || {}).forEach((k) => {
        if (k && String(k).trim()) spotKeySet.add(String(k).trim());
      });
    });
  });

  const sortedSpotKeys = Array.from(spotKeySet).sort((a, b) => {
    const na = parseInt((a.match(/\d+/) || [999])[0], 10);
    const nb = parseInt((b.match(/\d+/) || [999])[0], 10);
    return na !== nb ? na - nb : a.localeCompare(b);
  });

  const spotOrder =
    sortedSpotKeys.length > 0
      ? sortedSpotKeys.map((k) => {
          const m = k.match(/^FS\s*(\d+)$/i);
          return {
            key: k,
            label: m ? `FS ${m[1]}` : k,
            targetSpotId: 'new'
          };
        })
      : [{ key: 'FS1', label: 'FS 1', targetSpotId: 'new' }];

  const sections = sectionsToProcess.map((rawSec, secIdx) => ({
    title: String(rawSec?.title || `Section ${secIdx + 1}`).trim(),
    cues: Array.isArray(rawSec?.cues) ? rawSec.cues : []
  }));

  return {
    ok: true,
    rawDraft: {
      title: String(parsed.title || 'Imported Cue Sheet').trim(),
      venue: String(parsed.venue || '').trim(),
      spotOrder,
      sections
    }
  };
}

function resolveMatchedSpotObject(spotEntry, targetProject) {
  if (!targetProject || !Array.isArray(targetProject.spots)) return null;
  if (spotEntry.targetSpotId && spotEntry.targetSpotId !== 'new' && spotEntry.targetSpotId !== 'ignore') {
    const direct = targetProject.spots.find((s) => s.id === spotEntry.targetSpotId);
    if (direct) return direct;
  }
  const cleanKey = String(spotEntry.key || '').trim().toLowerCase().replace(/\s+/g, '');
  const byName = targetProject.spots.find(
    (s) => String(s.name || '').trim().toLowerCase().replace(/\s+/g, '') === cleanKey
  );
  if (byName) return byName;
  const numMatch = cleanKey.match(/(\d+)/);
  if (numMatch) {
    const idx = parseInt(numMatch[1], 10) - 1;
    if (targetProject.spots[idx]) return targetProject.spots[idx];
  }
  return null;
}

function nextClosingCueNum(baseNum, usedSet) {
  const cleanBase = String(baseNum || '1').trim() || '1';
  let suffix = 1;
  while (usedSet.has(`${cleanBase}.${suffix}`)) {
    suffix += 1;
  }
  const chosen = `${cleanBase}.${suffix}`;
  usedSet.add(chosen);
  return chosen;
}

const ENTRY_COMMANDS = new Set(['fade_in', 'snap_in', 'iris_in']);

/**
 * Normalizes any rawDraft (from Spreadsheets, Word, Google Sheets, or AI JSON)
 * into a validated preview model ready for ImportPreviewStep & persistence.
 */
export function normalizeImportDraft(rawDraft, targetProject = null, options = {}) {
  if (!rawDraft || !Array.isArray(rawDraft.sections)) {
    return { ok: false, error: 'INVALID_DRAFT' };
  }

  // Backward-compatible resolution of autoCutMode ('new_cue' | 'next_cue' | 'off')
  let autoCutMode = 'new_cue';
  if (['new_cue', 'next_cue', 'off'].includes(options.autoCutMode)) {
    autoCutMode = options.autoCutMode;
  } else if (options.autoCutNoSpot === false) {
    autoCutMode = 'off';
  } else if (options.autoCutNoSpot === true) {
    autoCutMode = 'next_cue';
  }

  const addSectionClosingOut =
    options.addSectionClosingOut !== undefined
      ? Boolean(options.addSectionClosingOut)
      : true;
  const lang = options.lang === 'en' ? 'en' : 'es';
  const omitEmptyCues = options.omitEmptyCues !== false;
  const stripFillerZeroTime = options.stripFillerZeroTime !== false;
  const intensityFormat = options.intensityFormat || targetProject?.intensityFormat || 'off_full';
  const gelCatalog = Array.isArray(options.gelCatalog) ? options.gelCatalog : [];
  const checkCharactersAgainstTarget =
    options.checkCharactersAgainstTarget !== undefined
      ? Boolean(options.checkCharactersAgainstTarget)
      : Boolean(targetProject);

  const spots = (rawDraft.spotOrder || []).map((s, idx) => {
    const matched = targetProject ? resolveMatchedSpotObject(s, targetProject) : null;
    return {
      key: s.key || `FS${idx + 1}`,
      label: s.label || `FS ${idx + 1}`,
      targetSpotId: s.targetSpotId || (matched ? matched.id : 'new'),
      matchedSpotName: matched?.name || '',
      matchedSpotFrames: matched?.frames || []
    };
  });
  const spotLabelByKey = Object.fromEntries(spots.map((s) => [s.key, s.label]));

  // Pre-seed all existing cue numbers so auto-generated closing cues (e.g. 6.1) never collide
  const usedCueNums = new Set();
  rawDraft.sections.forEach((rawSec) => {
    (rawSec?.cues || []).forEach((rawCue) => {
      const n = String(rawCue?.num || rawCue?.qNumber || '').trim();
      if (n) usedCueNums.add(n);
    });
  });

  const isActiveByKey = Object.fromEntries(spots.map((s) => [s.key, false]));
  const missingGelsBySpotKey = {};
  const foundTargets = new Set();

  let totalRawCues = 0;
  let zeroTimeCount = 0;
  let implicitOutCount = 0;
  const implicitOutCueIds = new Set();
  let consecutiveFadeInSectionsCount = 0;
  let consecutiveFadeInSpotCount = 0;
  let autoClosingCueCount = 0;
  let fadeZeroConvertedCount = 0;
  let emptyCueCount = 0;

  const sections = [];
  const allCues = [];
  let lastCueRef = null; // { sectionId, sectionTitle, num, cueId }

  const makeAutoClosingCue = ({
    idSuffix,
    targetSectionId,
    baseNum,
    trigger,
    spotKeys,
    warningKind
  }) => {
    const num = nextClosingCueNum(baseNum, usedCueNums);
    const spotActions = {};
    const warnings = [];
    spotKeys.forEach((sk) => {
      spotActions[sk] = {
        cmd: 'fade_out',
        autoOff: true,
        target: '',
        pos: '',
        intensity: formatIntensityValue(0, intensityFormat),
        size: '',
        color: '',
        modifiers: '',
        time: '',
        spotNotes: ''
      };
      warnings.push({
        kind: warningKind,
        spotKey: sk,
        spotLabel: spotLabelByKey[sk] || sk
      });
    });
    autoClosingCueCount += 1;
    return {
      id: `imp-auto-${idSuffix}-${autoClosingCueCount}`,
      sectionId: targetSectionId,
      num,
      flag: 'none',
      timeMode: 'tc',
      rawTimecode: '',
      timecode: '',
      isVisual: false,
      trigger,
      lxQ: '',
      notes: '',
      spots: spotActions,
      warnings,
      hasActiveAction: true,
      isEmptyCue: false,
      isAutoClosingCue: true
    };
  };

  const insertCueAfterLastCueRef = (newCue) => {
    if (!lastCueRef) {
      allCues.push(newCue);
      return;
    }
    const idx = allCues.findIndex((c) => c.id === lastCueRef.cueId);
    if (idx === -1) allCues.push(newCue);
    else allCues.splice(idx + 1, 0, newCue);
  };

  rawDraft.sections.forEach((rawSec, secIdx) => {
    const secId = `imp-sec-${secIdx}`;
    const secTitle = String(rawSec?.title || `Section ${secIdx + 1}`).trim();
    sections.push({
      id: secId,
      title: secTitle
    });

    const rawCues = Array.isArray(rawSec?.cues) ? rawSec.cues : [];
    rawCues.forEach((rawCue, cueIdx) => {
      totalRawCues += 1;
      const cueId = `imp-cue-${secIdx}-${cueIdx}`;
      const cueNum = String(rawCue?.num || rawCue?.qNumber || totalRawCues).trim();
      usedCueNums.add(cueNum);
      const rawTc = String(rawCue?.timecode || '').trim();
      if (rawTc === '00:00' || rawTc === '00:00:00') zeroTimeCount += 1;
      const normalizedTc = rawTc ? normalizeTimecodeInput(rawTc) || rawTc : '';

      const warnings = [];
      const spotActions = {};
      let cueHasActiveAction = false;
      let cueHasMeaningfulSpotData = false;
      const rawSpots = rawCue?.spots && typeof rawCue.spots === 'object' ? rawCue.spots : {};

      const findRawSpotCell = (spKey) => {
        let rawCell = rawSpots[spKey];
        if (!rawCell) {
          const cleanSp = spKey.toLowerCase().replace(/\s+/g, '');
          const foundEntry = Object.entries(rawSpots).find(
            ([k]) => String(k).toLowerCase().replace(/\s+/g, '') === cleanSp
          );
          if (foundEntry) rawCell = foundEntry[1];
        }
        return rawCell && typeof rawCell === 'object' ? rawCell : null;
      };

      // Pre-check consecutive entry commands across a section boundary (e.g. 09 -> 10 -> 11, 34 -> 35)
      if (lastCueRef && lastCueRef.sectionId !== secId) {
        const overlappingEntryKeys = [];
        spots.forEach((sp) => {
          if (!isActiveByKey[sp.key]) return;
          const rawCell = findRawSpotCell(sp.key);
          if (!rawCell) return;
          const rawCmdStr = String(rawCell.cmd ?? rawCell.command ?? '').trim();
          const rawTime = rawCell.time ?? rawCell.dur ?? rawCell.duration ?? '';
          if (TRACK_MARKER_RE.test(rawCmdStr)) return;
          const { cmd } = normalizeCommand(rawCmdStr, rawTime);
          if (ENTRY_COMMANDS.has(cmd)) {
            overlappingEntryKeys.push(sp.key);
          }
        });

        if (overlappingEntryKeys.length > 0) {
          consecutiveFadeInSectionsCount += 1;
          consecutiveFadeInSpotCount += overlappingEntryKeys.length;
          if (addSectionClosingOut) {
            // Turn off every active spot at the close of the previous section so none remain hanging
            const activeClosingKeys = spots
              .filter((sp) => isActiveByKey[sp.key])
              .map((sp) => sp.key);
            const closingTrigger =
              lang === 'en'
                ? `End of ${lastCueRef.sectionTitle}`
                : `Fin de ${lastCueRef.sectionTitle}`;
            const closingCue = makeAutoClosingCue({
              idSuffix: `secclose-${secIdx}-${cueIdx}`,
              targetSectionId: lastCueRef.sectionId,
              baseNum: lastCueRef.num,
              trigger: closingTrigger,
              spotKeys: activeClosingKeys,
              warningKind: 'consecutive_fade_in'
            });
            insertCueAfterLastCueRef(closingCue);
            activeClosingKeys.forEach((sk) => {
              isActiveByKey[sk] = false;
            });
          } else {
            overlappingEntryKeys.forEach((sk) => {
              warnings.push({
                kind: 'consecutive_fade_in',
                spotKey: sk,
                spotLabel: spotLabelByKey[sk] || sk,
                prevSectionTitle: lastCueRef.sectionTitle
              });
            });
          }
        }
      }

      const implicitOutSpotKeys = [];

      spots.forEach((sp) => {
        const rawCell = findRawSpotCell(sp.key);
        if (!rawCell) return;

        const rawCmdStr = String(rawCell.cmd ?? rawCell.command ?? '').trim();
        const rawNote = String(rawCell.spotNotes ?? rawCell.note ?? '').trim();
        const rawTarget = String(rawCell.target ?? '').trim();
        const rawPos = String(rawCell.pos ?? rawCell.position ?? '').trim();
        const rawSize = String(rawCell.size ?? '').trim();
        const rawColor = String(rawCell.color ?? '').trim();
        const rawTime = rawCell.time ?? rawCell.dur ?? rawCell.duration ?? '';
        const rawInt = String(rawCell.intensity ?? '').trim();

        // Explicit tracking marker from SpotCue CSV round-trip
        if (TRACK_MARKER_RE.test(rawCmdStr)) {
          spotActions[sp.key] = {
            tracking: true,
            cmd: '',
            target: '',
            pos: '',
            intensity: '',
            size: '',
            color: '',
            modifiers: '',
            time: '',
            spotNotes: rawNote
          };
          cueHasMeaningfulSpotData = true;
          return;
        }

        const { cmd, convertedFromFade } = normalizeCommand(rawCmdStr, rawTime);
        const isNoSpotMarker =
          !cmd &&
          !rawTarget &&
          !rawPos &&
          !rawColor &&
          !rawSize &&
          (rawInt.toUpperCase() === 'OFF' || NO_SPOT_RE.test(rawNote));

        if (isNoSpotMarker) {
          if (isActiveByKey[sp.key]) {
            implicitOutCount += 1;
            implicitOutCueIds.add(cueId);
            implicitOutSpotKeys.push(sp.key);

            if (autoCutMode === 'next_cue') {
              warnings.push({
                kind: 'no_spot_cut',
                spotKey: sp.key,
                spotLabel: sp.label
              });
              spotActions[sp.key] = {
                cmd: 'fade_out',
                autoOff: true,
                target: '',
                pos: '',
                intensity: formatIntensityValue(0, intensityFormat),
                size: '',
                color: '',
                modifiers: '',
                time: '',
                spotNotes: ''
              };
              cueHasActiveAction = true;
              cueHasMeaningfulSpotData = true;
            } else if (autoCutMode === 'off') {
              warnings.push({
                kind: 'no_spot_cut',
                spotKey: sp.key,
                spotLabel: sp.label
              });
              spotActions[sp.key] = {
                noSpotQuiet: true,
                cmd: '',
                target: '',
                pos: '',
                intensity: '',
                size: '',
                color: '',
                modifiers: '',
                time: '',
                spotNotes: rawNote
              };
            } else {
              // 'new_cue' keeps this cell quiet; the closing cue will be inserted separately
              spotActions[sp.key] = {
                noSpotQuiet: true,
                cmd: '',
                target: '',
                pos: '',
                intensity: '',
                size: '',
                color: '',
                modifiers: '',
                time: '',
                spotNotes: rawNote
              };
            }
            isActiveByKey[sp.key] = false;
          } else {
            spotActions[sp.key] = {
              noSpotQuiet: true,
              cmd: '',
              target: '',
              pos: '',
              intensity: '',
              size: '',
              color: '',
              modifiers: '',
              time: '',
              spotNotes: rawNote
            };
          }
          return;
        }

        if (convertedFromFade) {
          fadeZeroConvertedCount += 1;
          warnings.push({
            kind: 'fade_zero_snap',
            spotKey: sp.key,
            spotLabel: sp.label,
            from: convertedFromFade,
            to: cmd
          });
        }

        if (rawTarget) foundTargets.add(rawTarget);

        let intensity = formatIntensityValue(rawInt, intensityFormat);
        if (!intensity && (cmd === 'fade_out' || cmd === 'snap_out' || cmd === 'iris_out')) {
          intensity = formatIntensityValue(0, intensityFormat);
        }

        const durNum = parseDurationSeconds(rawTime);
        const timeStr = durNum !== null ? formatDurationSeconds(durNum) : '';
        const sizeStr = normalizeBeamSize(rawSize, targetProject?.beamSizes);
        const colorParsed = parseColorAndModifiers(rawColor, rawCell.modifiers, gelCatalog);

        // Missing gel check when mapped to an existing followspot with a Boomerang
        let missingGel = false;
        if (
          colorParsed.color &&
          colorParsed.color !== 'Open' &&
          sp.matchedSpotFrames.length > 0
        ) {
          const existsInBoom = sp.matchedSpotFrames.some(
            (f) => String(f?.code || '').trim().toUpperCase() === colorParsed.color.toUpperCase()
          );
          if (!existsInBoom) {
            missingGel = true;
            if (!missingGelsBySpotKey[sp.key]) missingGelsBySpotKey[sp.key] = [];
            if (!missingGelsBySpotKey[sp.key].some((g) => g.code.toUpperCase() === colorParsed.color.toUpperCase())) {
              missingGelsBySpotKey[sp.key].push({
                code: colorParsed.color,
                catalogMatch: colorParsed.matchedCatalog || null
              });
            }
            warnings.push({
              kind: 'missing_gel',
              spotKey: sp.key,
              spotLabel: sp.label,
              targetSpotName: sp.matchedSpotName || sp.label,
              gelCode: colorParsed.color
            });
          }
        }

        const meta = cmd ? COMMANDS_META[cmd] : null;
        if (meta?.turnsOn) isActiveByKey[sp.key] = true;
        else if (meta?.turnsOff) isActiveByKey[sp.key] = false;

        if (cmd) cueHasActiveAction = true;
        const cleanNote = NO_SPOT_RE.test(rawNote) && !cmd && !rawTarget ? '' : rawNote;
        if (cmd || rawTarget || rawPos || colorParsed.color || sizeStr || colorParsed.modifiers || cleanNote) {
          cueHasMeaningfulSpotData = true;
        }

        spotActions[sp.key] = {
          cmd,
          convertedFromFade,
          target: rawTarget,
          pos: rawPos,
          intensity,
          size: sizeStr,
          color: colorParsed.color,
          missingGel,
          modifiers: colorParsed.modifiers,
          modifiersList: colorParsed.modifiersList,
          time: timeStr,
          spotNotes: cleanNote
        };
      });

      // Emit a dedicated closing cue for implicit NO SPOT cuts when autoCutMode === 'new_cue'
      if (autoCutMode === 'new_cue' && implicitOutSpotKeys.length > 0 && lastCueRef) {
        const isDifferentSection = lastCueRef.sectionId !== secId;
        const closingTrigger = isDifferentSection
          ? lang === 'en'
            ? `End of ${lastCueRef.sectionTitle}`
            : `Fin de ${lastCueRef.sectionTitle}`
          : lang === 'en'
            ? 'Pre-cue fade out'
            : 'Apagado previo';
        const closingCue = makeAutoClosingCue({
          idSuffix: `nospot-${secIdx}-${cueIdx}`,
          targetSectionId: isDifferentSection ? lastCueRef.sectionId : secId,
          baseNum: lastCueRef.num,
          trigger: closingTrigger,
          spotKeys: implicitOutSpotKeys,
          warningKind: 'no_spot_cut'
        });
        if (isDifferentSection) {
          insertCueAfterLastCueRef(closingCue);
        } else {
          // Insert directly before the current cue in the same section
          allCues.push(closingCue);
        }
      }

      const lxQ = String(rawCue?.lxQ ?? rawCue?.lxCue ?? '').trim();
      const notes = String(rawCue?.notes ?? '').trim();
      const isEmptyCue = !cueHasMeaningfulSpotData && !lxQ && !notes;
      if (isEmptyCue) emptyCueCount += 1;

      allCues.push({
        id: cueId,
        sectionId: secId,
        num: cueNum,
        flag: ['attention', 'critical'].includes(rawCue?.flag) ? rawCue.flag : 'none',
        timeMode: rawCue?.timeMode === 'rel' ? 'rel' : 'tc',
        rawTimecode: rawTc,
        timecode: normalizedTc,
        isVisual: Boolean(rawCue?.isVisual),
        trigger: String(rawCue?.trigger || '').trim(),
        lxQ,
        notes,
        spots: spotActions,
        warnings,
        hasActiveAction: cueHasActiveAction,
        isEmptyCue
      });

      if (!isEmptyCue) {
        lastCueRef = {
          cueId,
          sectionId: secId,
          sectionTitle: secTitle,
          num: cueNum
        };
      }
    });
  });

  const fillerZeroDetected = totalRawCues > 0 && zeroTimeCount / totalRawCues >= 0.8;
  const cuesAfterTimeClean = allCues.map((c) => {
    if (fillerZeroDetected && stripFillerZeroTime && (c.rawTimecode === '00:00' || c.rawTimecode === '00:00:00')) {
      return { ...c, timecode: '' };
    }
    return c;
  });

  const finalCues = omitEmptyCues
    ? cuesAfterTimeClean.filter((c) => !c.isEmptyCue)
    : cuesAfterTimeClean;

  const cueCountBySec = new Map();
  finalCues.forEach((c) => {
    cueCountBySec.set(c.sectionId, (cueCountBySec.get(c.sectionId) || 0) + 1);
  });

  const sectionsWithCounts = sections.map((s) => ({
    ...s,
    cueCount: cueCountBySec.get(s.id) || 0
  }));

  const emptySectionsKeptCount = sectionsWithCounts.filter((s) => s.cueCount === 0).length;

  const existingCharNames = checkCharactersAgainstTarget
    ? new Set((targetProject?.characters || []).map((c) => String(c.name || '').trim().toLowerCase()))
    : new Set();

  const newCharacters = Array.from(foundTargets)
    .filter((name) => !existingCharNames.has(name.toLowerCase()))
    .map((name) => ({
      name,
      isNumeric: isNumericTargetName(name)
    }));

  const missingGelCount = Object.values(missingGelsBySpotKey).reduce(
    (sum, list) => sum + list.length,
    0
  );

  return {
    ok: true,
    title: String(rawDraft.title || targetProject?.title || 'Imported Cue Sheet').trim(),
    venue: String(rawDraft.venue || targetProject?.venue || '').trim(),
    spots,
    sections: sectionsWithCounts,
    cues: finalCues,
    newCharacters,
    missingGelsBySpotKey,
    missingGelCount,
    totalRawCues,
    zeroTimeCount,
    fillerZeroDetected,
    implicitOutCount,
    implicitOutCueCount: implicitOutCueIds.size,
    consecutiveFadeInSectionsCount,
    consecutiveFadeInSpotCount,
    autoClosingCueCount,
    fadeZeroConvertedCount,
    emptyCueCount,
    emptySectionsKeptCount
  };
}
