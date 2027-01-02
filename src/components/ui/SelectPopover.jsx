import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search, Plus } from 'lucide-react';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

export default function SelectPopover({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  disabled = false,
  disabledReason = '',
  searchable = false,
  searchPlaceholder = 'Search...',
  onCreateOption = null,
  createOptionLabel = '',
  emptyActionLabel = '',
  onEmptyAction = null,
  className = '',
  align = 'left',
  size = 'md'
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 200, openUp: false });
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const showSearch = searchable || Boolean(onCreateOption) || options.length > 15;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        String(o.label || '')
          .toLowerCase()
          .includes(q) ||
        String(o.sublabel || '')
          .toLowerCase()
          .includes(q)
    );
  }, [options, query]);

  const hasExactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return options.some((o) => String(o.label || '').trim().toLowerCase() === q);
  }, [options, query]);

  const updatePosition = useCallback(() => {
    if (!rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 340 && rect.top > 340;
    const menuWidth = Math.max(rect.width, 200);
    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8));

    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left,
      width: menuWidth,
      openUp
    });
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e) => {
      const inTrigger = rootRef.current && rootRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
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

  useEffect(() => {
    if (open && showSearch) {
      setTimeout(() => searchRef.current?.focus(), 10);
    }
    if (!open) {
      setQuery('');
    }
  }, [open, showSearch]);

  const btnPad = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        title={disabled && disabledReason ? disabledReason : undefined}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 rounded-md bg-zinc-950 border transition-colors text-left disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${btnPad} ${
          open
            ? 'border-[#0A84FF] text-zinc-100'
            : 'border-zinc-800 hover:border-zinc-700 text-zinc-200'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotColor &&
            (selectedOption.dotDiffused ? (
              <FrameSwatch hex={selectedOption.dotColor} diffused sizeClass="w-2.5 h-2.5" />
            ) : (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: selectedOption.dotColor }}
              />
            ))}
          <span className={`truncate ${selectedOption ? 'text-zinc-100' : 'text-zinc-500'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#0A84FF]' : ''
          }`}
        />
      </button>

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
              width: `${coords.width}px`,
              zIndex: 9999
            }}
            className="rounded-lg bg-zinc-900 border border-zinc-700/90 shadow-2xl overflow-hidden"
          >
            {showSearch && (
              <div className="p-1.5 border-b border-zinc-800 flex items-center gap-1.5 bg-zinc-950/60">
                <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0 ml-1" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === 'Enter' &&
                      onCreateOption &&
                      query.trim() &&
                      !hasExactMatch
                    ) {
                      e.preventDefault();
                      onCreateOption(query.trim());
                      setOpen(false);
                    }
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none py-0.5"
                />
              </div>
            )}

            <div className="max-h-80 overflow-y-auto p-1 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <div className="px-2.5 py-2 text-[11px] text-zinc-500 text-center">—</div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => {
                        onChange?.(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-left transition-colors ${
                        isSelected
                          ? 'bg-[#0A84FF]/15 text-zinc-100 font-semibold'
                          : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {opt.dotColor &&
                          (opt.dotDiffused ? (
                            <FrameSwatch hex={opt.dotColor} diffused sizeClass="w-2.5 h-2.5" />
                          ) : (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: opt.dotColor }}
                            />
                          ))}
                        <span className="min-w-0">
                          <span className="block truncate">{opt.label}</span>
                          {opt.sublabel && (
                            <span className="block text-[10px] text-zinc-500 truncate">
                              {opt.sublabel}
                            </span>
                          )}
                        </span>
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            {onCreateOption && query.trim() && !hasExactMatch ? (
              <div className="p-1 border-t border-zinc-800 bg-zinc-950/70">
                <button
                  type="button"
                  onClick={() => {
                    onCreateOption(query.trim());
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 transition-colors text-left"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {createOptionLabel ? `${createOptionLabel} ` : ''}&ldquo;{query.trim()}&rdquo;
                  </span>
                </button>
              </div>
            ) : !query.trim() && onEmptyAction && emptyActionLabel ? (
              <div className="p-1 border-t border-zinc-800 bg-zinc-950/70">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onEmptyAction();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-zinc-300 hover:bg-zinc-800/80 hover:text-zinc-100 transition-colors text-left"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0A84FF] shrink-0" />
                  <span className="truncate">{emptyActionLabel}</span>
                </button>
              </div>
            ) : null}
          </div>,
          document.body
        )}
    </div>
  );
}
