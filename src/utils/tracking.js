import { formatIntensityValue, parseIntensityNumeric } from './intensity.js';
import { parseDurationSeconds } from './timecode.js';

export const COMMAND_LIST = [
  'fade_in',
  'snap_in',
  'iris_in',
  'fade_out',
  'snap_out',
  'iris_out',
  'slide',
  'standby',
  'adjust'
];

export const COMMANDS_META = {
  fade_in: {
    id: 'fade_in',
    turnsOn: true,
    turnsOff: false,
    isStandby: false,
    textClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    hex: '#34D399'
  },
  snap_in: {
    id: 'snap_in',
    turnsOn: true,
    turnsOff: false,
    isStandby: false,
    textClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    hex: '#10B981'
  },
  iris_in: {
    id: 'iris_in',
    turnsOn: true,
    turnsOff: false,
    isStandby: false,
    textClass: 'text-teal-400',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
    hex: '#2DD4BF'
  },
  fade_out: {
    id: 'fade_out',
    turnsOn: false,
    turnsOff: true,
    isStandby: false,
    textClass: 'text-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    hex: '#FB7185'
  },
  snap_out: {
    id: 'snap_out',
    turnsOn: false,
    turnsOff: true,
    isStandby: false,
    textClass: 'text-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    hex: '#F43F5E'
  },
  iris_out: {
    id: 'iris_out',
    turnsOn: false,
    turnsOff: true,
    isStandby: false,
    textClass: 'text-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    hex: '#FB7185'
  },
  slide: {
    id: 'slide',
    turnsOn: true,
    turnsOff: false,
    isStandby: false,
    textClass: 'text-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    hex: '#38BDF8'
  },
  standby: {
    id: 'standby',
    turnsOn: false,
    turnsOff: false,
    isStandby: true,
    textClass: 'text-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    hex: '#FBBF24'
  },
  adjust: {
    id: 'adjust',
    turnsOn: true,
    turnsOff: false,
    isStandby: false,
    textClass: 'text-cyan-400',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    hex: '#22D3EE'
  }
};

export const DEFAULT_SPOT_MODIFIERS = Object.freeze([
  { id: 'cto', code: 'CTO', name: 'CTO', hex: '#FFD29D', enabled: false, mode: 'cue' },
  { id: 'frost', code: 'FROST', name: 'Frost', hex: '#CBD5E1', enabled: false, mode: 'cue' }
]);

export function normalizeSpotModifiers(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const byId = new Map();
  list.forEach((m) => {
    if (!m || typeof m !== 'object') return;
    const code = String(m.code || '').trim().toUpperCase().slice(0, 6);
    if (!code) return;
    const id = String(m.id || code.toLowerCase());
    byId.set(id, {
      id,
      code,
      name: String(m.name || code).trim() || code,
      hex: String(m.hex || '#E2E8F0').trim() || '#E2E8F0',
      enabled: Boolean(m.enabled),
      mode: m.mode === 'fixed_on' ? 'fixed_on' : 'cue'
    });
  });

  const result = [];
  DEFAULT_SPOT_MODIFIERS.forEach((def) => {
    if (byId.has(def.id)) {
      result.push(byId.get(def.id));
      byId.delete(def.id);
    } else {
      result.push({ ...def });
    }
  });
  byId.forEach((val) => result.push(val));
  return result;
}

export function getCueControllableModifiers(spot) {
  return normalizeSpotModifiers(spot?.modifiers).filter((m) => m.enabled && m.mode === 'cue');
}

export function getFixedOnModifiers(spot) {
  return normalizeSpotModifiers(spot?.modifiers).filter((m) => m.enabled && m.mode === 'fixed_on');
}

export function parseModifiersString(str) {
  const raw = String(str || '').trim();
  if (!raw || raw.toUpperCase() === 'NONE') return [];
  const seen = new Set();
  const out = [];
  raw.split(',').forEach((part) => {
    const clean = part.trim().toUpperCase();
    if (clean && clean !== 'NONE' && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  });
  return out;
}

export function serializeModifiersList(codes = [], explicitOff = false) {
  const clean = Array.from(
    new Set(
      (codes || [])
        .map((c) => String(c || '').trim().toUpperCase())
        .filter((c) => Boolean(c) && c !== 'NONE')
    )
  );
  if (clean.length === 0) return explicitOff ? 'NONE' : '';
  return clean.join(',');
}

export function createEmptySpotAction() {
  return {
    cmd: '',
    target: '',
    pos: '',
    intensity: '',
    size: '',
    color: '',
    modifiers: '',
    time: '',
    spotNotes: ''
  };
}

/**
 * Resolves configurable per-spot auto-fill defaults (defaulting to 100/FULL, Half Body, Open).
 */
export function getSpotAutoDefaults(spot, intensityFormat = 'off_full') {
  const rawInt = spot?.defaultIntensity !== undefined ? spot.defaultIntensity : '100';
  const intensity =
    String(rawInt).trim() === '' ? '' : formatIntensityValue(rawInt, intensityFormat);
  const size = spot?.defaultSize !== undefined ? spot.defaultSize : 'Half Body';
  const desiredColor = spot?.defaultColor !== undefined ? spot.defaultColor : 'Open';

  let color = '';
  if (desiredColor) {
    const matched = findFrameForCode(spot, desiredColor);
    if (matched) {
      color = matched.code;
    } else if (desiredColor === 'Open' && spot?.frames?.length) {
      color = spot.frames[0].code;
    } else {
      color = desiredColor;
    }
  }

  const cueMods = getCueControllableModifiers(spot);
  const cueModCodes = new Set(cueMods.map((m) => m.code));
  const defModList = parseModifiersString(spot?.defaultModifiers || '').filter((c) =>
    cueModCodes.has(c)
  );
  const modifiers = serializeModifiersList(defModList, false);

  return { intensity, size, color, modifiers };
}

/**
 * Applies Section 2 automatic command rules + per-spot defaults when user picks a command.
 */
export function applyCommandAutoRules(
  prevAction = {},
  newCmd,
  intensityFormat = 'off_full',
  trackedCell = null,
  spot = null
) {
  const base = { ...createEmptySpotAction(), ...prevAction };
  if (!newCmd) {
    return {
      ...createEmptySpotAction(),
      spotNotes: base.spotNotes || ''
    };
  }

  const fullStr = formatIntensityValue(100, intensityFormat);
  const offStr = formatIntensityValue(0, intensityFormat);
  const defaults = getSpotAutoDefaults(spot, intensityFormat);
  const next = { ...base, cmd: newCmd };

  switch (newCmd) {
    case 'fade_in':
    case 'iris_in': {
      if (!next.intensity || parseIntensityNumeric(next.intensity) === 0) {
        next.intensity = defaults.intensity || fullStr;
      }
      if (!next.size && !trackedCell?.wasActiveBefore && defaults.size) {
        next.size = defaults.size;
      }
      if (!next.color && !trackedCell?.wasActiveBefore && defaults.color) {
        next.color = defaults.color;
      }
      if (!next.modifiers && !trackedCell?.wasActiveBefore && defaults.modifiers) {
        next.modifiers = defaults.modifiers;
      }
      if (!next.time || parseDurationSeconds(next.time) === 0) {
        next.time = '2s';
      }
      break;
    }
    case 'snap_in': {
      next.time = '0s';
      if (!next.intensity || parseIntensityNumeric(next.intensity) === 0) {
        next.intensity = defaults.intensity || fullStr;
      }
      if (!next.size && !trackedCell?.wasActiveBefore && defaults.size) {
        next.size = defaults.size;
      }
      if (!next.color && !trackedCell?.wasActiveBefore && defaults.color) {
        next.color = defaults.color;
      }
      if (!next.modifiers && !trackedCell?.wasActiveBefore && defaults.modifiers) {
        next.modifiers = defaults.modifiers;
      }
      break;
    }
    case 'fade_out':
    case 'iris_out': {
      next.intensity = offStr;
      if (!next.time || parseDurationSeconds(next.time) === 0) {
        next.time = '2s';
      }
      break;
    }
    case 'snap_out': {
      next.intensity = offStr;
      next.time = '0s';
      break;
    }
    case 'standby': {
      // Standby never forces intensity or fade time
      if (!next.size && !trackedCell?.wasActiveBefore && defaults.size) {
        next.size = defaults.size;
      }
      if (!next.color && !trackedCell?.wasActiveBefore && defaults.color) {
        next.color = defaults.color;
      }
      if (!next.modifiers && !trackedCell?.wasActiveBefore && defaults.modifiers) {
        next.modifiers = defaults.modifiers;
      }
      break;
    }
    case 'slide': {
      if (!next.intensity && trackedCell?.effective?.intensity) {
        next.intensity = trackedCell.effective.intensity;
      }
      if (!next.time) {
        next.time = '1s';
      }
      break;
    }
    case 'adjust': {
      if (!next.time) {
        next.time = '2s';
      }
      break;
    }
    default:
      break;
  }

  return next;
}

/**
 * Promotes a tracked cell (cmd === '' while active) to 'adjust' when user edits a live parameter.
 * Also auto-converts 0s fade_in/fade_out to snap_in/snap_out (and non-zero snap to fade).
 */
export function promoteTrackedEdit(prevAction = {}, patch = {}, trackedCell = null) {
  const base = { ...createEmptySpotAction(), ...prevAction, ...patch };
  if (!base.cmd && trackedCell?.isTracked) {
    const technicalKeys = ['target', 'pos', 'intensity', 'size', 'color', 'modifiers', 'time'];
    const editedTechnical = technicalKeys.some(
      (k) => Object.prototype.hasOwnProperty.call(patch, k) && String(patch[k] ?? '').trim() !== ''
    );
    if (editedTechnical) {
      base.cmd = 'adjust';
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'time')) {
    const durSec = parseDurationSeconds(base.time);
    if (durSec === 0) {
      if (base.cmd === 'fade_in') {
        base.cmd = 'snap_in';
        base.time = '0s';
      } else if (base.cmd === 'fade_out') {
        base.cmd = 'snap_out';
        base.time = '0s';
      }
    } else if (durSec !== null && durSec > 0) {
      if (base.cmd === 'snap_in') {
        base.cmd = 'fade_in';
      } else if (base.cmd === 'snap_out') {
        base.cmd = 'fade_out';
      }
    }
  }

  return base;
}

export function getOrderedCues(project) {
  if (!project) return [];
  const cues = project.cues || [];
  const sections = project.sections || [];
  const ordered = [];
  const seen = new Set();

  for (const sec of sections) {
    for (const cue of cues) {
      if (cue.sectionId === sec.id && !seen.has(cue.id)) {
        seen.add(cue.id);
        ordered.push(cue);
      }
    }
  }

  for (const cue of cues) {
    if (!seen.has(cue.id)) {
      seen.add(cue.id);
      ordered.push(cue);
    }
  }
  return ordered;
}

export function findFrameForCode(spot, colorCode) {
  if (!spot || !colorCode) return null;
  const normalized = String(colorCode).trim().toLowerCase();
  return (spot.frames || []).find((f) => f.code.trim().toLowerCase() === normalized) || null;
}

export function isFrostItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (String(item.id || '').toLowerCase() === 'frost') return true;
  return /frost/i.test(String(item.code || '')) || /frost/i.test(String(item.name || ''));
}

export function hasActiveFrost(spot, frameOrCode = null, modifiersStr = '') {
  const frame =
    frameOrCode && typeof frameOrCode === 'object'
      ? frameOrCode
      : findFrameForCode(spot, frameOrCode);
  if (isFrostItem(frame)) return true;
  if (typeof frameOrCode === 'string' && /frost/i.test(frameOrCode)) return true;

  const spotMods = normalizeSpotModifiers(spot?.modifiers);
  const frostCodes = new Set(
    spotMods.filter((m) => isFrostItem(m)).map((m) => m.code.toUpperCase())
  );

  if (spotMods.some((m) => m.enabled && m.mode === 'fixed_on' && isFrostItem(m))) {
    return true;
  }

  const activeCodes = parseModifiersString(modifiersStr);
  return activeCodes.some(
    (code) => frostCodes.has(code.toUpperCase()) || /frost/i.test(code)
  );
}

export function formatFrameLabel(spot, colorCode, modifiersStr = '') {
  const mods = parseModifiersString(modifiersStr);
  const modSuffix = mods.length > 0 ? mods.map((m) => `+${m}`).join(' ') : '';
  if (!colorCode) return modSuffix;
  const frame = findFrameForCode(spot, colorCode);
  let base = colorCode;
  if (frame) {
    base =
      frame.slot.trim().toLowerCase() === frame.code.trim().toLowerCase()
        ? frame.slot
        : `${frame.slot} · ${frame.code}`;
  }
  return modSuffix ? `${base} ${modSuffix}` : base;
}

/**
 * Sequential followspot tracking engine across ordered sections & cues.
 */
export function computeProjectTracking(project) {
  const orderedCues = getOrderedCues(project);
  const spots = project?.spots || [];
  const intensityFormat = project?.intensityFormat || 'off_full';
  const trackingByCue = {};

  const runningBySpot = {};
  for (const spot of spots) {
    runningBySpot[spot.id] = {
      active: false,
      target: '',
      pos: '',
      intensity: '',
      intensityNum: 0,
      size: '',
      color: '',
      modifiers: ''
    };
  }

  for (const cue of orderedCues) {
    trackingByCue[cue.id] = {};
    for (const spot of spots) {
      const action = { ...createEmptySpotAction(), ...(cue.spots?.[spot.id] || {}) };
      const prev = runningBySpot[spot.id];
      const previousEffective = {
        active: Boolean(prev.active),
        target: prev.target || '',
        pos: prev.pos || '',
        intensity: prev.intensity || '',
        intensityNum: prev.intensityNum || 0,
        size: prev.size || '',
        color: prev.color || '',
        modifiers: prev.modifiers || ''
      };
      const cmd = action.cmd || '';
      const meta = cmd ? COMMANDS_META[cmd] : null;

      const wasActiveBefore = prev.active;
      const isStandby = cmd === 'standby';
      const isTracked = !cmd && wasActiveBefore;
      const isExiting = Boolean(meta?.turnsOff);

      const resolveMods = (rawActionMods, fallbackMods) => {
        if (String(rawActionMods || '').trim().toUpperCase() === 'NONE') return '';
        const list = parseModifiersString(rawActionMods);
        if (list.length > 0) return list.join(',');
        return fallbackMods || '';
      };

      let effective = {
        target: prev.target,
        pos: prev.pos,
        intensity: prev.intensity,
        intensityNum: prev.intensityNum,
        size: prev.size,
        color: prev.color,
        modifiers: prev.modifiers
      };

      let isActiveInCue = false;

      if (meta?.turnsOn) {
        const parsedInt = parseIntensityNumeric(action.intensity);
        const effIntNum =
          parsedInt !== null
            ? parsedInt
            : prev.active && prev.intensityNum > 0
              ? prev.intensityNum
              : 100;
        const effIntStr =
          action.intensity || formatIntensityValue(effIntNum, intensityFormat);

        effective = {
          target: action.target || prev.target || '',
          pos: action.pos || prev.pos || '',
          intensity: effIntStr,
          intensityNum: effIntNum,
          size: action.size || prev.size || '',
          color: action.color || prev.color || '',
          modifiers: resolveMods(action.modifiers, prev.modifiers)
        };

        runningBySpot[spot.id] = {
          active: effIntNum > 0,
          ...effective
        };
        isActiveInCue = true;
      } else if (isExiting) {
        effective = {
          target: action.target || prev.target || '',
          pos: action.pos || prev.pos || '',
          intensity: action.intensity || formatIntensityValue(0, intensityFormat),
          intensityNum: 0,
          size: action.size || prev.size || '',
          color: action.color || prev.color || '',
          modifiers: resolveMods(action.modifiers, prev.modifiers)
        };
        runningBySpot[spot.id] = {
          active: false,
          target: '',
          pos: '',
          intensity: '',
          intensityNum: 0,
          size: '',
          color: '',
          modifiers: ''
        };
        isActiveInCue = false;
      } else if (isStandby) {
        // Standby NEVER turns on the spot in tracking!
        effective = {
          target: action.target || (wasActiveBefore ? prev.target : ''),
          pos: action.pos || (wasActiveBefore ? prev.pos : ''),
          intensity: wasActiveBefore ? prev.intensity : '',
          intensityNum: wasActiveBefore ? prev.intensityNum : 0,
          size: action.size || (wasActiveBefore ? prev.size : ''),
          color: action.color || (wasActiveBefore ? prev.color : ''),
          modifiers: resolveMods(action.modifiers, wasActiveBefore ? prev.modifiers : '')
        };
        isActiveInCue = wasActiveBefore;
      } else if (isTracked) {
        isActiveInCue = true;
        effective = { ...prev };
      }

      const frameObj = findFrameForCode(spot, effective.color || action.color);

      trackingByCue[cue.id][spot.id] = {
        action,
        cmd,
        wasActiveBefore,
        isActive: isActiveInCue,
        isTracked,
        isStandby,
        isExiting,
        previousIntensityNum: previousEffective.intensityNum,
        previousEffective,
        effective,
        frameObj
      };
    }
  }

  return trackingByCue;
}

/**
 * Formats SpotAction.target according to normalized Character match, activeCast and targetDisplayMode.
 */
export function formatTargetDisplay(
  rawTarget,
  characters = [],
  activeCast = '',
  targetDisplayMode = 'character',
  unassignedLabel = 'Unassigned'
) {
  const trimmed = String(rawTarget || '').trim();
  if (!trimmed) {
    return {
      display: '',
      character: null,
      actor: '',
      isMatched: false,
      isUnassignedInActiveCast: false
    };
  }

  const normalized = trimmed.toLowerCase();
  const character = characters.find((c) => c.name.trim().toLowerCase() === normalized) || null;

  if (!character) {
    return {
      display: trimmed,
      character: null,
      actor: '',
      isMatched: false,
      isUnassignedInActiveCast: false
    };
  }

  const actor = String(character.casts?.[activeCast] || '').trim();
  const isUnassigned = !actor;

  let display = character.name;
  if (targetDisplayMode === 'actor') {
    display = actor || `${character.name} (${unassignedLabel})`;
  } else if (targetDisplayMode === 'both') {
    display = actor ? `${character.name} (${actor})` : character.name;
  }

  return {
    display,
    character,
    actor,
    isMatched: true,
    isUnassignedInActiveCast: isUnassigned
  };
}
