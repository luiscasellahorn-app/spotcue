import React, { useState, useMemo } from 'react';
import { Search, Plus } from 'lucide-react';
import leeFilters from '../../data/leeFilters.json';
import roscoFilters from '../../data/roscoFilters.json';
import { useLang } from '../../i18n/LangContext.jsx';

export default function GelCatalogGrid3Col({ onAddGel, disabled = false }) {
  const { t } = useLang();
  const [brandFilter, setBrandFilter] = useState('ALL'); // 'ALL' | 'LEE' | 'Rosco'
  const [search, setSearch] = useState('');

  const filteredGels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      brandFilter === 'LEE'
        ? leeFilters
        : brandFilter === 'Rosco'
          ? roscoFilters
          : [...leeFilters, ...roscoFilters];

    if (!q) return base;
    return base.filter(
      (g) =>
        g.code.toLowerCase().includes(q) ||
        g.name.toLowerCase().includes(q) ||
        g.brand.toLowerCase().includes(q)
    );
  }, [brandFilter, search]);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
          {t('followspots.catalogTitle')} ({filteredGels.length})
        </h3>
        <div className="inline-flex rounded bg-zinc-950 border border-zinc-800 p-0.5 text-[11px]">
          {['ALL', 'LEE', 'Rosco'].map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setBrandFilter(brand)}
              className={`px-2.5 py-0.5 rounded font-semibold transition-colors ${
                brandFilter === brand
                  ? 'bg-[#0A84FF] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {brand === 'ALL' ? t('followspots.allBrands') : brand}
            </button>
          ))}
        </div>
      </div>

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

      {/* Compact 3-Column Grid with 28x28px swatch spanning 2 text lines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-1">
        {filteredGels.map((gel) => (
          <div
            key={`${gel.brand}-${gel.code}`}
            className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/90 hover:border-zinc-700 px-2 py-1.5 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-7 h-7 rounded-full border border-white/25 shrink-0 shadow-inner"
                style={{ backgroundColor: gel.hex }}
              />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-zinc-100">
                    {gel.code}
                  </span>
                  <span className="text-[9px] uppercase font-bold px-1 rounded bg-zinc-800 text-zinc-400">
                    {gel.brand}
                  </span>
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
              title={`Add ${gel.code} (${gel.name})`}
              className="w-6 h-6 rounded bg-zinc-900 hover:bg-[#0A84FF] border border-zinc-700 hover:border-[#0A84FF] flex items-center justify-center text-zinc-300 hover:text-white shrink-0 transition-colors disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
