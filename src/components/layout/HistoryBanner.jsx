import React from 'react';
import { Eye, RotateCcw, ArrowLeft } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function HistoryBanner({ version, onRestore, onExitPreview }) {
  const { t } = useLang();
  if (!version) return null;

  const tagPart = version.tag ? ` (${version.tag})` : '';

  return (
    <div className="no-print bg-amber-500/15 border-b border-amber-500/40 px-4 py-1.5 flex items-center justify-between gap-3 text-xs text-amber-200 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Eye className="w-4 h-4 text-amber-400 shrink-0" />
        <span className="font-medium truncate">
          {t('app.readOnlyViewing', { version: version.label, tag: tagPart })}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onRestore(version.id)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-[11px] transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{t('app.restoreVersion')}</span>
        </button>
        <button
          type="button"
          onClick={onExitPreview}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-medium text-[11px] transition-colors"
        >
          <ArrowLeft className="w-3 h-3" />
          <span>{t('app.backToDraft')}</span>
        </button>
      </div>
    </div>
  );
}
