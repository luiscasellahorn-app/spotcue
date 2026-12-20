import React, { useState } from 'react';
import { Lock, Eye, RotateCcw, Save } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { formatDisplayDateTime } from '../../utils/dates.js';
import ModuleHeader from '../ui/ModuleHeader.jsx';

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
      <ModuleHeader
        layout="structured"
        title={t('versions.title')}
        subtitle={t('versions.subtitle')}
        badge={
          <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-mono text-zinc-300">
            {versions.length}
          </span>
        }
        actions={
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t('versions.saveNow')}</span>
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-3">
          {versions.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-8 text-center text-xs text-zinc-400">
              {t('versions.noVersions')}
            </div>
          ) : (
            versions.map((ver) => {
              const isCurrent = ver.id === project.currentVersionId;
              const isPreviewing = ver.id === previewVersionId;
              const dateStr = formatDisplayDateTime(ver.date, lang);
              const exportedStr = ver.exportedAt
                ? formatDisplayDateTime(ver.exportedAt, lang)
                : null;

              return (
                <div
                  key={ver.id}
                  className={`rounded-xl border p-4 bg-zinc-900 transition-colors ${
                    isPreviewing
                      ? 'border-amber-400/70'
                      : isCurrent
                        ? 'border-[#0A84FF]/50'
                        : 'border-zinc-800'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-bold text-zinc-100">
                          {ver.label}
                        </span>
                        {ver.tag && (
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-[11px] font-medium">
                            {ver.tag}
                          </span>
                        )}
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded bg-[#0A84FF]/15 border border-[#0A84FF]/35 text-[#409CFF] text-[10px] font-bold">
                            {t('versions.currentBadge')}
                          </span>
                        )}
                        {ver.isSealed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('versions.sealedBadge')}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 font-mono">
                        {dateStr}
                        {exportedStr && ` · ${t('versions.exportedAt', { date: exportedStr })}`}
                      </p>
                      {ver.notes && <p className="text-xs text-zinc-300 pt-1">{ver.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {confirmRestoreId === ver.id ? (
                        <div className="flex items-center gap-1.5 bg-amber-950/40 border border-amber-500/40 rounded-md px-2.5 py-1">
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
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('versions.previewReadOnly')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestoreClick(ver)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t('versions.restore')}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
