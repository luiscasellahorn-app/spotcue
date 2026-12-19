// Intensity formatting (off_full vs percent) and thermal color scale

export function parseIntensityNumeric(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim().toUpperCase();
  if (!trimmed) return null;
  if (trimmed === 'OFF' || trimmed === 'OUT') return 0;
  if (trimmed === 'FULL' || trimmed === 'FL') return 100;
  const cleaned = trimmed.replace(/%$/, '').trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function formatIntensityValue(raw, intensityFormat = 'off_full') {
  if (raw === null || raw === undefined || String(raw).trim() === '') return '';
  const num = typeof raw === 'number' ? Math.max(0, Math.min(100, Math.round(raw))) : parseIntensityNumeric(raw);
  if (num === null) return String(raw).trim();
  if (intensityFormat === 'percent') {
    return `${num}%`;
  }
  if (num === 0) return 'OFF';
  if (num === 100) return 'FULL';
  return `${num}%`;
}

export function getIntensityThermalClass(raw) {
  const num = typeof raw === 'number' ? raw : parseIntensityNumeric(raw);
  if (num === null) return 'text-zinc-500';
  if (num === 0) return 'text-rose-400';
  if (num <= 35) return 'text-orange-400';
  if (num <= 64) return 'text-amber-300';
  if (num <= 89) return 'text-lime-300';
  return 'text-emerald-400';
}

export function getIntensityPillClasses(raw) {
  const num = typeof raw === 'number' ? raw : parseIntensityNumeric(raw);
  if (num === null) {
    return 'bg-zinc-800/80 text-zinc-400 border-zinc-700';
  }
  if (num === 0) {
    return 'bg-rose-950/70 text-rose-300 border-rose-500/40';
  }
  if (num <= 35) {
    return 'bg-orange-950/70 text-orange-300 border-orange-500/40';
  }
  if (num <= 64) {
    return 'bg-amber-950/70 text-amber-200 border-amber-500/40';
  }
  if (num <= 89) {
    return 'bg-lime-950/70 text-lime-300 border-lime-500/40';
  }
  return 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40';
}

export function convertProjectIntensities(project, nextFormat) {
  const updatedCues = (project.cues || []).map((cue) => {
    const nextSpots = {};
    for (const [spotId, action] of Object.entries(cue.spots || {})) {
      nextSpots[spotId] = {
        ...action,
        intensity: formatIntensityValue(action.intensity, nextFormat)
      };
    }
    return { ...cue, spots: nextSpots };
  });
  return {
    ...project,
    intensityFormat: nextFormat,
    cues: updatedCues
  };
}
