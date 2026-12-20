import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function ResetDefaultsButton({
  isAtDefaults = false,
  isReadOnly = false,
  onReset,
  className = ''
}) {
  const { t } = useLang();

  if (isReadOnly) return null;

  return (
    <button
      type="button"
      disabled={isAtDefaults}
      onClick={() => !isAtDefaults && onReset?.()}
      title={isAtDefaults ? t('settings.atDefaultsTitle') : t('settings.restoreDefaultsTitle')}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors shrink-0 ${
        isAtDefaults
          ? 'border-transparent bg-transparent text-zinc-600 opacity-50 cursor-default'
          : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 hover:border-zinc-700 cursor-pointer'
      } ${className}`}
    >
      <RotateCcw className="w-3 h-3 shrink-0" />
      <span>{t('settings.restoreDefaults')}</span>
    </button>
  );
}
