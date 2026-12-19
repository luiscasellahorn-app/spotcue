// Strict privacy boundary for Operators / Crew personal fields
// Personal fields must NEVER appear in Print, PDF, CSV, .spotcue or future Stage 2 live streams.

export const PRIVATE_OPERATOR_FIELDS = Object.freeze([
  'birthday',
  'teamSport',
  'drink',
  'vibesNotes'
]);

/**
 * Allowlist sanitizer for Print / PDF / CSV operator display.
 */
export function sanitizeOperatorForPublic(operator) {
  if (!operator) return null;
  return {
    id: String(operator.id || ''),
    name: String(operator.name || ''),
    callsign: String(operator.callsign || ''),
    preferredBooth: String(operator.preferredBooth || ''),
    role: String(operator.role || 'Principal')
  };
}

/**
 * Minimal allowlist sanitizer for portable .spotcue project files:
 * Section 3 spec: only { name, callsign } of assigned operator per followspot.
 */
export function sanitizeOperatorBrief(operator) {
  if (!operator) return null;
  return {
    name: String(operator.name || ''),
    callsign: String(operator.callsign || '')
  };
}

export function formatPublicOperatorLabel(operator, unassignedLabel = 'Unassigned') {
  const safe = sanitizeOperatorForPublic(operator);
  if (!safe || !safe.name) return unassignedLabel;
  return safe.callsign ? `${safe.name} ("${safe.callsign}")` : safe.name;
}

/**
 * Sanitizes an entire project for .spotcue file export, stripping all operator private fields.
 */
export function sanitizeProjectForSpotcueExport(project, operators = []) {
  const opById = new Map((operators || []).map((op) => [op.id, op]));

  const cleanSpots = (project.spots || []).map((spot) => {
    const op = spot.operatorId ? opById.get(spot.operatorId) : null;
    return {
      id: spot.id,
      name: spot.name,
      location: spot.location,
      accent: spot.accent,
      fixtureModel: spot.fixtureModel || '',
      lensSetup: spot.lensSetup || '',
      boothNotes: spot.boothNotes || '',
      defaultIntensity: spot.defaultIntensity ?? '100',
      defaultSize: spot.defaultSize ?? 'Half Body',
      defaultColor: spot.defaultColor ?? 'Open',
      assignedOperator: sanitizeOperatorBrief(op),
      frames: (spot.frames || []).map((f) => ({
        id: f.id,
        slot: f.slot,
        code: f.code,
        brand: f.brand,
        name: f.name,
        hex: f.hex
      }))
    };
  });

  return {
    format: 'spotcue-project',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    project: {
      id: project.id,
      folder: project.folder,
      title: project.title,
      venue: project.venue,
      logoText: project.logoText,
      logoColor: project.logoColor,
      logoImage: project.logoImage || '',
      spotDensity: project.spotDensity === 'stacked' ? 'stacked' : 'compact',
      activeCast: project.activeCast,
      castGroups: [...(project.castGroups || [])],
      targetDisplayMode: project.targetDisplayMode,
      defaultTimeMode: project.defaultTimeMode,
      intensityFormat: project.intensityFormat,
      beamSizes: [...(project.beamSizes || [])],
      stagePositions: [...(project.stagePositions || [])],
      globalWidth: project.globalWidth,
      globalCols: project.globalCols || [],
      spotCols: project.spotCols || [],
      spots: cleanSpots,
      characters: project.characters || [],
      sections: project.sections || [],
      cues: project.cues || [],
      currentVersion: project.currentVersion,
      currentVersionId: project.currentVersionId,
      versions: (project.versions || []).map((v) => ({
        ...v,
        snapshot: v.snapshot
          ? {
              ...v.snapshot,
              spots: (v.snapshot.spots || []).map((s) => ({
                ...s,
                operatorId: ''
              }))
            }
          : null
      })),
      updatedAt: project.updatedAt
    }
  };
}

/**
 * Checks whether a birthday ('YYYY-MM-DD') falls within [-1, +7] days of refDate,
 * properly handling December -> January year boundary wrap.
 */
export function isBirthdayUpcoming(birthdayStr, refDate = new Date()) {
  if (!birthdayStr || !/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) return false;
  const [, mmStr, ddStr] = birthdayStr.split('-');
  const month = parseInt(mmStr, 10) - 1;
  const day = parseInt(ddStr, 10);
  if (month < 0 || month > 11 || day < 1 || day > 31) return false;

  const todayStart = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  const candidates = [
    new Date(refDate.getFullYear() - 1, month, day),
    new Date(refDate.getFullYear(), month, day),
    new Date(refDate.getFullYear() + 1, month, day)
  ];

  const MS_PER_DAY = 86400000;
  for (const cand of candidates) {
    const diffDays = Math.round((cand.getTime() - todayStart.getTime()) / MS_PER_DAY);
    if (diffDays >= -1 && diffDays <= 7) {
      return true;
    }
  }
  return false;
}
