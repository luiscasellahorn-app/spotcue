import React from 'react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function SettingsApplyBar({
  isDirty = false,
  isReadOnly = false,
  error = '',
  onApply,
  onDiscard
}) {
  const { t } = useLang();

  if (isReadOnly || (!isDirty && !error)) return null;

  return (
    <div className="no-print shrink-0 border-t border-zinc-800 bg-zinc-900/85 px-6 py-3">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="min-w-0">
          {error ? (
            <span className="text-rose-400 font-medium">{error}</span>
          ) : (
            <span className="inline-flex items-center gap-2 text-amber-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              <span>{t('settings.unsavedSettingsHint')}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDirty && onDiscard && (
            <button
              type="button"
              onClick={onDiscard}
              className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
            >
              {t('settings.discardChanges')}
            </button>
          )}

          {isDirty && (
            <button
              type="button"
              disabled={Boolean(error)}
              onClick={onApply}
              className="px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors"
            >
              {t('settings.applyChanges')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
