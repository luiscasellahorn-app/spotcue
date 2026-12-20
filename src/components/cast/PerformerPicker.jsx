import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, Plus, UserX, Check } from 'lucide-react';
import { getInitials } from '../../utils/castModel';

export function PerformerAvatar({ performer, size = 20 }) {
  const name = performer?.name || '';
  if (performer?.avatarImage) {
    return (
      <img
        src={performer.avatarImage}
        alt={name}
        style={{ width: size, height: size }}
        className="rounded-full object-cover shrink-0 border border-zinc-700/80 bg-zinc-900"
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.4)) }}
      className="rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold flex items-center justify-center shrink-0 select-none uppercase"
    >
      {getInitials(name, '?')}
    </span>
  );
}

export default function PerformerPicker({
  value = '',
  performers = [],
  archivedPerformerNames = null,
  archivedGroupLabel = '',
  disabled = false,
  placeholder,
  unassignedLabel,
  searchPlaceholder,
  createLabelPrefix = 'Performer',
  onChange,
  onCreatePerformer,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 220, openUp: false });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const selectedPerformer = useMemo(
    () => performers.find((p) => p.name === value) || null,
    [performers, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return performers;
    return performers.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.role || '').toLowerCase().includes(q) ||
        (p.contractTag || '').toLowerCase().includes(q)
    );
  }, [performers, query]);

  const { activePerformers, archivedOnlyPerformers } = useMemo(() => {
    if (!archivedPerformerNames || archivedPerformerNames.size === 0) {
      return { activePerformers: filtered, archivedOnlyPerformers: [] };
    }
    const active = [];
    const archived = [];
    filtered.forEach((p) => {
      const key = String(p.name || '').trim().toLowerCase();
      if (archivedPerformerNames.has(key) && p.name !== value) {
        archived.push(p);
      } else {
        active.push(p);
      }
    });
    return { activePerformers: active, archivedOnlyPerformers: archived };
  }, [filtered, archivedPerformerNames, value]);

  const exactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return performers.some((p) => (p.name || '').trim().toLowerCase() === q);
  }, [performers, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setShowArchived(false);
      return;
    }
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = Math.max(rect.width, 230);
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 250 && rect.top > 250;
      const left = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - menuWidth - 8)
      );
      setCoords({
        top: openUp ? rect.top - 4 : rect.bottom + 4,
        left,
        width: menuWidth,
        openUp,
      });
    };

    updatePosition();
    const timer = setTimeout(() => inputRef.current?.focus(), 10);

    const handleDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('mousedown', handleDown);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  const handleSelect = (name) => {
    onChange?.(name);
    setOpen(false);
  };

  const handleQuickCreate = () => {
    const clean = query.trim();
    if (!clean || disabled) return;
    if (onCreatePerformer) {
      onCreatePerformer(clean);
    } else {
      onChange?.(clean);
    }
    setOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-left text-xs transition-colors ${
          disabled
            ? 'bg-zinc-900/40 border-zinc-800/80 text-zinc-500 cursor-not-allowed'
            : open
            ? 'bg-zinc-900 border-sky-500/70 text-zinc-100'
            : 'bg-zinc-950/90 border-zinc-800 hover:border-zinc-700 text-zinc-200'
        } ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {value ? (
            <>
              <PerformerAvatar performer={selectedPerformer || { name: value }} size={18} />
              <span className="truncate font-medium text-zinc-100">{value}</span>
              {selectedPerformer?.role && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0 hidden sm:inline">
                  {selectedPerformer.role}
                </span>
              )}
            </>
          ) : (
            <>
              <UserX className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
              <span className="truncate text-zinc-500 italic">
                {unassignedLabel || placeholder || 'Unassigned'}
              </span>
            </>
          )}
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            data-spotcue-select-portal="true"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.openUp ? 'translateY(-100%)' : 'none',
              zIndex: 9999,
            }}
            className="bg-zinc-950 border border-zinc-700/90 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-72"
          >
            <div className="p-1.5 border-b border-zinc-800 flex items-center gap-1.5 bg-zinc-900/60">
              <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0 ml-1" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim() && !exactMatch) {
                    e.preventDefault();
                    handleQuickCreate();
                  }
                }}
                placeholder={searchPlaceholder || 'Search...'}
                className="w-full bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none py-0.5"
              />
            </div>

            <div className="overflow-y-auto py-1 flex-1">
              <button
                type="button"
                onClick={() => handleSelect('')}
                className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                  !value
                    ? 'bg-zinc-800/80 text-zinc-100'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <UserX className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <span className="italic truncate">{unassignedLabel || 'Unassigned'}</span>
                </span>
                {!value && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
              </button>

              {activePerformers.map((p) => {
                const isSelected = p.name === value;
                return (
                  <button
                    key={p.id || p.name}
                    type="button"
                    onClick={() => handleSelect(p.name)}
                    className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-sky-500/15 text-sky-200'
                        : 'text-zinc-200 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PerformerAvatar performer={p} size={20} />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{p.name}</div>
                        {(p.role || p.contractTag) && (
                          <div className="text-[10px] text-zinc-500 truncate">
                            {[p.role, p.contractTag].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                  </button>
                );
              })}

              {archivedOnlyPerformers.length > 0 && (
                <div className="mt-1 border-t border-zinc-800/80 pt-1">
                  {query.trim() ? (
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      {archivedGroupLabel || `From archived casts (${archivedOnlyPerformers.length})`}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowArchived((v) => !v)}
                      className="w-full px-2.5 py-1.5 text-left text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">
                        {archivedGroupLabel || `From archived casts (${archivedOnlyPerformers.length})`}
                      </span>
                      <ChevronDown
                        className={`w-3 h-3 shrink-0 transition-transform ${
                          showArchived ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}

                  {(showArchived || Boolean(query.trim())) &&
                    archivedOnlyPerformers.map((p) => {
                      const isSelected = p.name === value;
                      return (
                        <button
                          key={p.id || p.name}
                          type="button"
                          onClick={() => handleSelect(p.name)}
                          className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-sky-500/15 text-sky-200'
                              : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <PerformerAvatar performer={p} size={20} />
                            <div className="min-w-0">
                              <div className="truncate font-medium">{p.name}</div>
                              {(p.role || p.contractTag) && (
                                <div className="text-[10px] text-zinc-500 truncate">
                                  {[p.role, p.contractTag].filter(Boolean).join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                        </button>
                      );
                    })}
                </div>
              )}

              {query.trim() && !exactMatch && (
                <button
                  type="button"
                  onClick={handleQuickCreate}
                  className="w-full px-2.5 py-2 text-left text-xs flex items-center gap-2 text-emerald-300 hover:bg-emerald-500/10 border-t border-zinc-800/80 mt-0.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-medium">
                    {createLabelPrefix} &ldquo;{query.trim()}&rdquo;
                  </span>
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
