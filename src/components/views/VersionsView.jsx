import React, { useState } from 'react';
import { Eye, RotateCcw, Save } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { formatDisplayDateTime } from '../../utils/dates.js';

export default function VersionsView({
  project,
  isDirty,
  previewVersionId,
  onOpenSaveModal,
  onPreviewVersion,
  onRestoreVersion
}) {
  const { lang, t } = useLang();
  const [confirmRestoreId, setConfirmRestoreId] = useState(null);

  if (!project) return null;
  const versions = project.versions || [];

  const handleRestoreClick = (ver) => {
    if (isDirty) {
      setConfirmRestoreId(ver.id);
    } else {
      onRestoreVersion(ver.id);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <header className="no-print shrink-0 border-b border-zinc-800 bg-zinc-900/60 px-6 py-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-extrabold text-zinc-50 tracking-tight">
                {t('versions.title')}
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-mono tabular-nums text-zinc-300">
                {versions.length}
              </span>
            </div>
            <p className="text-[12.5px] text-zinc-400">{t('versions.subtitle')}</p>
          </div>

          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t('versions.saveNow')}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto">
          {versions.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-8 text-center text-xs text-zinc-400">
              {t('versions.noVersions')}
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 divide-y divide-zinc-800/80 overflow-hidden">
              {versions.map((ver) => {
                const isCurrent = ver.id === project.currentVersionId;
                const isPreviewing = ver.id === previewVersionId;
                const restoreDisabled = isCurrent && !isDirty;
                const dateStr = formatDisplayDateTime(ver.date, lang);
                const exportedStr = ver.exportedAt
                  ? formatDisplayDateTime(ver.exportedAt, lang)
                  : null;

                return (
                  <div
                    key={ver.id}
                    className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                      isPreviewing
                        ? 'bg-amber-500/5 shadow-[inset_2px_0_0_#FBBF24]'
                        : isCurrent
                          ? 'bg-[#0A84FF]/[0.05] shadow-[inset_2px_0_0_#0A84FF]'
                          : ''
                    }`}
                  >
                    <span className="font-mono text-sm font-extrabold tabular-nums text-zinc-100 sm:w-14 shrink-0">
                      {ver.label}
                    </span>

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded bg-[#0A84FF]/15 border border-[#0A84FF]/35 text-[#60A5FA] text-[10px] font-bold">
                            {t('versions.currentBadge')}
                          </span>
                        )}
                        {ver.isSealed && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                            {t('versions.sealedBadge')}
                          </span>
                        )}
                        {ver.tag && (
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-[11px] font-medium">
                            {ver.tag}
                          </span>
                        )}
                        <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
                          {dateStr}
                          {exportedStr && ` · ${t('versions.exportedAt', { date: exportedStr })}`}
                        </span>
                      </div>
                      {ver.notes && <p className="text-xs text-zinc-300">{ver.notes}</p>}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {confirmRestoreId === ver.id ? (
                        <div className="flex items-center gap-1.5 bg-amber-950/40 border border-amber-500/40 rounded-md px-2 py-1">
                          <span className="text-[11px] text-amber-200">
                            {t('versions.confirmRestore', { label: ver.label })}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onRestoreVersion(ver.id);
                              setConfirmRestoreId(null);
                            }}
                            className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold"
                          >
                            {t('cueSheet.confirm')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreId(null)}
                            className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px]"
                          >
                            {t('cueSheet.cancel')}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onPreviewVersion(ver.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[11.5px] font-medium text-zinc-200 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('versions.previewShort')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={restoreDisabled}
                            title={
                              restoreDisabled
                                ? t('versions.restoreCurrentDisabledHint')
                                : t('versions.restore')
                            }
                            onClick={() => handleRestoreClick(ver)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11.5px] font-medium text-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('versions.restore')}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
