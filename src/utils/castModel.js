export const CAST_CATEGORIES = ['Principal', 'Alternate', 'Swing', 'Upcoming'];
export const PERFORMER_ROLES = ['Principal', 'Vocalist', 'Dancer', 'Swing', 'Musician'];
export const CHARACTER_CATEGORIES = ['Principal', 'Ensemble', 'Musician', 'Scenic / Prop'];

export function getInitials(name, fallback = '??') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return fallback;
}

function fallbackId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function normalizeProjectCastModel(
  project,
  generateIdFn = fallbackId,
  sanitizeImgFn = (v) => (typeof v === 'string' ? v : '')
) {
  if (!project || typeof project !== 'object') return project;

  const rawCasts = Array.isArray(project.casts) ? project.casts : [];
  const rawGroups = Array.isArray(project.castGroups) ? project.castGroups : [];

  const casts = [];
  const seenCastNames = new Set();

  if (rawCasts.length > 0) {
    rawCasts.forEach((c, idx) => {
      const name = String(c?.name || '').trim();
      if (!name || seenCastNames.has(name.toLowerCase())) return;
      seenCastNames.add(name.toLowerCase());
      casts.push({
        id: String(c.id || generateIdFn()),
        name,
        category: CAST_CATEGORIES.includes(c.category)
          ? c.category
          : idx === 0
            ? 'Principal'
            : 'Alternate',
        period: String(c.period || ''),
        notes: String(c.notes || ''),
        status: c.status === 'archived' ? 'archived' : 'available',
        locked: Boolean(c.locked),
        parentCastName: String(c.parentCastName || '')
      });
    });
  }

  rawGroups.forEach((gName, idx) => {
    const clean = String(gName || '').trim();
    if (!clean || seenCastNames.has(clean.toLowerCase())) return;
    seenCastNames.add(clean.toLowerCase());
    casts.push({
      id: generateIdFn(),
      name: clean,
      category: idx === 0 && casts.length === 0 ? 'Principal' : 'Alternate',
      period: '',
      notes: '',
      status: 'available',
      locked: false,
      parentCastName: ''
    });
  });

  if (casts.length === 0) {
    casts.push({
      id: generateIdFn(),
      name: 'Cast A',
      category: 'Principal',
      period: '',
      notes: '',
      status: 'available',
      locked: false,
      parentCastName: ''
    });
  }

  const castGroups = casts.map((c) => c.name);

  const characters = Array.isArray(project.characters)
    ? project.characters.map((ch) => ({
        id: String(ch?.id || generateIdFn()),
        name: String(ch?.name || '').trim(),
        category: CHARACTER_CATEGORIES.includes(ch?.category) ? ch.category : 'Principal',
        visualId: String(ch?.visualId || ''),
        photoImage: ch?.photoImage ? sanitizeImgFn(ch.photoImage) : '',
        casts:
          ch?.casts && typeof ch.casts === 'object'
            ? Object.fromEntries(
                Object.entries(ch.casts).map(([k, v]) => [String(k), String(v || '')])
              )
            : {}
      }))
    : [];

  const performers = [];
  const seenPerformers = new Set();

  if (Array.isArray(project.performers)) {
    project.performers.forEach((p) => {
      const cleanName = String(p?.name || '').trim();
      if (!cleanName || seenPerformers.has(cleanName.toLowerCase())) return;
      seenPerformers.add(cleanName.toLowerCase());
      performers.push({
        id: String(p.id || generateIdFn()),
        name: cleanName,
        role: PERFORMER_ROLES.includes(p.role) ? p.role : 'Principal',
        avatarImage: p.avatarImage ? sanitizeImgFn(p.avatarImage) : '',
        contractTag: String(p.contractTag || ''),
        visualNotes: String(p.visualNotes || '')
      });
    });
  }

  // Auto-hydrate any performer names referenced in character cast assignments
  characters.forEach((ch) => {
    Object.values(ch.casts || {}).forEach((actorName) => {
      const clean = String(actorName || '').trim();
      if (!clean || seenPerformers.has(clean.toLowerCase())) return;
      seenPerformers.add(clean.toLowerCase());
      performers.push({
        id: generateIdFn(),
        name: clean,
        role: 'Principal',
        avatarImage: '',
        contractTag: '',
        visualNotes: ''
      });
    });
  });

  const activeCastValid = castGroups.some((g) => g === project.activeCast);
  const firstAvailable = casts.find((c) => c.status !== 'archived')?.name || castGroups[0];
  const activeCast = activeCastValid ? project.activeCast : firstAvailable;

  return {
    casts,
    castGroups,
    characters,
    performers,
    activeCast
  };
}

export function getAvailableCastNames(project) {
  if (!project) return ['Cast A'];
  if (Array.isArray(project.casts) && project.casts.length > 0) {
    const avail = project.casts.filter((c) => c.status !== 'archived').map((c) => c.name);
    if (avail.length > 0) return avail;
    return project.casts.map((c) => c.name);
  }
  if (Array.isArray(project.castGroups) && project.castGroups.length > 0) {
    return project.castGroups;
  }
  return ['Cast A'];
}

export function getNextBlankCastName(casts = []) {
  const existing = new Set((casts || []).map((c) => String(c.name || '').trim().toLowerCase()));
  let maxNum = 0;
  let maxLetterCode = 64; // 'A' - 1

  (casts || []).forEach((c) => {
    const name = String(c.name || '').trim();
    const numMatch = name.match(/^Cast\s+(\d+)$/i);
    if (numMatch) {
      maxNum = Math.max(maxNum, parseInt(numMatch[1], 10));
    }
    const letterMatch = name.match(/^Cast\s+([A-Z])$/i);
    if (letterMatch) {
      maxLetterCode = Math.max(maxLetterCode, letterMatch[1].toUpperCase().charCodeAt(0));
    }
  });

  if (maxNum > 0) {
    let n = maxNum + 1;
    while (existing.has(`cast ${n}`)) n += 1;
    return `Cast ${n}`;
  }

  if (maxLetterCode >= 65 && maxLetterCode < 90) {
    let code = maxLetterCode + 1;
    while (code <= 90 && existing.has(`cast ${String.fromCharCode(code).toLowerCase()}`)) {
      code += 1;
    }
    if (code <= 90) return `Cast ${String.fromCharCode(code)}`;
  }

  let idx = (casts || []).length + 1;
  while (existing.has(`cast ${idx}`)) idx += 1;
  return `Cast ${idx}`;
}

export function getNextVariationCastName(baseName = 'Cast A', casts = []) {
  const cleanBase = String(baseName || 'Cast').trim();
  const existing = new Set((casts || []).map((c) => String(c.name || '').trim().toLowerCase()));
  let n = 1;
  while (existing.has(`${cleanBase}.${n}`.toLowerCase())) {
    n += 1;
  }
  return `${cleanBase}.${n}`;
}
