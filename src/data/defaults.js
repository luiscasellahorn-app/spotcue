import { generateId } from '../utils/storage.js';
import { extractContent } from '../utils/versioning.js';
import { DEFAULT_SPOT_MODIFIERS } from '../utils/tracking.js';
import { createDefaultCommsConfig } from '../utils/comms.js';
import leeFilters from './leeFilters.json';
import roscoFilters from './roscoFilters.json';
import {
  OCEANIC_APP_ICON,
  OCEANIC_PRODUCTION_LOGO,
  HAMLET_APP_ICON,
  HAMLET_PRODUCTION_LOGO
} from './demoArtwork.js';

export const SPOT_ACCENT_PALETTE = [
  '#A855F7', // FS 1 Violet
  '#EC4899', // FS 2 Fuchsia
  '#818CF8', // FS 3 Indigo
  '#14B8A6', // FS 4 Teal
  '#06B6D4', // FS 5 Cyan
  '#C084FC', // FS 6 Lavender
  '#3B82F6', // FS 7 Blue
  '#F472B6'  // FS 8 Rose
];

export const PROJECT_LOGO_COLORS = [
  '#0A84FF',
  '#A855F7',
  '#EC4899',
  '#14B8A6',
  '#818CF8',
  '#F59E0B',
  '#10B981',
  '#F43F5E'
];

export const DEFAULT_BEAM_SIZES = [
  { code: 'PIN', label: 'Pinspot' },
  { code: 'HEAD', label: 'Head' },
  { code: 'H&S', label: 'Head & Shoulders' },
  { code: 'BUST', label: 'Bust' },
  { code: 'HB', label: 'Half Body' },
  { code: 'WST', label: 'Waist' },
  { code: '3/4', label: 'Three-Quarter' },
  { code: 'FB', label: 'Full Body' },
  { code: 'STAGE', label: 'Full Stage' }
];

export const DEFAULT_STAGE_POSITIONS = [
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

export const DEFAULT_POS_PRESETS = DEFAULT_STAGE_POSITIONS.map((p) => p.code);

export const DEFAULT_GLOBAL_COLS = [
  { id: 'timecode', visible: true },
  { id: 'lxQ', visible: true },
  { id: 'trigger', visible: true },
  { id: 'notes', visible: true }
];

export const DEFAULT_SPOT_COLS = [
  { id: 'time', row: 1, visible: true },
  { id: 'pos', row: 2, visible: true },
  { id: 'intensity', row: 2, visible: true },
  { id: 'size', row: 3, visible: true },
  { id: 'color', row: 3, visible: true },
  { id: 'spotNotes', row: 4, visible: true }
];

export const ALL_GEL_CATALOG = [...leeFilters, ...roscoFilters];

function computeUpcomingBirthdayISO(offsetDays = 2, birthYear = 1991) {
  const target = new Date();
  target.setDate(target.getDate() + offsetDays);
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${birthYear}-${mm}-${dd}`;
}

function makeFrame(slot, code, brand, name, hex) {
  return {
    id: generateId(),
    slot,
    code,
    brand,
    name,
    hex
  };
}

export function createDefaultBoomerang() {
  return [
    makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
    makeFrame('F1', 'L201', 'LEE', 'Full C.T. Blue', '#C2E0FF'),
    makeFrame('F2', 'L205', 'LEE', 'Half C.T. Orange', '#FFD6B0'),
    makeFrame('F3', 'R302', 'Rosco', 'Pale Bastard Amber', '#FCE8D5'),
    makeFrame('F4', 'L119', 'LEE', 'Dark Blue', '#0055FF')
  ];
}

export function createFollowspotTemplate(index, operatorId = '') {
  const num = index + 1;
  const accent = SPOT_ACCENT_PALETTE[index % SPOT_ACCENT_PALETTE.length];
  const locations = ['FOH Port', 'FOH Stbd', 'Balcony Left', 'Balcony Right', 'Truss Left', 'Truss Right'];
  return {
    id: generateId(),
    name: `FS ${num}`,
    location: locations[index % locations.length],
    accent,
    fixtureModel: num <= 2 ? 'Robert Juliat Cyrano 2500W' : 'Robert Juliat Aramis 2500W',
    lensSetup: num <= 2 ? '7°–14.5°' : '4.5°–8°',
    throwDistance: '',
    beamAngle: '',
    trimHeight: '',
    powerCircuit: '',
    dmxAddress: '',
    intercomChannel: 'A · Spots',
    radioChannel: '',
    operatorId,
    boothNotes: '',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: createDefaultBoomerang()
  };
}

export function createDemoWorkspace() {
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();

  // Shared global crew directory (4 operators, 1 upcoming birthday within +2 days)
  const opCharly = {
    id: generateId(),
    name: 'Carlos Méndez',
    callsign: 'Charly',
    avatarImage: '',
    preferredBooth: 'FOH Port',
    role: 'Principal',
    phone: '+44 7700 900112',
    whatsapp: '+44 7700 900112',
    email: 'carlos.mendez@crew.example',
    venueExt: 'Ext. 304',
    breakRoom: 'LX Crew Room B2',
    intercomChannel: 'A · Spots',
    handyChannel: '4 · LX',
    birthday: computeUpcomingBirthdayISO(2, 1991),
    teamSport: 'River Plate / Cycling',
    drink: 'Mate amargo',
    vibesNotes: 'Always brings extra black gaff tape. Loves 90s rock.'
  };

  const opHan = {
    id: generateId(),
    name: 'Hannah Brooks',
    callsign: 'Han',
    avatarImage: '',
    preferredBooth: 'FOH Stbd',
    role: 'Principal',
    phone: '+44 7700 900248',
    whatsapp: '+44 7700 900248',
    email: 'hannah.brooks@crew.example',
    venueExt: 'Ext. 305',
    breakRoom: 'LX Crew Room B2',
    intercomChannel: 'A · Spots',
    handyChannel: '4 · LX',
    birthday: '1994-06-14',
    teamSport: 'Arsenal / Climbing',
    drink: 'Oat Flat White',
    vibesNotes: 'Super sharp on downbeat snap cues.'
  };

  const opMati = {
    id: generateId(),
    name: 'Mateo Álvarez',
    callsign: 'Mati',
    avatarImage: '',
    preferredBooth: 'Balcony Left',
    role: 'Swing',
    phone: '+44 7700 900391',
    whatsapp: '+44 7700 900391',
    email: 'mateo.alvarez@crew.example',
    venueExt: 'Ext. 218',
    breakRoom: 'Green Room 2',
    intercomChannel: 'A · Spots',
    handyChannel: '4 · LX',
    birthday: '1996-09-22',
    teamSport: 'Formula 1 / Trail Run',
    drink: 'Double Espresso',
    vibesNotes: 'Prefers iris cues called 2 beats early.'
  };

  const opClaire = {
    id: generateId(),
    name: 'Claire Dubois',
    callsign: 'Claire',
    avatarImage: '',
    preferredBooth: 'Balcony Right',
    role: 'Principal',
    phone: '+44 7700 900514',
    whatsapp: '+44 7700 900514',
    email: 'claire.dubois@crew.example',
    venueExt: 'Ext. 219',
    breakRoom: 'Green Room 2',
    intercomChannel: 'A · Spots',
    handyChannel: '4 · LX',
    birthday: '1989-03-08',
    teamSport: 'Tennis / Opera',
    drink: 'Earl Grey Tea',
    vibesNotes: 'Keep edge slightly soft during Act I duet.'
  };

  const operators = [opCharly, opHan, opMati, opClaire];

  // --- Project 1: Oceanic Gala (4 spots, 2 sections, 6 rich cues) ---
  const ogSpot1 = {
    id: generateId(),
    name: 'FS 1',
    location: 'FOH Port',
    accent: SPOT_ACCENT_PALETTE[0],
    fixtureModel: 'Robert Juliat Cyrano 2500W',
    lensSetup: '7°–14.5°',
    throwDistance: '28 m',
    beamAngle: '22°',
    trimHeight: '11.5 m',
    powerCircuit: 'Dim 14 / Ckt A1 · 16A',
    dmxAddress: 'U1.401',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opCharly.id,
    boothNotes: 'Keep edge slightly soft during ballads.',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) =>
      m.id === 'frost' ? { ...m, enabled: true, mode: 'cue' } : { ...m }
    ),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L201', 'LEE', 'Full C.T. Blue', '#C2E0FF'),
      makeFrame('F2', 'L205', 'LEE', 'Half C.T. Orange', '#FFD6B0'),
      makeFrame('F3', 'R302', 'Rosco', 'Pale Bastard Amber', '#FCE8D5'),
      makeFrame('F4', 'L119', 'LEE', 'Dark Blue', '#0055FF')
    ]
  };

  const ogSpot2 = {
    id: generateId(),
    name: 'FS 2',
    location: 'FOH Stbd',
    accent: SPOT_ACCENT_PALETTE[1],
    fixtureModel: 'Robert Juliat Cyrano 2500W',
    lensSetup: '7°–14.5°',
    throwDistance: '28 m',
    beamAngle: '22°',
    trimHeight: '11.5 m',
    powerCircuit: 'Dim 15 / Ckt A2 · 16A',
    dmxAddress: 'U1.405',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opHan.id,
    boothNotes: 'Match FS 1 trim on center duet.',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) =>
      m.id === 'cto' ? { ...m, enabled: true, mode: 'cue' } : { ...m }
    ),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L201', 'LEE', 'Full C.T. Blue', '#C2E0FF'),
      makeFrame('F2', 'L205', 'LEE', 'Half C.T. Orange', '#FFD6B0'),
      makeFrame('F3', 'R302', 'Rosco', 'Pale Bastard Amber', '#FCE8D5'),
      makeFrame('F4', 'L119', 'LEE', 'Dark Blue', '#0055FF')
    ]
  };

  const ogSpot3 = {
    id: generateId(),
    name: 'FS 3',
    location: 'Balcony Left',
    accent: SPOT_ACCENT_PALETTE[2],
    fixtureModel: 'Robert Juliat Aramis 2500W',
    lensSetup: '4.5°–8°',
    throwDistance: '36 m',
    beamAngle: '27°',
    trimHeight: '14.2 m',
    powerCircuit: 'Ckt B1 · 16A',
    dmxAddress: '—',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opMati.id,
    boothNotes: 'Watch USR masking curtain clearance.',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L202', 'LEE', 'Half C.T. Blue', '#DBEEFF'),
      makeFrame('F2', 'L204', 'LEE', 'Full C.T. Orange', '#FFB878'),
      makeFrame('F3', 'R54', 'Rosco', 'Special Lavender', '#D4C2FF'),
      makeFrame('F4', 'L161', 'LEE', 'Slate Blue', '#7CC2FF')
    ]
  };

  const ogSpot4 = {
    id: generateId(),
    name: 'FS 4',
    location: 'Balcony Right',
    accent: SPOT_ACCENT_PALETTE[3],
    fixtureModel: 'Robert Juliat Aramis 2500W',
    lensSetup: '4.5°–8°',
    throwDistance: '36 m',
    beamAngle: '27°',
    trimHeight: '14.2 m',
    powerCircuit: 'Ckt B2 · 16A',
    dmxAddress: '—',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opClaire.id,
    boothNotes: 'Tight pinspot focus for soloists.',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L202', 'LEE', 'Half C.T. Blue', '#DBEEFF'),
      makeFrame('F2', 'L204', 'LEE', 'Full C.T. Orange', '#FFB878'),
      makeFrame('F3', 'R54', 'Rosco', 'Special Lavender', '#D4C2FF'),
      makeFrame('F4', 'L161', 'LEE', 'Slate Blue', '#7CC2FF')
    ]
  };

  const ogCharacters = [
    {
      id: generateId(),
      name: 'Host',
      category: 'Principal',
      visualId: 'Navy tuxedo, silver lapel',
      casts: { 'Cast A': 'Arthur Pendelton', 'Cast B': 'Diego Silva' }
    },
    {
      id: generateId(),
      name: 'LS1',
      category: 'Principal',
      visualId: 'Emerald gown, gold trim',
      casts: { 'Cast A': 'Elena Vance', 'Cast B': 'Sofía Morales' }
    },
    {
      id: generateId(),
      name: 'LS2',
      category: 'Principal',
      visualId: 'Crimson velvet tailcoat',
      casts: { 'Cast A': 'Julian Mercer', 'Cast B': 'Tomás Herrera' }
    },
    {
      id: generateId(),
      name: 'Solo Dancer',
      category: 'Ensemble',
      visualId: 'Pearl silk leotard',
      casts: { 'Cast A': 'Mina Sato', 'Cast B': 'Camille Laurent' }
    },
    {
      id: generateId(),
      name: 'New Dancer',
      category: 'Ensemble',
      visualId: 'Sapphire sash ensemble',
      casts: { 'Cast A': '', 'Cast B': '' }
    },
    {
      id: generateId(),
      name: 'Aerialist',
      category: 'Specialty',
      visualId: 'Silver silk harness',
      casts: { 'Cast A': 'Clara Novak', 'Cast B': 'Lucas Paz' }
    }
  ];

  const ogSec1 = { id: generateId(), title: '01 - Overture', collapsed: false };
  const ogSec2 = { id: generateId(), title: '02 - Act I: Central Duet', collapsed: false };
  const ogSec3 = { id: generateId(), title: '03 - Act II: Deck Gala & Aerial', collapsed: false };
  const ogSec4 = { id: generateId(), title: '04 - Grand Finale & Bows', collapsed: false };

  const ogCues = [
    {
      id: generateId(),
      sectionId: ogSec1.id,
      num: '1',
      flag: 'none',
      timeMode: 'tc',
      timecode: '00:45',
      isVisual: false,
      trigger: 'House to half · Host enters DSC',
      lxQ: '10',
      notes: 'Overture brass hit',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_in',
          target: 'Host',
          pos: 'DSC',
          intensity: '75%',
          size: 'Waist',
          color: 'L201',
          modifiers: 'FROST',
          time: '2s',
          spotNotes: 'Pick up at podium edge'
        },
        [ogSpot2.id]: {
          cmd: 'standby',
          target: 'LS1',
          pos: 'CS',
          intensity: '',
          size: 'Full Body',
          color: 'L205',
          time: '',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec1.id,
      num: '2',
      flag: 'none',
      timeMode: 'tc',
      timecode: '01:12',
      isVisual: false,
      trigger: 'Host crosses to podium mic',
      lxQ: '12',
      notes: '',
      spots: {
        [ogSpot1.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'POD',
          intensity: 'FULL',
          size: 'Half Body',
          color: '',
          time: '1.5s',
          spotNotes: 'Tighten to lectern'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec1.id,
      num: '3',
      flag: 'none',
      timeMode: 'tc',
      timecode: '01:30',
      isVisual: false,
      trigger: 'Blackout transition to Deck Lift',
      lxQ: '14',
      notes: '',
      spots: {
        [ogSpot1.id]: {
          cmd: 'snap_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'fade_in',
          target: 'LS1',
          pos: 'CS',
          intensity: 'FULL',
          size: 'Full Body',
          color: 'L205',
          modifiers: 'CTO',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec1.id,
      num: '4',
      flag: 'none',
      timeMode: 'tc',
      timecode: '01:55',
      isVisual: false,
      trigger: 'Overture chorus swell',
      lxQ: '16',
      notes: 'Hold LS1 center through modulation',
      spots: {
        [ogSpot2.id]: {
          cmd: 'adjust',
          target: '',
          pos: '',
          intensity: '75%',
          size: '',
          color: '',
          time: '3s',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'standby',
          target: 'Solo Dancer',
          pos: 'DSL',
          intensity: '',
          size: 'Head & Shoulders',
          color: 'L202',
          time: '',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '5',
      flag: 'attention',
      timeMode: 'rel',
      timecode: '02:15',
      isVisual: true,
      trigger: 'LS1 appears on center riser',
      lxQ: '18',
      notes: 'Take visual on riser step',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_in',
          target: 'LS1',
          pos: 'CS',
          intensity: 'FULL',
          size: 'Full Body',
          color: 'L205',
          modifiers: 'FROST',
          time: '3s',
          spotNotes: 'Soft edge on riser'
        },
        [ogSpot2.id]: {
          cmd: 'standby',
          target: 'LS2',
          pos: 'USR',
          intensity: '',
          size: 'Waist',
          color: 'R302',
          time: '',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'iris_in',
          target: 'Solo Dancer',
          pos: 'DSL',
          intensity: '75%',
          size: 'Head & Shoulders',
          color: 'L202',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '6',
      flag: 'none',
      timeMode: 'tc',
      timecode: '03:05',
      isVisual: true,
      trigger: 'LS2 & choir enter duet',
      lxQ: '22',
      notes: 'Dual spot balance on bridge',
      spots: {
        // FS 1 intentionally blank -> auto-tracks LS1 from Q5!
        [ogSpot2.id]: {
          cmd: 'snap_in',
          target: 'LS2',
          pos: 'USR',
          intensity: 'FULL',
          size: 'Waist',
          color: 'R302',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'slide',
          target: 'Solo Dancer',
          pos: 'CS',
          intensity: '75%',
          size: 'Waist',
          color: 'L202',
          time: '1s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'fade_in',
          target: 'Solo Dancer',
          pos: 'CS',
          intensity: '75%',
          size: 'Head',
          color: 'R54',
          time: '2s',
          spotNotes: 'Backlight highlight'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '7',
      flag: 'critical',
      timeMode: 'tc',
      timecode: '04:10',
      isVisual: false,
      trigger: 'Key change · String swell',
      lxQ: '28',
      notes: 'CRITICAL: FS1 dips to 50% on key shift',
      spots: {
        [ogSpot1.id]: {
          cmd: 'adjust',
          target: '',
          pos: '',
          intensity: '50%',
          size: 'Bust',
          color: 'L201',
          time: '2s',
          spotNotes: 'Cool down to L201'
        },
        [ogSpot2.id]: {
          cmd: 'slide',
          target: 'LS1',
          pos: 'CS',
          intensity: 'FULL',
          size: 'Full Body',
          color: 'L205',
          time: '1.5s',
          spotNotes: 'Cross-take LS1'
        },
        [ogSpot3.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'iris_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '8',
      flag: 'none',
      timeMode: 'tc',
      timecode: '04:48',
      isVisual: false,
      trigger: 'Duet button · Piano resolve',
      lxQ: '32',
      notes: 'Hold 1 beat after piano decays',
      spots: {
        [ogSpot1.id]: {
          cmd: 'iris_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '9',
      flag: 'none',
      timeMode: 'rel',
      timecode: '05:10',
      isVisual: false,
      trigger: 'Host banter · Stage left apron',
      lxQ: '34',
      notes: '',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_in',
          target: 'Host',
          pos: 'DSL',
          intensity: 'FULL',
          size: 'Half Body',
          color: 'Open',
          time: '1.5s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'standby',
          target: 'Aerialist',
          pos: 'USC',
          intensity: '',
          size: 'Pinspot',
          color: 'L202',
          time: '',
          spotNotes: 'Track hoist bar'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec2.id,
      num: '10',
      flag: 'none',
      timeMode: 'tc',
      timecode: '05:45',
      isVisual: false,
      trigger: 'Host exits · Blackout into Act II',
      lxQ: '36',
      notes: '',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '1.5s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec3.id,
      num: '11',
      flag: 'attention',
      timeMode: 'tc',
      timecode: '06:20',
      isVisual: true,
      trigger: 'Aerialist descends from fly grid',
      lxQ: '40',
      notes: 'Watch winch travel speed',
      spots: {
        [ogSpot4.id]: {
          cmd: 'iris_in',
          target: 'Aerialist',
          pos: 'USC',
          intensity: 'FULL',
          size: 'Pinspot',
          color: 'L202',
          time: '2s',
          spotNotes: 'Keep tight iris on silks'
        },
        [ogSpot3.id]: {
          cmd: 'fade_in',
          target: 'Aerialist',
          pos: 'USC',
          intensity: '75%',
          size: 'Half Body',
          color: 'L161',
          time: '3s',
          spotNotes: 'Cross fill from Balcony L'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec3.id,
      num: '12',
      flag: 'none',
      timeMode: 'tc',
      timecode: '07:05',
      isVisual: false,
      trigger: 'Aerialist spin · Percussion break',
      lxQ: '44',
      notes: '',
      spots: {
        [ogSpot4.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'CS',
          intensity: '',
          size: 'Full Body',
          color: 'R54',
          time: '1s',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'CS',
          intensity: 'FULL',
          size: '',
          color: '',
          time: '1s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec3.id,
      num: '13',
      flag: 'none',
      timeMode: 'tc',
      timecode: '07:42',
      isVisual: true,
      trigger: 'Ensemble enters SL & SR wings',
      lxQ: '48',
      notes: 'Keep FS 3 & 4 locked on Aerialist',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_in',
          target: 'Solo Dancer',
          pos: 'SL',
          intensity: '75%',
          size: 'Full Body',
          color: 'L201',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'fade_in',
          target: 'New Dancer',
          pos: 'SR',
          intensity: '75%',
          size: 'Full Body',
          color: 'R302',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec3.id,
      num: '14',
      flag: 'critical',
      timeMode: 'tc',
      timecode: '08:18',
      isVisual: true,
      trigger: 'Aerial drop catch · Cymbal crash',
      lxQ: '52',
      notes: 'SNAP OUT FS 1 & 2 on cymbal hit',
      spots: {
        [ogSpot1.id]: {
          cmd: 'snap_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'snap_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'adjust',
          target: '',
          pos: '',
          intensity: '',
          size: 'Head',
          color: 'Open',
          time: '0.5s',
          spotNotes: 'Flash white on catch'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec3.id,
      num: '15',
      flag: 'none',
      timeMode: 'tc',
      timecode: '08:50',
      isVisual: false,
      trigger: 'Aerialist lands & exits USC',
      lxQ: '55',
      notes: '',
      spots: {
        [ogSpot3.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec4.id,
      num: '16',
      flag: 'attention',
      timeMode: 'tc',
      timecode: '09:30',
      isVisual: false,
      trigger: 'Finale fanfare · Principals enter DSC',
      lxQ: '60',
      notes: 'All 4 spots in together on downbeat',
      spots: {
        [ogSpot1.id]: {
          cmd: 'snap_in',
          target: 'LS1',
          pos: 'DSC',
          intensity: 'FULL',
          size: 'Half Body',
          color: 'L205',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'snap_in',
          target: 'LS2',
          pos: 'DSC',
          intensity: 'FULL',
          size: 'Half Body',
          color: 'L205',
          modifiers: 'CTO',
          time: '0s',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'fade_in',
          target: 'Host',
          pos: 'DSL',
          intensity: 'FULL',
          size: 'Half Body',
          color: 'Open',
          time: '1s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'fade_in',
          target: 'Solo Dancer',
          pos: 'DSR',
          intensity: 'FULL',
          size: 'Half Body',
          color: 'L204',
          time: '1s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec4.id,
      num: '17',
      flag: 'none',
      timeMode: 'tc',
      timecode: '10:15',
      isVisual: false,
      trigger: 'Company line forms across apron',
      lxQ: '64',
      notes: 'Widen to Full Body for company chorus',
      spots: {
        [ogSpot1.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'APR',
          intensity: '',
          size: 'Full Body',
          color: 'Open',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'APR',
          intensity: '',
          size: 'Full Body',
          color: 'Open',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot3.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'APR',
          intensity: '',
          size: 'Full Body',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'adjust',
          target: '',
          pos: 'APR',
          intensity: '',
          size: 'Full Body',
          color: 'Open',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec4.id,
      num: '18',
      flag: 'none',
      timeMode: 'rel',
      timecode: '10:55',
      isVisual: true,
      trigger: 'Final chord · Confetti cannons',
      lxQ: '68',
      notes: 'Hold FULL through applause',
      spots: {
        // All 4 spots track through confetti!
        [ogSpot3.id]: {
          cmd: 'slide',
          target: 'New Dancer',
          pos: 'DSC',
          intensity: 'FULL',
          size: 'Full Body',
          color: 'L204',
          time: '1s',
          spotNotes: 'Pick up feature bow'
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec4.id,
      num: '19',
      flag: 'none',
      timeMode: 'rel',
      timecode: '11:30',
      isVisual: true,
      trigger: 'Curtain call · Final company bow',
      lxQ: '72',
      notes: '',
      spots: {
        [ogSpot1.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '3s',
          spotNotes: ''
        },
        [ogSpot2.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '3s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: ogSec4.id,
      num: '20',
      flag: 'none',
      timeMode: 'rel',
      timecode: '11:55',
      isVisual: false,
      trigger: 'House lights up · Walkout music',
      lxQ: '75',
      notes: 'End of show · Strike booms after house clears',
      spots: {
        [ogSpot3.id]: {
          cmd: 'iris_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [ogSpot4.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        }
      }
    }
  ];

  const oceanicBase = {
    id: generateId(),
    folder: 'Season 2026/Cruises',
    tags: ['Gala', 'Cruise'],
    pinned: true,
    title: 'Oceanic Gala',
    venue: 'Royal Court Theatre',
    logoText: 'OG',
    logoColor: '#0A84FF',
    logoImage: OCEANIC_APP_ICON,
    productionLogo: OCEANIC_PRODUCTION_LOGO,
    creativeTeam: [
      {
        id: generateId(),
        role: 'Lighting Designer',
        name: 'Alex Mercer',
        phone: '+44 7700 900010',
        whatsapp: '+44 7700 900010',
        email: 'alex.mercer@design.example',
        venueExt: 'Ext. 201',
        intercomChannel: 'A · Spots',
        radioChannel: '4 · LX'
      },
      {
        id: generateId(),
        role: 'Associate LD',
        name: 'Sofia Lindqvist',
        phone: '+44 7700 900044',
        whatsapp: '+44 7700 900044',
        email: 'sofia.l@design.example',
        venueExt: 'Ext. 202',
        intercomChannel: 'A · Spots',
        radioChannel: '4 · LX'
      },
      {
        id: generateId(),
        role: 'Spot Caller',
        name: 'Marcus Sterling',
        phone: '+44 7700 900078',
        whatsapp: '+44 7700 900078',
        email: 'marcus.caller@stage.example',
        venueExt: 'Ext. 301',
        intercomChannel: 'A · Spots',
        radioChannel: '4 · LX'
      },
      {
        id: generateId(),
        role: 'Stage Manager',
        name: 'Nora Gallagher',
        phone: '+44 7700 900095',
        whatsapp: '+44 7700 900095',
        email: 'nora.sm@stage.example',
        venueExt: 'Ext. 101',
        intercomChannel: 'B · SM',
        radioChannel: '1 · Prod'
      }
    ],
    commsConfig: createDefaultCommsConfig(generateId, { populated: true }),
    intercomInfo: 'A: Followspots · B: Stage Management / Calling · C: LX Dimmer Room',
    houseNotes:
      'FOH bridge access via Deck 7 Starboard Catwalk. Headset & boomerang check 30 min prior to house open.',
    spotDensity: 'compact',
    activeCast: 'Cast A',
    castGroups: ['Cast A', 'Cast B'],
    casts: [
      {
        id: generateId(),
        name: 'Cast A',
        category: 'Principal',
        period: 'Contract 2026 · Opening',
        startDate: '2026-05-01',
        endDate: '2026-11-01',
        sealedInVersion: '',
        notes: 'Primary evening company lineup.',
        status: 'available',
        locked: false,
        parentCastName: ''
      },
      {
        id: generateId(),
        name: 'Cast B',
        category: 'Alternate',
        period: 'Contract 2026 · Alternate',
        startDate: '2026-11-02',
        endDate: '',
        sealedInVersion: '',
        notes: 'Matinee & alternate cover lineup.',
        status: 'available',
        locked: false,
        parentCastName: ''
      }
    ],
    performers: [
      { id: generateId(), name: 'Arthur Pendelton', role: 'Principal', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Silver hair, navy tuxedo' },
      { id: generateId(), name: 'Diego Silva', role: 'Principal', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Dark beard, navy tuxedo' },
      { id: generateId(), name: 'Elena Vance', role: 'Vocalist', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Tall, auburn hair' },
      { id: generateId(), name: 'Sofía Morales', role: 'Vocalist', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Dark updo' },
      { id: generateId(), name: 'Julian Mercer', role: 'Vocalist', avatarImage: '', contractTag: 'Contract 2026', visualNotes: '' },
      { id: generateId(), name: 'Tomás Herrera', role: 'Vocalist', avatarImage: '', contractTag: 'Contract 2026', visualNotes: '' },
      { id: generateId(), name: 'Nadia Kim', role: 'Dancer', avatarImage: '', contractTag: 'Contract 2026', visualNotes: '' },
      { id: generateId(), name: 'Mina Sato', role: 'Dancer', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Pearl silk leotard' },
      { id: generateId(), name: 'Lucas Meyer', role: 'Swing', avatarImage: '', contractTag: 'Swing Cover', visualNotes: 'Covers Solo Dancer & Host' },
      { id: generateId(), name: 'Clara Novak', role: 'Specialty', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Silver silk harness' },
      { id: generateId(), name: 'Lucas Paz', role: 'Specialty', avatarImage: '', contractTag: 'Contract 2026', visualNotes: 'Aerialist alternate' }
    ],
    targetDisplayMode: 'character',
    defaultTimeMode: 'tc',
    intensityFormat: 'off_full',
    beamNumericShortcuts: true,
    frameNumericShortcuts: true,
    customGels: [],
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    stagePositions: DEFAULT_STAGE_POSITIONS.map((p) => ({ ...p })),
    globalWidth: 192,
    globalCols: DEFAULT_GLOBAL_COLS.map((c) => ({ ...c })),
    spotCols: DEFAULT_SPOT_COLS.map((c) => ({ ...c })),
    spots: [ogSpot1, ogSpot2, ogSpot3, ogSpot4],
    characters: ogCharacters,
    sections: [ogSec1, ogSec2, ogSec3, ogSec4],
    cues: ogCues,
    versions: [],
    currentVersion: 'v1.1',
    currentVersionId: null,
    updatedAt: now
  };

  const ogSnap = extractContent(oceanicBase);
  const ogV1_0 = {
    id: generateId(),
    major: 1,
    minor: 0,
    label: 'v1.0',
    tag: 'Tech Rehearsal',
    date: yesterday,
    notes: 'Initial plotting of Overture and Act I Duet.',
    isSealed: true,
    exportedAt: yesterday,
    snapshot: ogSnap
  };
  const ogV1_1 = {
    id: generateId(),
    major: 1,
    minor: 1,
    label: 'v1.1',
    tag: 'Dress Rehearsal',
    date: now,
    notes: 'Added FS3/FS4 duet balance and Q5 L201 cooling trim.',
    isSealed: false,
    exportedAt: null,
    snapshot: ogSnap
  };
  oceanicBase.versions = [ogV1_1, ogV1_0];
  oceanicBase.currentVersionId = ogV1_1.id;

  // --- Project 2: Hamlet 2026 (Repertory) ---
  const hmSpot1 = {
    id: generateId(),
    name: 'FS 1',
    location: 'Gallery Center',
    accent: SPOT_ACCENT_PALETTE[0],
    fixtureModel: 'Robert Juliat Lancelot 4000W',
    lensSetup: '2°–5°',
    throwDistance: '42 m',
    beamAngle: '24°',
    trimHeight: '16.5 m',
    powerCircuit: 'Dim 01 · 32A',
    dmxAddress: 'U2.101',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opCharly.id,
    boothNotes: 'Hard crisp shutter edge for ghost scenes.',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L201', 'LEE', 'Full C.T. Blue', '#C2E0FF'),
      makeFrame('F2', 'L161', 'LEE', 'Slate Blue', '#7CC2FF'),
      makeFrame('F3', 'R119', 'Rosco', 'Light Hamburg Frost', '#F8FAFC')
    ]
  };
  const hmSpot2 = {
    id: generateId(),
    name: 'FS 2',
    location: 'Upper Circle L',
    accent: SPOT_ACCENT_PALETTE[2],
    fixtureModel: 'Robert Juliat Aramis 2500W',
    lensSetup: '4.5°–8°',
    throwDistance: '31 m',
    beamAngle: '26°',
    trimHeight: '12.8 m',
    powerCircuit: 'Ckt C1 · 16A',
    dmxAddress: '—',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opMati.id,
    boothNotes: '',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L202', 'LEE', 'Half C.T. Blue', '#DBEEFF'),
      makeFrame('F2', 'R302', 'Rosco', 'Pale Bastard Amber', '#FCE8D5')
    ]
  };
  const hmSpot3 = {
    id: generateId(),
    name: 'FS 3',
    location: 'Upper Circle R',
    accent: SPOT_ACCENT_PALETTE[3],
    fixtureModel: 'Robert Juliat Aramis 2500W',
    lensSetup: '4.5°–8°',
    throwDistance: '31 m',
    beamAngle: '26°',
    trimHeight: '12.8 m',
    powerCircuit: 'Ckt C2 · 16A',
    dmxAddress: '—',
    intercomChannel: 'A · Spots',
    radioChannel: '4 · LX',
    operatorId: opClaire.id,
    boothNotes: '',
    modifiers: DEFAULT_SPOT_MODIFIERS.map((m) => ({ ...m })),
    modifiersPlacement: 'color',
    defaultModifiers: '',
    defaultIntensity: '100',
    defaultSize: 'Half Body',
    defaultColor: 'Open',
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    frames: [
      makeFrame('Open', 'Open', 'Open', 'Open White', '#FFFFFF'),
      makeFrame('F1', 'L205', 'LEE', 'Half C.T. Orange', '#FFD6B0'),
      makeFrame('F2', 'L119', 'LEE', 'Dark Blue', '#0055FF')
    ]
  };

  const hmCharacters = [
    {
      id: generateId(),
      name: 'Hamlet',
      category: 'Principal',
      visualId: 'Black wool coat',
      casts: { 'Evening Cast': 'Marcus Thorne', 'Matinee Cast': 'Leo Bennett' }
    },
    {
      id: generateId(),
      name: 'Ophelia',
      category: 'Principal',
      visualId: 'Ivory linen dress',
      casts: { 'Evening Cast': 'Clara Lin', 'Matinee Cast': 'Nora Reid' }
    },
    {
      id: generateId(),
      name: 'Ghost',
      category: 'Principal',
      visualId: 'Silver armor cloak',
      casts: { 'Evening Cast': 'Victor Vance', 'Matinee Cast': 'Victor Vance' }
    },
    {
      id: generateId(),
      name: 'Horatio',
      category: 'Principal',
      visualId: 'Charcoal greatcoat',
      casts: { 'Evening Cast': 'Samir Patel', 'Matinee Cast': 'Owen Gallagher' }
    }
  ];

  const hmSec1 = { id: generateId(), title: 'Act I - Battlements', collapsed: false };
  const hmSec2 = { id: generateId(), title: 'Act III - To Be or Not To Be', collapsed: false };

  const hmCues = [
    {
      id: generateId(),
      sectionId: hmSec1.id,
      num: '1',
      flag: 'none',
      timeMode: 'rel',
      timecode: '00:20',
      isVisual: true,
      trigger: 'Midnight bell · Ghost enters ramparts',
      lxQ: '101',
      notes: 'Keep edge frosty',
      spots: {
        [hmSpot1.id]: {
          cmd: 'fade_in',
          target: 'Ghost',
          pos: 'USC',
          intensity: '60%',
          size: 'Full Body',
          color: 'L201',
          time: '3s',
          spotNotes: ''
        },
        [hmSpot2.id]: {
          cmd: 'standby',
          target: 'Hamlet',
          pos: 'DSL',
          intensity: '',
          size: 'Waist',
          color: 'L202',
          time: '',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: hmSec1.id,
      num: '2',
      flag: 'none',
      timeMode: 'rel',
      timecode: '01:05',
      isVisual: false,
      trigger: '"Angels and ministers of grace..."',
      lxQ: '104',
      notes: '',
      spots: {
        [hmSpot1.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [hmSpot2.id]: {
          cmd: 'fade_in',
          target: 'Hamlet',
          pos: 'DSL',
          intensity: '80%',
          size: 'Three-Quarter',
          color: 'L202',
          time: '2s',
          spotNotes: ''
        },
        [hmSpot3.id]: {
          cmd: 'fade_in',
          target: 'Horatio',
          pos: 'DSR',
          intensity: '65%',
          size: 'Waist',
          color: 'L205',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: hmSec2.id,
      num: '3',
      flag: 'attention',
      timeMode: 'rel',
      timecode: '03:40',
      isVisual: false,
      trigger: 'Soliloquy downstage center',
      lxQ: '305',
      notes: 'Tighten iris slowly during speech',
      spots: {
        [hmSpot1.id]: {
          cmd: 'iris_in',
          target: 'Hamlet',
          pos: 'DSC',
          intensity: 'FULL',
          size: 'Head & Shoulders',
          color: 'Open',
          time: '3s',
          spotNotes: ''
        },
        [hmSpot2.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        },
        [hmSpot3.id]: {
          cmd: 'fade_out',
          target: '',
          pos: '',
          intensity: 'OFF',
          size: '',
          color: '',
          time: '2s',
          spotNotes: ''
        }
      }
    },
    {
      id: generateId(),
      sectionId: hmSec2.id,
      num: '4',
      flag: 'none',
      timeMode: 'rel',
      timecode: '06:10',
      isVisual: true,
      trigger: 'Ophelia enters reading prayer book',
      lxQ: '310',
      notes: '',
      spots: {
        [hmSpot1.id]: {
          cmd: 'adjust',
          target: '',
          pos: '',
          intensity: '75%',
          size: 'Waist',
          color: 'L201',
          time: '2s',
          spotNotes: ''
        },
        [hmSpot3.id]: {
          cmd: 'fade_in',
          target: 'Ophelia',
          pos: 'CS',
          intensity: '85%',
          size: 'Full Body',
          color: 'L205',
          time: '2.5s',
          spotNotes: ''
        }
      }
    }
  ];

  const hamletBase = {
    id: generateId(),
    folder: 'Repertory',
    tags: ['Theatre', 'Drama'],
    pinned: false,
    title: 'Hamlet 2026',
    venue: 'Barbican Stage',
    logoText: 'HM',
    logoColor: '#B91C1C',
    logoImage: HAMLET_APP_ICON,
    productionLogo: HAMLET_PRODUCTION_LOGO,
    creativeTeam: [
      {
        id: generateId(),
        role: 'Lighting Designer',
        name: 'Alex Mercer',
        phone: '+44 7700 900010',
        email: 'alex.mercer@design.example'
      },
      {
        id: generateId(),
        role: 'Chief LX',
        name: 'David Thorne',
        phone: '+44 7700 900412',
        email: 'd.thorne@barbican.example'
      }
    ],
    commsConfig: createDefaultCommsConfig(generateId, { populated: true }),
    intercomInfo: 'A: Spots & Calling · B: Flys / Automation',
    houseNotes: 'Gallery Center requires ladder access from Fly Floor East.',
    spotDensity: 'compact',
    activeCast: 'Evening Cast',
    castGroups: ['Evening Cast', 'Matinee Cast'],
    casts: [
      {
        id: generateId(),
        name: 'Evening Cast',
        category: 'Principal',
        period: 'Spring–Autumn 2026',
        startDate: '2026-03-15',
        endDate: '2026-09-30',
        sealedInVersion: 'v1.0',
        notes: 'Primary evening repertory company.',
        status: 'available',
        locked: true,
        parentCastName: ''
      },
      {
        id: generateId(),
        name: 'Matinee Cast',
        category: 'Alternate',
        period: 'Spring–Autumn 2026',
        startDate: '2026-03-15',
        endDate: '2026-09-30',
        sealedInVersion: '',
        notes: 'Wednesday & Saturday matinee company.',
        status: 'available',
        locked: false,
        parentCastName: ''
      }
    ],
    performers: [
      { id: generateId(), name: 'Marcus Thorne', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Black wool coat' },
      { id: generateId(), name: 'Leo Bennett', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Matinee Hamlet' },
      { id: generateId(), name: 'Clara Lin', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Ivory linen dress' },
      { id: generateId(), name: 'Nora Reid', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Matinee Ophelia' },
      { id: generateId(), name: 'Victor Vance', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Silver armor cloak' },
      { id: generateId(), name: 'Samir Patel', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Charcoal greatcoat' },
      { id: generateId(), name: 'Owen Gallagher', role: 'Principal', avatarImage: '', contractTag: 'Repertory 2026', visualNotes: 'Matinee Horatio' }
    ],
    targetDisplayMode: 'character',
    defaultTimeMode: 'rel',
    intensityFormat: 'off_full',
    beamNumericShortcuts: true,
    frameNumericShortcuts: true,
    customGels: [],
    beamSizes: DEFAULT_BEAM_SIZES.map((b) => ({ ...b })),
    stagePositions: DEFAULT_STAGE_POSITIONS.map((p) => ({ ...p })),
    globalWidth: 192,
    globalCols: DEFAULT_GLOBAL_COLS.map((c) => ({ ...c })),
    spotCols: DEFAULT_SPOT_COLS.map((c) => ({ ...c })),
    spots: [hmSpot1, hmSpot2, hmSpot3],
    characters: hmCharacters,
    sections: [hmSec1, hmSec2],
    cues: hmCues,
    versions: [],
    currentVersion: 'v1.0',
    currentVersionId: null,
    updatedAt: yesterday
  };

  const hmSnap = extractContent(hamletBase);
  const hmV1_0 = {
    id: generateId(),
    major: 1,
    minor: 0,
    label: 'v1.0',
    tag: 'Opening Night',
    date: yesterday,
    notes: 'Locked repertory plot for London run.',
    isSealed: true,
    exportedAt: yesterday,
    snapshot: hmSnap
  };
  hamletBase.versions = [hmV1_0];
  hamletBase.currentVersionId = hmV1_0.id;

  return {
    schemaVersion: 1,
    appPreferences: {
      lang: 'en',
      designerName: 'Alex Mercer (LD)',
      defaultVenue: 'Royal Court Theatre',
      sidebarCollapsed: true,
      showTooltips: true
    },
    folders: ['Season 2026', 'Season 2026/Cruises', 'Repertory'],
    operators,
    projects: [oceanicBase, hamletBase],
    activeProjectId: oceanicBase.id
  };
}
