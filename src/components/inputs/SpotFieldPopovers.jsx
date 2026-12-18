import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Ban } from 'lucide-react';
import { DEFAULT_POS_PRESETS } from '../../data/defaults.js';
import {
  formatIntensityValue,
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

export function PosCombobox({ value = '', inheritedValue = '', disabled = false, onChange }) {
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
  const displayVal = value || (isInherited ? `↳ ${inheritedValue}` : '');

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
          className={`w-full px-1.5 py-0.5 rounded border text-left font-mono text-[11px] truncate flex items-center justify-between gap-1 ${
            disabled
              ? 'bg-zinc-950/60 border-zinc-800/70 cursor-default'
              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <span
            className={`truncate ${
              isInherited ? 'text-zinc-500 italic' : value ? 'text-zinc-200 font-semibold' : 'text-zinc-600'
            }`}
          >
            {displayVal || 'POS'}
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-600 shrink-0" />}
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
          className="w-full px-1.5 py-0.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[11px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-32 z-50 bg-zinc-900 border border-zinc-700 rounded-md shadow-xl py-1 max-h-48 overflow-y-auto">
          {DEFAULT_POS_PRESETS.map((pos) => (
            <button
              key={pos}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(pos);
                setOpen(false);
              }}
              className="w-full px-2.5 py-1 text-left font-mono text-[11px] text-zinc-200 hover:bg-zinc-800"
            >
              {pos}
            </button>
          ))}
          {value && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange('');
                setOpen(false);
              }}
              className="w-full px-2.5 py-1 text-left text-[11px] text-zinc-500 hover:bg-zinc-800 border-t border-zinc-800"
            >
              Clear
            </button>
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
  const effectiveDisplay = value || (isInherited ? `↳ ${inheritedValue}` : '');
  const thermalClass = getIntensityThermalClass(value || inheritedValue);
  const presets = [100, 85, 75, 50, 25, 0].map((n) => formatIntensityValue(n, intensityFormat));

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
          className={`w-full px-1.5 py-0.5 rounded border text-left font-mono text-[11px] tabular-nums truncate flex items-center justify-between gap-1 ${
            disabled
              ? 'bg-zinc-950/60 border-zinc-800/70 cursor-default'
              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <span
            className={`truncate font-bold ${
              isInherited
                ? 'opacity-60 italic ' + thermalClass
                : value
                  ? thermalClass
                  : 'text-zinc-600 font-normal'
            }`}
          >
            {effectiveDisplay || 'INT'}
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-600 shrink-0" />}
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
          className="w-full px-1.5 py-0.5 rounded border border-[#0A84FF] bg-zinc-900 text-left font-mono text-[11px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-28 z-50 bg-zinc-900 border border-zinc-700 rounded-md shadow-xl py-1">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(p);
                setOpen(false);
              }}
              className={`w-full px-2.5 py-1 text-left font-mono text-[11px] font-bold hover:bg-zinc-800 ${getIntensityThermalClass(
                p
              )}`}
            >
              {p}
            </button>
          ))}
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
  const { translateBeamSize } = useLang();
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
  const displayLabel = value
    ? translateBeamSize(value)
    : isInherited
      ? `↳ ${translateBeamSize(inheritedValue)}`
      : '';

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
          className={`w-full px-1.5 py-0.5 rounded border text-left text-[11px] truncate flex items-center justify-between gap-1 ${
            disabled
              ? 'bg-zinc-950/60 border-zinc-800/70 cursor-default'
              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <span
            className={`truncate ${
              isInherited ? 'text-zinc-500 italic' : value ? 'text-zinc-200' : 'text-zinc-600'
            }`}
          >
            {displayLabel || 'SIZE'}
          </span>
          {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-600 shrink-0" />}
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
          className="w-full px-1.5 py-0.5 rounded border border-[#0A84FF] bg-zinc-900 text-left text-[11px] text-zinc-100 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-44 z-50 bg-zinc-900 border border-zinc-700 rounded-md shadow-xl py-1 max-h-52 overflow-y-auto">
          {beamSizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(sz);
                setOpen(false);
              }}
              className="w-full px-2.5 py-1 text-left text-xs text-zinc-200 hover:bg-zinc-800 truncate"
            >
              {translateBeamSize(sz)}
            </button>
          ))}
          {value && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange('');
                setOpen(false);
              }}
              className="w-full px-2.5 py-1 text-left text-[11px] text-zinc-500 hover:bg-zinc-800 border-t border-zinc-800"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * FRAME / COLOR selector fed strictly by spot.frames.
 * Strict immutable format: F# ■ Code (e.g. F2 ■ L205)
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

  return (
    <div ref={ref} className="relative w-full text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`w-full px-1.5 py-0.5 rounded border text-left font-mono text-[11px] truncate flex items-center justify-between gap-1 ${
          disabled
            ? 'bg-zinc-950/60 border-zinc-800/70 cursor-default'
            : open
              ? 'bg-zinc-900 border-[#0A84FF]'
              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
        }`}
      >
        {matchedFrame ? (
          <span
            className={`flex items-center gap-1 min-w-0 truncate ${
              isInherited ? 'opacity-65 italic' : ''
            }`}
          >
            <span className="font-mono font-black text-xs text-white shrink-0 leading-none">
              {matchedFrame.slot}
            </span>
            <span
              className="w-3 h-3 rounded-[2px] border border-white/30 shrink-0"
              style={{ backgroundColor: matchedFrame.hex }}
            />
            <span className="font-mono font-normal text-[10.5px] text-zinc-400 truncate leading-none">
              {matchedFrame.code}
            </span>
          </span>
        ) : activeCode ? (
          <span className={`truncate ${isInherited ? 'text-zinc-500 italic' : 'text-zinc-300'}`}>
            {isInherited ? `↳ ${activeCode}` : activeCode}
          </span>
        ) : (
          <span className="text-zinc-600 truncate">FRAME</span>
        )}
        {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-600 shrink-0" />}
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-60 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl py-1 max-h-60 overflow-y-auto">
          {frames.length === 0 ? (
            <div className="px-3 py-2 text-xs text-zinc-500">{t('cueSheet.noFramesLoaded')}</div>
          ) : (
            frames.map((frame) => {
              const isSelected = frame.code === value;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => {
                    onChange(frame.code);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 text-xs hover:bg-zinc-800 ${
                    isSelected ? 'bg-zinc-800/80 ring-1 ring-inset ring-[#0A84FF]/40' : ''
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-mono shrink-0">
                    <span className="font-black text-xs text-white w-9">{frame.slot}</span>
                    <span
                      className="w-3 h-3 rounded-[2px] border border-white/30 shrink-0"
                      style={{ backgroundColor: frame.hex }}
                    />
                    <span className="font-normal text-[10.5px] text-zinc-400">{frame.code}</span>
                  </span>
                  <span className="text-[11px] text-zinc-400 truncate">{frame.name}</span>
                </button>
              );
            })
          )}
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="w-full px-2.5 py-1.5 text-left text-[11px] text-zinc-400 hover:bg-zinc-800 border-t border-zinc-800 flex items-center gap-1.5"
            >
              <Ban className="w-3 h-3" />
              <span>Clear frame</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
