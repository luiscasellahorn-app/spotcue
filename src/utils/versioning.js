import { generateId } from './storage.js';

export function deepClone(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

function buildContentObject(project) {
  return {
    title: project.title || '',
    venue: project.venue || '',
    folder: project.folder || '',
    tags: project.tags || [],
    logoText: project.logoText || '',
    logoColor: project.logoColor || '#0A84FF',
    logoImage: project.logoImage || '',
    productionLogo: project.productionLogo || '',
    creativeTeam: project.creativeTeam || [],
    commsConfig: project.commsConfig || null,
    intercomInfo: project.intercomInfo || '',
    houseNotes: project.houseNotes || '',
    spotDensity: project.spotDensity === 'stacked' ? 'stacked' : 'compact',
    activeCast: project.activeCast || '',
    castGroups: project.castGroups || [],
    casts: project.casts || [],
    performers: project.performers || [],
    castCategories: project.castCategories || [],
    characterCategories: project.characterCategories || [],
    performerRoles: project.performerRoles || [],
    targetDisplayMode: project.targetDisplayMode || 'character',
    defaultTimeMode: project.defaultTimeMode || 'tc',
    intensityFormat: project.intensityFormat || 'off_full',
    beamNumericShortcuts: project.beamNumericShortcuts !== false,
    frameNumericShortcuts: project.frameNumericShortcuts !== false,
    customGels: project.customGels || [],
    beamSizes: project.beamSizes || [],
    stagePositions: project.stagePositions || [],
    globalWidth: project.globalWidth ?? 192,
    globalCols: project.globalCols || [],
    spotCols: project.spotCols || [],
    spots: project.spots || [],
    characters: project.characters || [],
    sections: project.sections || [],
    cues: project.cues || []
  };
}

function markActiveCastSealed(project, versionLabel) {
  if (!project || !Array.isArray(project.casts) || !project.activeCast) return project;
  let changed = false;
  const nextCasts = project.casts.map((c) => {
    if (c.name === project.activeCast) {
      if (!c.locked || c.sealedInVersion !== versionLabel) {
        changed = true;
        return { ...c, locked: true, sealedInVersion: versionLabel };
      }
    }
    return c;
  });
  return changed ? { ...project, casts: nextCasts } : project;
}

/**
 * Extracts deterministic editable project content for snapshots and dirty comparison.
 * Excludes versions, currentVersion, currentVersionId, updatedAt and project.id.
 */
export function extractContent(project) {
  if (!project) return null;
  return deepClone(buildContentObject(project));
}

export function serializeContent(project) {
  if (!project) return '';
  return JSON.stringify(buildContentObject(project));
}

export function computeIsDirty(project) {
  if (!project) return false;
  const versions = project.versions || [];
  if (!project.currentVersionId || versions.length === 0) {
    return true;
  }
  const activeVersion = versions.find((v) => v.id === project.currentVersionId);
  if (!activeVersion || !activeVersion.snapshot) {
    return true;
  }
  return serializeContent(project) !== serializeContent(activeVersion.snapshot);
}

export function getNextVersionNumbers(versions = [], mode = 'minor') {
  if (!versions.length) {
    return { major: 1, minor: 0, label: 'v1.0' };
  }
  const latest = versions[0];
  const baseMajor = Number(latest.major) || 1;
  const baseMinor = Number(latest.minor) || 0;

  if (mode === 'major') {
    const major = baseMajor + 1;
    return { major, minor: 0, label: `v${major}.0` };
  }
  const minor = baseMinor + 1;
  return { major: baseMajor, minor, label: `v${baseMajor}.${minor}` };
}

export function applySaveVersion(project, { mode = 'minor', tag = '', notes = '' } = {}) {
  const now = new Date().toISOString();
  const versions = [...(project.versions || [])];
  const snapshot = extractContent(project);

  // Overwrite only allowed when versions[0] exists and is NOT sealed
  if (mode === 'overwrite' && versions.length > 0 && !versions[0].isSealed) {
    const updatedHead = {
      ...versions[0],
      tag: tag !== undefined ? tag : versions[0].tag,
      notes: notes !== undefined ? notes : versions[0].notes,
      date: now,
      snapshot
    };
    versions[0] = updatedHead;
    return {
      ...project,
      versions,
      currentVersion: updatedHead.label,
      currentVersionId: updatedHead.id,
      updatedAt: now
    };
  }

  const nextNums = getNextVersionNumbers(versions, mode === 'major' ? 'major' : 'minor');
  const newVer = {
    id: generateId(),
    major: nextNums.major,
    minor: nextNums.minor,
    label: nextNums.label,
    tag: tag || '',
    date: now,
    notes: notes || '',
    isSealed: false,
    exportedAt: null,
    snapshot
  };

  return {
    ...project,
    versions: [newVer, ...versions],
    currentVersion: newVer.label,
    currentVersionId: newVer.id,
    updatedAt: now
  };
}

/**
 * Auto-sealing routine executed right before Print / PDF / CSV / .spotcue export.
 */
export function applyAutoSeal(project, { tag = '', notes = '' } = {}) {
  const now = new Date().toISOString();
  const isDirty = computeIsDirty(project);
  const versions = [...(project.versions || [])];

  if (!isDirty && project.currentVersionId && versions.length > 0) {
    const idx = versions.findIndex((v) => v.id === project.currentVersionId);
    if (idx !== -1) {
      const target = versions[idx];
      const withSealedCast = markActiveCastSealed(project, target.label);
      const sealedVersion = {
        ...target,
        isSealed: true,
        exportedAt: target.exportedAt || now,
        tag: tag ? tag : target.tag,
        snapshot: extractContent(withSealedCast)
      };
      versions[idx] = sealedVersion;
      return {
        sealedProject: {
          ...withSealedCast,
          versions,
          updatedAt: now
        },
        sealedVersion
      };
    }
  }

  // Dirty or draft with no versions: create new minor revision and seal immediately
  const nextNums = getNextVersionNumbers(versions, 'minor');
  const withSealedCast = markActiveCastSealed(project, nextNums.label);
  const sealedVersion = {
    id: generateId(),
    major: nextNums.major,
    minor: nextNums.minor,
    label: nextNums.label,
    tag: tag || 'Export Seal',
    date: now,
    notes: notes || 'Auto-sealed on export',
    isSealed: true,
    exportedAt: now,
    snapshot: extractContent(withSealedCast)
  };

  return {
    sealedProject: {
      ...withSealedCast,
      versions: [sealedVersion, ...versions],
      currentVersion: sealedVersion.label,
      currentVersionId: sealedVersion.id,
      updatedAt: now
    },
    sealedVersion
  };
}

export function restoreVersionSnapshot(project, versionId) {
  const targetVersion = (project.versions || []).find((v) => v.id === versionId);
  if (!targetVersion || !targetVersion.snapshot) return project;
  const restored = deepClone(targetVersion.snapshot);
  return {
    ...project,
    ...restored,
    currentVersion: targetVersion.label,
    currentVersionId: targetVersion.id,
    updatedAt: new Date().toISOString()
  };
}
