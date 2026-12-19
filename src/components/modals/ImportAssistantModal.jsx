import React, { useState, useMemo, useRef } from 'react';
import { X, Sparkles, Copy, Check, Upload, FileJson, AlertTriangle } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  buildExternalAiExtractionPrompt,
  parseExternalImportPayload,
} from '../../utils/aiImportParser.js';

export default function ImportAssistantModal({
  isOpen,
  onClose,
  activeProject,
  onApplyImport,
}) {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState('prompt'); // 'prompt' | 'paste'
  const [promptTarget, setPromptTarget] = useState('active'); // 'active' | 'new'
  const [extraNotes, setExtraNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const [rawJsonText, setRawJsonText] = useState('');
  const [mergeMode, setMergeMode] = useState('append'); // 'append' | 'replace' | 'new'
  const fileInputRef = useRef(null);

  const promptText = useMemo(
    () =>
      buildExternalAiExtractionPrompt(
        promptTarget === 'active' ? activeProject : null,
        extraNotes
      ),
    [promptTarget, activeProject, extraNotes]
  );

  const validation = useMemo(() => {
    if (!rawJsonText.trim()) return null;
    return parseExternalImportPayload(
      rawJsonText,
      mergeMode === 'new' ? null : activeProject
    );
  }, [rawJsonText, mergeMode, activeProject]);

  if (!isOpen) return null;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard unavailable
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawJsonText(String(reader.result || ''));
      setActiveTab('paste');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportClick = () => {
    if (!validation || !validation.ok) return;
    onApplyImport({ parsed: validation, mergeMode });
    setRawJsonText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-zinc-100">{t('importAI.title')}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">{t('importAI.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-zinc-800 flex items-center gap-2 bg-zinc-950/40">
          <button
            type="button"
            onClick={() => setActiveTab('prompt')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'prompt'
                ? 'border-[#0A84FF] text-[#60A5FA]'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t('importAI.tabPrompt')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'paste'
                ? 'border-[#0A84FF] text-[#60A5FA]'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t('importAI.tabPaste')}
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {activeTab === 'prompt' ? (
            <>
              <div className="rounded-lg bg-zinc-950/80 border border-zinc-800 px-3 py-2 text-zinc-300">
                {t('importAI.howItWorks')}
              </div>

              {activeProject && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPromptTarget('active')}
                    className={`px-3 py-1.5 rounded-md border font-semibold ${
                      promptTarget === 'active'
                        ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {t('importAI.targetActive', { title: activeProject.title })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptTarget('new')}
                    className={`px-3 py-1.5 rounded-md border font-semibold ${
                      promptTarget === 'new'
                        ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {t('importAI.targetNew')}
                  </button>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-zinc-400">
                  {t('importAI.extraNotesLabel')}
                </label>
                <input
                  type="text"
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  placeholder={t('importAI.extraNotesPlaceholder')}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-zinc-400">
                    SpotCue Schema Prompt
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-white font-semibold"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('importAI.copiedPrompt')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('importAI.copyPrompt')}</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="w-full max-h-60 overflow-auto bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap">
                  {promptText}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.spotcue,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t('importAI.uploadJsonFile')}</span>
                </button>
                {rawJsonText && (
                  <button
                    type="button"
                    onClick={() => setRawJsonText('')}
                    className="px-2.5 py-1 rounded text-zinc-400 hover:text-zinc-200"
                  >
                    {t('importAI.clearText')}
                  </button>
                )}
              </div>

              <textarea
                rows={9}
                value={rawJsonText}
                onChange={(e) => setRawJsonText(e.target.value)}
                placeholder={t('importAI.pastePlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 font-mono text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />

              {validation && (
                <div
                  className={`rounded-lg px-3 py-2 border flex items-center gap-2 ${
                    validation.ok
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-950/30 border-red-500/40 text-red-300'
                  }`}
                >
                  {validation.ok ? (
                    <>
                      <FileJson className="w-4 h-4 shrink-0" />
                      <span>
                        {t('importAI.previewReady', {
                          sections: validation.sections.length,
                          cues: validation.cues.length,
                          characters: validation.characters.length,
                        })}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{t('importAI.parseError')}</span>
                    </>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {activeProject && (
                  <>
                    <button
                      type="button"
                      onClick={() => setMergeMode('append')}
                      className={`px-3 py-1.5 rounded-md border font-semibold ${
                        mergeMode === 'append'
                          ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {t('importAI.mergeAppend')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeMode('replace')}
                      className={`px-3 py-1.5 rounded-md border font-semibold ${
                        mergeMode === 'replace'
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {t('importAI.mergeReplace')}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setMergeMode('new')}
                  className={`px-3 py-1.5 rounded-md border font-semibold ${
                    mergeMode === 'new' || !activeProject
                      ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  {t('importAI.mergeNewProject')}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200"
          >
            {t('common.cancel')}
          </button>
          {activeTab === 'paste' && (
            <button
              type="button"
              disabled={!validation || !validation.ok}
              onClick={handleImportClick}
              className="px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white"
            >
              {t('importAI.importNow')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
