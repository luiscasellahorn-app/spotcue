import React, { useState, useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import {
  normalizeDurationInput,
  stepDuration,
  parseDurationSeconds,
  formatDurationSeconds
} from '../../utils/timecode.js';
import { useLang } from '../../i18n/LangContext.jsx';

export default function StepperDurationInput({
  value = '',
  isMixed = false,
  disabled = false,
  placeholder = '2s',
  heightClass = 'h-[26px]',
  onChange
}) {
  const { t } = useLang();
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(value);
  const [scrubVal, setScrubVal] = useState(null);
  const scrubRef = useRef({ active: false, startY: 0, baseNum: 0, moved: false, latestStr: '' });

  useEffect(() => {
    if (!focused && scrubVal === null) {
      setDraft(value);
    }
  }, [value, focused, scrubVal]);

  const displayed = scrubVal !== null ? scrubVal : focused ? draft : isMixed ? '' : value;

  const commitText = (raw) => {
    if (isMixed && !String(raw || '').trim()) {
      setDraft('');
      return;
    }
    const normalized = normalizeDurationInput(raw);
    setDraft(normalized);
    if (normalized !== value) {
      onChange(normalized);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = stepDuration(displayed, 1, e.shiftKey);
      setDraft(next);
      onChange(next);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = stepDuration(displayed, -1, e.shiftKey);
      setDraft(next);
      onChange(next);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commitText(draft);
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setDraft(value);
      e.currentTarget.blur();
    }
  };

  const startScrub = (e, clickSteps) => {
    if (disabled) return;
    e.preventDefault();
    const baseNum = parseDurationSeconds(value) ?? 0;
    const fineMode = e.shiftKey;
    scrubRef.current = {
      active: true,
      startY: e.clientY,
      baseNum,
      moved: false,
      latestStr: value
    };
    e.currentTarget.setPointerCapture(e.pointerId);

    const onMove = (moveEvt) => {
      if (!scrubRef.current.active) return;
      const dy = scrubRef.current.startY - moveEvt.clientY;
      if (Math.abs(dy) >= 4) {
        scrubRef.current.moved = true;
      }
      if (scrubRef.current.moved) {
        const useFine = fineMode || moveEvt.shiftKey;
        const unit = useFine ? 0.5 : 1;
        const steps = Math.round(dy / 6);
        const nextNum = Math.max(0, Math.round((scrubRef.current.baseNum + steps * unit) * 10) / 10);
        const formatted = formatDurationSeconds(nextNum);
        scrubRef.current.latestStr = formatted;
        setScrubVal(formatted);
      }
    };

    const onUp = (upEvt) => {
      if (!scrubRef.current.active) return;
      scrubRef.current.active = false;
      try {
        upEvt.currentTarget?.releasePointerCapture?.(upEvt.pointerId);
      } catch {
        // ignore
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      if (scrubRef.current.moved) {
        const finalVal = scrubRef.current.latestStr;
        setScrubVal(null);
        setDraft(finalVal);
        if (finalVal !== value) {
          onChange(finalVal);
        }
      } else {
        setScrubVal(null);
        const stepped = stepDuration(value, clickSteps, fineMode);
        setDraft(stepped);
        onChange(stepped);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className={`group/dur ${heightClass} flex items-center rounded border bg-zinc-950/85 transition-colors overflow-hidden ${
        disabled
          ? 'border-transparent opacity-75'
          : focused || scrubVal !== null
            ? 'border-[#0A84FF] bg-zinc-950'
            : 'border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
      }`}
    >
      <input
        type="text"
        disabled={disabled}
        value={displayed}
        onFocus={(e) => {
          setFocused(true);
          e.target.select();
        }}
        onBlur={() => {
          setFocused(false);
          commitText(draft);
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={isMixed ? t('cueSheet.mixedValues') : placeholder}
        className={`flex-1 h-full min-w-0 bg-transparent px-1.5 text-left font-mono text-[10.5px] font-semibold tabular-nums text-zinc-200 focus:outline-none ${
          isMixed && !focused ? 'placeholder-amber-300/85 italic font-sans' : 'placeholder-zinc-600'
        }`}
      />
      {!disabled && (
        <div className="h-full flex flex-col overflow-hidden transition-all duration-100 w-0 opacity-0 border-l-0 group-hover/dur:w-[13px] group-hover/dur:opacity-100 group-hover/dur:border-l group-focus-within/dur:w-[13px] group-focus-within/dur:opacity-100 group-focus-within/dur:border-l border-zinc-800 bg-zinc-900/95 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-allow-shift-step="true"
            onPointerDown={(e) => startScrub(e, 1)}
            title="Click +1s (Shift +0.5s) or drag to scrub"
            className="flex-1 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
          >
            <ChevronUp className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-allow-shift-step="true"
            onPointerDown={(e) => startScrub(e, -1)}
            title="Click -1s (Shift -0.5s) or drag to scrub"
            className="flex-1 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer border-t border-zinc-800/80"
          >
            <ChevronDown className="w-2.5 h-2.5" />
          </button>
        </div>
      )}
    </div>
  );
}
