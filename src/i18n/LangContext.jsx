import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { en, BEAM_SIZE_TRANSLATIONS_EN, STAGE_POSITION_TRANSLATIONS_EN } from './en.js';
import { es, BEAM_SIZE_TRANSLATIONS_ES, STAGE_POSITION_TRANSLATIONS_ES } from './es.js';

const DICTS = { en, es };

const LangContext = createContext(null);

const STANDARD_BEAM_MAP = {
  pinspot: { code: 'PIN', key: 'Pinspot' },
  pin: { code: 'PIN', key: 'Pinspot' },
  head: { code: 'HEAD', key: 'Head' },
  'head & shoulders': { code: 'H&S', key: 'Head & Shoulders' },
  'h&s': { code: 'H&S', key: 'Head & Shoulders' },
  bust: { code: 'BUST', key: 'Bust' },
  'half body': { code: 'HB', key: 'Half Body' },
  hb: { code: 'HB', key: 'Half Body' },
  waist: { code: 'WST', key: 'Waist' },
  wst: { code: 'WST', key: 'Waist' },
  'three-quarter': { code: '3/4', key: 'Three-Quarter' },
  '3/4': { code: '3/4', key: 'Three-Quarter' },
  'full body': { code: 'FB', key: 'Full Body' },
  fb: { code: 'FB', key: 'Full Body' },
  'full stage': { code: 'STAGE', key: 'Full Stage' },
  stage: { code: 'STAGE', key: 'Full Stage' }
};

function resolveKey(dict, key) {
  const parts = key.split('.');
  let cur = dict;
  for (const p of parts) {
    if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
      cur = cur[p];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function interpolate(str, vars = {}) {
  if (typeof str !== 'string') return '';
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

export function translateWithDict(langCode, key, vars) {
  const dict = DICTS[langCode] || DICTS.en;
  const fallback = resolveKey(DICTS.en, key);
  const val = resolveKey(dict, key);
  const raw = typeof val === 'string' ? val : typeof fallback === 'string' ? fallback : key;
  return interpolate(raw, vars);
}

export function translateBeamSize(size, langCode = 'en') {
  if (!size) return '';
  const rawStr = typeof size === 'object' ? size.label || size.code || '' : String(size);
  const table = langCode === 'es' ? BEAM_SIZE_TRANSLATIONS_ES : BEAM_SIZE_TRANSLATIONS_EN;
  const std = STANDARD_BEAM_MAP[rawStr.trim().toLowerCase()];
  if (std) {
    return table[std.key] || std.key;
  }
  return table[rawStr] || rawStr;
}

export function resolveBeamSize(rawOrObj, beamSizes = [], langCode = 'en') {
  if (!rawOrObj) return { value: '', code: '', label: '' };
  const table = langCode === 'es' ? BEAM_SIZE_TRANSLATIONS_ES : BEAM_SIZE_TRANSLATIONS_EN;

  if (typeof rawOrObj === 'object') {
    const rawCode = String(rawOrObj.code || '').trim();
    const rawLabel = String(rawOrObj.label || rawCode).trim();
    const std = STANDARD_BEAM_MAP[rawLabel.toLowerCase()] || STANDARD_BEAM_MAP[rawCode.toLowerCase()];
    const localized = std ? table[std.key] || rawLabel : table[rawLabel] || rawLabel;
    return {
      value: rawLabel,
      code: rawCode || (std ? std.code : rawLabel.slice(0, 5).toUpperCase()),
      label: localized
    };
  }

  const clean = String(rawOrObj).trim();
  const norm = clean.toLowerCase();

  const matchInList = (beamSizes || []).find((item) => {
    if (typeof item === 'object') {
      return (
        String(item.label || '').trim().toLowerCase() === norm ||
        String(item.code || '').trim().toLowerCase() === norm
      );
    }
    return String(item || '').trim().toLowerCase() === norm;
  });

  if (matchInList && typeof matchInList === 'object') {
    return resolveBeamSize(matchInList, beamSizes, langCode);
  }

  const std = STANDARD_BEAM_MAP[norm];
  if (std) {
    return {
      value: std.key,
      code: std.code,
      label: table[std.key] || std.key
    };
  }

  return {
    value: clean,
    code: clean.length <= 5 ? clean.toUpperCase() : clean.slice(0, 5).toUpperCase(),
    label: table[clean] || clean
  };
}

export function resolveStagePosition(rawOrObj, stagePositions = [], langCode = 'en') {
  if (!rawOrObj) return { code: '', label: '' };
  const table = langCode === 'es' ? STAGE_POSITION_TRANSLATIONS_ES : STAGE_POSITION_TRANSLATIONS_EN;

  if (typeof rawOrObj === 'object') {
    const code = String(rawOrObj.code || '').trim();
    const rawLabel = String(rawOrObj.label || code).trim();
    const enDefault = STAGE_POSITION_TRANSLATIONS_EN[code];
    const label =
      enDefault && rawLabel.toLowerCase() === enDefault.toLowerCase()
        ? table[code] || rawLabel
        : table[rawLabel] || rawLabel;
    return { code, label };
  }

  const clean = String(rawOrObj).trim();
  const norm = clean.toLowerCase();
  const found = (stagePositions || []).find((p) => {
    if (typeof p === 'object') {
      return String(p.code || '').trim().toLowerCase() === norm;
    }
    return String(p || '').trim().toLowerCase() === norm;
  });

  if (found && typeof found === 'object') {
    return resolveStagePosition(found, stagePositions, langCode);
  }

  return {
    code: clean,
    label: table[clean] || clean
  };
}

export function getDict(langCode = 'en') {
  return DICTS[langCode] || DICTS.en;
}

export function LangProvider({ lang = 'en', onChangeLang, children }) {
  const activeLang = DICTS[lang] ? lang : 'en';

  const t = useCallback(
    (key, vars) => translateWithDict(activeLang, key, vars),
    [activeLang]
  );

  const setLang = useCallback(
    (nextLang) => {
      if (typeof onChangeLang === 'function' && (nextLang === 'en' || nextLang === 'es')) {
        onChangeLang(nextLang);
      }
    },
    [onChangeLang]
  );

  const value = useMemo(
    () => ({
      lang: activeLang,
      setLang,
      t,
      translateBeamSize: (sz) => translateBeamSize(sz, activeLang),
      resolveBeamSize: (raw, list) => resolveBeamSize(raw, list, activeLang),
      resolveStagePosition: (raw, list) => resolveStagePosition(raw, list, activeLang),
      dict: DICTS[activeLang]
    }),
    [activeLang, setLang, t]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) {
    throw new Error('useLang must be used inside LangProvider');
  }
  return ctx;
}
