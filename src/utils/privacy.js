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

const MAX_EXPORT_DATA_IMAGE_CHARS = 360000;
const SAFE_RASTER_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizeRasterDataImage(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_EXPORT_DATA_IMAGE_CHARS) return '';
  return SAFE_RASTER_DATA_IMAGE_RE.test(trimmed) ? trimmed : '';
}

function sanitizePerformersList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((p) => ({
    id: String(p?.id || ''),
    name: String(p?.name || ''),
    role: String(p?.role || 'Principal'),
    avatarImage: sanitizeRasterDataImage(p?.avatarImage),
    contractTag: String(p?.contractTag || ''),
    startDate: String(p?.startDate || ''),
    endDate: String(p?.endDate || ''),
    visualNotes: String(p?.visualNotes || '')
  }));
}

function sanitizeCustomGelsList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((g) => ({
    id: String(g?.id || ''),
    code: String(g?.code || ''),
    brand: String(g?.brand || 'Custom'),
    name: String(g?.name || ''),
    hex: String(g?.hex || '#38BDF8'),
    ...(g?.hex2 ? { hex2: String(g.hex2) } : {}),
    ...(g && Object.prototype.hasOwnProperty.call(g, 'refImage')
      ? { refImage: sanitizeRasterDataImage(g.refImage) }
      : {})
  }));
}

function sanitizeCharactersList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((ch) => ({
    ...ch,
    photoImage: sanitizeRasterDataImage(ch?.photoImage)
  }));
}

function sanitizeFramesList(frames) {
  if (!Array.isArray(frames)) return [];
  return frames.map((f) => ({
    id: f.id,
    slot: f.slot,
    code: f.code,
    brand: f.brand,
    name: f.name,
    hex: f.hex,
    ...(f.hex2 ? { hex2: f.hex2 } : {}),
    ...(f && Object.prototype.hasOwnProperty.call(f, 'refImage')
      ? { refImage: sanitizeRasterDataImage(f.refImage) }
      : {})
  }));
}

/**
 * Sanitizes an entire project for .spotcue file export, stripping all operator private fields,
 * creative team private contact details, and unsafe (non-raster / oversized) image data URLs
 * across both the live project and every historical version snapshot.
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
      frames: sanitizeFramesList(spot.frames)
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
      logoImage: sanitizeRasterDataImage(project.logoImage),
      productionLogo: sanitizeRasterDataImage(project.productionLogo),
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
      performers: sanitizePerformersList(project.performers),
      targetDisplayMode: project.targetDisplayMode,
      defaultTimeMode: project.defaultTimeMode,
      intensityFormat: project.intensityFormat,
      beamNumericShortcuts: project.beamNumericShortcuts !== false,
      frameNumericShortcuts: project.frameNumericShortcuts !== false,
      customGels: sanitizeCustomGelsList(project.customGels),
      beamSizes: [...(project.beamSizes || [])],
      stagePositions: [...(project.stagePositions || [])],
      globalWidth: project.globalWidth,
      globalCols: project.globalCols || [],
      spotCols: project.spotCols || [],
      spots: cleanSpots,
      characters: sanitizeCharactersList(project.characters),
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
          ? (() => {
              const { operators: _strippedOperators, ...snap } = v.snapshot;
              return {
                ...snap,
                logoImage: sanitizeRasterDataImage(snap.logoImage),
                productionLogo: sanitizeRasterDataImage(snap.productionLogo),
                creativeTeam: sanitizeCreativeTeamForExport(snap.creativeTeam, false),
                characters: sanitizeCharactersList(snap.characters),
                performers: sanitizePerformersList(snap.performers),
                customGels: sanitizeCustomGelsList(snap.customGels),
                spots: Array.isArray(snap.spots)
                  ? snap.spots.map((s) => {
                      const {
                        assignedOperator: _strippedAssignedOp,
                        operator: _strippedOp,
                        ...restSpot
                      } = s || {};
                      return {
                        ...restSpot,
                        operatorId: '',
                        frames: sanitizeFramesList(restSpot.frames)
                      };
                    })
                  : []
              };
            })()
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
