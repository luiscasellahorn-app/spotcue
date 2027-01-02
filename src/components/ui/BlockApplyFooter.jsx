import React from 'react';
import { Copy } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

/**
 * Per-card bottom-right buffered Apply / Apply to All Spots footer.
 * Clean state omits redundant "Changes applied" badges; renders only
 * "Apply to all spots" when applicable, or null otherwise.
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

  const showApplyAllBtn = canApplyAll && (isDirty || !isSyncedAll);
  if (!isDirty && !showApplyAllBtn) return null;

  return (
    <div className="border-t border-zinc-800/80 pt-3 mt-3 flex flex-wrap items-center justify-end gap-2 text-xs">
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

        {showApplyAllBtn && (
          <button
            type="button"
            onClick={onApplyAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition-colors"
          >
            <Copy className="w-3 h-3 text-zinc-400" />
            <span>{t('followspots.applyAllSpotsBtn')}</span>
          </button>
        )}

        {isDirty && (
          <button
            type="button"
            onClick={onApply}
            className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-[11px] font-semibold text-white transition-colors"
          >
            {t('followspots.applyBtn')}
          </button>
        )}
      </div>
    </div>
  );
}
