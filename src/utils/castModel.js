export const CAST_CATEGORIES = ['Principal', 'Alternate', 'Swing', 'Upcoming'];
export const PERFORMER_ROLES = ['Principal', 'Vocalist', 'Dancer', 'Swing', 'Musician'];
export const CHARACTER_CATEGORIES = ['Principal', 'Ensemble', 'Musician', 'Scenic / Prop'];

export const DEFAULT_CAST_CATEGORIES = CAST_CATEGORIES;
export const DEFAULT_PERFORMER_ROLES = PERFORMER_ROLES;
export const DEFAULT_CHARACTER_CATEGORIES = CHARACTER_CATEGORIES;

export function mergeUniqueStrings(baseList = [], ...extraLists) {
  const seen = new Set();
  const result = [];
  const pushItem = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };
  (Array.isArray(baseList) ? baseList : []).forEach(pushItem);
  extraLists.forEach((list) => {
    (Array.isArray(list) ? list : []).forEach(pushItem);
  });
  return result;
}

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
        category: String(c.category || (idx === 0 ? 'Principal' : 'Alternate')).trim() || 'Principal',
        period: String(c.period || ''),
        startDate: String(c.startDate || ''),
        endDate: String(c.endDate || ''),
        sealedInVersion: String(c.sealedInVersion || ''),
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
      startDate: '',
      endDate: '',
      sealedInVersion: '',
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
      startDate: '',
      endDate: '',
      sealedInVersion: '',
      notes: '',
      status: 'available',
      locked: false,
      parentCastName: ''
    });
  }

  const castGroups = casts.filter((c) => c.status !== 'archived').map((c) => c.name);
  const effectiveCastGroups = castGroups.length > 0 ? castGroups : casts.map((c) => c.name);

  const characters = Array.isArray(project.characters)
    ? project.characters.map((ch) => ({
        id: String(ch?.id || generateIdFn()),
        name: String(ch?.name || '').trim(),
        category: String(ch?.category || 'Principal').trim() || 'Principal',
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
        role: String(p.role || 'Principal').trim() || 'Principal',
        avatarImage: p.avatarImage ? sanitizeImgFn(p.avatarImage) : '',
        contractTag: String(p.contractTag || ''),
        startDate: String(p.startDate || ''),
        endDate: String(p.endDate || ''),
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
        startDate: '',
        endDate: '',
        visualNotes: ''
      });
    });
  });

  const castCategories = mergeUniqueStrings(
    Array.isArray(project.castCategories) && project.castCategories.length > 0
      ? project.castCategories
      : CAST_CATEGORIES,
    casts.map((c) => c.category)
  );
  const characterCategories = mergeUniqueStrings(
    Array.isArray(project.characterCategories) && project.characterCategories.length > 0
      ? project.characterCategories
      : CHARACTER_CATEGORIES,
    characters.map((ch) => ch.category)
  );
  const performerRoles = mergeUniqueStrings(
    Array.isArray(project.performerRoles) && project.performerRoles.length > 0
      ? project.performerRoles
      : PERFORMER_ROLES,
    performers.map((p) => p.role)
  );

  const allCastNames = casts.map((c) => c.name);
  const activeCastValid = allCastNames.some((g) => g === project.activeCast);
  const firstAvailable = casts.find((c) => c.status !== 'archived')?.name || allCastNames[0];
  const activeCast = activeCastValid ? project.activeCast : firstAvailable;

  return {
    casts,
    castGroups: effectiveCastGroups,
    characters,
    performers,
    activeCast,
    castCategories,
    characterCategories,
    performerRoles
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
