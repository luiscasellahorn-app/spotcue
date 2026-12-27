// Pure header detection, layout inference, bilingual column mapping, and sheet-to-draft conversion.

export const GLOBAL_FIELD_ROLES = Object.freeze([
  'section',
  'num',
  'time',
  'lx',
  'visual',
  'trigger',
  'cueNote',
  'spotName'
]);

export const SPOT_FIELD_ROLES = Object.freeze([
  'cmd',
  'target',
  'pos',
  'intensity',
  'dur',
  'size',
  'color',
  'modifiers',
  'spotNotes'
]);

const GLOBAL_PATTERNS = [
  { role: 'section', re: /^(secci[oó]n|section|act[oa]?|escena|scene|bloque|block|song|canc[ií][oó]n|number|n[uú]mero musical)$/i },
  { role: 'num', re: /^(q#?|cue|cue\s*#|cue\s*no\.?|n[uú]mero|n[uú]m\.?|n°|nº|num|number|n[uú]mero de cue|cue\s*number)$/i },
  { role: 'time', re: /^(time|timecode|tc|tiempo|hora|rel|elapsed|clock|momento|time\s*code|minuto)$/i },
  { role: 'lx', re: /^(lx|lx\s*q|lx\s*cue|lx\s*ref|referencia\s*lx|lighting\s*cue|light\s*q|luz|mesa|consola)$/i },
  { role: 'visual', re: /^(visual|vis|is\s*visual|marca\s*visual)$/i },
  { role: 'trigger', re: /^(trigger|pie|pie\s*de\s*entrada|referencia|call|cue\s*call|lyric|letra|texto|entrada|music\s*cue|go\s*on|cuando)$/i },
  { role: 'cueNote', re: /^(notes?|notas?|nota\s*general(\s*del\s*cue)?|general\s*(cue\s*)?notes?|obs\.?|observaci[oó]n|observaciones|comments?|comentarios?)$/i },
  { role: 'spotName', re: /^(spot|followspot|seguidor|ca[ñn][oó]n|fs|unit|equipo|spot\s*name|nombre\s*del\s*seguidor)$/i }
];

const SPOT_FIELD_PATTERNS = [
  { role: 'cmd', re: /^(cmd|command|action|acci[oó]n|operaci[oó]n|orden|status|estado|act|go|in\/out)$/i },
  { role: 'target', re: /^(target|obj|objetivo|character|personaje|actor|performer|artista|talent|subject|quien|qui[eé]n|soloist|pickup|pick\s*up)$/i },
  { role: 'pos', re: /^(pos|position|posici[oó]n|area|área|zona|mark|marca|stage|escenario|ubicación|ubicacion|location)$/i },
  { role: 'intensity', re: /^(int|intensity|intensidad|dim|dimmer|level|nivel|%|pct|brightness)$/i },
  { role: 'dur', re: /^(dur|duration|duraci[oó]n|fade|fade\s*time|speed|tiempo|count|sec|segs?|time)$/i },
  { role: 'size', re: /^(size|beam|beam\s*size|tama[ñn]o|haz|iris|frame\s*size|shot|plano|edge)$/i },
  { role: 'color', re: /^(colou?r|gel|frame|filtro|gelatina|boomerang|col)$/i },
  { role: 'modifiers', re: /^(mod|mods|modifiers?|modificadores?|frost|cto|diffus|difusor|fx)$/i },
  { role: 'spotNotes', re: /^(fs\s*note|spot\s*note|spot\s*notes?|nota(\s*del\s*seguidor)?|note|notes|obs\.?|observaciones?|comment|comentario)$/i }
];

const SPOT_PREFIX_RE = /^(?:(?:fs|follow\s*spot|followspot|spot|seguidor|ca[ñn][oó]n|sp)\s*[-#]?\s*(\d+|[a-z](?=\s|$)))(?:\s*\([^)]*\))?\s*[-:·/]?\s*(.*)$/i;

function normalizeSpotKey(rawToken) {
  const clean = String(rawToken || '').trim().toUpperCase();
  if (/^\d+$/.test(clean)) return `FS${clean}`;
  return `FS_${clean}`;
}

function formatSpotLabel(spotKey) {
  const m = String(spotKey || '').match(/^FS(\d+)$/i);
  if (m) return `FS ${m[1]}`;
  return String(spotKey || '').replace(/^FS_/, 'FS ');
}

function matchPatternList(text, list) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return null;
  for (const item of list) {
    if (item.re.test(clean)) return item.role;
  }
  return null;
}

function matchSingleColumnHeader(rawHeader) {
  const clean = String(rawHeader || '').trim().replace(/\s+/g, ' ');
  if (!clean) return { role: 'ignore', spotKey: null };

  // First try spot-prefixed header: "FS 1 (Charly) Target", "Spot 2 Color", "Seguidor 1 Acción"
  const prefixMatch = clean.match(SPOT_PREFIX_RE);
  if (prefixMatch) {
    const token = prefixMatch[1];
    const rest = prefixMatch[2].trim();
    const spotKey = normalizeSpotKey(token);
    if (!rest) {
      return { role: 'cmd', spotKey };
    }
    const fieldRole = matchPatternList(rest, SPOT_FIELD_PATTERNS);
    if (fieldRole) {
      return { role: fieldRole, spotKey };
    }
    // Partial fallback inside spot column
    const low = rest.toLowerCase();
    if (/acci|cmd|action|command/.test(low)) return { role: 'cmd', spotKey };
    if (/obj|target|person|actor|char/.test(low)) return { role: 'target', spotKey };
    if (/pos|mark|zone|ubic/.test(low)) return { role: 'pos', spotKey };
    if (/int|dim|nivel|level/.test(low)) return { role: 'intensity', spotKey };
    if (/dur|fade|time|tiempo/.test(low)) return { role: 'dur', spotKey };
    if (/size|tama|beam|iris/.test(low)) return { role: 'size', spotKey };
    if (/col|gel|frame|filtro/.test(low)) return { role: 'color', spotKey };
    if (/mod|frost|cto/.test(low)) return { role: 'modifiers', spotKey };
    if (/not|obs|comment/.test(low)) return { role: 'spotNotes', spotKey };
    return { role: 'ignore', spotKey: null };
  }

  // Exact global field match
  const globalRole = matchPatternList(clean, GLOBAL_PATTERNS);
  if (globalRole) return { role: globalRole, spotKey: null };

  // Unprefixed spot field match (useful for "By row" or "1 followspot" sheets)
  const spotRole = matchPatternList(clean, SPOT_FIELD_PATTERNS);
  if (spotRole) return { role: spotRole, spotKey: '__DEFAULT__' };

  // Loose global matches
  const low = clean.toLowerCase();
  if (/secci|section|act/.test(low)) return { role: 'section', spotKey: null };
  if (/pie|trigger/.test(low)) return { role: 'trigger', spotKey: null };
  if (/nota\s*general|cue\s*note/.test(low)) return { role: 'cueNote', spotKey: null };
  if (/nota.*seguidor|spot\s*note|fs\s*note/.test(low)) return { role: 'spotNotes', spotKey: '__DEFAULT__' };
  if (/lx/.test(low)) return { role: 'lx', spotKey: null };
  if (/timecode|tiempo|\btc\b/.test(low)) return { role: 'time', spotKey: null };
  if (/^cue|\bq#/.test(low)) return { role: 'num', spotKey: null };

  return { role: 'ignore', spotKey: null };
}

/**
 * Finds the best header row index (0-based) within the first 10 rows.
 */
export function detectHeaderRowIndex(rows = []) {
  const limit = Math.min(rows.length, 10);
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < limit; i += 1) {
    const row = rows[i] || [];
    const nonEmpty = row.filter((c) => String(c || '').trim() !== '').length;
    if (nonEmpty < 2) continue;

    let recognized = 0;
    row.forEach((cell) => {
      const m = matchSingleColumnHeader(cell);
      if (m.role !== 'ignore') recognized += 1;
    });

    const score = recognized * 3 + Math.min(nonEmpty, 12) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Infers spreadsheet layout: 'columns' | 'rows' | 'single'.
 */
export function detectSpreadsheetLayout(headerRow = []) {
  const matches = headerRow.map((cell) => matchSingleColumnHeader(cell));
  const hasSpotNameCol = matches.some((m) => m.role === 'spotName');
  const namedSpotKeys = new Set(
    matches.map((m) => m.spotKey).filter((k) => k && k !== '__DEFAULT__')
  );

  if (namedSpotKeys.size >= 2) return 'columns';
  if (hasSpotNameCol) return 'rows';
  if (namedSpotKeys.size === 1) return 'columns';
  return 'single';
}

/**
 * Auto-maps header columns based on detected or chosen layout.
 */
export function autoMapColumns(headerRow = [], layout = 'columns') {
  return headerRow.map((rawHeader, colIndex) => {
    const m = matchSingleColumnHeader(rawHeader);
    let role = m.role;
    let spotKey = m.spotKey;

    if (layout === 'rows') {
      if (spotKey && spotKey !== '__DEFAULT__') {
        spotKey = '__DEFAULT__';
      }
    } else if (layout === 'single') {
      if (role === 'spotName') {
        role = 'ignore';
        spotKey = null;
      } else if (spotKey) {
        spotKey = 'FS1';
      }
    } else if (spotKey === '__DEFAULT__') {
      spotKey = 'FS1';
    }

    return {
      colIndex,
      header: String(rawHeader || '').trim(),
      role: role || 'ignore',
      spotKey: SPOT_FIELD_ROLES.includes(role) ? spotKey || 'FS1' : null
    };
  });
}

function matchActiveSpotId(rawLabel, activeSpots = []) {
  if (!Array.isArray(activeSpots) || activeSpots.length === 0) return 'new';
  const clean = String(rawLabel || '').trim().toLowerCase().replace(/\s+/g, '');
  const byName = activeSpots.find(
    (s) => String(s.name || '').trim().toLowerCase().replace(/\s+/g, '') === clean
  );
  if (byName) return byName.id;
  const numMatch = clean.match(/(\d+)/);
  if (numMatch) {
    const num = parseInt(numMatch[1], 10);
    const byNumName = activeSpots.find((s) => {
      const sm = String(s.name || '').match(/(\d+)/);
      return sm && parseInt(sm[1], 10) === num;
    });
    if (byNumName) return byNumName.id;
    if (activeSpots[num - 1]) return activeSpots[num - 1].id;
  }
  return 'new';
}

/**
 * Extracts detected followspots for user matching in the Mapping step.
 * No artificial 8-spot limit (ADR-11).
 */
export function extractDetectedSpots(
  colMappings = [],
  rows = [],
  headerRowIdx = 0,
  layout = 'columns',
  activeSpots = []
) {
  if (layout === 'single') {
    return [
      {
        key: 'FS1',
        label: 'FS 1',
        matchTargetId: activeSpots[0]?.id || 'new'
      }
    ];
  }

  if (layout === 'rows') {
    const spotCol = colMappings.find((m) => m.role === 'spotName');
    const seen = new Map();
    if (spotCol) {
      for (let r = headerRowIdx + 1; r < rows.length; r += 1) {
        const val = String(rows[r]?.[spotCol.colIndex] || '').trim();
        if (!val) continue;
        const key = normalizeSpotKey(val.replace(/^(fs|spot|seguidor|followspot)\s*/i, '') || val);
        if (!seen.has(key)) {
          seen.set(key, val);
        }
      }
    }
    if (seen.size === 0) {
      return [{ key: 'FS1', label: 'FS 1', matchTargetId: activeSpots[0]?.id || 'new' }];
    }
    return Array.from(seen.entries())
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([key, rawLabel]) => ({
        key,
        label: rawLabel || formatSpotLabel(key),
        matchTargetId: matchActiveSpotId(rawLabel || key, activeSpots)
      }));
  }

  // 'columns' layout
  const keys = new Set();
  colMappings.forEach((m) => {
    if (SPOT_FIELD_ROLES.includes(m.role) && m.spotKey && m.spotKey !== '__DEFAULT__') {
      keys.add(m.spotKey);
    }
  });
  if (keys.size === 0) {
    return [{ key: 'FS1', label: 'FS 1', matchTargetId: activeSpots[0]?.id || 'new' }];
  }
  return Array.from(keys)
    .sort((a, b) => {
      const na = parseInt((a.match(/\d+/) || [999])[0], 10);
      const nb = parseInt((b.match(/\d+/) || [999])[0], 10);
      return na !== nb ? na - nb : a.localeCompare(b);
    })
    .map((key) => ({
      key,
      label: formatSpotLabel(key),
      matchTargetId: matchActiveSpotId(formatSpotLabel(key), activeSpots)
    }));
}

export function isSectionSeparatorRow(row = [], colMappings = []) {
  const nonEmptyEntries = row
    .map((cell, idx) => ({ idx, val: String(cell || '').trim() }))
    .filter((x) => x.val !== '');
  if (nonEmptyEntries.length !== 1) return false;

  const entry = nonEmptyEntries[0];
  const mapping = colMappings.find((m) => m.colIndex === entry.idx);
  // Don't treat a solitary cue number or action as a section header
  if (mapping && mapping.role === 'num' && /^\d+(\.\d+)?$/.test(entry.val)) return false;
  if (mapping && SPOT_FIELD_ROLES.includes(mapping.role)) return false;
  return entry.val.length >= 2;
}

function assignSpotField(cellObj, role, rawVal) {
  const val = String(rawVal ?? '').trim();
  if (!val) return;
  if (role === 'cmd') cellObj.cmd = val;
  else if (role === 'target') cellObj.target = val;
  else if (role === 'pos') cellObj.pos = val;
  else if (role === 'intensity') cellObj.intensity = val;
  else if (role === 'dur') cellObj.time = val;
  else if (role === 'size') cellObj.size = val;
  else if (role === 'color') cellObj.color = val;
  else if (role === 'modifiers') {
    const prev = cellObj.modifiers ? `${cellObj.modifiers},` : '';
    cellObj.modifiers = `${prev}${val}`;
  } else if (role === 'spotNotes') cellObj.spotNotes = val;
}

function parseVisualFlag(val) {
  const low = String(val || '').trim().toLowerCase();
  return ['visual', 'vis', 'yes', 'si', 'sí', 'true', '1', 'x', '✓'].includes(low);
}

/**
 * Converts a mapped spreadsheet into the universal SpotCue rawDraft shape
 * shared with the AI JSON parser.
 */
export function buildRawDraftFromSheet({
  rows = [],
  headerRowIdx = 0,
  detectSections = true,
  layout = 'columns',
  colMappings = [],
  spotLinks = [],
  singleSpotTarget = 'new',
  title = 'Imported Cue Sheet',
  venue = ''
}) {
  const activeMappings = colMappings.filter((m) => m.role && m.role !== 'ignore');
  const linkByKey = new Map(spotLinks.map((s) => [s.key, s]));

  const spotOrder =
    layout === 'single'
      ? [{ key: 'FS1', label: 'FS 1', targetSpotId: singleSpotTarget || 'new' }]
      : spotLinks
          .filter((s) => s.matchTargetId !== 'ignore')
          .map((s) => ({
            key: s.key,
            label: s.label || formatSpotLabel(s.key),
            targetSpotId: s.matchTargetId || 'new'
          }));

  const allowedSpotKeys = new Set(spotOrder.map((s) => s.key));

  const sections = [];
  const sectionByTitle = new Map();
  let currentSec = null;

  const ensureSection = (secTitle) => {
    const clean = String(secTitle || '').trim() || '01 - Section 1';
    if (sectionByTitle.has(clean)) {
      currentSec = sectionByTitle.get(clean);
      return currentSec;
    }
    const created = { title: clean, cues: [] };
    sections.push(created);
    sectionByTitle.set(clean, created);
    currentSec = created;
    return created;
  };

  const cueByKey = new Map(); // used in 'rows' layout to group actions by (secTitle, cueNum)

  for (let r = headerRowIdx + 1; r < rows.length; r += 1) {
    const row = rows[r] || [];
    if (!row.some((c) => String(c || '').trim() !== '')) continue;

    if (detectSections && isSectionSeparatorRow(row, activeMappings)) {
      const onlyVal = row.find((c) => String(c || '').trim() !== '');
      ensureSection(onlyVal);
      continue;
    }

    let secTitle = '';
    const global = {
      num: '',
      timecode: '',
      lxQ: '',
      isVisual: false,
      trigger: '',
      notes: '',
      flag: 'none'
    };
    let rowSpotLabel = '';
    const spotsPayload = {};

    activeMappings.forEach((m) => {
      const rawVal = row[m.colIndex];
      if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return;
      const val = String(rawVal).trim();

      if (m.role === 'section') secTitle = val;
      else if (m.role === 'num') global.num = val;
      else if (m.role === 'time') global.timecode = val;
      else if (m.role === 'lx') global.lxQ = val;
      else if (m.role === 'visual') global.isVisual = parseVisualFlag(val);
      else if (m.role === 'trigger') global.trigger = val;
      else if (m.role === 'cueNote') global.notes = val;
      else if (m.role === 'spotName') rowSpotLabel = val;
      else if (SPOT_FIELD_ROLES.includes(m.role)) {
        const key =
          layout === 'single'
            ? 'FS1'
            : layout === 'rows'
              ? '__ROW__'
              : m.spotKey || 'FS1';
        if (!spotsPayload[key]) spotsPayload[key] = {};
        assignSpotField(spotsPayload[key], m.role, val);
      }
    });

    const targetSec = secTitle ? ensureSection(secTitle) : currentSec || ensureSection('01 - Act I');

    if (layout === 'rows') {
      const rawKey = rowSpotLabel
        ? normalizeSpotKey(rowSpotLabel.replace(/^(fs|spot|seguidor|followspot)\s*/i, '') || rowSpotLabel)
        : spotOrder[0]?.key || 'FS1';
      if (!allowedSpotKeys.has(rawKey)) continue;

      const rowCell = spotsPayload.__ROW__ || {};
      const cueKey = global.num ? `${targetSec.title}||${global.num}` : `${targetSec.title}||__row_${r}`;
      let cue = cueByKey.get(cueKey);
      if (!cue) {
        cue = {
          num: global.num || String(targetSec.cues.length + 1),
          timecode: global.timecode,
          timeMode: 'tc',
          lxQ: global.lxQ,
          isVisual: global.isVisual,
          trigger: global.trigger,
          notes: global.notes,
          flag: 'none',
          spots: {}
        };
        cueByKey.set(cueKey, cue);
        targetSec.cues.push(cue);
      } else {
        if (!cue.timecode && global.timecode) cue.timecode = global.timecode;
        if (!cue.lxQ && global.lxQ) cue.lxQ = global.lxQ;
        if (!cue.isVisual && global.isVisual) cue.isVisual = true;
        if (!cue.trigger && global.trigger) cue.trigger = global.trigger;
        if (!cue.notes && global.notes) cue.notes = global.notes;
      }
      if (Object.keys(rowCell).length > 0) {
        cue.spots[rawKey] = { ...(cue.spots[rawKey] || {}), ...rowCell };
      }
    } else {
      const filteredSpots = {};
      Object.entries(spotsPayload).forEach(([sk, cell]) => {
        if (!allowedSpotKeys.has(sk)) return;
        const link = linkByKey.get(sk);
        if (link && link.matchTargetId === 'ignore') return;
        filteredSpots[sk] = cell;
      });
      targetSec.cues.push({
        num: global.num || '',
        timecode: global.timecode,
        timeMode: 'tc',
        lxQ: global.lxQ,
        isVisual: global.isVisual,
        trigger: global.trigger,
        notes: global.notes,
        flag: 'none',
        spots: filteredSpots
      });
    }
  }

  return {
    title: String(title || 'Imported Cue Sheet').trim(),
    venue: String(venue || '').trim(),
    spotOrder,
    sections
  };
}
