import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { COMMAND_LIST, COMMANDS_META } from '../../utils/tracking.js';
import { translateWithDict, useLang } from '../../i18n/LangContext.jsx';
import { CommandIcon } from './CommandIcons.jsx';

export default function CommandCombobox({
  value,
  isMixed = false,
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
  const inputRef = useRef(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMAND_LIST.map((cmdId) => {
      const displayLabel = translateWithDict(lang, `commands.${cmdId}`);
      return {
        id: cmdId,
        label: displayLabel,
        meta: COMMANDS_META[cmdId]
      };
    }).filter((item) => {
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, lang]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const currentMeta = value ? COMMANDS_META[value] : null;
  const currentLabel = value ? t(`commands.${value}`) : '';

  const openEditor = () => {
    if (disabled) return;
    const idx = value ? Math.max(0, COMMAND_LIST.indexOf(value)) : 0;
    setQuery('');
    setActiveIdx(idx);
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const choose = (cmdId) => {
    onSelect(cmdId);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        openEditor();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setQuery('');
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
      if (chosen) {
        choose(chosen.id);
      } else {
        setOpen(false);
        setQuery('');
      }
    } else if (e.key === 'Tab') {
      if (query.trim() && options[activeIdx]) {
        choose(options[activeIdx].id);
      } else {
        setOpen(false);
        setQuery('');
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={openEditor}
          onKeyDown={handleKeyDown}
          className={`w-full flex items-center justify-between gap-0.5 rounded border text-left transition-colors ${
            compact ? 'h-[26px] px-1.5 text-[10.5px]' : 'h-[26px] px-2 text-xs'
          } ${
            disabled
              ? 'bg-zinc-950/55 border-transparent opacity-75 cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span className="flex items-center gap-1 min-w-0 truncate">
            {isMixed ? (
              <span className="text-amber-300/90 italic font-sans text-[10.5px] font-medium truncate">
                {t('cueSheet.mixedValues')}
              </span>
            ) : currentMeta ? (
              <>
                <CommandIcon cmd={value} className={`w-3 h-3 shrink-0 ${currentMeta.textClass}`} />
                <span className={`font-bold uppercase tracking-normal text-[9.5px] whitespace-nowrap truncate ${currentMeta.textClass}`}>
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
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={isMixed ? t('cueSheet.mixedValues') : currentLabel || 'CMD'}
          className="w-full h-[26px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left text-[10px] font-bold uppercase text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />
      )}

      {open && (
        <div
          onKeyDown={handleKeyDown}
          className="absolute left-0 top-full mt-1 w-max min-w-[128px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden"
        >
          <div className="max-h-60 overflow-y-auto py-1">
            {options.map((opt, idx) => {
              const isHighlighted = idx === activeIdx;
              const isSelected = !isMixed && opt.id === (value || '');
              return (
                <button
                  key={opt.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(opt.id);
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-start gap-2 text-left text-xs whitespace-nowrap transition-colors ${
                    isHighlighted ? 'bg-zinc-800' : 'hover:bg-zinc-800/60'
                  } ${isSelected ? 'ring-1 ring-inset ring-[#0A84FF]/40' : ''}`}
                >
                  <CommandIcon cmd={opt.id} className={`w-3.5 h-3.5 shrink-0 ${opt.meta.textClass}`} />
                  <span className={`font-bold uppercase tracking-wider text-[10.5px] ${opt.meta.textClass}`}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
          {(value || isMixed) && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                choose('');
              }}
              className="w-full px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-400 hover:text-rose-300 hover:bg-zinc-800/80 border-t border-zinc-800 flex items-center gap-1.5 transition-colors whitespace-nowrap"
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
