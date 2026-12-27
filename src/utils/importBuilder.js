// Builds new SpotCue projects or merges imported cues/sections into an active project.
// Kept separate from storage.js to avoid circular imports with defaults.js / defaultPresets.js.

import {
  DEFAULT_GLOBAL_COLS,
  DEFAULT_SPOT_COLS,
  SPOT_ACCENT_PALETTE,
  ALL_GEL_CATALOG
} from '../data/defaults.js';
import {
  resolveDefaultPresets,
  buildFollowspotFromPresets
} from './defaultPresets.js';
import { createDefaultCommsConfig } from './comms.js';
import { normalizeProjectCastModel } from './castModel.js';
import { generateId } from './storage.js';
import { applySaveVersion } from './versioning.js';

export function appendMissingGelsToSpotFrames(frames = [], missingGels = []) {
  if (!Array.isArray(missingGels) || missingGels.length === 0) return frames;
  const next = [...frames];
  const existingCodes = new Set(
    next.map((f) => String(f?.code || '').trim().toUpperCase())
  );
  let nextSlotNum = next.reduce((maxN, f) => {
    const m = String(f?.slot || '').match(/^F(\d+)$/i);
    return m ? Math.max(maxN, parseInt(m[1], 10)) : maxN;
  }, 0);

  missingGels.forEach((entry) => {
    const code = String(entry?.code || '').trim();
    if (!code || existingCodes.has(code.toUpperCase())) return;
    existingCodes.add(code.toUpperCase());
    nextSlotNum += 1;
    const catMatch =
      entry?.catalogMatch ||
      ALL_GEL_CATALOG.find(
        (g) => String(g.code || '').trim().toUpperCase() === code.toUpperCase()
      );
    next.push({
      id: generateId(),
      slot: `F${nextSlotNum}`,
      code: catMatch?.code || code,
      brand: catMatch?.brand || 'Custom',
      name: catMatch?.name || code,
      hex: catMatch?.hex || '#E2E8F0'
    });
  });

  return next;
}

function suggestInitials(title) {
  const words = String(title || '').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words.slice(0, 4).map((w) => w[0]).join('').toUpperCase();
  }
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'SC';
}

function buildSpotActionPayload(rawAct) {
  return {
    cmd: rawAct.cmd || '',
    target: rawAct.target || '',
    pos: rawAct.pos || '',
    intensity: rawAct.intensity || '',
    size: rawAct.size || '',
    color: rawAct.color || '',
    modifiers: rawAct.modifiers || '',
    time: rawAct.time || '',
    spotNotes: rawAct.spotNotes || ''
  };
}

/**
 * Builds a complete, saved SpotCue project from a normalized import payload,
 * respecting userDefaults (ADR-08) and exact spot count (ADR-11).
 */
export function buildImportedProjectFromNormalized({
  normalized,
  title,
  venue,
  folder,
  userDefaults = null,
  selectedCharacterNames = [],
  excludedCueIds = new Set(),
  addMissingGels = true,
  existingProjects = []
}) {
  const presets = resolveDefaultPresets(userDefaults);
  const rawTitle = String(title || normalized.title || 'Imported Show').trim();
  const existingTitles = new Set(
    (existingProjects || []).map((p) => String(p.title || '').trim().toLowerCase())
  );
  let finalTitle = rawTitle;
  if (existingTitles.has(finalTitle.toLowerCase())) {
    let suffix = 2;
    while (existingTitles.has(`${rawTitle} (${suffix})`.toLowerCase())) suffix += 1;
    finalTitle = `${rawTitle} (${suffix})`;
  }

  const importedSpots = Array.isArray(normalized.spots) && normalized.spots.length > 0
    ? normalized.spots
    : [{ key: 'FS1', label: 'FS 1' }];

  const spotIdByKey = new Map();
  const createdSpots = importedSpots.map((sp, i) => {
    const built = buildFollowspotFromPresets(i, '', userDefaults);
    const name = sp.label || `FS ${i + 1}`;
    const accent = SPOT_ACCENT_PALETTE[i % SPOT_ACCENT_PALETTE.length];
    let frames = built.frames || [];
    if (addMissingGels && normalized.missingGelsBySpotKey?.[sp.key]?.length) {
      frames = appendMissingGelsToSpotFrames(frames, normalized.missingGelsBySpotKey[sp.key]);
    }
    spotIdByKey.set(sp.key, built.id);
    return {
      ...built,
      name,
      accent,
      frames
    };
  });

  const secIdMap = new Map();
  const sections = (normalized.sections || []).map((sec) => {
    const id = generateId();
    secIdMap.set(sec.id, id);
    return {
      id,
      title: sec.title,
      collapsed: false
    };
  });

  const cues = (normalized.cues || [])
    .filter((c) => !excludedCueIds.has(c.id))
    .map((c) => {
      const spotsMap = {};
      Object.entries(c.spots || {}).forEach(([spKey, act]) => {
        if (act?.tracking || act?.noSpotQuiet) return;
        const targetId = spotIdByKey.get(spKey);
        if (!targetId) return;
        const hasAny =
          act.cmd ||
          act.target ||
          act.pos ||
          act.intensity ||
          act.size ||
          act.color ||
          act.modifiers ||
          act.time ||
          act.spotNotes;
        if (!hasAny) return;
        spotsMap[targetId] = buildSpotActionPayload(act);
      });
      return {
        id: generateId(),
        sectionId: secIdMap.get(c.sectionId) || sections[0]?.id || '',
        num: c.num,
        flag: c.flag || 'none',
        timeMode: c.timeMode || presets.showFormats.defaultTimeMode,
        timecode: c.timecode || '',
        isVisual: Boolean(c.isVisual),
        trigger: c.trigger || '',
        lxQ: c.lxQ || '',
        notes: c.notes || '',
        spots: spotsMap
      };
    });

  const castGroups = ['Cast A', 'Cast B'];
  const selectedSet = new Set(
    (selectedCharacterNames || []).map((n) => String(n).trim()).filter(Boolean)
  );
  const characters = Array.from(selectedSet).map((name) => ({
    id: generateId(),
    name,
    category: 'Principal',
    visualId: '',
    casts: Object.fromEntries(castGroups.map((cg) => [cg, '']))
  }));

  const baseProject = {
    id: generateId(),
    folder: String(folder || presets.newShow.defaultFolder || 'Season 2026').trim(),
    tags: ['Imported'],
    pinned: false,
    title: finalTitle,
    venue: String(venue ?? normalized.venue ?? '').trim(),
    logoText: suggestInitials(finalTitle),
    logoColor: '#0A84FF',
    logoImage: '',
    productionLogo: '',
    creativeTeam: [],
    commsConfig: createDefaultCommsConfig(generateId),
    intercomInfo: '',
    houseNotes: '',
    spotDensity: 'compact',
    activeCast: 'Cast A',
    castGroups,
    targetDisplayMode: presets.castTargetDisplayMode,
    defaultTimeMode: presets.showFormats.defaultTimeMode,
    intensityFormat: presets.showFormats.intensityFormat,
    beamNumericShortcuts: presets.spotBeamSizes.beamNumericShortcuts,
    frameNumericShortcuts: presets.colorFrames.frameNumericShortcuts,
    customGels: [],
    beamSizes: presets.beamLibrary.map((b) => ({ ...b })),
    stagePositions: presets.stagePositions.map((p) => ({ ...p })),
    globalWidth: 192,
    globalCols: DEFAULT_GLOBAL_COLS.map((c) => ({ ...c })),
    spotCols: DEFAULT_SPOT_COLS.map((c) => ({ ...c })),
    spots: createdSpots,
    ...normalizeProjectCastModel(
      { activeCast: 'Cast A', castGroups, characters },
      generateId
    ),
    sections,
    cues,
    versions: [],
    currentVersion: 'v1.0',
    currentVersionId: null,
    updatedAt: new Date().toISOString()
  };

  return applySaveVersion(baseProject, {
    mode: 'minor',
    tag: 'Import',
    notes: `Imported ${cues.length} cues across ${sections.length} sections.`
  });
}

/**
 * Pure mutator helper for merging (append or replace) normalized import data into an active project.
 */
export function mergeNormalizedIntoActiveProject(
  proj,
  {
    normalized,
    mode = 'append',
    appendNumbering = 'keep',
    selectedCharacterNames = [],
    excludedCueIds = new Set(),
    addMissingGels = true,
    userDefaults = null
  }
) {
  const nextSpots = [...(proj.spots || [])];
  const spotIdByKey = new Map();

  (normalized.spots || []).forEach((sp) => {
    if (sp.targetSpotId === 'ignore') return;
    if (sp.targetSpotId && sp.targetSpotId !== 'new') {
      const idx = nextSpots.findIndex((s) => s.id === sp.targetSpotId);
      if (idx !== -1) {
        let targetSpot = nextSpots[idx];
        if (addMissingGels && normalized.missingGelsBySpotKey?.[sp.key]?.length) {
          targetSpot = {
            ...targetSpot,
            frames: appendMissingGelsToSpotFrames(
              targetSpot.frames || [],
              normalized.missingGelsBySpotKey[sp.key]
            )
          };
          nextSpots[idx] = targetSpot;
        }
        spotIdByKey.set(sp.key, targetSpot.id);
        return;
      }
    }
    // Create a new followspot preserving presets
    const created = buildFollowspotFromPresets(nextSpots.length, '', userDefaults);
    let frames = created.frames || [];
    if (addMissingGels && normalized.missingGelsBySpotKey?.[sp.key]?.length) {
      frames = appendMissingGelsToSpotFrames(frames, normalized.missingGelsBySpotKey[sp.key]);
    }
    const newSpot = {
      ...created,
      name: sp.label || `FS ${nextSpots.length + 1}`,
      accent: SPOT_ACCENT_PALETTE[nextSpots.length % SPOT_ACCENT_PALETTE.length],
      frames
    };
    nextSpots.push(newSpot);
    spotIdByKey.set(sp.key, newSpot.id);
  });

  const secIdMap = new Map();
  const newSections = (normalized.sections || []).map((sec) => {
    const id = generateId();
    secIdMap.set(sec.id, id);
    return { id, title: sec.title, collapsed: false };
  });

  const existingCueCount = mode === 'append' ? (proj.cues || []).length : 0;
  let runningNum = existingCueCount;

  const newCues = (normalized.cues || [])
    .filter((c) => !excludedCueIds.has(c.id))
    .map((c) => {
      runningNum += 1;
      const spotsMap = {};
      Object.entries(c.spots || {}).forEach(([spKey, act]) => {
        if (act?.tracking || act?.noSpotQuiet) return;
        const targetId = spotIdByKey.get(spKey);
        if (!targetId) return;
        const hasAny =
          act.cmd ||
          act.target ||
          act.pos ||
          act.intensity ||
          act.size ||
          act.color ||
          act.modifiers ||
          act.time ||
          act.spotNotes;
        if (!hasAny) return;
        spotsMap[targetId] = buildSpotActionPayload(act);
      });
      return {
        id: generateId(),
        sectionId: secIdMap.get(c.sectionId) || newSections[0]?.id || '',
        num: mode === 'append' && appendNumbering === 'renumber' ? String(runningNum) : c.num,
        flag: c.flag || 'none',
        timeMode: c.timeMode || proj.defaultTimeMode || 'tc',
        timecode: c.timecode || '',
        isVisual: Boolean(c.isVisual),
        trigger: c.trigger || '',
        lxQ: c.lxQ || '',
        notes: c.notes || '',
        spots: spotsMap
      };
    });

  const castGroups =
    Array.isArray(proj.castGroups) && proj.castGroups.length > 0 ? proj.castGroups : ['Cast A'];
  const existingCharLower = new Set(
    (proj.characters || []).map((c) => String(c.name || '').trim().toLowerCase())
  );
  const addedChars = [];
  (selectedCharacterNames || []).forEach((rawName) => {
    const clean = String(rawName || '').trim();
    if (!clean || existingCharLower.has(clean.toLowerCase())) return;
    existingCharLower.add(clean.toLowerCase());
    addedChars.push({
      id: generateId(),
      name: clean,
      category: 'Principal',
      visualId: '',
      casts: Object.fromEntries(castGroups.map((cg) => [cg, '']))
    });
  });

  return {
    ...proj,
    spots: nextSpots,
    characters: [...(proj.characters || []), ...addedChars],
    sections: mode === 'replace' ? newSections : [...(proj.sections || []), ...newSections],
    cues: mode === 'replace' ? newCues : [...(proj.cues || []), ...newCues]
  };
}
