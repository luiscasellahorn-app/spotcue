import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { en, BEAM_SIZE_TRANSLATIONS_EN } from './en.js';
import { es, BEAM_SIZE_TRANSLATIONS_ES } from './es.js';

const DICTS = { en, es };

const LangContext = createContext(null);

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
  const table = langCode === 'es' ? BEAM_SIZE_TRANSLATIONS_ES : BEAM_SIZE_TRANSLATIONS_EN;
  return table[size] || size;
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
