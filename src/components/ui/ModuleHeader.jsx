import React from 'react';

export default function ModuleHeader({
  title,
  subtitle = '',
  badge = null,
  subTabs = null,
  activeSubTab,
  onChangeSubTab,
  subTabsRight = null,
  actions = null,
  layout = 'structured'
}) {
  const hasTabs = Array.isArray(subTabs) && subTabs.length > 0;
  const containerClass = layout === 'structured' ? 'max-w-5xl mx-auto' : 'w-full';

  return (
    <header
      className={`no-print shrink-0 border-b border-zinc-800 bg-zinc-900/60 px-6 ${
        hasTabs ? 'pt-4 pb-0' : 'py-4'
      }`}
    >
      <div className={`${containerClass} flex flex-wrap items-center justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-extrabold text-zinc-50 tracking-tight truncate">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && <p className="text-[12.5px] text-zinc-400">{subtitle}</p>}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>

      {hasTabs && (
        <nav
          aria-label={title}
          className={`${containerClass} mt-3.5 flex flex-wrap items-end justify-between gap-4`}
        >
          <div className="flex items-center gap-7">
            {subTabs.map((tab) => {
              const isActive = tab.value === activeSubTab;
              if (tab.disabled) {
                return (
                  <span
                    key={tab.value}
                    title={tab.disabledReason || tab.title || ''}
                    aria-disabled="true"
                    className="relative inline-flex items-center gap-1.5 pb-2.5 text-[13px] font-semibold border-b-2 border-transparent -mb-px text-zinc-600 cursor-not-allowed select-none"
                  >
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="px-1.5 py-[1px] rounded border border-zinc-800 text-[9px] font-mono uppercase text-zinc-500 leading-tight">
                        {tab.badge}
                      </span>
                    )}
                  </span>
                );
              }
              return (
                <button
                  key={tab.value}
                  type="button"
                  title={tab.title || undefined}
                  onClick={() => onChangeSubTab?.(tab.value)}
                  className={`relative inline-flex items-center gap-2 pb-2.5 text-[13px] font-semibold transition-colors border-b-2 -mb-px rounded-t-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
                    isActive
                      ? 'text-white border-[#0A84FF]'
                      : 'text-zinc-400 hover:text-zinc-100 border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums ${
                        isActive
                          ? 'bg-[#0A84FF]/20 text-[#60A5FA]'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span className="px-1.5 py-[1px] rounded border border-zinc-700 text-[9px] font-mono uppercase text-zinc-400 leading-tight">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {subTabsRight && (
            <div className="pb-2 flex items-center gap-2 shrink-0">{subTabsRight}</div>
          )}
        </nav>
      )}
    </header>
  );
}
