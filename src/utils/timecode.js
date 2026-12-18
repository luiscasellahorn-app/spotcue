// Timecode, duration and Timeline axis utilities for SpotCue

export function parseTimecodeToSeconds(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Colon-separated MM:SS(.ms) or HH:MM:SS(.ms)
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => p.trim());
    if (parts.length === 2) {
      if (!/^\d+$/.test(parts[0]) || !/^\d+(\.\d+)?$/.test(parts[1])) return null;
      const m = parseInt(parts[0], 10);
      const s = parseFloat(parts[1]);
      return Math.round((m * 60 + s) * 100) / 100;
    }
    if (parts.length === 3) {
      if (
        !/^\d+$/.test(parts[0]) ||
        !/^\d+$/.test(parts[1]) ||
        !/^\d+(\.\d+)?$/.test(parts[2])
      ) {
        return null;
      }
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const s = parseFloat(parts[2]);
      return Math.round((h * 3600 + m * 60 + s) * 100) / 100;
    }
    return null;
  }

  // Tolerant pure-digit entry: '45' -> 45s, '130' -> 01:30 (90s), '10230' -> 01:02:30, '45.5' -> 00:45.5
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const [intPart, decPart] = trimmed.split('.');
    const frac = decPart ? parseFloat(`0.${decPart}`) : 0;
    let total = 0;
    if (intPart.length <= 2) {
      total = parseInt(intPart, 10);
    } else if (intPart.length <= 4) {
      const padded = intPart.padStart(4, '0');
      const m = parseInt(padded.slice(0, 2), 10);
      const s = parseInt(padded.slice(2, 4), 10);
      total = m * 60 + s;
    } else if (intPart.length <= 6) {
      const padded = intPart.padStart(6, '0');
      const h = parseInt(padded.slice(0, 2), 10);
      const m = parseInt(padded.slice(2, 4), 10);
      const s = parseInt(padded.slice(4, 6), 10);
      total = h * 3600 + m * 60 + s;
    } else {
      total = parseInt(intPart, 10);
    }
    return Math.round((total + frac) * 100) / 100;
  }

  return null;
}

export function formatSecondsToTimecode(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined || Number.isNaN(totalSeconds)) {
    return '';
  }
  const clamped = Math.max(0, Math.round(totalSeconds * 100) / 100);
  const whole = Math.floor(clamped);
  const frac = Math.round((clamped - whole) * 100);

  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (n) => String(n).padStart(2, '0');

  let base = h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  if (frac > 0) {
    const fracStr = String(frac).padStart(2, '0').replace(/0+$/, '');
    base = `${base}.${fracStr}`;
  }
  return base;
}

export function normalizeTimecodeInput(raw) {
  const sec = parseTimecodeToSeconds(raw);
  if (sec === null) return '';
  return formatSecondsToTimecode(sec);
}

export function stepTimecode(currentStr, deltaSeconds) {
  const current = parseTimecodeToSeconds(currentStr);
  const base = current === null ? 0 : current;
  const next = Math.max(0, base + deltaSeconds);
  return formatSecondsToTimecode(next);
}

export function parseDurationSeconds(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().toLowerCase().replace(/s$/i, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 10) / 10;
}

export function formatDurationSeconds(num) {
  if (num === null || num === undefined || Number.isNaN(num)) return '';
  const clamped = Math.max(0, Math.round(num * 10) / 10);
  return `${Number.isInteger(clamped) ? clamped : clamped.toFixed(1)}s`;
}

export function normalizeDurationInput(raw) {
  const num = parseDurationSeconds(raw);
  if (num === null) return '';
  return formatDurationSeconds(num);
}

export function stepDuration(currentStr, deltaSteps, fine = false) {
  const current = parseDurationSeconds(currentStr);
  const base = current === null ? 0 : current;
  const stepSize = fine ? 0.5 : 1;
  const next = Math.max(0, Math.round((base + deltaSteps * stepSize) * 10) / 10);
  return formatDurationSeconds(next);
}

/**
 * Resolves timeline positions for an ordered list of cues.
 * Returns { hasAnyTimecode, pointsByCueId, totalDurationSec }
 */
export function computeTimelineAxis(orderedCues) {
  const rawSeconds = orderedCues.map((c) => parseTimecodeToSeconds(c.timecode));
  const hasAnyTimecode = rawSeconds.some((s) => s !== null);

  if (!orderedCues.length) {
    return { hasAnyTimecode: false, pointsByCueId: {}, totalDurationSec: 0 };
  }

  const resolved = [...rawSeconds];

  if (hasAnyTimecode) {
    // Interpolate missing times proportionally between timed neighbors
    let i = 0;
    while (i < resolved.length) {
      if (resolved[i] !== null) {
        i += 1;
        continue;
      }
      const prevIdx = i - 1;
      let nextIdx = i + 1;
      while (nextIdx < resolved.length && resolved[nextIdx] === null) {
        nextIdx += 1;
      }
      if (prevIdx >= 0 && nextIdx < resolved.length) {
        const startT = resolved[prevIdx];
        const endT = Math.max(startT + 10, resolved[nextIdx]);
        const span = nextIdx - prevIdx;
        for (let k = prevIdx + 1; k < nextIdx; k += 1) {
          resolved[k] = startT + ((endT - startT) * (k - prevIdx)) / span;
        }
      } else if (prevIdx < 0 && nextIdx < resolved.length) {
        // Leading untimed cues before first timed cue
        const firstT = resolved[nextIdx];
        const step = Math.min(20, Math.max(5, Math.floor(firstT / (nextIdx + 1))));
        for (let k = 0; k < nextIdx; k += 1) {
          resolved[k] = Math.max(0, firstT - (nextIdx - k) * step);
        }
      } else if (prevIdx >= 0 && nextIdx >= resolved.length) {
        // Trailing untimed cues after last timed cue
        const lastT = resolved[prevIdx];
        for (let k = prevIdx + 1; k < resolved.length; k += 1) {
          resolved[k] = lastT + (k - prevIdx) * 30;
        }
      }
      i = nextIdx;
    }

    // Ensure monotonic non-decreasing values so left-to-right order never folds back
    for (let j = 1; j < resolved.length; j += 1) {
      if (resolved[j] <= resolved[j - 1]) {
        resolved[j] = resolved[j - 1] + 5;
      }
    }
  } else {
    for (let j = 0; j < resolved.length; j += 1) {
      resolved[j] = j * 30;
    }
  }

  const minSec = Math.min(0, resolved[0] || 0);
  const maxSec = Math.max(minSec + 30, resolved[resolved.length - 1] || 30);
  const pointsByCueId = {};

  orderedCues.forEach((cue, idx) => {
    pointsByCueId[cue.id] = {
      index: idx,
      seconds: resolved[idx],
      isTimed: rawSeconds[idx] !== null,
      timeMode: cue.timeMode || 'tc'
    };
  });

  return {
    hasAnyTimecode,
    pointsByCueId,
    minSec,
    totalDurationSec: maxSec - minSec + 30
  };
}
