import React, { useState, useMemo } from 'react';
import { Search, Plus, GripVertical } from 'lucide-react';
import leeFilters from '../../data/leeFilters.json';
import roscoFilters from '../../data/roscoFilters.json';
import { useLang } from '../../i18n/LangContext.jsx';
import FrameSwatch from './FrameSwatch.jsx';
import { isFrostItem } from '../../utils/tracking.js';

const OPEN_WHITE_GEL = Object.freeze({
  code: 'Open',
  brand: 'Open',
  name: 'Open White',
  hex: '#FFFFFF'
});

export default function GelCatalogGrid3Col({
  onAddGel,
  disabled = false,
  loadedFrames = [],
  customGels = [],
  onOpenCustomModal,
  compact = false
}) {
  const { t } = useLang();
  const [brandFilter, setBrandFilter] = useState('ALL'); // 'ALL' | 'LEE' | 'Rosco' | 'Custom'
  const [search, setSearch] = useState('');

  const slotByCode = useMemo(() => {
    const map = new Map();
    (loadedFrames || []).forEach((f) => {
      if (f?.code) map.set(String(f.code).trim().toLowerCase(), f.slot);
    });
    return map;
  }, [loadedFrames]);

  const filteredGels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      brandFilter === 'LEE'
        ? leeFilters
        : brandFilter === 'Rosco'
          ? roscoFilters
          : brandFilter === 'Custom'
            ? customGels
            : [OPEN_WHITE_GEL, ...customGels, ...leeFilters, ...roscoFilters];

    if (!q) return base;
    return base.filter(
      (g) =>
        g.code.toLowerCase().includes(q) ||
        g.name.toLowerCase().includes(q) ||
        g.brand.toLowerCase().includes(q)
    );
  }, [brandFilter, search, customGels]);

  const brandTabs = customGels.length > 0 ? ['ALL', 'LEE', 'Rosco', 'Custom'] : ['ALL', 'LEE', 'Rosco'];

  return (
    <div className={compact ? 'space-y-2' : 'rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 space-y-3'}>
      <div className={compact ? 'h-5 flex items-center justify-between gap-2' : 'flex flex-wrap items-center justify-between gap-2'}>
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 truncate">
          {compact ? t('followspots.colorLibraryColumn') : t('followspots.catalogTitle')} ({filteredGels.length})
        </h4>

        {!compact && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex rounded bg-zinc-950 border border-zinc-800 p-0.5 text-[11px]">
              {brandTabs.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setBrandFilter(brand)}
                  className={`px-2 py-0.5 rounded font-semibold transition-colors ${
                    brandFilter === brand
                      ? 'bg-[#0A84FF] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {brand === 'ALL'
                    ? t('followspots.allBrands')
                    : brand === 'Custom'
                      ? t('followspots.customBrandTab')
                      : brand}
                </button>
              ))}
            </div>

            {!disabled && onOpenCustomModal && (
              <button
                type="button"
                onClick={onOpenCustomModal}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200"
              >
                <Plus className="w-3 h-3 text-[#0A84FF]" />
                <span>{t('followspots.addCustomColorBtn')}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {compact ? (
        <div className="h-[30px] flex items-center gap-1.5">
          <div className="relative flex-1 min-w-[100px]">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('followspots.searchGelShortPlaceholder')}
              className="w-full h-[28px] bg-zinc-950 border border-zinc-800 rounded-md pl-7 pr-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          <div className="inline-flex items-center rounded bg-zinc-950 border border-zinc-800 p-0.5 text-[10.5px] shrink-0">
            {brandTabs.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => setBrandFilter(brand)}
                className={`px-1.5 py-0.5 rounded font-semibold transition-colors ${
                  brandFilter === brand
                    ? 'bg-[#0A84FF] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {brand === 'ALL'
                  ? t('followspots.allBrands')
                  : brand === 'Custom'
                    ? t('followspots.customBrandTab')
                    : brand}
              </button>
            ))}
          </div>

          {!disabled && onOpenCustomModal && (
            <button
              type="button"
              onClick={onOpenCustomModal}
              className="inline-flex items-center gap-1 px-2 h-[28px] rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 shrink-0"
            >
              <Plus className="w-3 h-3 text-[#0A84FF]" />
              <span>{t('followspots.addCustomColorBtn')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('followspots.searchGelPlaceholder')}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
          />
        </div>
      )}

      <div
        className={`grid gap-1.5 overflow-y-auto pr-1 ${
          compact
            ? 'grid-cols-1 sm:grid-cols-2 max-h-[300px]'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-h-[300px]'
        }`}
      >
        {filteredGels.map((gel) => {
          const loadedSlot = slotByCode.get(String(gel.code).trim().toLowerCase());
          return (
            <div
              key={`${gel.brand}-${gel.code}`}
              draggable={!disabled}
              onDragStart={(e) => {
                if (disabled) return;
                e.dataTransfer.setData('application/x-spotcue-gel', JSON.stringify(gel));
                e.dataTransfer.effectAllowed = 'copy';
              }}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 transition-colors ${
                loadedSlot
                  ? 'border-emerald-500/35 bg-emerald-950/15'
                  : 'border-zinc-800 bg-zinc-950/90 hover:border-zinc-700'
              } ${!disabled ? 'cursor-grab active:cursor-grabbing' : ''}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {!disabled && (
                  <GripVertical className="w-3 h-3 text-zinc-600 shrink-0" />
                )}
                <FrameSwatch
                  hex={gel.hex}
                  hex2={gel.hex2 || ''}
                  refImage={gel.refImage || ''}
                  diffused={isFrostItem(gel)}
                  sizeClass="w-6 h-6"
                />
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-zinc-100 truncate">
                      {gel.code}
                    </span>
                    {loadedSlot && (
                      <span className="text-[9px] font-mono font-bold px-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                        ✓ {loadedSlot}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate mt-0.5" title={gel.name}>
                    {gel.name}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => onAddGel(gel)}
                title={`Assign ${gel.code} (${gel.name})`}
                className="w-6 h-6 rounded bg-zinc-900 hover:bg-[#0A84FF] border border-zinc-700 hover:border-[#0A84FF] flex items-center justify-center text-zinc-300 hover:text-white shrink-0 transition-colors disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
