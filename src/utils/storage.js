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

export function loadWorkspace(createFallbackFn) {
  try {
    const raw = window.localStorage.getItem(SPOTCUE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidWorkspaceShape(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('SpotCue storage read fallback triggered:', err);
  }
  const initial = createFallbackFn();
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

export function importBackup(jsonText) {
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
      name: s.name || 'FS',
      location: s.location || '',
      accent: s.accent || '#A855F7',
      fixtureModel: s.fixtureModel || '',
      lensSetup: s.lensSetup || '',
      operatorId,
      boothNotes: s.boothNotes || '',
      frames: Array.isArray(s.frames) ? s.frames : []
    };
  });

  return {
    ...rawProject,
    id: generateId(),
    title: candidateTitle,
    spots: normalizedSpots,
    updatedAt: now
  };
}
