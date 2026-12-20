import React from 'react';
import { Check } from 'lucide-react';

export default function CardStatusBadges({
  isDirty = false,
  isReadOnly = false,
  showSync = false,
  isSyncedAll = false,
  t
}) {
  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      {showSync && (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
            isSyncedAll
              ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
              : 'bg-zinc-800/80 border-zinc-700 text-zinc-300'
          }`}
        >
          <span>
            {isSyncedAll ? `✓ ${t('followspots.syncedAllSpots')}` : t('followspots.customPerSpot')}
          </span>
        </span>
      )}
      {!isReadOnly && (
        isDirty ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border bg-amber-500/15 border-amber-500/40 text-[10px] font-semibold text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
            <span>{t('followspots.pendingBlockHint')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border bg-emerald-500/10 border-emerald-500/25 text-[10px] font-semibold text-emerald-300">
            <Check className="w-3 h-3 shrink-0" />
            <span>{t('followspots.appliedBadge')}</span>
          </span>
        )
      )}
    </div>
  );
}
