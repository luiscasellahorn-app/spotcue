import React, { useState, useEffect } from 'react';
import { X, Lock, ShieldCheck, Printer, Download } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { getNextVersionNumbers } from '../../utils/versioning.js';

export default function ExportSealModal({
  isOpen,
  project,
  isDirty,
  exportLabel,
  actionKind = 'print',
  onClose,
  onConfirmSeal,
  onConfirmDraft
}) {
  const { t } = useLang();
  const [tag, setTag] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTag('');
    }
  }, [isOpen]);

  if (!isOpen || !project) return null;

  const isPrintAction = actionKind === 'print';
  const versions = project.versions || [];
  const currentVer = versions.find((v) => v.id === project.currentVersionId) || null;
  const nextMinorLabel = getNextVersionNumbers(versions, 'minor').label;
  const targetLabel = isDirty || !currentVer ? nextMinorLabel : currentVer.label;
  const needsConsolidation = isDirty || !currentVer || !currentVer.isSealed;

  let explanation = '';
  if (isDirty || !currentVer) {
    explanation = t('versions.sealExplanationDirty', { nextLabel: nextMinorLabel });
  } else if (currentVer.isSealed) {
    explanation = t('versions.sealExplanationAlreadySealed', { label: currentVer.label });
  } else {
    explanation = t('versions.sealExplanationClean', { label: currentVer.label });
  }

  const primaryLabel = needsConsolidation
    ? isPrintAction
      ? t('versions.sealAndPrintAction', { label: targetLabel })
      : t('versions.sealAndExportAction', { label: targetLabel })
    : isPrintAction
      ? t('versions.printAlreadySealedAction', { label: targetLabel })
      : t('versions.exportAlreadySealedAction', { label: targetLabel });

  const draftLabel = isPrintAction ? t('versions.draftPrintBtn') : t('versions.draftExportBtn');
  const draftDesc = isPrintAction ? t('versions.draftPrintDesc') : t('versions.draftExportDesc');

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirmSeal({ tag: tag.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-zinc-100">
              {isPrintAction ? t('versions.sealModalTitle') : t('versions.exportSealModalTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cueSheet.cancel')}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 font-mono text-[11px] text-zinc-300">
            <span>{project.title}</span>
            {exportLabel && (
              <>
                <span className="text-zinc-600">·</span>
                <span>{exportLabel}</span>
              </>
            )}
            {project.activeCast && (
              <>
                <span className="text-zinc-600">·</span>
                <span>{project.activeCast}</span>
              </>
            )}
          </div>

          <p className="text-zinc-300 leading-relaxed">{explanation}</p>

          {needsConsolidation && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('versions.tagLabel')}
              </label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder={t('versions.tagPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
          )}

          <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/30 p-2.5 flex items-start gap-2 text-[11px] text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{t('print.privacyNotice')}</span>
          </div>

          {needsConsolidation && onConfirmDraft && (
            <div className="rounded-lg bg-zinc-950/80 border border-zinc-800 p-2.5 space-y-0.5 text-[11px]">
              <div className="font-semibold text-zinc-200">{t('versions.draftModeTitle')}</div>
              <p className="text-zinc-400 leading-relaxed">{draftDesc}</p>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex flex-wrap items-center justify-between gap-2">
          {needsConsolidation && onConfirmDraft ? (
            <button
              type="button"
              onClick={onConfirmDraft}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors"
            >
              {isPrintAction ? (
                <Printer className="w-3.5 h-3.5 text-zinc-300" />
              ) : (
                <Download className="w-3.5 h-3.5 text-zinc-300" />
              )}
              <span>{draftLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300"
            >
              {t('cueSheet.cancel')}
            </button>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors ml-auto"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{primaryLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
