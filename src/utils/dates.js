const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
};

export function getMonthNames(lang = 'en') {
  return lang === 'es' ? MONTHS.es : MONTHS.en;
}

/**
 * Safely parses a YYYY-MM-DD string (without timezone shift), an ISO timestamp, or a Date object
 * into local calendar parts { year, monthIndex, day, hours, minutes }.
 */
export function parseIsoDateParts(input) {
  if (!input) return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return {
      year: input.getFullYear(),
      monthIndex: input.getMonth(),
      day: input.getDate(),
      hours: input.getHours(),
      minutes: input.getMinutes()
    };
  }

  const str = String(input).trim();
  if (!str) return null;

  // Date-only YYYY-MM-DD (avoid UTC midnight timezone offset shift)
  const dateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const year = parseInt(dateOnly[1], 10);
    const monthIndex = parseInt(dateOnly[2], 10) - 1;
    const day = parseInt(dateOnly[3], 10);
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
    return { year, monthIndex, day, hours: 0, minutes: 0 };
  }

  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return null;
  return {
    year: dt.getFullYear(),
    monthIndex: dt.getMonth(),
    day: dt.getDate(),
    hours: dt.getHours(),
    minutes: dt.getMinutes()
  };
}

/**
 * Formats any date as universal "DD MMM YYYY" (e.g., "01 May 2026" or "15 Dic 2026").
 */
export function formatDisplayDate(input, lang = 'en') {
  const parts = parseIsoDateParts(input);
  if (!parts) return '';
  const months = getMonthNames(lang);
  const dd = String(parts.day).padStart(2, '0');
  const mmm = months[parts.monthIndex] || months[0];
  return `${dd} ${mmm} ${parts.year}`;
}

/**
 * Formats a timestamp as "DD MMM YYYY · HH:MM".
 */
export function formatDisplayDateTime(input, lang = 'en') {
  const parts = parseIsoDateParts(input);
  if (!parts) return '';
  const dateStr = formatDisplayDate(input, lang);
  const hh = String(parts.hours).padStart(2, '0');
  const mm = String(parts.minutes).padStart(2, '0');
  return `${dateStr} · ${hh}:${mm}`;
}

/**
 * Formats a start/end date range as "01 May 2026 → 01 Nov 2026" or "02 Nov 2026 → Ongoing".
 */
export function formatDateRange(startDate, endDate, lang = 'en', ongoingLabel = 'Ongoing') {
  const s = formatDisplayDate(startDate, lang);
  const e = formatDisplayDate(endDate, lang);
  if (s && e) return `${s} → ${e}`;
  if (s) return `${s} → ${ongoingLabel}`;
  if (e) return `→ ${e}`;
  return '';
}

/**
 * Returns today's local date as YYYY-MM-DD.
 */
export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildIsoDate(year, monthIndex, day) {
  const y = String(year).padStart(4, '0');
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
