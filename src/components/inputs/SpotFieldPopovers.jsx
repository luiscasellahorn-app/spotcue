import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X, Plus } from 'lucide-react';
import { DEFAULT_STAGE_POSITIONS } from '../../data/defaults.js';
import {
  formatIntensityValue,
  parseIntensityNumeric,
  getIntensityThermalClass
} from '../../utils/intensity.js';
import {
  findFrameForCode,
  getCueControllableModifiers,
  parseModifiersString,
  serializeModifiersList,
  isFrostItem,
  hasActiveFrost
} from '../../utils/tracking.js';
import { useLang } from '../../i18n/LangContext.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

function useOutsideClose(ref, isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, isOpen, onClose]);
}

function TrackPrefix() {
  return (
    <span className="not-italic font-sans text-[9.5px] leading-none opacity-70 mr-[1.5px] shrink-0">
      ↳
    </span>
  );
}

function ClearFooterButton({ label, onClear }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClear();
      }}
      className="w-full px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-400 hover:text-rose-300 hover:bg-zinc-800/80 border-t border-zinc-800 flex items-center gap-1.5 transition-colors"
    >
      <X className="w-3 h-3 shrink-0" />
      <span>{label}</span>
    </button>
  );
}

export function PosCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  stagePositions = DEFAULT_STAGE_POSITIONS,
  disabled = false,
  onChange,
  onAddStagePosition
}) {
  const { t, resolveStagePosition } = useLang();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [activeIdx, setActiveIdx] = useState(0);
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) setDraft(value);
  }, [value, open]);

  useOutsideClose(ref, open, () => {
    if (!(isMixed && !draft.trim()) && draft.trim() !== value) onChange(draft.trim());
    setOpen(false);
  });

  const resolvedList = useMemo(
    () => (stagePositions || []).map((p) => resolveStagePosition(p, stagePositions)),
    [stagePositions, resolveStagePosition]
  );

  const filteredList = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q || q === value.trim().toLowerCase()) return resolvedList;
    return resolvedList.filter(
      (p) => p.code.toLowerCase().includes(q) || p.label.toLowerCase().includes(q)
    );
  }, [resolvedList, draft, value]);

  const exactMatch = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q) return true;
    return resolvedList.some((p) => p.code.toLowerCase() === q);
  }, [resolvedList, draft]);

  const isInherited = !value && Boolean(inheritedValue);
  const displayText = value || (isInherited ? inheritedValue : '');

  return (
    <div ref={ref} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            setDraft(isMixed ? '' : value);
            setActiveIdx(0);
            setOpen(true);
            setTimeout(() => {
              inputRef.current?.focus();
              inputRef.current?.select();
            }, 0);
          }}
          className={`w-full h-[24px] px-1.5 rounded border text-left font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-start min-w-0 truncate ${
              isMixed
                ? 'text-amber-300/90 italic font-sans font-medium'
                : isInherited
                  ? 'text-zinc-400 italic'
                  : value
                    ? 'text-zinc-200 font-semibold'
                    : 'text-zinc-600'
            }`}
          >
            {!isMixed && isInherited && <TrackPrefix />}
            <span className="truncate">
              {isMixed ? t('cueSheet.mixedValues') : displayText || 'POS'}
            </span>
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
        </button>
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            const totalItems = filteredList.length + (!exactMatch && draft.trim() && onAddStagePosition ? 1 : 0);
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (totalItems > 0) setActiveIdx((i) => Math.min(totalItems - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (totalItems > 0) setActiveIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const q = draft.trim();
              if (filteredList[activeIdx] && (!q || filteredList.length === 1 || filteredList[activeIdx].code.toLowerCase() === q.toLowerCase() || activeIdx > 0)) {
                onChange(filteredList[activeIdx].code);
              } else if (!(isMixed && !q)) {
                onChange(q);
              }
              setOpen(false);
            } else if (e.key === 'Escape') {
              setDraft(value);
              setOpen(false);
            } else if (e.key === 'Tab') {
              if (!(isMixed && !draft.trim()) && draft.trim() !== value) onChange(draft.trim());
              setOpen(false);
            }
          }}
          placeholder={isMixed ? t('cueSheet.mixedValues') : 'POS'}
          className="w-full h-[24px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[10.5px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-max min-w-[190px] max-w-[280px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-52 overflow-y-auto py-1">
            {filteredList.map((posObj, idx) => (
              <button
                key={posObj.code}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(posObj.code);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-1.5 text-left flex items-center justify-start gap-2 ${
                  idx === activeIdx ? 'bg-zinc-800' : 'hover:bg-zinc-800/70'
                }`}
              >
                <span className="font-mono font-bold text-xs text-white min-w-[36px] shrink-0">
                  {posObj.code}
                </span>
                <span className="text-[11px] text-zinc-400 truncate">{posObj.label}</span>
              </button>
            ))}

            {!exactMatch && draft.trim() && onAddStagePosition && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  const clean = draft.trim().toUpperCase();
                  onAddStagePosition(clean);
                  onChange(clean);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs flex items-center gap-1.5 border-t border-zinc-800 text-[#409CFF] hover:bg-[#0A84FF]/10"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-medium">
                  {t('cueSheet.addPosToShow', { code: draft.trim().toUpperCase() })}
                </span>
              </button>
            )}
          </div>
          {(value || isMixed) && (
            <ClearFooterButton
              label={t('cueSheet.clearField')}
              onClear={() => {
                onChange('');
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function IntensityCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  intensityFormat = 'off_full',
  disabled = false,
  onChange
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) setDraft(value);
  }, [value, open]);

  const commit = (raw) => {
    if (isMixed && !String(raw || '').trim()) return;
    const formatted = formatIntensityValue(raw, intensityFormat);
    if (formatted !== value) onChange(formatted);
  };

  useOutsideClose(ref, open, () => {
    commit(draft);
    setOpen(false);
  });

  const isInherited = !value && Boolean(inheritedValue);
  const displayText = value || (isInherited ? inheritedValue : '');
  const thermalClass = getIntensityThermalClass(value || inheritedValue);
  // Clean 25% step scale (no 85%): 100/FULL -> 75% -> 50% -> 25% -> 0/OFF
  const presets = [100, 75, 50, 25, 0].map((n) => ({
    label: formatIntensityValue(n, intensityFormat),
    num: n
  }));

  return (
    <div ref={ref} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            setDraft(isMixed ? '' : value);
            setOpen(true);
            setTimeout(() => {
              inputRef.current?.focus();
              inputRef.current?.select();
            }, 0);
          }}
          className={`w-full h-[24px] px-1.5 rounded border text-left font-mono text-[10.5px] tabular-nums truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-start min-w-0 truncate font-bold ${
              isMixed
                ? 'text-amber-300/90 italic font-sans font-medium'
                : isInherited
                  ? 'opacity-70 italic ' + thermalClass
                  : value
                    ? thermalClass
                    : 'text-zinc-600 font-normal'
            }`}
          >
            {!isMixed && isInherited && <TrackPrefix />}
            <span className="truncate">
              {isMixed ? t('cueSheet.mixedValues') : displayText || 'INT'}
            </span>
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
        </button>
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit(draft);
              setOpen(false);
            } else if (e.key === 'Escape') {
              setDraft(value);
              setOpen(false);
            } else if (e.key === 'Tab') {
              commit(draft);
              setOpen(false);
            }
          }}
          placeholder={isMixed ? t('cueSheet.mixedValues') : '0-100'}
          className="w-full h-[24px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[10.5px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-max min-w-[92px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="py-1">
            {presets.map((p) => {
              const isSelected = !isMixed && parseIntensityNumeric(value) === p.num && Boolean(value);
              return (
                <button
                  key={p.label}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(p.label);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-start hover:bg-zinc-800 ${
                    isSelected ? 'bg-zinc-800/80 ring-1 ring-inset ring-[#0A84FF]/40' : ''
                  }`}
                >
                  <span className={`font-mono text-xs font-bold ${getIntensityThermalClass(p.label)}`}>
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
          {(value || isMixed) && (
            <ClearFooterButton
              label={t('cueSheet.clearField')}
              onClear={() => {
                onChange('');
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function SizeCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  beamSizes = [],
  numericShortcuts = true,
  allowFullLabel = false,
  disabled = false,
  onChange
}) {
  const { t, resolveBeamSize } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [pillWidth, setPillWidth] = useState(() => (allowFullLabel ? 136 : 60));
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w > 0) setPillWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const resolvedSizes = useMemo(
    () => (beamSizes || []).map((sz, idx) => ({ ...resolveBeamSize(sz, beamSizes), numKey: idx + 1 })),
    [beamSizes, resolveBeamSize]
  );

  const filteredSizes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return resolvedSizes;
    if (numericShortcuts && /^\d+$/.test(q)) {
      const num = parseInt(q, 10);
      const exactNum = resolvedSizes.filter((item) => item.numKey === num);
      if (exactNum.length > 0) return exactNum;
    }
    return resolvedSizes.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q)
    );
  }, [resolvedSizes, query, numericShortcuts]);

  useOutsideClose(ref, open, () => {
    if (query.trim() && filteredSizes.length > 0) {
      const chosen = filteredSizes[activeIdx] || filteredSizes[0];
      if (chosen) onChange(chosen.value);
    }
    setOpen(false);
    setQuery('');
  });

  const isInherited = !value && Boolean(inheritedValue);
  const activeResolved = resolveBeamSize(value || inheritedValue, beamSizes);

  const availChars = Math.floor((pillWidth - (isInherited ? 34 : 24)) / 6.3);
  const useFull =
    allowFullLabel &&
    Boolean(activeResolved.label) &&
    activeResolved.label.length <= availChars;
  const closedText = useFull ? activeResolved.label : activeResolved.code || 'SIZE';

  const openEditor = () => {
    if (disabled) return;
    setQuery('');
    const idx = activeResolved.code
      ? Math.max(0, resolvedSizes.findIndex((i) => i.code === activeResolved.code))
      : 0;
    setActiveIdx(idx);
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div ref={ref} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          title={isMixed ? t('cueSheet.mixedValues') : activeResolved.label || 'SIZE'}
          onClick={openEditor}
          className={`w-full h-[24px] px-1.5 rounded border text-left truncate flex items-center justify-between gap-0.5 transition-colors ${
            useFull || isMixed ? 'font-sans text-[11px]' : 'font-mono text-[10.5px]'
          } ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-start min-w-0 truncate ${
              isMixed
                ? 'text-amber-300/90 italic font-sans text-[10.5px] font-medium'
                : isInherited
                  ? 'text-zinc-400 italic'
                  : value
                    ? 'text-zinc-200 font-semibold'
                    : 'text-zinc-600 font-normal'
            }`}
          >
            {!isMixed && isInherited && <TrackPrefix />}
            <span className="truncate">{isMixed ? t('cueSheet.mixedValues') : closedText}</span>
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
        </button>
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (filteredSizes.length > 0) {
                setActiveIdx((i) => Math.min(filteredSizes.length - 1, i + 1));
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (filteredSizes.length > 0) {
                setActiveIdx((i) => Math.max(0, i - 1));
              }
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (filteredSizes[activeIdx]) {
                onChange(filteredSizes[activeIdx].value);
              }
              setQuery('');
              setOpen(false);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              setQuery('');
              setOpen(false);
            } else if (e.key === 'Tab') {
              if (query.trim() && filteredSizes[activeIdx]) {
                onChange(filteredSizes[activeIdx].value);
              }
              setQuery('');
              setOpen(false);
            }
          }}
          placeholder={
            isMixed
              ? t('cueSheet.mixedValues')
              : numericShortcuts
                ? activeResolved.code || '1..N / SIZE'
                : activeResolved.code || 'SIZE'
          }
          className="w-full h-[24px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[10.5px] text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-max min-w-[195px] max-w-[280px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-56 overflow-y-auto py-1">
            {filteredSizes.map((item, idx) => {
              const isSelected =
                !isMixed &&
                value &&
                (value.trim().toLowerCase() === item.value.toLowerCase() ||
                  value.trim().toLowerCase() === item.code.toLowerCase());
              return (
                <button
                  key={`${item.code}-${idx}`}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(item.value);
                    setQuery('');
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-start gap-2 ${
                    idx === activeIdx ? 'bg-zinc-800' : 'hover:bg-zinc-800/70'
                  } ${isSelected ? 'ring-1 ring-inset ring-[#0A84FF]/40' : ''}`}
                >
                  {numericShortcuts && (
                    <span className="w-4 h-4 rounded bg-zinc-950 border border-zinc-700/80 font-mono text-[10px] font-bold text-zinc-400 flex items-center justify-center shrink-0">
                      {item.numKey}
                    </span>
                  )}
                  <span className="font-mono font-bold text-xs text-white min-w-[44px] shrink-0">
                    {item.code}
                  </span>
                  <span className="text-[11px] text-zinc-400 truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          {(value || isMixed) && (
            <ClearFooterButton
              label={t('cueSheet.clearField')}
              onClear={() => {
                onChange('');
                setQuery('');
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * FRAME / COLOR selector fed strictly by spot.frames (+ optional integrated optical switches).
 * Supports inline smart typing: 0 -> Open, 1/F1 -> F1, 201/L201 -> L201, or modifier code (e.g. CTO).
 */
export function ColorFrameCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  modifiersValue = '',
  isModifiersMixed = false,
  inheritedModifiers = '',
  spot,
  numericShortcuts = true,
  disabled = false,
  onChange,
  onChangeModifiers
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const ref = useRef(null);
  const inputRef = useRef(null);

  const frames = spot?.frames || [];
  const cueModifiers = useMemo(() => getCueControllableModifiers(spot), [spot]);
  const showModifiersInColor =
    spot?.modifiersPlacement !== 'separate' &&
    cueModifiers.length > 0 &&
    typeof onChangeModifiers === 'function';

  const activeCode = value || inheritedValue || '';
  const isInherited = !value && Boolean(inheritedValue);
  const matchedFrame = findFrameForCode(spot, activeCode);

  const isExplicitNone = String(modifiersValue || '').trim().toUpperCase() === 'NONE';
  const isModInherited = !modifiersValue && Boolean(inheritedModifiers);
  const cueModCodeSet = useMemo(() => new Set(cueModifiers.map((m) => m.code)), [cueModifiers]);
  const activeModCodes = useMemo(() => {
    if (isExplicitNone) return [];
    const list = parseModifiersString(modifiersValue || (isModInherited ? inheritedModifiers : ''));
    return cueModCodeSet.size > 0 ? list.filter((c) => cueModCodeSet.has(c)) : list;
  }, [isExplicitNone, modifiersValue, isModInherited, inheritedModifiers, cueModCodeSet]);

  const modByCode = useMemo(
    () => new Map(cueModifiers.map((m) => [m.code, m])),
    [cueModifiers]
  );

  const toggleModifierCode = (code) => {
    if (!onChangeModifiers || disabled) return;
    const upper = String(code || '').trim().toUpperCase();
    const exists = activeModCodes.includes(upper);
    const nextList = exists
      ? activeModCodes.filter((c) => c !== upper)
      : [...activeModCodes, upper];
    const shouldBeExplicitNone = nextList.length === 0 && Boolean(inheritedModifiers);
    onChangeModifiers(serializeModifiersList(nextList, shouldBeExplicitNone));
  };

  const filteredFrames = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return frames;
    const scored = [];
    frames.forEach((frame, idx) => {
      const slotL = String(frame.slot || '').toLowerCase();
      const codeL = String(frame.code || '').toLowerCase();
      const nameL = String(frame.name || '').toLowerCase();
      const codeDigits = codeL.replace(/^[a-z]+/i, '');
      let score = 0;

      if (numericShortcuts && q === '0' && (slotL === 'open' || frame.brand === 'Open')) {
        score = 100;
      } else if ('open'.startsWith(q) && (slotL === 'open' || frame.brand === 'Open')) {
        score = 100;
      } else if (numericShortcuts && /^\d+$/.test(q) && slotL === `f${q}`) {
        score = 95;
      } else if (slotL === q) {
        score = 95;
      } else if (codeL === q) {
        score = 92;
      } else if (codeDigits && codeDigits === q) {
        score = 90;
      } else if (
        slotL.startsWith(q) ||
        codeL.startsWith(q) ||
        (codeDigits && codeDigits.startsWith(q))
      ) {
        score = 70;
      } else if (codeL.includes(q) || nameL.includes(q)) {
        score = 50;
      }

      if (score > 0) {
        scored.push({ frame, score, idx });
      }
    });
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return scored.map((s) => s.frame);
  }, [frames, query, numericShortcuts]);

  useOutsideClose(ref, open, () => {
    if (query.trim() && filteredFrames.length > 0) {
      const chosen = filteredFrames[activeIdx] || filteredFrames[0];
      if (chosen) onChange(chosen.code);
    }
    setQuery('');
    setOpen(false);
  });

  const openEditor = () => {
    if (disabled) return;
    setQuery('');
    const idx = matchedFrame
      ? Math.max(0, frames.findIndex((f) => f.id === matchedFrame.id))
      : 0;
    setActiveIdx(idx);
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const showCode =
    matchedFrame &&
    matchedFrame.code.trim().toLowerCase() !== matchedFrame.slot.trim().toLowerCase();

  const visibleModBadges = showModifiersInColor ? activeModCodes : [];
  const firstModObj = visibleModBadges.length > 0 ? modByCode.get(visibleModBadges[0]) : null;
  const effectiveModsForFrost = isExplicitNone ? '' : modifiersValue || inheritedModifiers || '';
  const frostApplied = hasActiveFrost(spot, matchedFrame || activeCode, effectiveModsForFrost);
  const anyInherited =
    (isInherited && !value) ||
    (!modifiersValue && Boolean(inheritedModifiers) && visibleModBadges.length > 0 && !activeCode);

  return (
    <div ref={ref} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={openEditor}
          className={`w-full h-[24px] px-1.5 rounded border text-left font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          {isMixed || (showModifiersInColor && isModifiersMixed && !activeCode) ? (
            <span className="text-amber-300/90 italic font-sans text-[10.5px] font-medium truncate">
              {t('cueSheet.mixedValues')}
            </span>
          ) : matchedFrame ? (
            <span
              className={`flex items-center gap-1 min-w-0 truncate ${
                isInherited ? 'opacity-70 italic' : ''
              }`}
            >
              {isInherited && <TrackPrefix />}
              <FrameSwatch
                hex={matchedFrame.hex}
                hex2={matchedFrame.hex2 || ''}
                refImage={matchedFrame.refImage || ''}
                diffused={frostApplied}
                sizeClass="w-2.5 h-2.5"
              />
              <span className="ml-0.5 inline-flex items-baseline gap-1 min-w-0 truncate">
                <span className="font-mono font-black text-[11px] text-white shrink-0 leading-none">
                  {matchedFrame.slot}
                </span>
                {showCode && (
                  <span className="font-mono font-normal text-[10px] text-zinc-400 truncate leading-none">
                    {matchedFrame.code}
                  </span>
                )}
              </span>
              {visibleModBadges.map((mc) => (
                <span
                  key={mc}
                  className="px-1 rounded bg-amber-500/15 border border-amber-400/35 text-[9px] font-mono font-bold text-amber-200 leading-[14px] shrink-0"
                >
                  +{mc}
                </span>
              ))}
            </span>
          ) : activeCode || visibleModBadges.length > 0 ? (
            <span
              className={`flex items-center gap-1 min-w-0 truncate ${
                anyInherited ? 'text-zinc-400 italic' : 'text-zinc-300'
              }`}
            >
              {anyInherited && <TrackPrefix />}
              {!activeCode && firstModObj && (
                <FrameSwatch
                  hex={firstModObj.hex}
                  diffused={frostApplied || isFrostItem(firstModObj)}
                  sizeClass="w-2.5 h-2.5"
                />
              )}
              {activeCode && <span className="truncate">{activeCode}</span>}
              {visibleModBadges.map((mc) => (
                <span
                  key={mc}
                  className="px-1 rounded bg-amber-500/15 border border-amber-400/35 text-[9px] font-mono font-bold text-amber-200 leading-[14px] shrink-0"
                >
                  +{mc}
                </span>
              ))}
            </span>
          ) : (
            <span className="text-zinc-600 truncate">FRAME</span>
          )}
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
        </button>
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (filteredFrames.length > 0) {
                setActiveIdx((i) => Math.min(filteredFrames.length - 1, i + 1));
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (filteredFrames.length > 0) {
                setActiveIdx((i) => Math.max(0, i - 1));
              }
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const qNorm = query.trim().toUpperCase();
              if (showModifiersInColor && cueModCodeSet.has(qNorm)) {
                toggleModifierCode(qNorm);
                setQuery('');
                return;
              }
              if (filteredFrames[activeIdx]) {
                onChange(filteredFrames[activeIdx].code);
              }
              setQuery('');
              setOpen(false);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              setQuery('');
              setOpen(false);
            } else if (e.key === 'Tab') {
              if (query.trim() && filteredFrames.length > 0) {
                const chosen = filteredFrames[activeIdx] || filteredFrames[0];
                if (chosen) onChange(chosen.code);
              }
              setQuery('');
              setOpen(false);
            }
          }}
          placeholder={
            isMixed
              ? t('cueSheet.mixedValues')
              : matchedFrame
                ? matchedFrame.slot
                : numericShortcuts
                  ? '0 / F1 / 201'
                  : 'F1 / 201'
          }
          className="w-full h-[24px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[10.5px] text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute right-0 top-full mt-1 w-max min-w-[225px] max-w-[320px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-56 overflow-y-auto py-1">
            {frames.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500">{t('cueSheet.noFramesLoaded')}</div>
            ) : filteredFrames.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500">—</div>
            ) : (
              filteredFrames.map((frame, idx) => {
                const isSelected = !isMixed && frame.code === value;
                const showItemCode =
                  frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();
                const numKey =
                  frame.brand === 'Open' || frame.slot === 'Open'
                    ? '0'
                    : frame.slot.replace(/^F/i, '');
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange(frame.code);
                      setQuery('');
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 text-left flex items-center justify-start gap-2 text-xs ${
                      idx === activeIdx ? 'bg-zinc-800' : 'hover:bg-zinc-800/70'
                    } ${isSelected ? 'ring-1 ring-inset ring-[#0A84FF]/40' : ''}`}
                  >
                    {numericShortcuts && (
                      <span className="w-4 h-4 rounded bg-zinc-950 border border-zinc-700/80 font-mono text-[10px] font-bold text-zinc-400 flex items-center justify-center shrink-0">
                        {numKey}
                      </span>
                    )}
                    <FrameSwatch
                      hex={frame.hex}
                      hex2={frame.hex2 || ''}
                      refImage={frame.refImage || ''}
                      diffused={isFrostItem(frame)}
                      sizeClass="w-3 h-3"
                    />
                    <span className="ml-0.5 inline-flex items-baseline gap-1.5 shrink-0">
                      <span className="font-mono font-black text-xs text-white">
                        {frame.slot}
                      </span>
                      {showItemCode && (
                        <span className="font-mono font-normal text-[11px] text-zinc-300">
                          {frame.code}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-zinc-400 truncate">{frame.name}</span>
                  </button>
                );
              })
            )}
          </div>

          {showModifiersInColor && (
            <div className="border-t border-zinc-800 bg-zinc-950/65 px-2.5 py-2 space-y-1.5">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">
                {t('followspots.opticalSwitchesTitle')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cueModifiers.map((m) => {
                  const isOn = activeModCodes.includes(m.code);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        toggleModifierCode(m.code);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[10.5px] font-mono font-bold transition-colors ${
                        isOn
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500'
                      }`}
                    >
                      <FrameSwatch
                        hex={m.hex}
                        diffused={isFrostItem(m)}
                        sizeClass="w-2.5 h-2.5"
                      />
                      <span>+{m.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(value || isMixed || (showModifiersInColor && (activeModCodes.length > 0 || isExplicitNone))) && (
            <ClearFooterButton
              label={t('cueSheet.clearField')}
              onClear={() => {
                onChange('');
                if (showModifiersInColor) onChangeModifiers('');
                setQuery('');
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Dedicated Optical Switches selector when spot.modifiersPlacement === 'separate'.
 */
export function ModifiersCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  spot,
  disabled = false,
  onChange
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useOutsideClose(ref, open, () => setOpen(false));

  const cueModifiers = useMemo(() => getCueControllableModifiers(spot), [spot]);
  const cueModCodeSet = useMemo(() => new Set(cueModifiers.map((m) => m.code)), [cueModifiers]);
  const isExplicitNone = String(value || '').trim().toUpperCase() === 'NONE';
  const isInherited = !value && Boolean(inheritedValue);

  const activeCodes = useMemo(() => {
    if (isExplicitNone) return [];
    const list = parseModifiersString(value || (isInherited ? inheritedValue : ''));
    return cueModCodeSet.size > 0 ? list.filter((c) => cueModCodeSet.has(c)) : list;
  }, [isExplicitNone, value, isInherited, inheritedValue, cueModCodeSet]);

  const toggleCode = (code) => {
    if (disabled) return;
    const upper = String(code || '').trim().toUpperCase();
    const exists = activeCodes.includes(upper);
    const nextList = exists
      ? activeCodes.filter((c) => c !== upper)
      : [...activeCodes, upper];
    const shouldBeExplicitNone = nextList.length === 0 && Boolean(inheritedValue);
    onChange(serializeModifiersList(nextList, shouldBeExplicitNone));
  };

  return (
    <div ref={ref} className="relative w-full text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full h-[24px] px-1.5 rounded border text-left font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
          disabled
            ? 'bg-zinc-950/55 border-transparent cursor-default'
            : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
        }`}
      >
        <span
          className={`flex-1 flex items-center justify-start gap-1 min-w-0 truncate ${
            isMixed
              ? 'text-amber-300/90 italic font-sans font-medium'
              : isInherited
                ? 'text-amber-200/70 italic'
                : activeCodes.length > 0
                  ? 'text-amber-200 font-bold'
                  : 'text-zinc-600'
          }`}
        >
          {!isMixed && isInherited && activeCodes.length > 0 && <TrackPrefix />}
          <span className="truncate">
            {isMixed
              ? t('cueSheet.mixedValues')
              : activeCodes.length > 0
                ? activeCodes.map((c) => `+${c}`).join(' ')
                : 'OPT'}
          </span>
        </span>
        {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-max min-w-[175px] max-w-[260px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="py-1 max-h-56 overflow-y-auto">
            {cueModifiers.map((m) => {
              const isOn = activeCodes.includes(m.code);
              return (
                <button
                  key={m.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    toggleCode(m.code);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 text-xs hover:bg-zinc-800/70 ${
                    isOn ? 'bg-amber-500/10' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FrameSwatch
                      hex={m.hex}
                      diffused={isFrostItem(m)}
                      sizeClass="w-2.5 h-2.5"
                    />
                    <span className="font-mono font-bold text-zinc-100">+{m.code}</span>
                    <span className="text-[11px] text-zinc-400 truncate">{m.name}</span>
                  </span>
                  <span
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[9px] font-bold ${
                      isOn
                        ? 'bg-amber-500 border-amber-400 text-zinc-950'
                        : 'border-zinc-600 text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
          {(value || isMixed) && (
            <ClearFooterButton
              label={t('cueSheet.clearField')}
              onClear={() => {
                onChange('');
                setOpen(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
