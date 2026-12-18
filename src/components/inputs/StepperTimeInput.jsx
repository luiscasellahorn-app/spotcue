import React, { useState, useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import {
  normalizeTimecodeInput,
  stepTimecode,
  parseTimecodeToSeconds,
  formatSecondsToTimecode
} from '../../utils/timecode.js';

export default function StepperTimeInput({
  timeMode = 'tc',
  timecode = '',
  disabled = false,
  onChangeMode,
  onChangeTimecode
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(timecode);
  const [scrubVal, setScrubVal] = useState(null);
  const scrubRef = useRef({ active: false, startY: 0, baseSec: 0, moved: false, latestStr: '' });

  useEffect(() => {
    if (!focused && scrubVal === null) {
      setDraft(timecode);
    }
  }, [timecode, focused, scrubVal]);

  const isTC = timeMode !== 'rel';
  const displayed = scrubVal !== null ? scrubVal : focused ? draft : timecode;

  const commitText = (raw) => {
    const normalized = normalizeTimecodeInput(raw);
    setDraft(normalized);
    if (normalized !== timecode) {
      onChangeTimecode(normalized);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = stepTimecode(displayed, 1);
      setDraft(next);
      onChangeTimecode(next);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = stepTimecode(displayed, -1);
      setDraft(next);
      onChangeTimecode(next);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commitText(draft);
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setDraft(timecode);
      e.currentTarget.blur();
    }
  };

  const startScrub = (e, clickDelta) => {
    if (disabled) return;
    e.preventDefault();
    const baseSec = parseTimecodeToSeconds(timecode) ?? 0;
    scrubRef.current = {
      active: true,
      startY: e.clientY,
      baseSec,
      moved: false,
      latestStr: timecode
    };
    e.currentTarget.setPointerCapture(e.pointerId);

    const onMove = (moveEvt) => {
      if (!scrubRef.current.active) return;
      const dy = scrubRef.current.startY - moveEvt.clientY;
      if (Math.abs(dy) >= 4) {
        scrubRef.current.moved = true;
      }
      if (scrubRef.current.moved) {
        const deltaSec = Math.round(dy / 6);
        const nextSec = Math.max(0, scrubRef.current.baseSec + deltaSec);
        const formatted = formatSecondsToTimecode(nextSec);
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
        // ignore release error
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);

      if (scrubRef.current.moved) {
        const finalVal = scrubRef.current.latestStr;
        setScrubVal(null);
        setDraft(finalVal);
        if (finalVal !== timecode) {
          onChangeTimecode(finalVal);
        }
      } else {
        setScrubVal(null);
        const stepped = stepTimecode(timecode, clickDelta);
        setDraft(stepped);
        onChangeTimecode(stepped);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const charLen = Math.max(5, String(displayed || '--:--').length);

  return (
    <div
      className={`group/time relative inline-flex h-[26px] w-auto shrink-0 items-center rounded border bg-zinc-950 transition-colors overflow-hidden ${
        disabled
          ? 'border-zinc-800/70 opacity-80'
          : focused || scrubVal !== null
            ? 'border-[#0A84FF]'
            : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      {/* Internal TC / REL toggle */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && onChangeMode(isTC ? 'rel' : 'tc')}
        title={isTC ? 'Timecode (TC) — click to switch to REL' : 'Relative (REL) — click to switch to TC'}
        className={`h-full px-1.5 flex items-center text-[10px] font-mono font-bold border-r border-zinc-800 shrink-0 transition-colors ${
          isTC ? 'text-[#4ADE80] bg-emerald-950/20' : 'text-zinc-100 bg-zinc-900'
        }`}
      >
        {isTC ? 'TC' : 'REL'}
      </button>

      {/* Proportional centered time value (no phantom space on right) */}
      <div className="relative h-full flex items-center justify-center">
        <input
          type="text"
          size={1}
          disabled={disabled}
          value={displayed}
          style={{ width: `${charLen + 2.2}ch` }}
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
          placeholder="--:--"
          className={`h-full bg-transparent px-1.5 text-center font-mono text-xs font-semibold tabular-nums focus:outline-none ${
            isTC ? 'text-[#4ADE80]' : 'text-zinc-100'
          } placeholder-zinc-600`}
        />

        {/* Overlaid Hover / Focus vertical steppers & scrub (0px at rest so text stays dead-center) */}
        {!disabled && (
          <div className="absolute right-0 inset-y-0 flex flex-col bg-zinc-950/95 border-l border-zinc-800/90 opacity-0 pointer-events-none group-hover/time:opacity-100 group-hover/time:pointer-events-auto group-focus-within/time:opacity-100 group-focus-within/time:pointer-events-auto transition-opacity">
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => startScrub(e, 1)}
              title="Click +1s or drag vertically to scrub"
              className="flex-1 px-0.5 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-ns-resize"
            >
              <ChevronUp className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={(e) => startScrub(e, -1)}
              title="Click -1s or drag vertically to scrub"
              className="flex-1 px-0.5 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-ns-resize border-t border-zinc-800/80"
            >
              <ChevronDown className="w-2.5 h-2.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
