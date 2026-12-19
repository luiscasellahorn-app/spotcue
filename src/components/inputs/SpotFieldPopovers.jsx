import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X, Plus } from 'lucide-react';
import { DEFAULT_STAGE_POSITIONS } from '../../data/defaults.js';
import {
  formatIntensityValue,
  parseIntensityNumeric,
  getIntensityThermalClass
} from '../../utils/intensity.js';
import { findFrameForCode } from '../../utils/tracking.js';
import { useLang } from '../../i18n/LangContext.jsx';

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
  inheritedValue = '',
  stagePositions = DEFAULT_STAGE_POSITIONS,
  disabled = false,
  onChange,
  onAddStagePosition
}) {
  const { t, resolveStagePosition } = useLang();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) setDraft(value);
  }, [value, open]);

  useOutsideClose(ref, open, () => {
    if (draft.trim() !== value) onChange(draft.trim());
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
            setDraft(value);
            setOpen(true);
            setTimeout(() => {
              inputRef.current?.focus();
              inputRef.current?.select();
            }, 0);
          }}
          className={`w-full h-[24px] px-1 rounded border text-center font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-center min-w-0 truncate ${
              isInherited
                ? 'text-zinc-400 italic'
                : value
                  ? 'text-zinc-200 font-semibold'
                  : 'text-zinc-600'
            }`}
          >
            {isInherited && <TrackPrefix />}
            <span className="truncate">{displayText || 'POS'}</span>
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
              onChange(draft.trim());
              setOpen(false);
            } else if (e.key === 'Escape') {
              setDraft(value);
              setOpen(false);
            } else if (e.key === 'Tab') {
              if (draft.trim() !== value) onChange(draft.trim());
              setOpen(false);
            }
          }}
          placeholder="POS"
          className="w-full h-[24px] px-1 rounded border border-[#0A84FF] bg-zinc-900 text-center font-mono text-[10.5px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-56 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-52 overflow-y-auto py-1">
            {filteredList.map((posObj) => (
              <button
                key={posObj.code}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(posObj.code);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-zinc-800"
              >
                <span className="font-mono font-bold text-xs text-white min-w-[40px] shrink-0">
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
          {value && (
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
    pct: `${n}%`,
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
            setDraft(value);
            setOpen(true);
            setTimeout(() => {
              inputRef.current?.focus();
              inputRef.current?.select();
            }, 0);
          }}
          className={`w-full h-[24px] px-1 rounded border text-center font-mono text-[10.5px] tabular-nums truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-center min-w-0 truncate font-bold ${
              isInherited
                ? 'opacity-70 italic ' + thermalClass
                : value
                  ? thermalClass
                  : 'text-zinc-600 font-normal'
            }`}
          >
            {isInherited && <TrackPrefix />}
            <span className="truncate">{displayText || 'INT'}</span>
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
          placeholder="0-100"
          className="w-full h-[24px] px-1 rounded border border-[#0A84FF] bg-zinc-900 text-center font-mono text-[10.5px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-36 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="py-1">
            {presets.map((p) => {
              const isSelected = parseIntensityNumeric(value) === p.num && Boolean(value);
              return (
                <button
                  key={p.label}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(p.label);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-zinc-800 ${
                    isSelected ? 'bg-zinc-800/80 ring-1 ring-inset ring-[#0A84FF]/40' : ''
                  }`}
                >
                  <span className={`font-mono text-xs font-bold ${getIntensityThermalClass(p.label)}`}>
                    {p.label}
                  </span>
                  <span className="font-mono text-[10.5px] text-zinc-500">{p.pct}</span>
                </button>
              );
            })}
          </div>
          {value && (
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
  inheritedValue = '',
  beamSizes = [],
  disabled = false,
  onChange
}) {
  const { t, resolveBeamSize } = useLang();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) setDraft(value);
  }, [value, open]);

  useOutsideClose(ref, open, () => {
    if (draft.trim() !== value) onChange(draft.trim());
    setOpen(false);
  });

  const isInherited = !value && Boolean(inheritedValue);
  const activeResolved = resolveBeamSize(value || inheritedValue, beamSizes);

  return (
    <div ref={ref} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          title={activeResolved.label || 'SIZE'}
          onClick={() => {
            if (disabled) return;
            setDraft(value);
            setOpen(true);
            setTimeout(() => {
              inputRef.current?.focus();
              inputRef.current?.select();
            }, 0);
          }}
          className={`w-full h-[24px] px-1 rounded border text-center font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span
            className={`flex-1 flex items-center justify-center min-w-0 truncate ${
              isInherited
                ? 'text-zinc-400 italic'
                : value
                  ? 'text-zinc-200 font-semibold'
                  : 'text-zinc-600 font-normal'
            }`}
          >
            {isInherited && <TrackPrefix />}
            <span className="truncate">{activeResolved.code || 'SIZE'}</span>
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
              onChange(draft.trim());
              setOpen(false);
            } else if (e.key === 'Escape') {
              setDraft(value);
              setOpen(false);
            } else if (e.key === 'Tab') {
              if (draft.trim() !== value) onChange(draft.trim());
              setOpen(false);
            }
          }}
          placeholder="SIZE"
          className="w-full h-[24px] px-1 rounded border border-[#0A84FF] bg-zinc-900 text-center font-mono text-[10.5px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-56 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-56 overflow-y-auto py-1">
            {beamSizes.map((sz, idx) => {
              const item = resolveBeamSize(sz, beamSizes);
              const isSelected =
                value &&
                (value.trim().toLowerCase() === item.value.toLowerCase() ||
                  value.trim().toLowerCase() === item.code.toLowerCase());
              return (
                <button
                  key={`${item.code}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-zinc-800 ${
                    isSelected ? 'bg-zinc-800/80 ring-1 ring-inset ring-[#0A84FF]/40' : ''
                  }`}
                >
                  <span className="font-mono font-bold text-xs text-white min-w-[44px] shrink-0">
                    {item.code}
                  </span>
                  <span className="text-[11px] text-zinc-400 truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          {value && (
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

/**
 * FRAME / COLOR selector fed strictly by spot.frames.
 * Visual hierarchy: [ ● Swatch ] [ F# (bold white) ] [ Code (muted zinc-400) ]
 */
export function ColorFrameCombobox({
  value = '',
  inheritedValue = '',
  spot,
  disabled = false,
  onChange
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useOutsideClose(ref, open, () => setOpen(false));

  const frames = spot?.frames || [];
  const activeCode = value || inheritedValue || '';
  const isInherited = !value && Boolean(inheritedValue);
  const matchedFrame = findFrameForCode(spot, activeCode);

  const showCode =
    matchedFrame &&
    matchedFrame.code.trim().toLowerCase() !== matchedFrame.slot.trim().toLowerCase();

  return (
    <div ref={ref} className="relative w-full text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`w-full h-[24px] px-1 rounded border text-left font-mono text-[10.5px] truncate flex items-center justify-between gap-0.5 transition-colors ${
          disabled
            ? 'bg-zinc-950/55 border-transparent cursor-default'
            : open
              ? 'bg-zinc-900 border-[#0A84FF]'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
        }`}
      >
        {matchedFrame ? (
          <span
            className={`flex items-center gap-[3px] min-w-0 truncate ${
              isInherited ? 'opacity-70 italic' : ''
            }`}
          >
            {isInherited && <TrackPrefix />}
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
              style={{ backgroundColor: matchedFrame.hex }}
            />
            <span className="font-mono font-black text-[11px] text-white shrink-0 leading-none">
              {matchedFrame.slot}
            </span>
            {showCode && (
              <span className="font-mono font-normal text-[10px] text-zinc-400 truncate leading-none">
                {matchedFrame.code}
              </span>
            )}
          </span>
        ) : activeCode ? (
          <span
            className={`flex items-center min-w-0 truncate ${
              isInherited ? 'text-zinc-400 italic' : 'text-zinc-300'
            }`}
          >
            {isInherited && <TrackPrefix />}
            <span className="truncate">{activeCode}</span>
          </span>
        ) : (
          <span className="text-zinc-600 truncate">FRAME</span>
        )}
        {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-60 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-60 overflow-y-auto py-1">
            {frames.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500">{t('cueSheet.noFramesLoaded')}</div>
            ) : (
              frames.map((frame) => {
                const isSelected = frame.code === value;
                const showItemCode =
                  frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange(frame.code);
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 text-xs hover:bg-zinc-800 ${
                      isSelected ? 'bg-zinc-800/80 ring-1 ring-inset ring-[#0A84FF]/40' : ''
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-mono shrink-0">
                      <span
                        className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: frame.hex }}
                      />
                      <span className="font-black text-xs text-white min-w-[26px]">
                        {frame.slot}
                      </span>
                      {showItemCode && (
                        <span className="font-normal text-[10.5px] text-zinc-400">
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
          {value && (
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
