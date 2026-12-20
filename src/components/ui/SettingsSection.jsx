import React from 'react';

export default function SettingsSection({
  title,
  description = '',
  badge = null,
  headerRight = null,
  danger = false,
  children
}) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start py-5 first:pt-0 border-b border-zinc-800/80 last:border-b-0">
      <div className="md:col-span-4 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2
            className={`text-xs font-bold uppercase tracking-wider ${
              danger ? 'text-rose-400' : 'text-zinc-200'
            }`}
          >
            {title}
          </h2>
          {badge}
        </div>
        {description && (
          <p className="text-xs text-zinc-400 leading-relaxed">{description}</p>
        )}
      </div>

      <div
        className={`md:col-span-8 rounded-xl border ${
          danger ? 'border-rose-500/30' : 'border-zinc-800'
        } bg-zinc-900 p-4 sm:p-5 space-y-4 text-xs`}
      >
        {headerRight && (
          <div className="flex items-center justify-end pb-2.5 border-b border-zinc-800/80">
            {headerRight}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
