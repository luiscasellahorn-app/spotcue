import {
  computeProjectTracking,
  formatTargetDisplay,
  getOrderedCues
} from './tracking.js';
import {
  parseTimecodeToSeconds,
  formatSecondsToTimecode
} from './timecode.js';
import { formatIntensityValue } from './intensity.js';
import {
  formatPrintColor,
  computeLayoutMetrics
} from './printLayout.js';
import { sanitizeOperatorForPublic } from './privacy.js';
import { es, BEAM_SIZE_TRANSLATIONS_ES } from '../i18n/es.js';
import { en, BEAM_SIZE_TRANSLATIONS_EN } from '../i18n/en.js';

export const READING_WPS = Object.freeze({
  slow: 1.8,
  normal: 2.4,
  fast: 3.2
});

export const CALLING_FIELD_KEYS = Object.freeze([
  'target',
  'pos',
  'spotNotes',
  'size',
  'intensity',
  'color',
  'time'
]);

export const CALLING_TWO_LINES_PRESET = Object.freeze([
  Object.freeze({ key: 'target', line: 1, enabled: true }),
  Object.freeze({ key: 'pos', line: 1, enabled: true }),
  Object.freeze({ key: 'spotNotes', line: 1, enabled: true }),
  Object.freeze({ key: 'size', line: 2, enabled: true }),
  Object.freeze({ key: 'intensity', line: 2, enabled: true }),
  Object.freeze({ key: 'color', line: 2, enabled: true }),
  Object.freeze({ key: 'time', line: 2, enabled: true })
]);

export const CALLING_SINGLE_LINE_PRESET = Object.freeze([
  Object.freeze({ key: 'target', line: 1, enabled: true }),
  Object.freeze({ key: 'pos', line: 1, enabled: true }),
  Object.freeze({ key: 'size', line: 1, enabled: true }),
  Object.freeze({ key: 'intensity', line: 1, enabled: true }),
  Object.freeze({ key: 'color', line: 1, enabled: true }),
  Object.freeze({ key: 'time', line: 1, enabled: true }),
  Object.freeze({ key: 'spotNotes', line: 1, enabled: true })
]);

export const DEFAULT_CALLING_OPTIONS = Object.freeze({
  spotLabelMode: 'id',
  groupingMode: 'smart',
  warningMode: 'smart',
  warningLeadSec: 30,
  standbyEnabled: true,
  standbyLeadSec: 10,
  respectManualStandby: true,
  leadTimeCalcMode: 'reading_compensated',
  readingPace: 'normal',
  timelineMode: 'interleaved',
  goStyle: 'concise',
  speakCountdown: true,
  adjustDeltaOnly: true,
  showCheckboxes: true,
  showLx: true,
  showTrigger: true,
  showCueNotes: true,
  fieldsConfig: CALLING_TWO_LINES_PRESET
});

const STANDARD_BEAM_CANONICAL = Object.freeze({
  pinspot: 'Pinspot',
  pin: 'Pinspot',
  head: 'Head',
  'head & shoulders': 'Head & Shoulders',
  'h&s': 'Head & Shoulders',
  bust: 'Bust',
  'half body': 'Half Body',
  hb: 'Half Body',
  waist: 'Waist',
  wst: 'Waist',
  'three-quarter': 'Three-Quarter',
  '3/4': 'Three-Quarter',
  'full body': 'Full Body',
  fb: 'Full Body',
  'full stage': 'Full Stage',
  stage: 'Full Stage'
});

function getDict(lang = 'es') {
  return lang === 'en' ? en : es;
}

function getCommandWord(cmd, lang = 'es') {
  const dict = getDict(lang);
  const label = dict.commands?.[cmd];
  return label ? label.toUpperCase() : String(cmd || '').toUpperCase();
}

function formatBeamText(raw, lang = 'es') {
  if (!raw) return '';
  const str = typeof raw === 'object' ? raw.label || raw.code || '' : String(raw);
  const trimmed = str.trim();
  if (!trimmed) return '';
  const table = lang === 'es' ? BEAM_SIZE_TRANSLATIONS_ES : BEAM_SIZE_TRANSLATIONS_EN;
  const canonical = STANDARD_BEAM_CANONICAL[trimmed.toLowerCase()];
  if (canonical) return table[canonical] || canonical;
  return table[trimmed] || trimmed;
}

export function getCommandKind(cmd) {
  switch (cmd) {
    case 'fade_in':
    case 'snap_in':
    case 'iris_in':
      return 'entry';
    case 'fade_out':
    case 'snap_out':
    case 'iris_out':
      return 'exit';
    case 'standby':
      return 'standby';
    case 'slide':
    case 'adjust':
      return 'change';
    default:
      return '';
  }
}

export function cloneCallingFields(list = CALLING_TWO_LINES_PRESET) {
  const source = Array.isArray(list) && list.length > 0 ? list : CALLING_TWO_LINES_PRESET;
  const seen = new Set();
  const normalized = [];

  source.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    if (!CALLING_FIELD_KEYS.includes(item.key) || seen.has(item.key)) return;
    seen.add(item.key);
    normalized.push({
      key: item.key,
      line: item.line === 2 ? 2 : 1,
      enabled: item.enabled !== undefined ? Boolean(item.enabled) : true
    });
  });

  CALLING_TWO_LINES_PRESET.forEach((def) => {
    if (!seen.has(def.key)) {
      normalized.push({ ...def });
    }
  });

  return normalized;
}

export function normalizeCallingOptions(raw = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    spotLabelMode: ['id', 'operator', 'both'].includes(src.spotLabelMode)
      ? src.spotLabelMode
      : DEFAULT_CALLING_OPTIONS.spotLabelMode,
    groupingMode: ['smart', 'identical', 'none'].includes(src.groupingMode)
      ? src.groupingMode
      : DEFAULT_CALLING_OPTIONS.groupingMode,
    warningMode: ['off', 'smart', 'all'].includes(src.warningMode)
      ? src.warningMode
      : DEFAULT_CALLING_OPTIONS.warningMode,
    warningLeadSec: [20, 30, 45, 60].includes(Number(src.warningLeadSec))
      ? Number(src.warningLeadSec)
      : DEFAULT_CALLING_OPTIONS.warningLeadSec,
    standbyEnabled:
      src.standbyEnabled !== undefined
        ? Boolean(src.standbyEnabled)
        : DEFAULT_CALLING_OPTIONS.standbyEnabled,
    standbyLeadSec: [5, 10, 15, 20].includes(Number(src.standbyLeadSec))
      ? Number(src.standbyLeadSec)
      : DEFAULT_CALLING_OPTIONS.standbyLeadSec,
    respectManualStandby:
      src.respectManualStandby !== undefined
        ? Boolean(src.respectManualStandby)
        : DEFAULT_CALLING_OPTIONS.respectManualStandby,
    leadTimeCalcMode: ['exact', 'reading_compensated'].includes(src.leadTimeCalcMode)
      ? src.leadTimeCalcMode
      : DEFAULT_CALLING_OPTIONS.leadTimeCalcMode,
    readingPace: ['slow', 'normal', 'fast'].includes(src.readingPace)
      ? src.readingPace
      : DEFAULT_CALLING_OPTIONS.readingPace,
    timelineMode: ['interleaved', 'grouped_by_cue'].includes(src.timelineMode)
      ? src.timelineMode
      : DEFAULT_CALLING_OPTIONS.timelineMode,
    goStyle: ['concise', 'full'].includes(src.goStyle)
      ? src.goStyle
      : DEFAULT_CALLING_OPTIONS.goStyle,
    speakCountdown:
      src.speakCountdown !== undefined
        ? Boolean(src.speakCountdown)
        : DEFAULT_CALLING_OPTIONS.speakCountdown,
    adjustDeltaOnly:
      src.adjustDeltaOnly !== undefined
        ? Boolean(src.adjustDeltaOnly)
        : DEFAULT_CALLING_OPTIONS.adjustDeltaOnly,
    showCheckboxes:
      src.showCheckboxes !== undefined
        ? Boolean(src.showCheckboxes)
        : DEFAULT_CALLING_OPTIONS.showCheckboxes,
    showLx:
      src.showLx !== undefined
        ? Boolean(src.showLx)
        : DEFAULT_CALLING_OPTIONS.showLx,
    showTrigger:
      src.showTrigger !== undefined
        ? Boolean(src.showTrigger)
        : DEFAULT_CALLING_OPTIONS.showTrigger,
    showCueNotes:
      src.showCueNotes !== undefined
        ? Boolean(src.showCueNotes)
        : DEFAULT_CALLING_OPTIONS.showCueNotes,
    fieldsConfig: cloneCallingFields(src.fieldsConfig)
  };
}

export function getEnabledFieldKeys(opts, lineFilter = null) {
  const fields = Array.isArray(opts?.fieldsConfig)
    ? opts.fieldsConfig
    : CALLING_TWO_LINES_PRESET;
  return fields
    .filter((f) => f.enabled && (lineFilter === null || f.line === lineFilter))
    .map((f) => f.key);
}

export function countSpokenWords(text) {
  const cleaned = String(text || '').replace(/[·|—–()[\]]/g, ' ').trim();
  return cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;
}

function interpolateText(template, vars = {}) {
  return String(template || '').replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function parseFsShortNumber(spot) {
  const name = String(spot?.name || '').trim();
  const match = name.match(/^FS\s*(\d+)$/i);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  return Number.isFinite(num) ? num : null;
}

function getSpotShortLabel(spot, opById, labelMode) {
  const op = spot?.operatorId ? opById.get(spot.operatorId) : null;
  const opShort = op ? String(op.callsign || String(op.name || '').split(' ')[0] || '').trim() : '';
  const name = String(spot?.name || '').trim() || 'Spot';
  if (labelMode === 'operator') return opShort || name;
  if (labelMode === 'both') return opShort ? `${name} (${opShort})` : name;
  return name;
}

export function formatSpotGroupLabel(spots, allSpotsCount, opById, labelMode = 'id', lang = 'es') {
  const calling = getDict(lang).print.calling;
  const list = Array.isArray(spots) ? spots : [];
  if (!list.length) return '';
  if (list.length === 1) return getSpotShortLabel(list[0], opById, labelMode);

  if (labelMode === 'id') {
    const parsedNums = list.map((s) => parseFsShortNumber(s));
    const allHaveFsNum = parsedNums.every((n) => n !== null);
    if (allHaveFsNum) {
      if (list.length === allSpotsCount && allSpotsCount >= 3) {
        return `${calling.allSpotsWord} (${Math.min(...parsedNums)}–${Math.max(...parsedNums)})`;
      }
      const sorted = [...new Set(parsedNums)].sort((a, b) => a - b);
      const ranges = [];
      let start = sorted[0];
      let end = sorted[0];
      for (let i = 1; i < sorted.length; i += 1) {
        if (sorted[i] === end + 1) {
          end = sorted[i];
        } else {
          ranges.push(
            start === end ? `${start}` : end - start === 1 ? `${start}, ${end}` : `${start}–${end}`
          );
          start = sorted[i];
          end = sorted[i];
        }
      }
      ranges.push(
        start === end ? `${start}` : end - start === 1 ? `${start}, ${end}` : `${start}–${end}`
      );
      if (ranges.length === 1) {
        if (ranges[0].includes(', ')) {
          const pair = ranges[0].split(', ');
          return `FS ${pair[0]} ${calling.conj} ${pair[1]}`;
        }
        return `FS ${ranges[0]}`;
      }
      const last = ranges.pop();
      return `FS ${ranges.join(', ')} ${calling.conj} ${last}`;
    }
  }

  const names = list.map((s) => getSpotShortLabel(s, opById, labelMode));
  if (names.length === 2) return `${names[0]} ${calling.conj} ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} ${calling.conj} ${names[names.length - 1]}`;
}

function buildColorObj(spot, colorCode, modifiersStr, colorFormat) {
  const cleanCode = String(colorCode || '').trim();
  const cleanMods =
    String(modifiersStr || '').trim().toUpperCase() === 'NONE'
      ? ''
      : String(modifiersStr || '').trim();
  if (!cleanCode && !cleanMods) return null;
  const info = formatPrintColor(spot, cleanCode, cleanMods, colorFormat);
  if (!info.text && !info.showSwatch) return null;
  return {
    key: `${cleanCode}|${cleanMods}|${info.text}`,
    ...info
  };
}

function formatIntensityToken(rawVal, intensityFormat) {
  const trimmed = String(rawVal ?? '').trim();
  if (!trimmed) return '';
  return formatIntensityValue(trimmed, intensityFormat);
}

function extractActionFields(
  spot,
  cell,
  opts,
  { colorFormat, lang, characters, activeCast, targetDisplayMode, unassignedLabel, intensityFormat },
  isConciseGo
) {
  const cmd = cell.cmd || '';
  const action = cell.action || {};
  const previousEffective = cell.previousEffective || {};
  const effective = cell.effective || {};
  const kind = getCommandKind(cmd);
  const fields = {};

  const resolveTarget = (raw) => {
    if (!raw) return '';
    return formatTargetDisplay(raw, characters, activeCast, targetDisplayMode, unassignedLabel).display;
  };

  if (kind === 'exit') {
    if (previousEffective.target) {
      fields.targetRef = resolveTarget(previousEffective.target);
    }
    if (cmd !== 'snap_out' && action.time) fields.time = action.time;
    if (!isConciseGo && action.spotNotes) fields.spotNotes = action.spotNotes;
    return fields;
  }

  const useDelta = cmd === 'adjust' && opts.adjustDeltaOnly;
  if (useDelta) {
    if (action.target && action.target !== previousEffective.target) {
      fields.target = resolveTarget(action.target);
    } else if (previousEffective.target) {
      fields.targetRef = resolveTarget(previousEffective.target);
    }
    if (action.pos && action.pos !== previousEffective.pos) fields.pos = action.pos;
    if (action.size && action.size !== previousEffective.size) {
      fields.size = formatBeamText(action.size, lang);
    }
    const effColor = action.color || '';
    const effMods =
      String(action.modifiers || '').trim().toUpperCase() === 'NONE'
        ? ''
        : action.modifiers || '';
    const prevMods =
      String(previousEffective.modifiers || '').trim().toUpperCase() === 'NONE'
        ? ''
        : previousEffective.modifiers || '';
    if (
      (effColor && effColor !== previousEffective.color) ||
      (action.modifiers && effMods !== prevMods)
    ) {
      const colorObj = buildColorObj(
        spot,
        effColor || previousEffective.color,
        action.modifiers,
        colorFormat
      );
      if (colorObj) {
        fields.colorObj = colorObj;
        fields.color = colorObj.key;
      }
    }
    if (action.intensity && action.intensity !== previousEffective.intensity) {
      fields.intensity = formatIntensityToken(action.intensity, intensityFormat);
    }
    if (action.time) fields.time = action.time;
    if (action.spotNotes) fields.spotNotes = action.spotNotes;
  } else {
    const rawTarget = action.target || effective.target;
    if (rawTarget) fields.target = resolveTarget(rawTarget);
    if (action.pos || effective.pos) fields.pos = action.pos || effective.pos;
    const sz = action.size || effective.size;
    if (sz) fields.size = formatBeamText(sz, lang);
    const cCode = action.color || effective.color;
    const cMods = action.modifiers || (cmd === 'standby' ? '' : effective.modifiers);
    const colorObj = buildColorObj(spot, cCode, cMods, colorFormat);
    if (colorObj) {
      fields.colorObj = colorObj;
      fields.color = colorObj.key;
    }
    if (cmd !== 'standby' && (action.intensity || effective.intensity)) {
      fields.intensity = formatIntensityToken(action.intensity || effective.intensity, intensityFormat);
    }
    if (cmd !== 'snap_in' && action.time) fields.time = action.time;
    if (action.spotNotes) fields.spotNotes = action.spotNotes;
  }

  if (isConciseGo) {
    // On brief GO do not repeat followspot notes or secondary technical parameters already read on Standby
    const concise = {};
    if (fields.target) concise.target = fields.target;
    else if (fields.targetRef) concise.targetRef = fields.targetRef;
    if (fields.time) concise.time = fields.time;
    return concise;
  }

  return fields;
}

function findNextCueNumForStandby(cues, fromIdx, spotId, targetRaw) {
  const normTarget = String(targetRaw || '').trim().toLowerCase();
  let firstNonStandbyCue = null;
  for (let j = fromIdx + 1; j < cues.length; j += 1) {
    const act = cues[j].spots?.[spotId];
    if (!act || !act.cmd || act.cmd === 'standby') continue;
    if (firstNonStandbyCue === null) firstNonStandbyCue = cues[j].num;
    if (normTarget && String(act.target || '').trim().toLowerCase() === normTarget) {
      return cues[j].num;
    }
  }
  return firstNonStandbyCue;
}

function groupSpotItems(items, allSpotsCount, opById, opts, lang) {
  if (opts.groupingMode === 'none' || items.length <= 1) {
    return items.map((it) => ({
      spots: [it.spot],
      label: formatSpotGroupLabel([it.spot], allSpotsCount, opById, opts.spotLabelMode, lang),
      cmd: it.cmd,
      forCueNum: it.forCueNum || null,
      common: it.fields,
      diffs: null
    }));
  }

  const compKeys = getEnabledFieldKeys(opts);
  const exactBuckets = [];
  items.forEach((it) => {
    const sig =
      `${it.cmd}||${it.forCueNum || ''}||` +
      compKeys.map((k) => String(it.fields[k] || '')).join('|') +
      `|${String(it.fields.targetRef || '')}`;
    const found = exactBuckets.find((b) => b.sig === sig);
    if (found) found.items.push(it);
    else exactBuckets.push({ sig, cmd: it.cmd, forCueNum: it.forCueNum || null, items: [it] });
  });

  if (opts.groupingMode === 'identical') {
    return exactBuckets.map((b) => ({
      spots: b.items.map((x) => x.spot),
      label: formatSpotGroupLabel(
        b.items.map((x) => x.spot),
        allSpotsCount,
        opById,
        opts.spotLabelMode,
        lang
      ),
      cmd: b.cmd,
      forCueNum: b.forCueNum,
      common: b.items[0].fields,
      diffs: null
    }));
  }

  const byCmd = new Map();
  exactBuckets.forEach((b) => {
    const groupKey = b.cmd === 'standby' ? `${b.cmd}::${b.forCueNum || ''}` : b.cmd;
    if (!byCmd.has(groupKey)) {
      byCmd.set(groupKey, { cmd: b.cmd, forCueNum: b.forCueNum, buckets: [] });
    }
    byCmd.get(groupKey).buckets.push(b);
  });

  const finalGroups = [];
  byCmd.forEach(({ cmd, forCueNum, buckets }) => {
    if (buckets.length === 1) {
      const b = buckets[0];
      finalGroups.push({
        spots: b.items.map((x) => x.spot),
        label: formatSpotGroupLabel(
          b.items.map((x) => x.spot),
          allSpotsCount,
          opById,
          opts.spotLabelMode,
          lang
        ),
        cmd,
        forCueNum,
        common: b.items[0].fields,
        diffs: null
      });
      return;
    }

    const diffKeys = compKeys.filter(
      (k) => new Set(buckets.map((b) => String(b.items[0].fields[k] || ''))).size > 1
    );

    if (diffKeys.length === 0) {
      const allSpots = buckets.flatMap((b) => b.items.map((x) => x.spot));
      const common = {};
      compKeys.forEach((k) => {
        const val = buckets[0].items[0].fields[k];
        if (val) common[k] = val;
        if (k === 'color' && buckets[0].items[0].fields.colorObj) {
          common.colorObj = buckets[0].items[0].fields.colorObj;
        }
      });
      if (
        buckets.every((b) => b.items[0].fields.targetRef === buckets[0].items[0].fields.targetRef) &&
        buckets[0].items[0].fields.targetRef
      ) {
        common.targetRef = buckets[0].items[0].fields.targetRef;
      }
      finalGroups.push({
        spots: allSpots,
        label: formatSpotGroupLabel(allSpots, allSpotsCount, opById, opts.spotLabelMode, lang),
        cmd,
        forCueNum,
        common,
        diffs: null
      });
    } else if (diffKeys.length <= 2) {
      const allSpots = buckets.flatMap((b) => b.items.map((x) => x.spot));
      const common = {};
      compKeys.forEach((k) => {
        if (!diffKeys.includes(k)) {
          const val = buckets[0].items[0].fields[k];
          if (val) common[k] = val;
          if (k === 'color' && buckets[0].items[0].fields.colorObj) {
            common.colorObj = buckets[0].items[0].fields.colorObj;
          }
        }
      });
      if (
        buckets.every((b) => b.items[0].fields.targetRef === buckets[0].items[0].fields.targetRef) &&
        buckets[0].items[0].fields.targetRef
      ) {
        common.targetRef = buckets[0].items[0].fields.targetRef;
      }

      const rawDiffs = buckets.map((b) => {
        const dSpots = b.items.map((x) => x.spot);
        const dFields = {};
        diffKeys.forEach((k) => {
          if (b.items[0].fields[k]) dFields[k] = b.items[0].fields[k];
          if (k === 'color' && b.items[0].fields.colorObj) {
            dFields.colorObj = b.items[0].fields.colorObj;
          }
        });
        return {
          spots: dSpots,
          label: formatSpotGroupLabel(dSpots, allSpotsCount, opById, opts.spotLabelMode, lang),
          fields: dFields
        };
      });
      const nonEmptyDiffs = rawDiffs.filter((d) =>
        Object.keys(d.fields).some((k) => k !== 'colorObj' && Boolean(d.fields[k]))
      );

      finalGroups.push({
        spots: allSpots,
        label: formatSpotGroupLabel(allSpots, allSpotsCount, opById, opts.spotLabelMode, lang),
        cmd,
        forCueNum,
        common,
        diffs: nonEmptyDiffs.length > 0 ? nonEmptyDiffs : null
      });
    } else {
      buckets.forEach((b) => {
        finalGroups.push({
          spots: b.items.map((x) => x.spot),
          label: formatSpotGroupLabel(
            b.items.map((x) => x.spot),
            allSpotsCount,
            opById,
            opts.spotLabelMode,
            lang
          ),
          cmd,
          forCueNum: b.forCueNum,
          common: b.items[0].fields,
          diffs: null
        });
      });
    }
  });

  return finalGroups;
}

function buildSpokenLine1(ev, opts, lang) {
  const calling = getDict(lang).print.calling;
  const line1Keys = getEnabledFieldKeys(opts, 1);

  if (ev.type === 'warning') {
    const tail =
      opts.speakCountdown && ev.leadSec > 0
        ? ` ${interpolateText(calling.inSeconds, { s: ev.leadSec })}`
        : '';
    return `${ev.textHint}${tail}`;
  }

  const prefix = ev.type === 'standby' ? (lang === 'es' ? 'Prevenido' : 'Standby') : '';
  const groupTexts = (ev.groups || []).map((g) => {
    const parts = [g.label, getCommandWord(g.cmd, lang)];
    line1Keys.forEach((k) => {
      if (k === 'target') {
        if (g.common.target) parts.push(g.common.target);
        else if (g.common.targetRef) parts.push(g.common.targetRef);
      } else if (k === 'pos' && g.common.pos) {
        parts.push(g.common.pos);
      } else if (k === 'size' && g.common.size) {
        parts.push(g.common.size);
      } else if (k === 'intensity' && g.common.intensity) {
        parts.push(g.common.intensity);
      } else if (k === 'color' && g.common.colorObj) {
        parts.push(g.common.colorObj.text);
      } else if (k === 'time' && g.common.time) {
        parts.push(interpolateText(calling.inDur, { t: g.common.time }));
      } else if (k === 'spotNotes' && g.common.spotNotes) {
        parts.push(g.common.spotNotes);
      }
    });

    if (g.diffs && g.diffs.length > 0) {
      g.diffs.forEach((d) => {
        const diffTokens = [];
        Object.entries(d.fields).forEach(([dk, dv]) => {
          if (dk === 'colorObj' || !line1Keys.includes(dk)) return;
          if (dk === 'color' && d.fields.colorObj) diffTokens.push(d.fields.colorObj.text);
          else if (dv) diffTokens.push(String(dv));
        });
        if (diffTokens.length > 0) {
          parts.push(d.label, ...diffTokens);
        }
      });
    }
    return parts.filter(Boolean).join(' ');
  });

  const tail =
    ev.type === 'standby' && opts.speakCountdown && ev.leadSec > 0
      ? ` ${interpolateText(calling.inSeconds, { s: ev.leadSec })}`
      : '';
  return `${prefix ? `${prefix} ` : ''}${groupTexts.join(', ')}${tail}`.trim();
}

function applyTimingWithReading(ev, opts, lang) {
  if (ev.type === 'go' || ev.leadSec <= 0 || ev.cueTimeSec === null) {
    return {
      ...ev,
      targetTimeSec: ev.cueTimeSec,
      timeSec: ev.cueTimeSec,
      readSec: 0,
      wordCount: 0,
      spokenText: ''
    };
  }
  const spokenText = buildSpokenLine1(ev, opts, lang);
  const wordCount = countSpokenWords(spokenText);
  const wps = READING_WPS[opts.readingPace] || READING_WPS.normal;
  const readSec = Math.max(2, Math.ceil(wordCount / wps));
  const targetTimeSec = Math.max(0, ev.cueTimeSec - ev.leadSec);
  const timeSec =
    opts.leadTimeCalcMode === 'reading_compensated'
      ? Math.max(0, targetTimeSec - readSec)
      : targetTimeSec;

  return {
    ...ev,
    targetTimeSec,
    readSec,
    wordCount,
    spokenText,
    timeSec
  };
}

export function buildCallingScript({
  project,
  operators = [],
  orderedCues = null,
  trackingByCue = null,
  selectedSpotIds = null,
  options = {},
  colorFormat = 'swatch_frame_code',
  lang = 'es'
}) {
  if (!project) {
    return {
      events: [],
      hasAnyTc: false,
      tracking: {},
      activeSpots: [],
      stats: { total: 0, warnings: 0, standbys: 0, gos: 0 }
    };
  }

  const dict = getDict(lang);
  const calling = dict.print.calling;
  const opts = normalizeCallingOptions(options);
  const safeOps = (Array.isArray(operators) ? operators : []).map((o) =>
    sanitizeOperatorForPublic(o)
  );
  const opById = new Map(safeOps.map((o) => [o.id, o]));

  const cues = Array.isArray(orderedCues) ? orderedCues : getOrderedCues(project);
  const tracking = trackingByCue || computeProjectTracking(project);
  const sectionById = new Map((project.sections || []).map((s) => [s.id, s]));

  const allSpots = project.spots || [];
  const activeSpotSet = new Set(
    Array.isArray(selectedSpotIds) && selectedSpotIds.length > 0
      ? selectedSpotIds
      : allSpots.map((s) => s.id)
  );
  const activeSpots = allSpots.filter((sp) => activeSpotSet.has(sp.id));
  const allSpotsCount = activeSpots.length;

  const formatCtx = {
    colorFormat,
    lang,
    characters: project.characters || [],
    activeCast: project.activeCast || '',
    targetDisplayMode: project.targetDisplayMode || 'character',
    unassignedLabel: dict.cast?.unassignedActor || 'Unassigned',
    intensityFormat: project.intensityFormat || 'off_full'
  };

  const manualStandbyMap = new Map();
  const events = [];
  let prevCueSec = null;
  let lastKnownCueSec = -1;
  let prevSecId = null;

  cues.forEach((cue, cueIdx) => {
    const cueSec = parseTimecodeToSeconds(cue.timecode);
    const untimedRank = cueSec === null ? 1 : 0;
    const secObj = sectionById.get(cue.sectionId);
    const secTitle = secObj?.title || '';
    const isSectionStart = cue.sectionId !== prevSecId;
    const activeEntries = [];
    const manualStandbyEntries = [];

    activeSpots.forEach((sp) => {
      const cell = tracking[cue.id]?.[sp.id];
      if (!cell || !cell.cmd) return;
      if (cell.cmd === 'standby') {
        manualStandbyEntries.push({
          spot: sp,
          cell,
          forCueNum: findNextCueNumForStandby(cues, cueIdx, sp.id, cell.action?.target)
        });
        const normRawTarget = String(cell.action?.target || '').trim().toLowerCase();
        manualStandbyMap.set(`${sp.id}::${normRawTarget}`, cue.num);
      } else {
        activeEntries.push({ spot: sp, cell });
      }
    });

    if (activeEntries.length + manualStandbyEntries.length === 0) {
      if (cueSec !== null) {
        prevCueSec = cueSec;
        lastKnownCueSec = cueSec;
      }
      prevSecId = cue.sectionId;
      return;
    }

    const gapFromPrev = cueSec !== null && prevCueSec !== null ? cueSec - prevCueSec : null;
    const shouldWarn =
      opts.warningMode === 'all' ||
      (opts.warningMode === 'smart' &&
        (isSectionStart ||
          (gapFromPrev !== null && gapFromPrev >= 45) ||
          activeEntries.length >= 3));

    if (shouldWarn) {
      const warnSpots = (activeEntries.length > 0 ? activeEntries : manualStandbyEntries).map(
        (e) => e.spot
      );
      const warnLabel = formatSpotGroupLabel(
        warnSpots,
        allSpotsCount,
        opById,
        opts.spotLabelMode,
        lang
      );
      const warnEv = applyTimingWithReading(
        {
          id: `warn-${cue.id}`,
          type: 'warning',
          cueId: cue.id,
          cueNum: cue.num,
          cueIdx,
          sectionId: cue.sectionId,
          sectionTitle: secTitle,
          sectionPageBreakBefore: Boolean(secObj?.pageBreakBefore),
          cuePageBreakBefore: Boolean(cue.pageBreakBefore),
          isSectionStart,
          timeSec: null,
          targetTimeSec: null,
          cueTimeSec: cueSec,
          timeMode: cue.timeMode || 'tc',
          leadSec: cueSec === null ? 0 : opts.warningLeadSec,
          isVisual: false,
          flag: cue.flag || '',
          lxQ: cue.lxQ || '',
          trigger: cue.trigger || '',
          cueNotes: '',
          spotLabel: warnLabel,
          spots: warnSpots,
          groups: [],
          textHint: `${calling.warnPrefix}: ${warnLabel} · ${calling.warnNextCue} ${cue.num}`,
          sortOrder: cueIdx * 10 - 2
        },
        opts,
        lang
      );
      events.push({
        ...warnEv,
        _sortTime: warnEv.timeSec !== null ? warnEv.timeSec : lastKnownCueSec,
        _untimedRank: untimedRank
      });
    }

    if (opts.standbyEnabled && activeEntries.length > 0) {
      const neededForAutoStb = activeEntries.filter(({ spot, cell }) => {
        if (!opts.respectManualStandby) return true;
        if (getCommandKind(cell.cmd) === 'entry') {
          const rawTarget = String(cell.action?.target || cell.effective?.target || '')
            .trim()
            .toLowerCase();
          const key = `${spot.id}::${rawTarget}`;
          if (manualStandbyMap.has(key)) {
            manualStandbyMap.delete(key);
            return false;
          }
        }
        return true;
      });

      if (neededForAutoStb.length > 0) {
        const stbItems = neededForAutoStb.map(({ spot, cell }) => ({
          spot,
          cmd: cell.cmd,
          fields: extractActionFields(spot, cell, opts, formatCtx, false)
        }));
        const stbEv = applyTimingWithReading(
          {
            id: `stby-auto-${cue.id}`,
            type: 'standby',
            cueId: cue.id,
            cueNum: cue.num,
            cueIdx,
            sectionId: cue.sectionId,
            sectionTitle: secTitle,
            sectionPageBreakBefore: Boolean(secObj?.pageBreakBefore),
            cuePageBreakBefore: Boolean(cue.pageBreakBefore),
            isSectionStart,
            timeSec: null,
            targetTimeSec: null,
            cueTimeSec: cueSec,
            timeMode: cue.timeMode || 'tc',
            leadSec: cueSec === null ? 0 : opts.standbyLeadSec,
            isVisual: Boolean(cue.isVisual),
            flag: cue.flag || '',
            lxQ: cue.lxQ || '',
            trigger: cue.trigger || '',
            cueNotes: '',
            spots: neededForAutoStb.map((e) => e.spot),
            groups: groupSpotItems(stbItems, allSpotsCount, opById, opts, lang),
            sortOrder: cueIdx * 10 - 1
          },
          opts,
          lang
        );
        events.push({
          ...stbEv,
          _sortTime: stbEv.timeSec !== null ? stbEv.timeSec : lastKnownCueSec,
          _untimedRank: untimedRank
        });
      }
    }

    const trailingStandbyGroups =
      manualStandbyEntries.length > 0
        ? groupSpotItems(
            manualStandbyEntries.map(({ spot, cell, forCueNum }) => ({
              spot,
              cmd: 'standby',
              forCueNum,
              fields: extractActionFields(spot, cell, opts, formatCtx, false)
            })),
            allSpotsCount,
            opById,
            opts,
            lang
          )
        : [];

    if (activeEntries.length > 0) {
      const isConciseGo = opts.goStyle === 'concise' && opts.standbyEnabled;
      const goItems = activeEntries.map(({ spot, cell }) => ({
        spot,
        cmd: cell.cmd,
        fields: extractActionFields(spot, cell, opts, formatCtx, isConciseGo)
      }));
      events.push({
        id: `go-${cue.id}`,
        type: 'go',
        cueId: cue.id,
        cueNum: cue.num,
        cueIdx,
        sectionId: cue.sectionId,
        sectionTitle: secTitle,
        sectionPageBreakBefore: Boolean(secObj?.pageBreakBefore),
        cuePageBreakBefore: Boolean(cue.pageBreakBefore),
        isSectionStart,
        timeSec: cueSec,
        targetTimeSec: cueSec,
        cueTimeSec: cueSec,
        timeMode: cue.timeMode || 'tc',
        leadSec: 0,
        readSec: 0,
        wordCount: 0,
        spokenText: '',
        isVisual: Boolean(cue.isVisual),
        flag: cue.flag || '',
        lxQ: cue.lxQ || '',
        trigger: cue.trigger || '',
        cueNotes: cue.notes || '',
        spots: activeEntries.map((e) => e.spot),
        groups: groupSpotItems(goItems, allSpotsCount, opById, opts, lang),
        trailingStandbyGroups,
        fleetAfter: activeSpots.map((sp) => {
          const cell = tracking[cue.id]?.[sp.id];
          const snap = cell?.isActive
            ? {
                active: true,
                target: cell.effective?.target || '',
                pos: cell.effective?.pos || '',
                intensity: cell.effective?.intensity || '',
                size: cell.effective?.size || '',
                color: cell.effective?.color || '',
                modifiers: cell.effective?.modifiers || ''
              }
            : {
                active: false,
                target: '',
                pos: '',
                intensity: '',
                size: '',
                color: '',
                modifiers: ''
              };
          return { spot: sp, snap };
        }),
        sortOrder: cueIdx * 10,
        _sortTime: cueSec !== null ? cueSec : lastKnownCueSec,
        _untimedRank: untimedRank
      });
    } else if (trailingStandbyGroups.length > 0) {
      events.push({
        id: `stby-cue-${cue.id}`,
        type: 'standby',
        cueId: cue.id,
        cueNum: cue.num,
        cueIdx,
        sectionId: cue.sectionId,
        sectionTitle: secTitle,
        sectionPageBreakBefore: Boolean(secObj?.pageBreakBefore),
        cuePageBreakBefore: Boolean(cue.pageBreakBefore),
        isSectionStart,
        timeSec: cueSec,
        targetTimeSec: cueSec,
        cueTimeSec: cueSec,
        timeMode: cue.timeMode || 'tc',
        leadSec: 0,
        readSec: 0,
        wordCount: 0,
        spokenText: '',
        isVisual: Boolean(cue.isVisual),
        flag: cue.flag || '',
        lxQ: cue.lxQ || '',
        trigger: cue.trigger || '',
        cueNotes: '',
        spots: manualStandbyEntries.map((e) => e.spot),
        groups: trailingStandbyGroups,
        sortOrder: cueIdx * 10,
        _sortTime: cueSec !== null ? cueSec : lastKnownCueSec,
        _untimedRank: untimedRank
      });
    }

    if (cueSec !== null) {
      prevCueSec = cueSec;
      lastKnownCueSec = cueSec;
    }
    prevSecId = cue.sectionId;
  });

  const hasAnyTc = events.some((e) => e.timeSec !== null);
  if (opts.timelineMode === 'interleaved' && hasAnyTc) {
    const typePriority = { warning: 0, standby: 1, go: 2 };
    events.sort((a, b) => {
      if (a._sortTime !== b._sortTime) return a._sortTime - b._sortTime;
      if (a._untimedRank !== b._untimedRank) return a._untimedRank - b._untimedRank;
      if (a._untimedRank === 1) {
        if (a.cueIdx !== b.cueIdx) return a.cueIdx - b.cueIdx;
        if (typePriority[a.type] !== typePriority[b.type]) {
          return typePriority[a.type] - typePriority[b.type];
        }
        return a.sortOrder - b.sortOrder;
      }
      if (typePriority[a.type] !== typePriority[b.type]) {
        return typePriority[a.type] - typePriority[b.type];
      }
      return a.sortOrder - b.sortOrder;
    });
  } else {
    events.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  events.forEach((ev) => {
    delete ev._sortTime;
    delete ev._untimedRank;
  });

  let warnings = 0;
  let standbys = 0;
  let gos = 0;
  events.forEach((ev) => {
    if (ev.type === 'warning') warnings += 1;
    else if (ev.type === 'standby') standbys += 1;
    else if (ev.type === 'go') gos += 1;
    if (ev.trailingStandbyGroups && ev.trailingStandbyGroups.length > 0) {
      standbys += 1;
    }
  });

  return {
    events,
    hasAnyTc,
    tracking,
    activeSpots,
    stats: {
      total: events.length,
      warnings,
      standbys,
      gos
    }
  };
}

export function paginateCallingScriptEvents({
  events = [],
  options = {},
  paperSize = 'a4',
  orientation = 'portrait',
  marginPreset = 'normal',
  bindingEdge = 'none',
  fontScale = 'normal',
  sectionFlow = 'keep_together',
  isEnrichedFirst = false
}) {
  const opts = normalizeCallingOptions(options);
  const { paperDims, pad, usableW } = computeLayoutMetrics(
    paperSize,
    orientation,
    marginPreset,
    bindingEdge
  );

  const scale = fontScale === 'compact' ? 0.88 : fontScale === 'large' ? 1.2 : 1.0;
  const lineH = fontScale === 'compact' ? 12.2 : fontScale === 'large' ? 16.0 : 13.6;
  const rowPadV = fontScale === 'compact' ? 9 : fontScale === 'large' ? 17 : 13;
  const secHeaderH = fontScale === 'compact' ? 24 : fontScale === 'large' ? 35 : 29;
  const theadH = Math.round(28 * scale);

  const hasAnyTc = events.some((e) => e.timeSec !== null);
  const noTcBannerH = hasAnyTc ? 0 : 34;

  // Exact vertical budget matching @media print:
  // top accent (4) + pad.top + pad.bottom + header (38) + mt-2.5 (10) + thead + gap-2.5 (10) + footer (25) + safety/end-of-script buffer (44)
  const baseUsableH = Math.max(
    220,
    paperDims.heightPx - pad.top - padsBottomSafe(pad) - 4 - 38 - 10 - theadH - 10 - 25 - 44
  );
  const firstPageUsableH = Math.max(
    180,
    baseUsableH - (isEnrichedFirst ? 48 : 0) - noTcBannerH
  );

  const line1Keys = getEnabledFieldKeys(opts, 1);
  const line2Keys = getEnabledFieldKeys(opts, 2);
  const showL2OnGo = line2Keys.length > 0 && !(opts.goStyle === 'concise' && opts.standbyEnabled);

  const checkColW = opts.showCheckboxes ? 26 : 0;
  const timeColW = orientation === 'landscape' ? 224 : 192;
  const callColW = 78;
  const qColW = 42;
  const scriptColW = Math.max(180, usableW - checkColW - qColW - timeColW - callColW);

  const timeCharsPerLine = Math.max(
    16,
    Math.floor((timeColW - 18) / (fontScale === 'compact' ? 4.8 : fontScale === 'large' ? 6.2 : 5.3))
  );
  const scriptCharsPerLine = Math.max(
    28,
    Math.floor((scriptColW - 18) / (fontScale === 'compact' ? 4.9 : fontScale === 'large' ? 6.3 : 5.4))
  );
  const secCharsPerLine = Math.max(18, Math.floor((timeColW - 18) / 4.8));

  const estimateWrappedLines = (str, charsPerLine) => {
    const clean = String(str || '').trim();
    if (!clean) return 0;
    return clean
      .split(/\r?\n/)
      .reduce((acc, part) => acc + Math.max(1, Math.ceil(part.trim().length / charsPerLine)), 0);
  };

  const estimateGroupHeight = (grp, allowL2, countdownSec) => {
    const l1TextParts = [grp.label || 'FS 1', `  [${String(grp.cmd || '').replace(/_/g, ' ')}]`];
    line1Keys.forEach((k) => {
      if (k === 'target') {
        if (grp.common?.target) l1TextParts.push(grp.common.target);
        else if (grp.common?.targetRef) l1TextParts.push(`(${grp.common.targetRef})`);
      } else if (k === 'color' && grp.common?.colorObj?.text) {
        l1TextParts.push(`[] ${grp.common.colorObj.text}`);
      } else if (k === 'time' && grp.common?.time) {
        l1TextParts.push(`in ${grp.common.time}`);
      } else if (grp.common?.[k]) {
        l1TextParts.push(String(grp.common[k]));
      }
    });
    if (opts.speakCountdown && countdownSec > 0) {
      l1TextParts.push(`in ${countdownSec} seconds`);
    }
    const l1Str = l1TextParts.join(' · ');
    const l1Lines = Math.max(1, estimateWrappedLines(l1Str, scriptCharsPerLine));
    // Badges and bold spot/target names slightly widen Line 1
    let h = l1Lines * (lineH + 1.2) + 2;

    const visibleDiffs = (grp.diffs || []).filter((d) =>
      [...line1Keys, ...(allowL2 ? line2Keys : [])].some((k) =>
        k === 'color' ? Boolean(d.fields?.colorObj) : Boolean(d.fields?.[k])
      )
    );
    if (visibleDiffs.length > 0) {
      const diffStr = visibleDiffs
        .map((d) => {
          const vals = [];
          [...line1Keys, ...(allowL2 ? line2Keys : [])].forEach((k) => {
            if (k === 'color' && d.fields?.colorObj?.text) vals.push(`[] ${d.fields.colorObj.text}`);
            else if (k === 'time' && d.fields?.time) vals.push(`in ${d.fields.time}`);
            else if (k === 'target' && d.fields?.target) vals.push(d.fields.target);
            else if (k !== 'color' && d.fields?.[k]) vals.push(String(d.fields[k]));
          });
          return `${d.label}: ${vals.join(' · ')}`;
        })
        .join('  |  ');
      const dLines = Math.max(1, estimateWrappedLines(diffStr, scriptCharsPerLine - 4));
      h += 2.5 + dLines * (lineH * 0.96);
    }

    if (allowL2) {
      const l2Parts = [];
      line2Keys.forEach((k) => {
        if (k === 'target') {
          if (grp.common?.target) l2Parts.push(grp.common.target);
          else if (grp.common?.targetRef) l2Parts.push(`(${grp.common.targetRef})`);
        } else if (k === 'color' && grp.common?.colorObj?.text) {
          l2Parts.push(`[] ${grp.common.colorObj.text}`);
        } else if (k === 'time' && grp.common?.time) {
          l2Parts.push(`in ${grp.common.time}`);
        } else if (grp.common?.[k]) {
          l2Parts.push(String(grp.common[k]));
        }
      });
      if (l2Parts.length > 0) {
        const l2Lines = Math.max(1, estimateWrappedLines(l2Parts.join(' · '), scriptCharsPerLine + 2));
        h += 2.5 + l2Lines * (lineH * 0.92);
      }
    }

    return h;
  };

  const estimateEventH = (ev) => {
    const hasSubClock = ev.timeSec !== null && (ev.leadSec > 0 || ev.timeMode === 'rel');
    const lookaheadLines =
      ev.isCrossSectionLookahead && ev.sectionTitle
        ? estimateWrappedLines(`→ ${ev.sectionTitle}`, secCharsPerLine)
        : 0;

    if (ev.type === 'warning') {
      const leftH =
        rowPadV +
        lineH +
        (hasSubClock ? lineH * 0.85 : 0) +
        (lookaheadLines > 0 ? 3 + lookaheadLines * (lineH * 0.82) : 0);
      const warnStr = `${ev.textHint || ''}${opts.speakCountdown && ev.leadSec > 0 ? ` · in ${ev.leadSec} seconds` : ''}`;
      const rightH = rowPadV + Math.max(1, estimateWrappedLines(warnStr, scriptCharsPerLine)) * lineH + 2;
      return Math.ceil(Math.max(leftH, rightH, 30 * scale) + 1);
    }

    if (ev.type === 'standby') {
      // Budget trigger height for every standby in case it lands last on a page separated from its GO
      const stbTrigLines =
        opts.showTrigger && ev.trigger
          ? estimateWrappedLines(`On Cue ${ev.cueNum} · ${ev.trigger}`, timeCharsPerLine + 3)
          : 0;
      const leftH =
        rowPadV +
        lineH +
        (hasSubClock ? lineH * 0.85 : 0) +
        (stbTrigLines > 0 ? 3 + stbTrigLines * (lineH * 0.88) : 0) +
        (lookaheadLines > 0 ? 3 + lookaheadLines * (lineH * 0.82) : 0);

      const groups = ev.groups || [];
      const allowL2 = line2Keys.length > 0;
      const rightBody =
        groups.reduce((acc, g) => acc + estimateGroupHeight(g, allowL2, ev.leadSec), 0) +
        Math.max(0, groups.length - 1) * 6;
      const rightH = rowPadV + rightBody;
      return Math.ceil(Math.max(leftH, rightH, 30 * scale) + 1);
    }

    // GO event (+ optional trailingStandbyGroups rowSpan={2})
    const trigLines =
      opts.showTrigger && ev.trigger
        ? estimateWrappedLines(ev.trigger, timeCharsPerLine)
        : 0;
    const noteLines =
      opts.showCueNotes && ev.cueNotes
        ? estimateWrappedLines(ev.cueNotes, timeCharsPerLine + 1)
        : 0;
    const clockBaseH = ev.timeSec !== null ? lineH + (ev.timeMode === 'rel' ? lineH * 0.78 : 0) : lineH;
    const leftH =
      rowPadV +
      clockBaseH +
      (trigLines > 0 ? 4 + trigLines * (lineH * 0.96) : 0) +
      (noteLines > 0 ? 6 + noteLines * (lineH * 0.9) : 0);

    const groups = ev.groups || [];
    const rightBody =
      groups.reduce((acc, g) => acc + estimateGroupHeight(g, showL2OnGo, 0), 0) +
      Math.max(0, groups.length - 1) * 6;
    const rightH = rowPadV + rightBody;

    let totalH = Math.max(leftH, rightH, 30 * scale) + 1;
    const trGroups = ev.trailingStandbyGroups || [];
    if (trGroups.length > 0) {
      const trBody =
        trGroups.reduce((acc, g) => acc + estimateGroupHeight(g, line2Keys.length > 0, 0), 0) +
        Math.max(0, trGroups.length - 1) * 4;
      const trBadgeMinH = 34 * scale;
      totalH += Math.max(rowPadV + trBody, trBadgeMinH) + 1;
    }
    return Math.ceil(totalH);
  };

  const blocks = [];
  if (sectionFlow === 'per_section') {
    // Group by unique sectionId so interleaved Standbys/Warnings never fragment into 1-event sheets
    const blockBySecId = new Map();
    events.forEach((ev) => {
      let blk = blockBySecId.get(ev.sectionId);
      if (!blk) {
        blk = {
          sectionId: ev.sectionId,
          sectionTitle: ev.sectionTitle,
          pageBreakBefore: Boolean(ev.sectionPageBreakBefore),
          events: []
        };
        blockBySecId.set(ev.sectionId, blk);
        blocks.push(blk);
      }
      blk.events.push({ ...ev, isCrossSectionLookahead: false });
    });
  } else {
    // Track last cueIdx belonging to each section so an early Warning/Standby from an upcoming
    // section stays inside the current section block instead of creating ping-pong header bars.
    const lastGoIdxBySec = new Map();
    events.forEach((ev, idx) => {
      if (ev.type === 'go') {
        lastGoIdxBySec.set(ev.sectionId, idx);
      }
    });

    events.forEach((ev, idx) => {
      const last = blocks[blocks.length - 1];
      if (!last) {
        blocks.push({
          sectionId: ev.sectionId,
          sectionTitle: ev.sectionTitle,
          pageBreakBefore: Boolean(ev.sectionPageBreakBefore),
          events: [{ ...ev, isCrossSectionLookahead: false }]
        });
        return;
      }

      if (last.sectionId === ev.sectionId) {
        last.events.push({ ...ev, isCrossSectionLookahead: false });
        return;
      }

      const currentSecLastGo = lastGoIdxBySec.get(last.sectionId);
      const isLookahead =
        ev.type !== 'go' &&
        currentSecLastGo !== undefined &&
        currentSecLastGo > idx;

      if (isLookahead) {
        last.events.push({ ...ev, isCrossSectionLookahead: true });
      } else {
        blocks.push({
          sectionId: ev.sectionId,
          sectionTitle: ev.sectionTitle,
          pageBreakBefore: Boolean(ev.sectionPageBreakBefore),
          events: [{ ...ev, isCrossSectionLookahead: false }]
        });
      }
    });
  }

  const pages = [];
  let currentItems = [];
  let usedH = 0;

  const currentLimit = () => (pages.length === 0 ? firstPageUsableH : baseUsableH);
  const pushPage = () => {
    if (!currentItems.length) return;
    pages.push({ items: currentItems });
    currentItems = [];
    usedH = 0;
  };

  blocks.forEach((block, blockIdx) => {
    if (blockIdx > 0 && currentItems.length > 0) {
      if (sectionFlow === 'per_section' || block.pageBreakBefore) {
        pushPage();
      } else if (sectionFlow === 'keep_together') {
        const wholeH = secHeaderH + block.events.reduce((acc, ev) => acc + estimateEventH(ev), 0);
        const firstEvH = block.events[0] ? estimateEventH(block.events[0]) : 0;
        const limit = currentLimit();
        if (wholeH <= baseUsableH && usedH + wholeH > limit) pushPage();
        else if (wholeH > baseUsableH && usedH + secHeaderH + firstEvH > limit) pushPage();
      } else {
        const firstEvH = block.events[0] ? estimateEventH(block.events[0]) : 0;
        if (usedH + secHeaderH + firstEvH > currentLimit()) pushPage();
      }
    }

    currentItems.push({
      type: 'section',
      sectionId: block.sectionId,
      title: block.sectionTitle,
      continued: false
    });
    usedH += secHeaderH;

    block.events.forEach((ev, evIdx) => {
      const evH = estimateEventH(ev);
      const isFirst =
        evIdx === 0 && currentItems.length === 1 && currentItems[0].type === 'section';
      if (
        !isFirst &&
        currentItems.length > 0 &&
        (ev.cuePageBreakBefore || usedH + evH > currentLimit())
      ) {
        pushPage();
        currentItems.push({
          type: 'section',
          sectionId: block.sectionId,
          title: block.sectionTitle,
          continued: true
        });
        usedH += secHeaderH;
      }
      currentItems.push({ type: 'event', ev });
      usedH += evH;
    });
  });

  if (currentItems.length > 0 || pages.length === 0) {
    pages.push({ items: currentItems });
  }

  return pages;
}

function padsBottomSafe(pad) {
  return Number(pad?.bottom) || 24;
}

export function formatCallingSeconds(sec) {
  return formatSecondsToTimecode(sec);
}
