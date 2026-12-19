import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { COMMAND_LIST, COMMANDS_META } from '../../utils/tracking.js';
import { translateWithDict, useLang } from '../../i18n/LangContext.jsx';
import { CommandIcon } from './CommandIcons.jsx';

export default function CommandCombobox({
  value,
  isTracked = false,
  disabled = false,
  onSelect,
  compact = false
}) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMAND_LIST.map((cmdId) => {
      const enLabel = translateWithDict('en', `commands.${cmdId}`);
      const esLabel = translateWithDict('es', `commands.${cmdId}`);
      const displayLabel = lang === 'es' ? esLabel : enLabel;
      return {
        id: cmdId,
        label: displayLabel,
        enLabel,
        esLabel,
        meta: COMMANDS_META[cmdId]
      };
    }).filter((item) => {
      if (!q) return true;
      return (
        item.enLabel.toLowerCase().includes(q) ||
        item.esLabel.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, lang]);

  useEffect(() => {
    if (!open) return;
    setActiveIdx(0);
    const id = setTimeout(() => searchRef.current?.focus(), 0);
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      clearTimeout(id);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const currentMeta = value ? COMMANDS_META[value] : null;
  const currentLabel = value ? t(`commands.${value}`) : '';

  const choose = (cmdId) => {
    onSelect(cmdId);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!disabled) setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (options.length > 0) setActiveIdx((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = options[activeIdx];
      if (chosen) choose(chosen.id);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-0.5 rounded border text-left transition-colors ${
          compact ? 'h-[26px] px-1 text-[10.5px]' : 'px-2 py-1 text-xs'
        } ${
          disabled
            ? 'bg-zinc-950/55 border-transparent opacity-75 cursor-default'
            : open
              ? 'bg-zinc-900 border-[#0A84FF]'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
        }`}
      >
        <span className="flex items-center gap-0.5 min-w-0 truncate">
          {currentMeta ? (
            <>
              <CommandIcon cmd={value} className={`w-3.5 h-3.5 shrink-0 ${currentMeta.textClass}`} />
              <span className={`font-bold uppercase tracking-normal text-[9.5px] truncate ${currentMeta.textClass}`}>
                {currentLabel}
              </span>
            </>
          ) : isTracked ? (
            <span className="flex items-center min-w-0 text-zinc-400 italic text-[10px] font-medium">
              <span className="not-italic font-sans text-[9.5px] leading-none opacity-70 mr-[1.5px] shrink-0">
                ↳
              </span>
              <span className="truncate">{t('commands.track')}</span>
            </span>
          ) : (
            <span className="text-zinc-600 text-[11px]">—</span>
          )}
        </span>
        {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
      </button>

      {open && (
        <div
          onKeyDown={handleKeyDown}
          className="absolute left-0 top-full mt-1 w-56 z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden"
        >
          <div className="p-1.5 border-b border-zinc-800 flex items-center gap-1.5 bg-zinc-950">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIdx(0);
              }}
              placeholder={t('commands.searchPlaceholder')}
              className="w-full bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
            />
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {options.map((opt, idx) => {
              const isHighlighted = idx === activeIdx;
              const isSelected = opt.id === (value || '');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(opt.id);
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between text-left text-xs transition-colors ${
                    isHighlighted ? 'bg-zinc-800' : 'hover:bg-zinc-800/60'
                  } ${isSelected ? 'ring-1 ring-inset ring-[#0A84FF]/40' : ''}`}
                >
                  <span className={`flex items-center gap-2 font-bold uppercase tracking-wider text-[10.5px] ${opt.meta.textClass}`}>
                    <CommandIcon cmd={opt.id} className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </span>
                  {lang === 'es' && opt.enLabel !== opt.esLabel && (
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">{opt.enLabel}</span>
                  )}
                  {lang === 'en' && opt.enLabel !== opt.esLabel && (
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">{opt.esLabel}</span>
                  )}
                </button>
              );
            })}
          </div>
          {value && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                choose('');
              }}
              className="w-full px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-400 hover:text-rose-300 hover:bg-zinc-800/80 border-t border-zinc-800 flex items-center gap-1.5 transition-colors"
            >
              <X className="w-3 h-3 shrink-0" />
              <span>{t('cueSheet.clearField')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
