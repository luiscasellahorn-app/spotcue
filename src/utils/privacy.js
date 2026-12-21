// Strict privacy boundary for Operators / Crew personal fields
// Personal fields must NEVER appear in Print, PDF, CSV, .spotcue or future Stage 2 live streams.

export const PRIVATE_OPERATOR_FIELDS = Object.freeze([
  'avatarImage',
  'birthday',
  'teamSport',
  'drink',
  'vibesNotes',
  'phone',
  'whatsapp',
  'email',
  'venueExt',
  'breakRoom',
  'intercomChannel',
  'handyChannel'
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
 * Explicit opt-in sanitizer for internal-only Print Cover / Tech Sheet.
 * Never exposes avatarImage, birthday, teamSport, drink, or vibesNotes under any circumstance.
 */
export function sanitizeOperatorForInternalPrint(operator, includeContacts = false) {
  const pub = sanitizeOperatorForPublic(operator);
  if (!pub) return null;
  return {
    ...pub,
    phone: includeContacts ? String(operator.phone || '') : '',
    whatsapp: includeContacts ? String(operator.whatsapp || '') : '',
    email: includeContacts ? String(operator.email || '') : '',
    venueExt: includeContacts ? String(operator.venueExt || '') : '',
    breakRoom: includeContacts ? String(operator.breakRoom || '') : '',
    intercomChannel: includeContacts ? String(operator.intercomChannel || '') : '',
    handyChannel: includeContacts ? String(operator.handyChannel || '') : ''
  };
}

/**
 * Creative team sanitizer: strips private contact & comms details unless internal print opt-in is enabled.
 */
export function sanitizeCreativeTeamForExport(team = [], includeContacts = false) {
  if (!Array.isArray(team)) return [];
  return team.map((member) => ({
    id: String(member?.id || ''),
    role: String(member?.role || ''),
    name: String(member?.name || ''),
    phone: includeContacts ? String(member?.phone || '') : '',
    whatsapp: includeContacts ? String(member?.whatsapp || '') : '',
    email: includeContacts ? String(member?.email || '') : '',
    venueExt: includeContacts ? String(member?.venueExt || '') : '',
    intercomChannel: includeContacts ? String(member?.intercomChannel || '') : '',
    radioChannel: includeContacts ? String(member?.radioChannel || '') : ''
  }));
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
 * Sanitizes an entire project for .spotcue file export, stripping all operator private fields
 * and creative team private contact details.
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
      throwDistance: spot.throwDistance || '',
      beamAngle: spot.beamAngle || '',
      trimHeight: spot.trimHeight || '',
      powerCircuit: spot.powerCircuit || '',
      dmxAddress: spot.dmxAddress || '',
      intercomChannel: spot.intercomChannel || '',
      radioChannel: spot.radioChannel || '',
      boothNotes: spot.boothNotes || '',
      modifiers: Array.isArray(spot.modifiers) ? spot.modifiers : undefined,
      modifiersPlacement: spot.modifiersPlacement === 'separate' ? 'separate' : 'color',
      defaultModifiers: String(spot.defaultModifiers || ''),
      defaultIntensity: spot.defaultIntensity ?? '100',
      defaultSize: spot.defaultSize ?? 'Half Body',
      defaultColor: spot.defaultColor ?? 'Open',
      beamSizes: Array.isArray(spot.beamSizes)
        ? spot.beamSizes.map((b) => ({
            code: String(b?.code || ''),
            label: String(b?.label || b?.code || '')
          }))
        : undefined,
      assignedOperator: sanitizeOperatorBrief(op),
      frames: (spot.frames || []).map((f) => ({
        id: f.id,
        slot: f.slot,
        code: f.code,
        brand: f.brand,
        name: f.name,
        hex: f.hex,
        ...(f.hex2 ? { hex2: f.hex2 } : {}),
        ...(f.refImage ? { refImage: f.refImage } : {})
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
      tags: Array.isArray(project.tags) ? project.tags : [],
      title: project.title,
      venue: project.venue,
      logoText: project.logoText,
      logoColor: project.logoColor,
      logoImage: project.logoImage || '',
      productionLogo: project.productionLogo || '',
      creativeTeam: sanitizeCreativeTeamForExport(project.creativeTeam, false),
      commsConfig: project.commsConfig || null,
      intercomInfo: project.intercomInfo || '',
      houseNotes: project.houseNotes || '',
      spotDensity: project.spotDensity === 'stacked' ? 'stacked' : 'compact',
      activeCast: project.activeCast,
      castGroups: [...(project.castGroups || [])],
      casts: Array.isArray(project.casts)
        ? project.casts.map((c) => ({
            ...c,
            startDate: String(c?.startDate || ''),
            endDate: String(c?.endDate || ''),
            sealedInVersion: String(c?.sealedInVersion || '')
          }))
        : [],
      castCategories: Array.isArray(project.castCategories) ? [...project.castCategories] : [],
      characterCategories: Array.isArray(project.characterCategories)
        ? [...project.characterCategories]
        : [],
      performerRoles: Array.isArray(project.performerRoles) ? [...project.performerRoles] : [],
      performers: Array.isArray(project.performers)
        ? project.performers.map((p) => ({
            id: String(p?.id || ''),
            name: String(p?.name || ''),
            role: String(p?.role || 'Principal'),
            avatarImage: String(p?.avatarImage || ''),
            contractTag: String(p?.contractTag || ''),
            startDate: String(p?.startDate || ''),
            endDate: String(p?.endDate || ''),
            visualNotes: String(p?.visualNotes || '')
          }))
        : [],
      targetDisplayMode: project.targetDisplayMode,
      defaultTimeMode: project.defaultTimeMode,
      intensityFormat: project.intensityFormat,
      beamNumericShortcuts: project.beamNumericShortcuts !== false,
      frameNumericShortcuts: project.frameNumericShortcuts !== false,
      customGels: Array.isArray(project.customGels)
        ? project.customGels.map((g) => ({
            id: String(g?.id || ''),
            code: String(g?.code || ''),
            brand: String(g?.brand || 'Custom'),
            name: String(g?.name || ''),
            hex: String(g?.hex || '#38BDF8'),
            ...(g?.hex2 ? { hex2: String(g.hex2) } : {}),
            ...(g?.refImage ? { refImage: String(g.refImage) } : {})
          }))
        : [],
      beamSizes: [...(project.beamSizes || [])],
      stagePositions: [...(project.stagePositions || [])],
      globalWidth: project.globalWidth,
      globalCols: project.globalCols || [],
      spotCols: project.spotCols || [],
      spots: cleanSpots,
      characters: (project.characters || []).map((ch) => ({
        ...ch,
        photoImage: String(ch?.photoImage || '')
      })),
      sections: (project.sections || []).map((sec) => ({
        ...sec,
        pageBreakBefore: Boolean(sec.pageBreakBefore)
      })),
      cues: (project.cues || []).map((cue) => ({
        ...cue,
        pageBreakBefore: Boolean(cue.pageBreakBefore)
      })),
      currentVersion: project.currentVersion,
      currentVersionId: project.currentVersionId,
      versions: (project.versions || []).map((v) => ({
        ...v,
        snapshot: v.snapshot
          ? {
              ...v.snapshot,
              creativeTeam: sanitizeCreativeTeamForExport(v.snapshot.creativeTeam, false),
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
