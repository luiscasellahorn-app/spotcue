import React, { useRef, useState } from 'react';
import { Upload, Download, Link2, AlertTriangle, Loader2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  parseDelimitedText,
  parseHtmlTableToRows,
  buildSpotcueCsvTemplate
} from '../../utils/importReaders.js';

export default function ImportSpreadsheetsStep({
  onSelectFile,
  onLoadedRows,
  onLoadGoogleSheet,
  errorMsg = '',
  isLoadingSheet = false,
  sheetPrivateError = false
}) {
  const { lang, t } = useLang();
  const fileRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [localError, setLocalError] = useState('');

  const handleDownloadTemplate = () => {
    const csv = buildSpotcueCsvTemplate(lang);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = lang === 'es' ? 'spotcue_plantilla.csv' : 'spotcue_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePasteEvent = (e) => {
    const html = e.clipboardData?.getData('text/html');
    if (html && /<table[\s>]/i.test(html)) {
      const tableRows = parseHtmlTableToRows(html);
      if (tableRows.length >= 2) {
        e.preventDefault();
        setLocalError('');
        onLoadedRows({
          kind: 'paste',
          fileName: lang === 'es' ? 'tabla-pegada' : 'pasted-table',
          sheets: [{ name: lang === 'es' ? 'Tabla pegada' : 'Pasted table', rows: tableRows }]
        });
      }
    }
  };

  const handleReadPaste = () => {
    const rows = parseDelimitedText(pasteText);
    if (rows.length < 2) {
      setLocalError(t('importModule.pasteEmpty'));
      return;
    }
    setLocalError('');
    onLoadedRows({
      kind: 'paste',
      fileName: lang === 'es' ? 'celdas-pegadas' : 'pasted-cells',
      sheets: [{ name: lang === 'es' ? 'Celdas pegadas' : 'Pasted cells', rows }]
    });
  };

  const handleSubmitSheetsUrl = (e) => {
    e.preventDefault();
    if (!sheetsUrl.trim()) return;
    setLocalError('');
    onLoadGoogleSheet(sheetsUrl.trim());
  };

  const shownError = localError || errorMsg;

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {shownError && (
          <div className="rounded-lg bg-rose-950/35 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{shownError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: File dropzone + Paste */}
          <section className="lg:col-span-7 bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-zinc-100">
                {t('importModule.sourceFileTitle')}
              </h2>
              <p className="text-xs text-zinc-400">{t('importModule.sourceFileHelp')}</p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) onSelectFile(file);
              }}
              className={`border-2 border-dashed rounded-xl p-6 text-center space-y-3 transition-colors ${
                dragging
                  ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                  : 'border-zinc-700 hover:border-[#0A84FF]/70 bg-zinc-950/60'
              }`}
            >
              <div className="w-10 h-10 mx-auto rounded-lg bg-[#0A84FF]/15 border border-[#0A84FF]/30 flex items-center justify-center text-[#60A5FA]">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-zinc-100">
                  {t('importModule.dropTitle')}
                </p>
                <p className="text-[11px] text-zinc-400">{t('importModule.dropHint')}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv,.txt,.docx,.json,.spotcue,.pdf,image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onSelectFile(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('importModule.dropBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{t('importModule.downloadTemplate')}</span>
                </button>
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-4 space-y-2">
              <div className="space-y-0.5">
                <label className="block text-xs font-semibold text-zinc-200">
                  {t('importModule.pasteTitle')}
                </label>
                <p className="text-[11px] text-zinc-400">{t('importModule.pasteHelp')}</p>
              </div>
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                onPaste={handlePasteEvent}
                placeholder={t('importModule.pastePlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 font-mono text-[11px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
              <div>
                <button
                  type="button"
                  onClick={handleReadPaste}
                  className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors"
                >
                  {t('importModule.loadPasted')}
                </button>
              </div>
            </div>
          </section>

          {/* Right: Google Sheets Link */}
          <section className="lg:col-span-5 bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Link2 className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-zinc-100">
                {t('importModule.sheetsTitle')}
              </h2>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              {t('importModule.sheetsHelp')}
            </p>

            <form onSubmit={handleSubmitSheetsUrl} className="flex items-center gap-2">
              <input
                type="url"
                value={sheetsUrl}
                onChange={(e) => setSheetsUrl(e.target.value)}
                placeholder={t('importModule.sheetsPlaceholder')}
                className="flex-1 min-w-0 h-8 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
              <button
                type="submit"
                disabled={isLoadingSheet || !sheetsUrl.trim()}
                className="h-8 px-3 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white shrink-0 inline-flex items-center gap-1.5 transition-colors"
              >
                {isLoadingSheet && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isLoadingSheet
                    ? t('importModule.sheetsLoading')
                    : t('importModule.sheetsLoadBtn')}
                </span>
              </button>
            </form>

            {sheetPrivateError && (
              <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 p-3 space-y-1">
                <p className="text-xs font-bold text-amber-300">
                  {t('importModule.sheetsPrivateTitle')}
                </p>
                <p className="text-[11px] text-amber-100/90 leading-relaxed">
                  {t('importModule.sheetsPrivateMsg')}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
