import React from 'react';
import SegmentedControl from './SegmentedControl.jsx';

export default function ModuleHeader({
  title,
  subtitle = '',
  badge = null,
  subTabs = null,
  activeSubTab,
  onChangeSubTab,
  actions = null,
  layout = 'structured'
}) {
  return (
    <header className="no-print shrink-0 border-b border-zinc-800 bg-zinc-900/60 px-6 py-3.5">
      <div
        className={`${
          layout === 'structured' ? 'max-w-5xl mx-auto' : 'w-full'
        } flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-base font-bold text-zinc-100 tracking-tight truncate">
              {title}
            </h1>
            {badge}
            {Array.isArray(subTabs) && subTabs.length > 0 && (
              <SegmentedControl
                size="sm"
                value={activeSubTab}
                onChange={onChangeSubTab}
                options={subTabs}
              />
            )}
          </div>
          {subtitle && <p className="text-xs text-zinc-400">{subtitle}</p>}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </header>
  );
}
