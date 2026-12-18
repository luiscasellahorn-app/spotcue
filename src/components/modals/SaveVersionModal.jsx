import React, { useState, useEffect } from 'react';
import { X, Save, Lock } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { getNextVersionNumbers } from '../../utils/versioning.js';

export default function SaveVersionModal({ isOpen, project, onClose, onSave }) {
  const { t } = useLang();
  const versions = project?.versions || [];
  const headVersion = versions[0] || null;
  const canOverwrite = Boolean(headVersion && !headVersion.isSealed);

  const [mode, setMode] = useState(canOverwrite ? 'overwrite' : 'minor');
  const [tag, setTag] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setMode(canOverwrite ? 'overwrite' : 'minor');
    setTag(canOverwrite ? headVersion?.tag || '' : '');
    setNotes(canOverwrite ? headVersion?.notes || '' : '');
  }, [isOpen, canOverwrite, headVersion?.id]);

  if (!isOpen || !project) return null;

  const minorPreview = getNextVersionNumbers(versions, 'minor').label;
  const majorPreview = getNextVersionNumbers(versions, 'major').label;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ mode, tag: tag.trim(), notes: notes.trim() });
    onClose();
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
        className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Save className="w-4 h-4 text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-zinc-100">{t('versions.saveModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs">
          <div className="space-y-2">
            {/* Overwrite */}
            <label
              className={`block rounded-lg border p-3 transition-colors ${
                !canOverwrite
                  ? 'border-zinc-800 bg-zinc-950/40 opacity-55 cursor-not-allowed'
                  : mode === 'overwrite'
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10 cursor-pointer'
                    : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700 cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="saveMode"
                    value="overwrite"
                    disabled={!canOverwrite}
                    checked={mode === 'overwrite'}
                    onChange={() => setMode('overwrite')}
                    className="accent-[#0A84FF]"
                  />
                  <span className="font-semibold text-zinc-100">
                    {t('versions.saveModeOverwrite')}
                  </span>
                </div>
                {headVersion && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                    {headVersion.label}
                    {headVersion.isSealed && <Lock className="w-3 h-3 text-emerald-400" />}
                  </span>
                )}
              </div>
              {!canOverwrite && (
                <p className="text-[11px] text-zinc-500 mt-1 ml-5">
                  {headVersion?.isSealed
                    ? t('versions.overwriteSealedHint')
                    : t('versions.overwriteNoVersionHint')}
                </p>
              )}
            </label>

            {/* Minor */}
            <label
              className={`block rounded-lg border p-3 cursor-pointer transition-colors ${
                mode === 'minor'
                  ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                  : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="saveMode"
                    value="minor"
                    checked={mode === 'minor'}
                    onChange={() => setMode('minor')}
                    className="accent-[#0A84FF]"
                  />
                  <span className="font-semibold text-zinc-100">{t('versions.saveModeMinor')}</span>
                </div>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">
                  {minorPreview}
                </span>
              </div>
            </label>

            {/* Major */}
            <label
              className={`block rounded-lg border p-3 cursor-pointer transition-colors ${
                mode === 'major'
                  ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                  : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="saveMode"
                    value="major"
                    checked={mode === 'major'}
                    onChange={() => setMode('major')}
                    className="accent-[#0A84FF]"
                  />
                  <span className="font-semibold text-zinc-100">{t('versions.saveModeMajor')}</span>
                </div>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">
                  {majorPreview}
                </span>
              </div>
            </label>
          </div>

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

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('versions.notesLabel')}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('versions.notesPlaceholder')}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none"
            />
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300"
          >
            {t('cueSheet.cancel')}
          </button>
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
          >
            {t('versions.confirmSave')}
          </button>
        </div>
      </form>
    </div>
  );
}
