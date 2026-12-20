import React from 'react';
import { Check, Copy } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

/**
 * Per-card bottom-right buffered Apply / Apply to All Spots footer.
 * Persistent data-driven states:
 * - Clean + Synced All: emerald "Applied to all spots" badge + "Changes applied" badge
 * - Clean + Custom: "Apply to all spots" button + "Changes applied" badge
 * - Dirty: "Discard" + (optional "Apply to all spots") + primary "Apply" button
 */
export default function BlockApplyFooter({
  isDirty = false,
  isReadOnly = false,
  canApplyAll = false,
  isSyncedAll = false,
  onApply,
  onApplyAll,
  onDiscard
}) {
  const { t } = useLang();

  if (isReadOnly) return null;

  return (
    <div className="border-t border-zinc-800/80 pt-3 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="min-w-0">
        {isDirty && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
            <span>{t('followspots.pendingBlockHint')}</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap justify-end">
        {isDirty && onDiscard && (
          <button
            type="button"
            onClick={onDiscard}
            className="px-2.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-medium text-zinc-200 transition-colors"
          >
            {t('settings.discardChanges')}
          </button>
        )}

        {canApplyAll && (
          !isDirty && isSyncedAll ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{t('followspots.appliedAllSpotsBadge')}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onApplyAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition-colors"
            >
              <Copy className="w-3 h-3 text-zinc-400" />
              <span>{t('followspots.applyAllSpotsBtn')}</span>
            </button>
          )
        )}

        {isDirty ? (
          <button
            type="button"
            onClick={onApply}
            className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-[11px] font-semibold text-white transition-colors"
          >
            {t('followspots.applyBtn')}
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-800/60 border border-zinc-800 text-[11px] font-medium text-zinc-400 cursor-default"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t('followspots.appliedBadge')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
