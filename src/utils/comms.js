// Structured show-level communications model & creative team normalization

export const COMMS_MODES = Object.freeze(['intercom', 'radio', 'both']);

export const DEFAULT_INTERCOM_CHANNELS = Object.freeze([
  { code: 'Ch A', label: 'Spots' },
  { code: 'Ch B', label: 'SM' },
  { code: 'Ch C', label: 'Dimmers' },
  { code: 'Ch D', label: 'Audio / Video' }
]);

export const DEFAULT_RADIO_CHANNELS = Object.freeze([
  { code: 'Ch 1', label: 'Prod' },
  { code: 'Ch 2', label: 'Deck' },
  { code: 'Ch 3', label: 'Audio' },
  { code: 'Ch 4', label: 'LX' }
]);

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
    intercom: 'Ch A (Spots)',
    radio: 'Ch 4 (LX)',
    notes: 'Primary calling headset'
  },
  {
    role: 'LX Booth / Desk',
    intercom: 'Ch C (Dimmers)',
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

export function formatCommsChannel(entry) {
  if (!entry) return '';
  if (typeof entry === 'string') return entry.trim();
  const code = String(entry.code || '').trim();
  const label = String(entry.label || '').trim();
  if (!code) return label;
  return label ? `${code} (${label})` : code;
}

export function parseCommsChannelInput(rawText) {
  const clean = String(rawText || '').trim();
  if (!clean) return { code: '', label: '' };
  const parenMatch = clean.match(/^(.+?)\s*\((.+)\)$/);
  if (parenMatch) {
    return { code: parenMatch[1].trim(), label: parenMatch[2].trim() };
  }
  const sepMatch = clean.match(/^(.+?)\s*[·:\-]\s*(.+)$/);
  if (sepMatch) {
    return { code: sepMatch[1].trim(), label: sepMatch[2].trim() };
  }
  return { code: clean, label: '' };
}

function normalizeChannelDirectory(rawList, defaults, generateIdFn = fallbackId) {
  const source =
    Array.isArray(rawList) && rawList.length > 0 ? rawList : defaults;
  return source
    .map((item) => {
      if (typeof item === 'string') {
        const parsed = parseCommsChannelInput(item);
        return { id: generateIdFn(), code: parsed.code, label: parsed.label };
      }
      return {
        id: String(item?.id || generateIdFn()),
        code: String(item?.code || '').trim(),
        label: String(item?.label || '').trim()
      };
    })
    .filter((item) => item.code || item.label);
}

export function createDefaultCommsConfig(
  generateIdFn = fallbackId,
  { populated = false } = {}
) {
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
    intercomChannels: DEFAULT_INTERCOM_CHANNELS.map((c) => ({
      id: generateIdFn(),
      code: c.code,
      label: c.label
    })),
    radioChannels: DEFAULT_RADIO_CHANNELS.map((c) => ({
      id: generateIdFn(),
      code: c.code,
      label: c.label
    })),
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
  const intercomChannels = normalizeChannelDirectory(
    raw.intercomChannels,
    DEFAULT_INTERCOM_CHANNELS,
    generateIdFn
  );
  const radioChannels = normalizeChannelDirectory(
    raw.radioChannels,
    DEFAULT_RADIO_CHANNELS,
    generateIdFn
  );
  const channels = Array.isArray(raw.channels)
    ? raw.channels.map((ch) => ({
        id: String(ch?.id || generateIdFn()),
        role: String(ch?.role || '').trim(),
        intercom: String(ch?.intercom || '').trim(),
        radio: String(ch?.radio || '').trim(),
        notes: String(ch?.notes || '').trim()
      }))
    : createDefaultCommsConfig(generateIdFn, { populated: false }).channels;

  return { mode, intercomChannels, radioChannels, channels };
}

export function getCommsChannelList(commsConfig, type = 'intercom') {
  const normalized = normalizeCommsConfig(commsConfig);
  const list =
    type === 'radio' ? normalized.radioChannels : normalized.intercomChannels;
  return list.map((item) => ({
    ...item,
    formatted: formatCommsChannel(item)
  }));
}

export function appendCommsChannel(
  commsConfig,
  type = 'intercom',
  rawInput = '',
  generateIdFn = fallbackId
) {
  const normalized = normalizeCommsConfig(commsConfig, generateIdFn);
  const parsed = parseCommsChannelInput(rawInput);
  const formattedValue = formatCommsChannel(parsed);
  if (!formattedValue) {
    return { nextCommsConfig: normalized, formattedValue: '' };
  }

  const key = type === 'radio' ? 'radioChannels' : 'intercomChannels';
  const existing = normalized[key].find(
    (item) => formatCommsChannel(item).toLowerCase() === formattedValue.toLowerCase()
  );
  if (existing) {
    return {
      nextCommsConfig: normalized,
      formattedValue: formatCommsChannel(existing)
    };
  }

  const nextList = [
    ...normalized[key],
    {
      id: generateIdFn(),
      code: parsed.code,
      label: parsed.label
    }
  ];

  return {
    nextCommsConfig: {
      ...normalized,
      [key]: nextList
    },
    formattedValue
  };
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
