// Structured show-level communications model & creative team normalization

export const COMMS_MODES = Object.freeze(['intercom', 'radio', 'both']);

export const DEFAULT_INTERCOM_CHANNELS = Object.freeze([
  { code: 'A', label: 'Spots', units: '6' },
  { code: 'B', label: 'SM', units: '3' },
  { code: 'C', label: 'Dimmers', units: '2' },
  { code: 'D', label: 'Audio / Video', units: '2' }
]);

export const DEFAULT_RADIO_CHANNELS = Object.freeze([
  { code: '1', label: 'Prod', units: '4' },
  { code: '2', label: 'Deck', units: '4' },
  { code: '3', label: 'Audio', units: '3' },
  { code: '4', label: 'LX', units: '6' }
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
    person: 'Marcus Sterling',
    intercom: 'A · Spots',
    radio: '4 · LX',
    qty: '1',
    notes: 'Primary calling headset'
  },
  {
    role: 'LX Booth / Desk',
    person: '',
    intercom: 'C · Dimmers',
    radio: '4 · LX',
    qty: '1',
    notes: 'Console & dimmer room'
  },
  {
    role: 'Stage Manager',
    person: 'Nora Gallagher',
    intercom: 'B · SM',
    radio: '1 · Prod',
    qty: '1',
    notes: 'Prompt desk'
  },
  {
    role: 'LD / ALD',
    person: 'Alex Mercer',
    intercom: 'A · Spots',
    radio: '4 · LX',
    qty: '1',
    notes: 'Tech table / FOH'
  },
  {
    role: 'Deck / Stage Crew',
    person: '',
    intercom: 'B · SM',
    radio: '2 · Deck',
    qty: '2',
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

export function stripChPrefix(raw) {
  return String(raw || '')
    .trim()
    .replace(/^ch\.?\s+/i, '')
    .trim();
}

export function formatCommsChannel(entry) {
  if (!entry) return '';
  if (typeof entry === 'string') return normalizeLegacyChannelString(entry);
  const code = stripChPrefix(entry.code);
  const label = String(entry.label || '').trim();
  if (!code) return label;
  return label ? `${code} · ${label}` : code;
}

export function parseCommsChannelInput(rawText) {
  const clean = String(rawText || '').trim();
  if (!clean) return { code: '', label: '' };
  const parenMatch = clean.match(/^(.+?)\s*\((.+)\)$/);
  if (parenMatch) {
    return {
      code: stripChPrefix(parenMatch[1]),
      label: parenMatch[2].trim()
    };
  }
  const sepMatch = clean.match(/^(.+?)\s*[·:\-]\s*(.+)$/);
  if (sepMatch) {
    return {
      code: stripChPrefix(sepMatch[1]),
      label: sepMatch[2].trim()
    };
  }
  return { code: stripChPrefix(clean), label: '' };
}

export function normalizeLegacyChannelString(rawText) {
  const clean = String(rawText || '').trim();
  if (!clean) return '';
  const parsed = parseCommsChannelInput(clean);
  if (!parsed.code) return parsed.label;
  return parsed.label ? `${parsed.code} · ${parsed.label}` : parsed.code;
}

export function getNextChannelCode(existingList = [], type = 'intercom') {
  const codes = (existingList || [])
    .map((item) => stripChPrefix(typeof item === 'string' ? item : item?.code))
    .filter(Boolean);

  if (type === 'radio') {
    let maxNum = 0;
    codes.forEach((c) => {
      const m = c.match(/^(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return String(maxNum + 1);
  }

  // Intercom: next uppercase letter A..Z
  let maxCharCode = 64; // 'A' - 1
  const upperSet = new Set(codes.map((c) => c.toUpperCase()));
  codes.forEach((c) => {
    const up = c.toUpperCase();
    if (/^[A-Z]$/.test(up)) {
      const code = up.charCodeAt(0);
      if (code > maxCharCode) maxCharCode = code;
    }
  });
  if (maxCharCode < 90) {
    return String.fromCharCode(maxCharCode + 1);
  }
  for (let i = 1; i <= 99; i += 1) {
    const candidate = `IC${i}`;
    if (!upperSet.has(candidate)) return candidate;
  }
  return 'Z1';
}

function normalizeUnitsValue(val) {
  if (val === undefined || val === null) return '';
  const cleaned = String(val).replace(/[^\d]/g, '').slice(0, 3);
  return cleaned;
}

function normalizeChannelDirectory(rawList, defaults, generateIdFn = fallbackId) {
  const source =
    Array.isArray(rawList) && rawList.length > 0 ? rawList : defaults;
  return source
    .map((item) => {
      if (typeof item === 'string') {
        const parsed = parseCommsChannelInput(item);
        return {
          id: generateIdFn(),
          code: parsed.code,
          label: parsed.label,
          units: ''
        };
      }
      return {
        id: String(item?.id || generateIdFn()),
        code: stripChPrefix(item?.code),
        label: String(item?.label || '').trim(),
        units: normalizeUnitsValue(item?.units)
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
        person: '',
        intercom: '',
        radio: '',
        qty: '1',
        notes: ''
      }));

  return {
    mode: 'both',
    intercomChannels: DEFAULT_INTERCOM_CHANNELS.map((c) => ({
      id: generateIdFn(),
      code: c.code,
      label: c.label,
      units: c.units
    })),
    radioChannels: DEFAULT_RADIO_CHANNELS.map((c) => ({
      id: generateIdFn(),
      code: c.code,
      label: c.label,
      units: c.units
    })),
    channels: stations.map((s) => ({
      id: generateIdFn(),
      role: s.role,
      person: s.person || '',
      intercom: s.intercom,
      radio: s.radio,
      qty: s.qty || '1',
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
        person: String(ch?.person || '').trim(),
        intercom: normalizeLegacyChannelString(ch?.intercom),
        radio: normalizeLegacyChannelString(ch?.radio),
        qty:
          ch?.qty !== undefined && String(ch.qty).trim() !== ''
            ? normalizeUnitsValue(ch.qty) || '1'
            : '1',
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
      label: parsed.label,
      units: ''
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
    intercomChannel: normalizeLegacyChannelString(member?.intercomChannel),
    radioChannel: normalizeLegacyChannelString(member?.radioChannel)
  };
}
