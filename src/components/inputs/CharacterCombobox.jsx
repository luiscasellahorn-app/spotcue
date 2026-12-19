import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Plus, ChevronDown, X } from 'lucide-react';
import { formatTargetDisplay } from '../../utils/tracking.js';
import { useLang } from '../../i18n/LangContext.jsx';

export default function CharacterCombobox({
  value = '',
  isMixed = false,
  inheritedValue = '',
  characters = [],
  castGroups = [],
  activeCast = '',
  targetDisplayMode = 'character',
  disabled = false,
  onChange,
  onAddCharacterToCast
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setDraft(value);
    }
  }, [value, open]);

  const effectiveRaw = value || inheritedValue || '';
  const isInheritedDisplay = !value && Boolean(inheritedValue);

  const formatted = useMemo(
    () =>
      formatTargetDisplay(
        effectiveRaw,
        characters,
        activeCast,
        targetDisplayMode,
        t('cast.unassignedActor')
      ),
    [effectiveRaw, characters, activeCast, targetDisplayMode, t]
  );

  const filteredChars = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q || q === value.trim().toLowerCase()) return characters;
    return characters.filter((c) => {
      if (c.name.toLowerCase().includes(q)) return true;
      if (String(c.visualId || '').toLowerCase().includes(q)) return true;
      return Object.values(c.casts || {}).some((actor) =>
        String(actor || '').toLowerCase().includes(q)
      );
    });
  }, [characters, draft, value]);

  const exactMatchExists = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q) return true;
    return characters.some((c) => c.name.trim().toLowerCase() === q);
  }, [characters, draft]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        if (isMixed && !draft.trim()) {
          setOpen(false);
          return;
        }
        if (draft !== value) {
          onChange(draft.trim());
        }
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, draft, value, isMixed, onChange]);

  const openEditor = () => {
    if (disabled) return;
    setDraft(isMixed ? '' : value);
    setActiveIdx(0);
    setOpen(true);
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  };

  const selectName = (name) => {
    onChange(name);
    setDraft(name);
    setOpen(false);
  };

  const handleAddQuickChar = () => {
    const clean = draft.trim();
    if (!clean || !onAddCharacterToCast) return;
    onAddCharacterToCast(clean);
    onChange(clean);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    const totalItems = filteredChars.length + (!exactMatchExists && draft.trim() ? 1 : 0);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setDraft(value);
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (totalItems > 0) setActiveIdx((i) => Math.min(totalItems - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalItems > 0) setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIdx < filteredChars.length) {
        selectName(filteredChars[activeIdx].name);
      } else if (!exactMatchExists && draft.trim()) {
        handleAddQuickChar();
      } else {
        selectName(draft.trim());
      }
    } else if (e.key === 'Tab') {
      if (!(isMixed && !draft.trim()) && draft !== value) onChange(draft.trim());
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full text-left">
      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={openEditor}
          title={isMixed ? t('cueSheet.mixedValues') : formatted.display || t('cueSheet.targetPlaceholder')}
          className={`w-full h-[26px] px-1.5 rounded border text-left text-xs truncate transition-colors flex items-center justify-between gap-0.5 ${
            disabled
              ? 'bg-zinc-950/55 border-transparent cursor-default'
              : 'bg-zinc-950/85 border-transparent hover:bg-zinc-950 hover:border-zinc-700/70'
          }`}
        >
          <span className="flex items-center min-w-0 truncate">
            {isMixed ? (
              <span className="text-amber-300/90 italic text-[10.5px] font-medium truncate">
                {t('cueSheet.mixedValues')}
              </span>
            ) : formatted.display ? (
              isInheritedDisplay ? (
                <span className="flex items-center min-w-0 text-zinc-400 italic text-[11px]">
                  <span className="not-italic font-sans text-[9.5px] leading-none opacity-70 mr-[1.5px] shrink-0">
                    ↳
                  </span>
                  <span className="truncate">{formatted.display}</span>
                </span>
              ) : (
                <span className="truncate text-white font-bold text-xs">
                  {formatted.display}
                </span>
              )
            ) : (
              <span className="text-zinc-600 text-[10.5px] truncate">
                {t('cueSheet.targetPlaceholder')}
              </span>
            )}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {!isMixed && formatted.isUnassignedInActiveCast && !isInheritedDisplay && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                title={t('cast.unassignedActiveTag', { cast: activeCast })}
              />
            )}
            {!disabled && <ChevronDown className="w-2.5 h-2.5 text-zinc-500 shrink-0" />}
          </span>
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
          onKeyDown={handleKeyDown}
          placeholder={isMixed ? t('cueSheet.mixedValues') : t('cueSheet.targetPlaceholder')}
          className="w-full h-[26px] px-1.5 rounded border border-[#0A84FF] bg-zinc-900 text-left text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 w-max min-w-[240px] max-w-[380px] z-50 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="max-h-56 overflow-y-auto py-1">
            {filteredChars.map((ch, idx) => {
              const actor = ch.casts?.[activeCast];

              return (
                <button
                  key={ch.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectName(ch.name);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-start gap-1.5 transition-colors ${
                    idx === activeIdx ? 'bg-zinc-800' : 'hover:bg-zinc-800/60'
                  }`}
                >
                  <span className="font-bold text-zinc-100 shrink-0">{ch.name}</span>
                  {actor ? (
                    <span className="text-[11px] text-zinc-300 shrink-0">· {actor}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-400/85 shrink-0">
                      <span>·</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      <span>{t('cast.unassignedActor')}</span>
                    </span>
                  )}
                  {ch.visualId && (
                    <span className="text-[11px] text-zinc-500 italic truncate">
                      · {ch.visualId}
                    </span>
                  )}
                </button>
              );
            })}

            {!exactMatchExists && draft.trim() && onAddCharacterToCast && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleAddQuickChar();
                }}
                className={`w-full px-2.5 py-2 text-left text-xs flex items-center gap-1.5 border-t border-zinc-800 text-[#409CFF] hover:bg-[#0A84FF]/10 ${
                  activeIdx === filteredChars.length ? 'bg-[#0A84FF]/15' : ''
                }`}
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-medium">
                  {t('cueSheet.addTargetToCast', { name: draft.trim() })}
                </span>
              </button>
            )}
          </div>
          {(value || isMixed) && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                selectName('');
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
