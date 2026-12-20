import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  formatDisplayDate,
  parseIsoDateParts,
  getMonthNames,
  getTodayIsoDate,
  buildIsoDate
} from '../../utils/dates.js';

const WEEKDAYS = {
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  es: ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']
};

export default function DatePickerField({
  value = '',
  onChange,
  placeholder = '—',
  disabled = false,
  clearable = true,
  error = false,
  inheritedHint = '',
  inheritedValue = '',
  tone = 'default',
  className = ''
}) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });
  const rootRef = useRef(null);
  const menuRef = useRef(null);

  const effectiveForNav = value || inheritedValue || getTodayIsoDate();
  const initialParts = parseIsoDateParts(effectiveForNav) || parseIsoDateParts(getTodayIsoDate());

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.monthIndex);

  useEffect(() => {
    if (open) {
      const p = parseIsoDateParts(value || inheritedValue || getTodayIsoDate());
      if (p) {
        setViewYear(p.year);
        setViewMonth(p.monthIndex);
      }
    }
  }, [open, value, inheritedValue]);

  const updatePosition = useCallback(() => {
    if (!rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const menuWidth = 252;
    const menuHeight = 276;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left,
      openUp
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e) => {
      if (rootRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, updatePosition]);

  const months = getMonthNames(lang);
  const weekdays = lang === 'es' ? WEEKDAYS.es : WEEKDAYS.en;
  const todayIso = getTodayIsoDate();

  const daysGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(d);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const formattedVal = value ? formatDisplayDate(value, lang) : '';
  const formattedInherited = !value && inheritedValue ? formatDisplayDate(inheritedValue, lang) : '';

  const accentBorder = error
    ? 'border-rose-500 text-zinc-100'
    : open
      ? tone === 'amber'
        ? 'border-amber-400 text-zinc-100'
        : 'border-[#0A84FF] text-zinc-100'
      : 'border-zinc-800 hover:border-zinc-700 text-zinc-200';

  const activeDayClass =
    tone === 'amber'
      ? 'bg-amber-500 text-zinc-950 font-bold'
      : 'bg-[#0A84FF] text-white font-bold';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((v) => !v);
          }
        }}
        className={`h-[31px] w-full flex items-center justify-between gap-1.5 px-2.5 rounded-md bg-zinc-950 border text-xs transition-colors select-none ${
          disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
        } ${accentBorder}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          <Calendar
            className={`w-3.5 h-3.5 shrink-0 ${
              error
                ? 'text-rose-400'
                : tone === 'amber'
                  ? 'text-amber-400/80'
                  : 'text-zinc-500'
            }`}
          />
          {formattedVal ? (
            <span className="font-mono text-[11.5px] text-zinc-100 truncate">
              {formattedVal}
            </span>
          ) : formattedInherited ? (
            <span className="font-mono text-[11.5px] text-zinc-400 truncate flex items-center gap-1.5">
              <span>{formattedInherited}</span>
              {inheritedHint && (
                <span className="font-sans text-[9.5px] px-1 py-0.2 rounded bg-zinc-900 border border-zinc-800 text-zinc-500 shrink-0">
                  {inheritedHint}
                </span>
              )}
            </span>
          ) : (
            <span className="text-zinc-500 truncate">{placeholder}</span>
          )}
        </span>

        {clearable && value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.('');
            }}
            title={t('validation.clear')}
            className="p-0.5 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-spotcue-select-portal="true"
            style={{
              position: 'fixed',
              top: coords.openUp ? 'auto' : `${coords.top}px`,
              bottom: coords.openUp ? `${window.innerHeight - coords.top}px` : 'auto',
              left: `${coords.left}px`,
              width: '252px',
              zIndex: 9999
            }}
            className="rounded-xl bg-zinc-900 border border-zinc-700/90 shadow-2xl p-2.5 text-xs select-none"
          >
            {/* Calendar Header: Year & Month Navigation */}
            <div className="flex items-center justify-between gap-1 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title="-1 year"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title="-1 month"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="font-mono font-bold text-xs text-zinc-100 tracking-wide">
                {months[viewMonth]} {viewYear}
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title="+1 month"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title="+1 year"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-0.5 pt-2 pb-1 text-center">
              {weekdays.map((wd) => (
                <span key={wd} className="text-[10px] font-semibold text-zinc-500">
                  {wd}
                </span>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {daysGrid.map((day, idx) => {
                if (!day) {
                  return <span key={`empty-${idx}`} className="h-7" />;
                }
                const iso = buildIsoDate(viewYear, viewMonth, day);
                const isSelected = value === iso;
                const isToday = todayIso === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange?.(iso);
                      setOpen(false);
                    }}
                    className={`h-7 w-full rounded-md font-mono text-[11px] flex items-center justify-center transition-colors ${
                      isSelected
                        ? activeDayClass
                        : isToday
                          ? 'border border-[#0A84FF]/60 text-sky-300 hover:bg-zinc-800 font-semibold'
                          : 'text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Footer: Today / Clear */}
            <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  onChange?.(todayIso);
                  setOpen(false);
                }}
                className="px-2 py-1 rounded text-[11px] font-semibold text-[#409CFF] hover:bg-[#0A84FF]/15 transition-colors"
              >
                {t('validation.today')}
              </button>
              {clearable && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setOpen(false);
                  }}
                  className="px-2 py-1 rounded text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                >
                  {t('validation.clear')}
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
