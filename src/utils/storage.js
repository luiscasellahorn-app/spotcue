// Decoupled Repository Layer (Stage 1: localStorage, ready for IndexedDB / Cloud Sync in Stage 2)
// No React component may access localStorage directly.

export const SPOTCUE_STORAGE_KEY = 'spotcue_workspace_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export function generateId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  // Safe RFC4122 v4 fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function isValidWorkspaceShape(data) {
  return (
    data &&
    typeof data === 'object' &&
    data.schemaVersion === CURRENT_SCHEMA_VERSION &&
    data.appPreferences &&
    Array.isArray(data.operators) &&
    Array.isArray(data.projects)
  );
}

const BEAM_CODE_FALLBACK = {
  pinspot: 'PIN',
  head: 'HEAD',
  'head & shoulders': 'H&S',
  bust: 'BUST',
  'half body': 'HB',
  waist: 'WST',
  'three-quarter': '3/4',
  'full body': 'FB',
  'full stage': 'STAGE'
};

const DEFAULT_POS_FALLBACK = [
  { code: 'DSC', label: 'Downstage Center' },
  { code: 'CS', label: 'Center Stage' },
  { code: 'USC', label: 'Upstage Center' },
  { code: 'DSL', label: 'Downstage Left' },
  { code: 'DSR', label: 'Downstage Right' },
  { code: 'SL', label: 'Stage Left' },
  { code: 'SR', label: 'Stage Right' },
  { code: 'USL', label: 'Upstage Left' },
  { code: 'USR', label: 'Upstage Right' },
  { code: 'POD', label: 'Podium' },
  { code: 'APR', label: 'Apron / Forestage' }
];

function normalizeBeamSizesList(rawList) {
  if (!Array.isArray(rawList)) return rawList;
  const list = [...rawList];
  const hasHalfBody = list.some((b) => {
    const lbl = typeof b === 'object' ? b.label || b.code : b;
    return String(lbl).trim().toLowerCase() === 'half body';
  });
  if (!hasHalfBody) {
    const bustIdx = list.findIndex((b) => {
      const lbl = typeof b === 'object' ? b.label || b.code : b;
      return String(lbl).trim().toLowerCase() === 'bust';
    });
    if (bustIdx !== -1) list.splice(bustIdx + 1, 0, { code: 'HB', label: 'Half Body' });
    else list.push({ code: 'HB', label: 'Half Body' });
  }
  return list.map((b) => {
    if (b && typeof b === 'object') {
      return { code: String(b.code || '').trim(), label: String(b.label || b.code || '').trim() };
    }
    const label = String(b || '').trim();
    const code = BEAM_CODE_FALLBACK[label.toLowerCase()] || label.slice(0, 5).toUpperCase();
    return { code, label };
  });
}

function migrateSingleProjectState(p, upgradeCols = false) {
  if (!p || typeof p !== 'object') return p;
  const nextBeamSizes = normalizeBeamSizesList(p.beamSizes);
  const nextStagePositions =
    Array.isArray(p.stagePositions) && p.stagePositions.length > 0
      ? p.stagePositions
      : DEFAULT_POS_FALLBACK.map((pos) => ({ ...pos }));

  const nextSpots = Array.isArray(p.spots)
    ? p.spots.map((s) => ({
        ...s,
        defaultIntensity: s.defaultIntensity !== undefined ? s.defaultIntensity : '100',
        defaultSize: s.defaultSize !== undefined ? s.defaultSize : 'Half Body',
        defaultColor: s.defaultColor !== undefined ? s.defaultColor : 'Open'
      }))
    : p.spots;

  let nextSpotCols = p.spotCols;
  if (upgradeCols && Array.isArray(p.spotCols)) {
    nextSpotCols = p.spotCols.map((c) => {
      if (c.id === 'time') return { ...c, row: 1 };
      if (c.id === 'spotNotes') return { ...c, visible: true };
      return c;
    });
  }

  return {
    ...p,
    globalWidth: p.globalWidth === 245 || p.globalWidth === 184 ? 192 : p.globalWidth,
    beamSizes: nextBeamSizes,
    stagePositions: nextStagePositions,
    spots: nextSpots,
    spotCols: nextSpotCols
  };
}

function migrateWorkspaceLayout(ws) {
  if (!ws || !Array.isArray(ws.projects)) return ws;
  if (ws.layoutRev === 4) return ws;

  const projects = ws.projects.map((p) => {
    const upgraded = migrateSingleProjectState(p, true);
    const versions = Array.isArray(p.versions)
      ? p.versions.map((v) =>
          v?.snapshot
            ? { ...v, snapshot: migrateSingleProjectState(v.snapshot, true) }
            : v
        )
      : p.versions;
    return { ...upgraded, versions };
  });

  return {
    ...ws,
    layoutRev: 4,
    appPreferences: {
      ...ws.appPreferences,
      sidebarCollapsed: true
    },
    projects
  };
}

export function loadWorkspace(createFallbackFn) {
  try {
    const raw = window.localStorage.getItem(SPOTCUE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidWorkspaceShape(parsed)) {
        const migrated = migrateWorkspaceLayout(parsed);
        if (migrated !== parsed) {
          saveWorkspace(migrated);
        }
        return migrated;
      }
    }
  } catch (err) {
    console.warn('SpotCue storage read fallback triggered:', err);
  }
  const initial = { ...createFallbackFn(), layoutRev: 4 };
  saveWorkspace(initial);
  return initial;
}

export function saveWorkspace(workspace) {
  try {
    window.localStorage.setItem(SPOTCUE_STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch (err) {
    console.error('SpotCue storage write failed:', err);
    return false;
  }
}

export function exportBackup(workspace) {
  const payload = {
    format: 'spotcue-workspace-backup',
    exportedAt: new Date().toISOString(),
    workspace
  };
  return JSON.stringify(payload, null, 2);
}

const MAX_IMPORT_BYTES = 15 * 1024 * 1024;
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeLogoDataUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160000) return '';
  return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : '';
}

export function importBackup(jsonText) {
  if (typeof jsonText !== 'string' || jsonText.length > MAX_IMPORT_BYTES) {
    throw new Error('Backup file exceeds 15 MB limit');
  }
  const parsed = JSON.parse(jsonText);
  const candidate =
    parsed && parsed.format === 'spotcue-workspace-backup' && parsed.workspace
      ? parsed.workspace
      : parsed;

  if (!isValidWorkspaceShape(candidate)) {
    throw new Error('Invalid SpotCue workspace schema');
  }
  return candidate;
}

export function importSpotcueProject(jsonText, existingProjects = [], existingOperators = []) {
  if (typeof jsonText !== 'string' || jsonText.length > MAX_IMPORT_BYTES) {
    throw new Error('Project file exceeds 15 MB limit');
  }
  const parsed = JSON.parse(jsonText);
  const rawProject =
    parsed && parsed.format === 'spotcue-project' && parsed.project ? parsed.project : parsed;

  if (
    !rawProject ||
    typeof rawProject !== 'object' ||
    !rawProject.title ||
    !Array.isArray(rawProject.spots) ||
    !Array.isArray(rawProject.cues)
  ) {
    throw new Error('Invalid .spotcue project structure');
  }

  // Ensure unique title (case-insensitive)
  const existingTitles = new Set(existingProjects.map((p) => p.title.trim().toLowerCase()));
  let candidateTitle = String(rawProject.title).trim();
  if (existingTitles.has(candidateTitle.toLowerCase())) {
    let suffix = 2;
    while (existingTitles.has(`${candidateTitle} (${suffix})`.toLowerCase())) {
      suffix += 1;
    }
    candidateTitle = `${candidateTitle} (${suffix})`;
  }

  const now = new Date().toISOString();
  const normalizedSpots = rawProject.spots.map((s) => {
    let operatorId = '';
    if (s.assignedOperator?.name) {
      const match = existingOperators.find(
        (op) => op.name.trim().toLowerCase() === s.assignedOperator.name.trim().toLowerCase()
      );
      if (match) operatorId = match.id;
    }
    return {
      id: s.id || generateId(),
      name: String(s.name || 'FS'),
      location: String(s.location || ''),
      accent: String(s.accent || '#A855F7'),
      fixtureModel: String(s.fixtureModel || ''),
      lensSetup: String(s.lensSetup || ''),
      operatorId,
      boothNotes: String(s.boothNotes || ''),
      defaultIntensity: s.defaultIntensity ?? '100',
      defaultSize: s.defaultSize ?? 'Half Body',
      defaultColor: s.defaultColor ?? 'Open',
      frames: Array.isArray(s.frames) ? s.frames : []
    };
  });

  const castGroups =
    Array.isArray(rawProject.castGroups) && rawProject.castGroups.length > 0
      ? rawProject.castGroups.map((g) => String(g))
      : ['Cast A'];

  return {
    id: generateId(),
    folder: String(rawProject.folder || 'Season 2026'),
    title: candidateTitle,
    venue: String(rawProject.venue || ''),
    logoText: String(rawProject.logoText || candidateTitle.slice(0, 2)).slice(0, 4).toUpperCase(),
    logoColor: String(rawProject.logoColor || '#0A84FF'),
    logoImage: sanitizeLogoDataUrl(rawProject.logoImage),
    spotDensity: rawProject.spotDensity === 'stacked' ? 'stacked' : 'compact',
    activeCast: String(rawProject.activeCast || castGroups[0]),
    castGroups,
    targetDisplayMode: ['character', 'actor', 'both'].includes(rawProject.targetDisplayMode)
      ? rawProject.targetDisplayMode
      : 'character',
    defaultTimeMode: rawProject.defaultTimeMode === 'rel' ? 'rel' : 'tc',
    intensityFormat: rawProject.intensityFormat === 'percent' ? 'percent' : 'off_full',
    beamSizes: normalizeBeamSizesList(rawProject.beamSizes),
    stagePositions:
      Array.isArray(rawProject.stagePositions) && rawProject.stagePositions.length > 0
        ? rawProject.stagePositions
        : DEFAULT_POS_FALLBACK.map((pos) => ({ ...pos })),
    globalWidth: typeof rawProject.globalWidth === 'number' ? rawProject.globalWidth : 192,
    globalCols: Array.isArray(rawProject.globalCols) ? rawProject.globalCols : undefined,
    spotCols: Array.isArray(rawProject.spotCols) ? rawProject.spotCols : undefined,
    spots: normalizedSpots,
    characters: Array.isArray(rawProject.characters) ? rawProject.characters : [],
    sections: Array.isArray(rawProject.sections) ? rawProject.sections : [],
    cues: Array.isArray(rawProject.cues) ? rawProject.cues : [],
    versions: Array.isArray(rawProject.versions) ? rawProject.versions : [],
    currentVersion: String(rawProject.currentVersion || 'v1.0'),
    currentVersionId: rawProject.currentVersionId || null,
    updatedAt: now
  };
}

/**
 * Resizes an uploaded image file locally via Canvas into a compact WebP/PNG Data URL (< 10KB typical)
 * for 100% offline storage, .spotcue portability, and print headers.
 */
export function resizeProjectLogoFile(file, maxSize = 128) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('Unsupported image file'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', 0.86);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
