import React, { useState, useRef } from 'react';
import { HardDriveDownload, Download, Upload, RotateCcw, Database } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  exportBackup,
  importBackup,
  estimateSizeKB,
  isIndexedDBAvailable
} from '../../utils/storage.js';

export default function BackupsView({
  workspace,
  onRestoreWorkspace,
  onResetDemoWorkspace
}) {
  const { t } = useLang();
  const fileRef = useRef(null);
  const [pendingRestore, setPendingRestore] = useState(null); // { fileName, workspace }
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleDownloadBackup = () => {
    const json = exportBackup(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `spotcue_backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsedWs = importBackup(text);
      setPendingRestore({ fileName: file.name, workspace: parsedWs });
      setFeedback(null);
    } catch {
      setFeedback({ type: 'error', text: t('settings.restoreError') });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            <HardDriveDownload className="w-5 h-5 text-[#0A84FF]" />
            <span>{t('settings.backupsTitle')}</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('settings.backupsSubtitle')}</p>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              feedback.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Workspace Summary */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('settings.workspaceStats')}
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-[10px] font-medium text-emerald-300">
              <Database className="w-3 h-3 text-emerald-400" />
              <span>
                {t('settings.storageEngineLabel')}:{' '}
                {isIndexedDBAvailable()
                  ? t('settings.storageEngineIndexedDB')
                  : t('settings.storageEngineLocal')}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-3">
              <div className="text-xl font-mono font-black text-zinc-100">
                {workspace.projects.length}
              </div>
              <div className="text-[11px] text-zinc-400">{t('settings.totalProjects')}</div>
            </div>
            <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-3">
              <div className="text-xl font-mono font-black text-zinc-100">
                {workspace.operators.length}
              </div>
              <div className="text-[11px] text-zinc-400">{t('settings.totalOperators')}</div>
            </div>
            <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-3">
              <div className="text-xl font-mono font-black text-sky-400">
                ~{estimateSizeKB(workspace)} KB
              </div>
              <div className="text-[11px] text-zinc-400">{t('settings.workspaceSize')}</div>
            </div>
            <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-3">
              <div className="text-xl font-mono font-black text-emerald-400">
                v{workspace.schemaVersion}
              </div>
              <div className="text-[11px] text-zinc-400">{t('settings.schemaVersion')}</div>
            </div>
          </div>
        </div>

        {/* Export & Import */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
            >
              <Download className="w-4 h-4" />
              <span>{t('settings.downloadBackup')}</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100"
            >
              <Upload className="w-4 h-4" />
              <span>{t('settings.restoreBackup')}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handlePickFile}
              className="hidden"
            />
          </div>

          {pendingRestore && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-200">
                {t('settings.restoreConfirm', { file: pendingRestore.fileName })}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreWorkspace(pendingRestore.workspace);
                    setPendingRestore(null);
                    setFeedback({ type: 'success', text: t('settings.restoreSuccess') });
                  }}
                  className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold"
                >
                  {t('cueSheet.confirm')}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="px-3 py-1 rounded bg-zinc-800 text-zinc-200"
                >
                  {t('cueSheet.cancel')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Reset Demo Data */}
        <div className="rounded-xl border border-rose-500/30 bg-zinc-900 p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
            {t('settings.dangerZone')}
          </div>

          {confirmReset ? (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-rose-200">{t('settings.resetDemoConfirm')}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoWorkspace();
                    setConfirmReset(false);
                    setFeedback({ type: 'success', text: t('settings.resetDemoDone') });
                  }}
                  className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold"
                >
                  {t('cueSheet.confirm')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1 rounded bg-zinc-800 text-zinc-200"
                >
                  {t('cueSheet.cancel')}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-xs font-semibold text-rose-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('settings.resetDemoBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
