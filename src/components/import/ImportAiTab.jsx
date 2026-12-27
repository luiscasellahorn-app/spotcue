import React, { useMemo, useRef, useState } from 'react';
import { Copy, Check, Upload, AlertTriangle, Sparkles } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import {
  buildExternalAiExtractionPrompt,
  parseAiJsonToRawDraft
} from '../../utils/importNormalizer.js';

export default function ImportAiTab({
  activeProject,
  jsonText,
  onChangeJsonText,
  onRedirectToPackage,
  onRedirectToBackups,
  onContinue
}) {
  const { lang, t } = useLang();
  const [promptTarget, setPromptTarget] = useState(activeProject ? 'active' : 'new');
  const [includeBoomerang, setIncludeBoomerang] = useState(true);
  const [includeCast, setIncludeCast] = useState(true);
  const [extraNotes, setExtraNotes] = useState('');
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'manual'
  const preRef = useRef(null);
  const fileRef = useRef(null);

  const effectiveTarget = activeProject ? promptTarget : 'new';

  const promptText = useMemo(
    () =>
      buildExternalAiExtractionPrompt(effectiveTarget === 'active' ? activeProject : null, {
        extraNotes,
        lang,
        includeBoomerang,
        includeCast
      }),
    [effectiveTarget, activeProject, extraNotes, lang, includeBoomerang, includeCast]
  );

  const validation = useMemo(() => {
    const trimmed = String(jsonText || '').trim();
    if (!trimmed) return null;
    const res = parseAiJsonToRawDraft(trimmed);
    if (!res.ok) return res;
    const secCount = res.rawDraft.sections.length;
    const cueCount = res.rawDraft.sections.reduce(
      (sum, s) => sum + (Array.isArray(s.cues) ? s.cues.length : 0),
      0
    );
    const spotCount = res.rawDraft.spotOrder.length;
    return {
      ok: true,
      rawDraft: res.rawDraft,
      secCount,
      cueCount,
      spotCount
    };
  }, [jsonText]);

  const handleCopyPrompt = () => {
    const selectManual = () => {
      setCopyState('manual');
      if (preRef.current && window.getSelection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(preRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setTimeout(() => setCopyState('idle'), 3500);
    };

    const execFallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = promptText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) {
          setCopyState('copied');
          setTimeout(() => setCopyState('idle'), 1800);
        } else {
          selectManual();
        }
      } catch {
        selectManual();
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard
        .writeText(promptText)
        .then(() => {
          setCopyState('copied');
          setTimeout(() => setCopyState('idle'), 1800);
        })
        .catch(execFallback);
    } else {
      execFallback();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const check = parseAiJsonToRawDraft(content);
      if (!check.ok && check.error === 'IS_SPOTCUE_PACKAGE') {
        onRedirectToPackage?.(content);
      } else if (!check.ok && check.error === 'IS_WORKSPACE_BACKUP') {
        onRedirectToBackups?.();
      } else {
        onChangeJsonText(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleContinueClick = () => {
    if (!validation) return;
    if (!validation.ok) {
      if (validation.error === 'IS_SPOTCUE_PACKAGE' && validation.rawText) {
        onRedirectToPackage?.(validation.rawText);
      } else if (validation.error === 'IS_WORKSPACE_BACKUP') {
        onRedirectToBackups?.();
      }
      return;
    }
    onContinue(validation.rawDraft);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Column 1: Prompt builder */}
        <section className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-violet-400" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-zinc-100">
                {t('importModule.aiColPromptTitle')}
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {t('importModule.aiColPromptHelp')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-zinc-400">
              {t('importModule.aiTargetLabel')}:
            </span>
            <SegmentedControl
              size="sm"
              value={effectiveTarget}
              onChange={setPromptTarget}
              options={[
                {
                  value: 'active',
                  label: t('importModule.aiTargetActive', { title: activeProject?.title || '' }),
                  disabled: !activeProject
                },
                { value: 'new', label: t('importModule.aiTargetNew') }
              ]}
            />
          </div>

          {effectiveTarget === 'active' && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-200 select-none">
                <input
                  type="checkbox"
                  checked={includeBoomerang}
                  onChange={(e) => setIncludeBoomerang(e.target.checked)}
                  className="accent-[#0A84FF]"
                />
                <span>{t('importModule.aiOptBoomerang')}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-200 select-none">
                <input
                  type="checkbox"
                  checked={includeCast}
                  onChange={(e) => setIncludeCast(e.target.checked)}
                  className="accent-[#0A84FF]"
                />
                <span>{t('importModule.aiOptCast')}</span>
              </label>
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('importModule.aiExtraLabel')}
            </label>
            <input
              type="text"
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder={t('importModule.aiExtraPlaceholder')}
              className="w-full h-8 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  copyState === 'copied'
                    ? 'bg-emerald-600 text-white'
                    : copyState === 'manual'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-[#0A84FF] hover:bg-[#409CFF] text-white'
                }`}
              >
                {copyState === 'copied' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copyState === 'copied'
                    ? t('importModule.aiCopiedBtn')
                    : copyState === 'manual'
                      ? t('importModule.aiCopyManualBtn')
                      : t('importModule.aiCopyBtn')}
                </span>
              </button>
              {copyState === 'manual' && (
                <span className="text-[11px] text-amber-300">
                  {t('importModule.aiCopyManualToast')}
                </span>
              )}
            </div>
            <pre
              ref={preRef}
              className="w-full max-h-[300px] overflow-auto bg-zinc-950 border border-zinc-800 rounded-lg p-3 font-mono text-[11px] text-zinc-300 whitespace-pre-wrap leading-relaxed select-all"
            >
              {promptText}
            </pre>
          </div>
        </section>

        {/* Column 2: Paste JSON */}
        <section className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-zinc-100">
              {t('importModule.aiColJsonTitle')}
            </h2>
            <p className="text-xs text-zinc-400">{t('importModule.aiColJsonHelp')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>{t('importModule.aiLoadJsonBtn')}</span>
            </button>
            {jsonText && (
              <button
                type="button"
                onClick={() => onChangeJsonText('')}
                className="px-2.5 py-1.5 rounded-md text-xs text-zinc-400 hover:text-zinc-200"
              >
                {t('importModule.aiClearBtn')}
              </button>
            )}
          </div>

          <textarea
            rows={14}
            value={jsonText}
            onChange={(e) => onChangeJsonText(e.target.value)}
            placeholder={t('importModule.aiJsonPlaceholder')}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-3 font-mono text-[11px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
          />

          <div
            className={`rounded-lg px-3 py-2 border text-xs flex items-center gap-2 ${
              !validation
                ? 'bg-zinc-950/60 border-zinc-800 text-zinc-500'
                : validation.ok
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : validation.error === 'IS_SPOTCUE_PACKAGE' ||
                      validation.error === 'IS_WORKSPACE_BACKUP'
                    ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                    : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
            }`}
          >
            {validation && !validation.ok && <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>
              {!validation
                ? t('importModule.aiJsonEmpty')
                : validation.ok
                  ? t('importModule.aiJsonValid', {
                      sections: validation.secCount,
                      cues: validation.cueCount,
                      spots: validation.spotCount
                    })
                  : validation.error === 'IS_SPOTCUE_PACKAGE'
                    ? t('importModule.redirectPkg')
                    : validation.error === 'IS_WORKSPACE_BACKUP'
                      ? t('importModule.redirectBackup')
                      : validation.error === 'NO_SECTIONS_OR_CUES'
                        ? t('importModule.aiJsonNoSections')
                        : t('importModule.aiJsonInvalid')}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            {validation?.error === 'IS_SPOTCUE_PACKAGE' && (
              <button
                type="button"
                onClick={handleContinueClick}
                className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950"
              >
                {t('importModule.tabPackage')} →
              </button>
            )}
            {validation?.error === 'IS_WORKSPACE_BACKUP' && (
              <button
                type="button"
                onClick={handleContinueClick}
                className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-zinc-950"
              >
                {t('importModule.pkgGoToBackups')}
              </button>
            )}
            {(!validation || validation.ok) && (
              <button
                type="button"
                disabled={!validation?.ok}
                onClick={handleContinueClick}
                className="px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white"
              >
                {t('importModule.continueToPreview')} →
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
