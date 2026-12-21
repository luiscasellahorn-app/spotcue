// Structured show-level communications model & creative team normalization

export const COMMS_MODES = Object.freeze(['intercom', 'radio', 'both']);

export const DEFAULT_COMMS_STATION_ROLES = Object.freeze([
  'Spot Caller',
  'LX Booth / Desk',
  'Stage Manager',
  'LD / ALD',
  'Deck / Stage Crew'
]);

const DEMO_POPULATED_STATIONS = [
  {
    role: 'Spot Caller',
    intercom: 'Ch A (Spots) · Ch B (SM)',
    radio: 'Ch 4 (LX)',
    notes: 'Primary calling headset'
  },
  {
    role: 'LX Booth / Desk',
    intercom: 'Ch A (Spots) · Ch C (Dim)',
    radio: 'Ch 4 (LX)',
    notes: 'Console & dimmer room'
  },
  {
    role: 'Stage Manager',
    intercom: 'Ch B (SM)',
    radio: 'Ch 1 (Prod)',
    notes: 'Prompt desk'
  },
  {
    role: 'LD / ALD',
    intercom: 'Ch A (Spots)',
    radio: 'Ch 4 (LX)',
    notes: 'Tech table / FOH'
  },
  {
    role: 'Deck / Stage Crew',
    intercom: 'Ch B (SM)',
    radio: 'Ch 2 (Deck)',
    notes: 'SL / SR wings'
  }
];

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

export function createDefaultCommsConfig(generateIdFn = fallbackId, { populated = false } = {}) {
  const stations = populated
    ? DEMO_POPULATED_STATIONS
    : DEFAULT_COMMS_STATION_ROLES.map((role) => ({
        role,
        intercom: '',
        radio: '',
        notes: ''
      }));

  return {
    mode: 'both',
    channels: stations.map((s) => ({
      id: generateIdFn(),
      role: s.role,
      intercom: s.intercom,
      radio: s.radio,
      notes: s.notes
    }))
  };
}

export function normalizeCommsConfig(raw, generateIdFn = fallbackId) {
  if (!raw || typeof raw !== 'object') {
    return createDefaultCommsConfig(generateIdFn, { populated: false });
  }
  const mode = COMMS_MODES.includes(raw.mode) ? raw.mode : 'both';
  const channels = Array.isArray(raw.channels)
    ? raw.channels.map((ch) => ({
        id: String(ch?.id || generateIdFn()),
        role: String(ch?.role || '').trim(),
        intercom: String(ch?.intercom || '').trim(),
        radio: String(ch?.radio || '').trim(),
        notes: String(ch?.notes || '').trim()
      }))
    : createDefaultCommsConfig(generateIdFn, { populated: false }).channels;

  return { mode, channels };
}

export function normalizeCreativeTeamMember(member, generateIdFn = fallbackId) {
  return {
    id: String(member?.id || generateIdFn()),
    role: String(member?.role || '').trim(),
    name: String(member?.name || '').trim(),
    phone: String(member?.phone || '').trim(),
    whatsapp: String(member?.whatsapp || '').trim(),
    email: String(member?.email || '').trim(),
    venueExt: String(member?.venueExt || '').trim(),
    intercomChannel: String(member?.intercomChannel || '').trim(),
    radioChannel: String(member?.radioChannel || '').trim()
  };
}
