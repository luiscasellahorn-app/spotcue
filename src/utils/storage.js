// Decoupled Repository Layer (Stage 1: localStorage, ready for IndexedDB / Cloud Sync in Stage 2)
// No React component may access localStorage directly.
import { normalizeSpotModifiers } from './tracking.js';
import { normalizeProjectCastModel } from './castModel.js';
import {
  normalizeCommsConfig,
  normalizeCreativeTeamMember,
  normalizeLegacyChannelString
} from './comms.js';
import {
  OCEANIC_APP_ICON,
  OCEANIC_PRODUCTION_LOGO,
  HAMLET_APP_ICON,
  HAMLET_PRODUCTION_LOGO
} from '../data/demoArtwork.js';

export const SPOTCUE_STORAGE_KEY = 'spotcue_workspace_v1';
export const SPOTCUE_UI_NAV_KEY = 'spotcue_ui_nav_v1';
export const CURRENT_SCHEMA_VERSION = 1;

const VALID_UI_VIEWS = new Set([
  'projects',
  'cuesheet',
  'followspots',
  'cast',
  'showSettings',
  'print',
  'versions',
  'preferences',
  'import'
]);

const LEGACY_UI_VIEW_MAP = {
  account: 'preferences',
  userDefaults: 'preferences',
  backups: 'projects'
};

function normalizeUiView(rawView) {
  if (typeof rawView !== 'string') return null;
  const mapped = LEGACY_UI_VIEW_MAP[rawView] || rawView;
  return VALID_UI_VIEWS.has(mapped) ? mapped : null;
}

const VALID_SHEET_MODES = new Set(['table', 'timeline']);
const VALID_FOLLOWSPOTS_TABS = new Set(['spots', 'crew']);

export function loadUiNavState() {
  const fallback = { activeView: null, sheetViewMode: 'table', followspotsTab: 'spots' };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(SPOTCUE_UI_NAV_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      activeView: normalizeUiView(parsed.activeView),
      sheetViewMode: VALID_SHEET_MODES.has(parsed.sheetViewMode) ? parsed.sheetViewMode : 'table',
      followspotsTab: VALID_FOLLOWSPOTS_TABS.has(parsed.followspotsTab)
        ? parsed.followspotsTab
        : 'spots'
    };
  } catch {
    return fallback;
  }
}

export function saveUiNavState(patch = {}) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const current = loadUiNavState();
    const next = { ...current };
    if (patch.activeView !== undefined) {
      const normalized = normalizeUiView(patch.activeView);
      if (normalized) next.activeView = normalized;
    }
    if (patch.sheetViewMode !== undefined && VALID_SHEET_MODES.has(patch.sheetViewMode)) {
      next.sheetViewMode = patch.sheetViewMode;
    }
    if (patch.followspotsTab !== undefined && VALID_FOLLOWSPOTS_TABS.has(patch.followspotsTab)) {
      next.followspotsTab = patch.followspotsTab;
    }
    window.localStorage.setItem(SPOTCUE_UI_NAV_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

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

function normalizeSpotBeamSizesList(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  return rawList
    .map((b) => {
      if (b && typeof b === 'object') {
        const code = String(b.code || '').trim();
        const label = String(b.label || code).trim();
        if (!code && !label) return null;
        return { code: code || label.slice(0, 5).toUpperCase(), label: label || code };
      }
      const label = String(b || '').trim();
      if (!label) return null;
      const code = BEAM_CODE_FALLBACK[label.toLowerCase()] || label.slice(0, 5).toUpperCase();
      return { code, label };
    })
    .filter(Boolean);
}

function cleanDemoLensSetup(val) {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (trimmed === 'Short Throw 7°–14.5° · Soft Frost F5') return '7°–14.5°';
  if (trimmed === 'Short Throw 7°–14.5°') return '7°–14.5°';
  if (trimmed === 'Long Throw 4.5°–8°') return '4.5°–8°';
  return val;
}

const HAMLET_SPOT_BACKFILL = {
  'FS 1': { throwDistance: '42 m', trimHeight: '16.5 m', beamAngle: '24°', radioChannel: '4 · LX' },
  'FS 2': { throwDistance: '31 m', trimHeight: '12.8 m', beamAngle: '26°', radioChannel: '4 · LX' },
  'FS 3': { throwDistance: '31 m', trimHeight: '12.8 m', beamAngle: '26°', radioChannel: '4 · LX' }
};

function migrateSingleProjectState(p, upgradeCols = false) {
  if (!p || typeof p !== 'object') return p;
  const titleLower = String(p.title || '').trim().toLowerCase();
  const isOceanicDemo = titleLower === 'oceanic gala';
  const isHamletDemo = titleLower === 'hamlet 2026';

  const nextBeamSizes = normalizeBeamSizesList(p.beamSizes);
  const nextStagePositions =
    Array.isArray(p.stagePositions) && p.stagePositions.length > 0
      ? p.stagePositions
      : DEFAULT_POS_FALLBACK.map((pos) => ({ ...pos }));

  const nextSpots = Array.isArray(p.spots)
    ? p.spots.map((s) => {
        const spotBeams = normalizeSpotBeamSizesList(s.beamSizes);
        const hmFill = isHamletDemo ? HAMLET_SPOT_BACKFILL[String(s.name || '').trim()] : null;
        const normalizedRadio =
          s.radioChannel !== undefined ? normalizeLegacyChannelString(s.radioChannel) : '';
        return {
          ...s,
          lensSetup: cleanDemoLensSetup(s.lensSetup),
          defaultIntensity: s.defaultIntensity !== undefined ? s.defaultIntensity : '100',
          defaultSize: s.defaultSize !== undefined ? s.defaultSize : 'Half Body',
          defaultColor: s.defaultColor !== undefined ? s.defaultColor : 'Open',
          throwDistance:
            s.throwDistance !== undefined && String(s.throwDistance).trim() !== ''
              ? s.throwDistance
              : hmFill?.throwDistance || '',
          beamAngle:
            s.beamAngle !== undefined && String(s.beamAngle).trim() !== ''
              ? s.beamAngle
              : hmFill?.beamAngle || '',
          trimHeight:
            s.trimHeight !== undefined && String(s.trimHeight).trim() !== ''
              ? s.trimHeight
              : hmFill?.trimHeight || '',
          powerCircuit: s.powerCircuit !== undefined ? s.powerCircuit : '',
          dmxAddress: s.dmxAddress !== undefined ? s.dmxAddress : '',
          intercomChannel:
            s.intercomChannel !== undefined
              ? normalizeLegacyChannelString(s.intercomChannel)
              : '',
          radioChannel: normalizedRadio || hmFill?.radioChannel || '',
          modifiers: normalizeSpotModifiers(s.modifiers),
          modifiersPlacement: s.modifiersPlacement === 'separate' ? 'separate' : 'color',
          defaultModifiers: s.defaultModifiers !== undefined ? String(s.defaultModifiers) : '',
          beamSizes:
            spotBeams.length > 0
              ? spotBeams
              : (nextBeamSizes || []).map((b) => ({ ...b }))
        };
      })
    : p.spots;

  let nextSpotCols = p.spotCols;
  if (upgradeCols && Array.isArray(p.spotCols)) {
    nextSpotCols = p.spotCols.map((c) => {
      if (c.id === 'time') return { ...c, row: 1 };
      if (c.id === 'spotNotes') return { ...c, visible: true };
      return c;
    });
  }

  const castModel = normalizeProjectCastModel(p, generateId, sanitizeLogoDataUrl);

  const sanitizedLogoImg = p.logoImage ? sanitizeLogoDataUrl(p.logoImage) : '';
  const sanitizedProdLogo = p.productionLogo ? sanitizeLogoDataUrl(p.productionLogo) : '';

  const nextLogoImage =
    sanitizedLogoImg ||
    (isOceanicDemo ? OCEANIC_APP_ICON : isHamletDemo ? HAMLET_APP_ICON : '');
  const nextProductionLogo =
    sanitizedProdLogo ||
    (isOceanicDemo ? OCEANIC_PRODUCTION_LOGO : isHamletDemo ? HAMLET_PRODUCTION_LOGO : '');
  const nextLogoColor =
    isHamletDemo && p.logoColor === '#818CF8' ? '#B91C1C' : p.logoColor;

  return {
    ...p,
    globalWidth: p.globalWidth === 245 || p.globalWidth === 184 ? 192 : p.globalWidth,
    beamSizes: nextBeamSizes,
    stagePositions: nextStagePositions,
    spots: nextSpots,
    spotCols: nextSpotCols,
    ...castModel,
    tags: Array.isArray(p.tags) ? p.tags : [],
    pinned: Boolean(p.pinned),
    logoColor: nextLogoColor,
    logoImage: nextLogoImage,
    productionLogo: nextProductionLogo,
    creativeTeam: Array.isArray(p.creativeTeam)
      ? p.creativeTeam.map((m) => normalizeCreativeTeamMember(m, generateId))
      : [],
    commsConfig: normalizeCommsConfig(p.commsConfig, generateId),
    intercomInfo: typeof p.intercomInfo === 'string' ? p.intercomInfo : '',
    houseNotes: typeof p.houseNotes === 'string' ? p.houseNotes : '',
    beamNumericShortcuts: p.beamNumericShortcuts !== false,
    frameNumericShortcuts: p.frameNumericShortcuts !== false,
    customGels: Array.isArray(p.customGels) ? p.customGels : []
  };
}

function normalizeOperatorRecord(op) {
  if (!op || typeof op !== 'object') return op;
  return {
    ...op,
    avatarImage: op.avatarImage ? sanitizeLogoDataUrl(op.avatarImage) : '',
    phone: String(op.phone || ''),
    whatsapp: String(op.whatsapp || ''),
    email: String(op.email || ''),
    venueExt: String(op.venueExt || ''),
    breakRoom: String(op.breakRoom || ''),
    intercomChannel: normalizeLegacyChannelString(op.intercomChannel),
    handyChannel: normalizeLegacyChannelString(op.handyChannel)
  };
}

function alignListIdsByKey(list, canonicalList, keyFn) {
  if (!Array.isArray(list) || !Array.isArray(canonicalList)) return list;
  const idByKey = new Map();
  canonicalList.forEach((item) => {
    if (!item || typeof item !== 'object' || !item.id) return;
    const k = keyFn(item);
    if (k && !idByKey.has(k)) idByKey.set(k, item.id);
  });
  return list.map((item) => {
    if (!item || typeof item !== 'object') return item;
    const k = keyFn(item);
    const canonId = k ? idByKey.get(k) : null;
    return canonId && item.id !== canonId ? { ...item, id: canonId } : item;
  });
}

function alignSnapshotEntityIds(snapshot, canonicalProject) {
  if (!snapshot || !canonicalProject) return snapshot;
  const nameKey = (x) => String(x?.name || '').trim().toLowerCase();
  const codeKey = (x) => String(x?.code || '').trim().toLowerCase();
  const roleNameKey = (x) =>
    `${String(x?.role || '').trim().toLowerCase()}|${String(x?.name || '').trim().toLowerCase()}`;
  const stationKey = (x) =>
    `${String(x?.role || '').trim().toLowerCase()}|${String(x?.person || '').trim().toLowerCase()}`;

  const nextComms =
    snapshot.commsConfig && canonicalProject.commsConfig
      ? {
          ...snapshot.commsConfig,
          intercomChannels: alignListIdsByKey(
            snapshot.commsConfig.intercomChannels,
            canonicalProject.commsConfig.intercomChannels,
            codeKey
          ),
          radioChannels: alignListIdsByKey(
            snapshot.commsConfig.radioChannels,
            canonicalProject.commsConfig.radioChannels,
            codeKey
          ),
          channels: alignListIdsByKey(
            snapshot.commsConfig.channels,
            canonicalProject.commsConfig.channels,
            stationKey
          )
        }
      : snapshot.commsConfig;

  return {
    ...snapshot,
    casts: alignListIdsByKey(snapshot.casts, canonicalProject.casts, nameKey),
    performers: alignListIdsByKey(snapshot.performers, canonicalProject.performers, nameKey),
    characters: alignListIdsByKey(snapshot.characters, canonicalProject.characters, nameKey),
    creativeTeam: alignListIdsByKey(
      snapshot.creativeTeam,
      canonicalProject.creativeTeam,
      roleNameKey
    ),
    commsConfig: nextComms
  };
}

function migrateWorkspaceLayout(ws) {
  if (!ws || !Array.isArray(ws.projects)) return ws;
  if (ws.layoutRev === 16) return ws;

  const projects = ws.projects.map((p) => {
    const upgraded = migrateSingleProjectState(p, true);
    const versions = Array.isArray(p.versions)
      ? p.versions.map((v) =>
          v?.snapshot
            ? {
                ...v,
                snapshot: alignSnapshotEntityIds(
                  migrateSingleProjectState(v.snapshot, true),
                  upgraded
                )
              }
            : v
        )
      : p.versions;
    return { ...upgraded, versions };
  });

  const operators = Array.isArray(ws.operators)
    ? ws.operators.map(normalizeOperatorRecord)
    : [];

  const existingFolders = Array.isArray(ws.folders) ? ws.folders : [];
  const projectFolders = projects
    .map((p) => String(p.folder || '').trim())
    .filter(Boolean);
  const folders = Array.from(new Set([...existingFolders, ...projectFolders]));

  const prevPrefs = ws.appPreferences || {};
  const designerName =
    prevPrefs.designerName === 'Alex Mercer (LD)' ? '' : prevPrefs.designerName;
  const defaultVenue =
    prevPrefs.defaultVenue === 'Royal Court Theatre' ? '' : prevPrefs.defaultVenue;

  return {
    ...ws,
    layoutRev: 16,
    folders,
    operators,
    appPreferences: {
      ...prevPrefs,
      designerName,
      defaultVenue,
      sidebarCollapsed: true
    },
    projects
  };
}

const IDB_NAME = 'spotcue_db_v1';
const IDB_STORE = 'workspace';
const IDB_KEY = 'primary';

export function isIndexedDBAvailable() {
  return typeof window !== 'undefined' && Boolean(window.indexedDB);
}

export function estimateSizeKB(obj) {
  try {
    const str = JSON.stringify(obj || {});
    const bytes = typeof Blob !== 'undefined' ? new Blob([str]).size : str.length;
    return Math.max(1, Math.round(bytes / 1024));
  } catch {
    return 1;
  }
}

function openSpotcueDB() {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

async function readIndexedDBWorkspace() {
  const db = await openSpotcueDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(IDB_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function writeIndexedDBWorkspace(workspace) {
  const db = await openSpotcueDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(workspace, IDB_KEY);
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}

export async function hydrateWorkspaceFromIndexedDB(currentWorkspace) {
  if (!isIndexedDBAvailable()) return null;
  try {
    const stored = await readIndexedDBWorkspace();
    if (stored && isValidWorkspaceShape(stored)) {
      const migrated = migrateWorkspaceLayout(stored);
      if (migrated !== stored) {
        await writeIndexedDBWorkspace(migrated);
      }
      return migrated;
    }
    if (currentWorkspace && isValidWorkspaceShape(currentWorkspace)) {
      await writeIndexedDBWorkspace(currentWorkspace);
    }
  } catch (err) {
    console.warn('SpotCue IndexedDB hydration skipped:', err);
  }
  return null;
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
  const initial = migrateWorkspaceLayout({ ...createFallbackFn(), layoutRev: 0 });
  saveWorkspace(initial);
  return initial;
}

export function saveWorkspace(workspace) {
  if (isIndexedDBAvailable()) {
    writeIndexedDBWorkspace(workspace).catch((err) => {
      console.warn('SpotCue IndexedDB write failed:', err);
    });
  }
  try {
    window.localStorage.setItem(SPOTCUE_STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch (err) {
    // QuotaExceededError on localStorage is safe when IndexedDB is active
    if (!isIndexedDBAvailable()) {
      console.error('SpotCue storage write failed:', err);
      return false;
    }
    return true;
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

export function sanitizeLogoDataUrl(raw, maxChars = 360000) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxChars) return '';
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
  return {
    ...candidate,
    operators: Array.isArray(candidate.operators)
      ? candidate.operators.map(normalizeOperatorRecord)
      : []
  };
}

export function inspectSpotcuePackage(jsonText, existingProjects = [], existingOperators = []) {
  if (typeof jsonText !== 'string' || jsonText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'FILE_TOO_LARGE' };
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'INVALID_JSON' };
  }

  if (parsed && parsed.format === 'spotcue-workspace-backup') {
    return { ok: false, error: 'IS_WORKSPACE_BACKUP' };
  }

  const rawProject =
    parsed && parsed.format === 'spotcue-project' && parsed.project ? parsed.project : parsed;

  if (
    !rawProject ||
    typeof rawProject !== 'object' ||
    !rawProject.title ||
    !Array.isArray(rawProject.spots) ||
    !Array.isArray(rawProject.cues)
  ) {
    return { ok: false, error: 'INVALID_SPOTCUE' };
  }

  const existingTitles = new Set(
    (existingProjects || []).map((p) => String(p.title || '').trim().toLowerCase())
  );
  const originalTitle = String(rawProject.title).trim();
  let suggestedTitle = originalTitle;
  if (existingTitles.has(suggestedTitle.toLowerCase())) {
    let suffix = 2;
    while (existingTitles.has(`${originalTitle} (${suffix})`.toLowerCase())) {
      suffix += 1;
    }
    suggestedTitle = `${originalTitle} (${suffix})`;
  }

  const operatorMatches = (rawProject.spots || []).map((s, idx) => {
    const briefName = String(s?.assignedOperator?.name || '').trim();
    const briefCallsign = String(s?.assignedOperator?.callsign || '').trim();
    const matched = briefName
      ? (existingOperators || []).find(
          (op) => String(op?.name || '').trim().toLowerCase() === briefName.toLowerCase()
        )
      : null;
    return {
      spotId: s.id || `spot-${idx}`,
      spotName: String(s.name || `FS ${idx + 1}`),
      spotAccent: String(s.accent || '#A855F7'),
      name: briefName,
      callsign: briefCallsign,
      matchedOperatorId: matched?.id || '',
      matched: Boolean(matched)
    };
  });

  return {
    ok: true,
    rawText: jsonText,
    title: originalTitle,
    suggestedTitle,
    venue: String(rawProject.venue || ''),
    folder: String(rawProject.folder || 'Season 2026'),
    logoText: String(rawProject.logoText || originalTitle.slice(0, 2)).slice(0, 4).toUpperCase(),
    logoColor: String(rawProject.logoColor || '#0A84FF'),
    logoImage: sanitizeLogoDataUrl(rawProject.logoImage),
    productionLogo: sanitizeLogoDataUrl(rawProject.productionLogo),
    currentVersion: String(rawProject.currentVersion || 'v1.0'),
    exportedAt: String(parsed?.exportedAt || rawProject.updatedAt || ''),
    counts: {
      sections: Array.isArray(rawProject.sections) ? rawProject.sections.length : 0,
      cues: Array.isArray(rawProject.cues) ? rawProject.cues.length : 0,
      spots: Array.isArray(rawProject.spots) ? rawProject.spots.length : 0,
      casts: Array.isArray(rawProject.casts)
        ? rawProject.casts.length
        : Array.isArray(rawProject.castGroups)
          ? rawProject.castGroups.length
          : 0,
      versions: Array.isArray(rawProject.versions) ? rawProject.versions.length : 0
    },
    operatorMatches,
    rawProject
  };
}

export function importSpotcueProject(
  jsonText,
  existingProjects = [],
  existingOperators = [],
  options = {}
) {
  if (typeof jsonText !== 'string' || jsonText.length > MAX_IMPORT_BYTES) {
    throw new Error('Project file exceeds 15 MB limit');
  }
  const parsed = JSON.parse(jsonText);
  if (parsed && parsed.format === 'spotcue-workspace-backup') {
    const err = new Error('Workspace backup file cannot be imported as a single show');
    err.code = 'IS_WORKSPACE_BACKUP';
    throw err;
  }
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
  const requestedTitle = String(options?.title || rawProject.title || '').trim() || 'Imported Show';
  let candidateTitle = requestedTitle;
  if (existingTitles.has(candidateTitle.toLowerCase())) {
    let suffix = 2;
    while (existingTitles.has(`${requestedTitle} (${suffix})`.toLowerCase())) {
      suffix += 1;
    }
    candidateTitle = `${requestedTitle} (${suffix})`;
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
      throwDistance: String(s.throwDistance || ''),
      beamAngle: String(s.beamAngle || ''),
      trimHeight: String(s.trimHeight || ''),
      powerCircuit: String(s.powerCircuit || ''),
      dmxAddress: String(s.dmxAddress || ''),
      intercomChannel: String(s.intercomChannel || ''),
      radioChannel: String(s.radioChannel || ''),
      operatorId,
      boothNotes: String(s.boothNotes || ''),
      modifiers: normalizeSpotModifiers(s.modifiers),
      modifiersPlacement: s.modifiersPlacement === 'separate' ? 'separate' : 'color',
      defaultModifiers: String(s.defaultModifiers || ''),
      defaultIntensity: s.defaultIntensity ?? '100',
      defaultSize: s.defaultSize ?? 'Half Body',
      defaultColor: s.defaultColor ?? 'Open',
      beamSizes: normalizeSpotBeamSizesList(s.beamSizes),
      frames: Array.isArray(s.frames)
        ? s.frames.map((f) => ({
            ...f,
            hex2: typeof f?.hex2 === 'string' ? f.hex2 : '',
            refImage: f?.refImage ? sanitizeLogoDataUrl(f.refImage) : ''
          }))
        : []
    };
  });

  const castGroups =
    Array.isArray(rawProject.castGroups) && rawProject.castGroups.length > 0
      ? rawProject.castGroups.map((g) => String(g))
      : ['Cast A'];

  const projectBeamSizes = normalizeBeamSizesList(rawProject.beamSizes);
  const requestedFolder = String(options?.folder ?? rawProject.folder ?? 'Season 2026').trim();

  const builtProject = {
    id: generateId(),
    folder: requestedFolder || 'Season 2026',
    tags: Array.isArray(rawProject.tags) ? rawProject.tags.map((tg) => String(tg)) : [],
    pinned: false,
    title: candidateTitle,
    venue: String(rawProject.venue || ''),
    logoText: String(rawProject.logoText || candidateTitle.slice(0, 2)).slice(0, 4).toUpperCase(),
    logoColor: String(rawProject.logoColor || '#0A84FF'),
    logoImage: sanitizeLogoDataUrl(rawProject.logoImage),
    productionLogo: sanitizeLogoDataUrl(rawProject.productionLogo),
    creativeTeam: Array.isArray(rawProject.creativeTeam)
      ? rawProject.creativeTeam.map((m) => normalizeCreativeTeamMember(m, generateId))
      : [],
    commsConfig: normalizeCommsConfig(rawProject.commsConfig, generateId),
    intercomInfo: String(rawProject.intercomInfo || ''),
    houseNotes: String(rawProject.houseNotes || ''),
    spotDensity: rawProject.spotDensity === 'stacked' ? 'stacked' : 'compact',
    activeCast: String(rawProject.activeCast || castGroups[0]),
    castGroups,
    targetDisplayMode: ['character', 'actor', 'both'].includes(rawProject.targetDisplayMode)
      ? rawProject.targetDisplayMode
      : 'character',
    defaultTimeMode: rawProject.defaultTimeMode === 'rel' ? 'rel' : 'tc',
    intensityFormat: rawProject.intensityFormat === 'percent' ? 'percent' : 'off_full',
    beamNumericShortcuts: rawProject.beamNumericShortcuts !== false,
    frameNumericShortcuts: rawProject.frameNumericShortcuts !== false,
    customGels: Array.isArray(rawProject.customGels)
      ? rawProject.customGels.map((g) => ({
          ...g,
          refImage: g?.refImage ? sanitizeLogoDataUrl(g.refImage) : ''
        }))
      : [],
    beamSizes: projectBeamSizes,
    stagePositions:
      Array.isArray(rawProject.stagePositions) && rawProject.stagePositions.length > 0
        ? rawProject.stagePositions
        : DEFAULT_POS_FALLBACK.map((pos) => ({ ...pos })),
    globalWidth: typeof rawProject.globalWidth === 'number' ? rawProject.globalWidth : 192,
    globalCols: Array.isArray(rawProject.globalCols) ? rawProject.globalCols : undefined,
    spotCols: Array.isArray(rawProject.spotCols) ? rawProject.spotCols : undefined,
    spots: normalizedSpots.map((sp) => ({
      ...sp,
      beamSizes: sp.beamSizes?.length
        ? sp.beamSizes
        : (projectBeamSizes || []).map((b) => ({ ...b }))
    })),
    ...normalizeProjectCastModel(
      {
        ...rawProject,
        activeCast: String(rawProject.activeCast || castGroups[0]),
        castGroups
      },
      generateId,
      sanitizeLogoDataUrl
    ),
    sections: Array.isArray(rawProject.sections) ? rawProject.sections : [],
    cues: Array.isArray(rawProject.cues) ? rawProject.cues : [],
    versions: Array.isArray(rawProject.versions) ? rawProject.versions : [],
    currentVersion: String(rawProject.currentVersion || 'v1.0'),
    currentVersionId: rawProject.currentVersionId || null,
    updatedAt: now
  };

  // Align snapshot entity IDs so freshly imported shows stay in Saved state
  if (Array.isArray(builtProject.versions) && builtProject.versions.length > 0) {
    builtProject.versions = builtProject.versions.map((v) =>
      v?.snapshot
        ? {
            ...v,
            snapshot: alignSnapshotEntityIds(
              migrateSingleProjectState(v.snapshot, false),
              builtProject
            )
          }
        : v
    );
  }

  return builtProject;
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
