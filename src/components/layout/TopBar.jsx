import React from 'react';
import { Lock, Save, Radio, Pencil } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { SpotCueLogo } from '../inputs/CommandIcons.jsx';

export default function TopBar({
  activeProject,
  isDirty,
  isSealed,
  isPreviewingHistory,
  mode,
  onChangeMode,
  onOpenSaveModal,
  onNavigateHome
}) {
  const { t } = useLang();

  const isShowMode = mode === 'show';

  let borderClasses = 'border-b border-zinc-800';
  if (isShowMode) {
    borderClasses = 'border-b-2 border-rose-500 shadow-[0_1px_14px_rgba(244,63,94,0.32)]';
  } else if (isDirty && !isPreviewingHistory && activeProject) {
    borderClasses = 'border-b border-amber-400 shadow-[0_1px_12px_rgba(251,191,36,0.22)]';
  }

  return (
    <header
      className={`no-print h-10 shrink-0 bg-zinc-950 px-3 flex items-center justify-between select-none z-30 transition-colors ${borderClasses}`}
    >
      {/* Left: Brand + Active Project Identity */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2 text-zinc-100 hover:text-white transition-colors shrink-0"
          title={t('app.tagline')}
        >
          <SpotCueLogo className="w-5 h-5" />
          <span className="font-bold text-sm tracking-tight">{t('app.name')}</span>
        </button>

        {activeProject ? (
          <>
            <span className="text-zinc-700 text-xs">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-white shrink-0 tracking-tight"
                style={{ backgroundColor: activeProject.logoColor || '#0A84FF' }}
              >
                {(activeProject.logoText || 'SC').slice(0, 2).toUpperCase()}
              </span>
              <span className="text-xs font-semibold text-zinc-100 truncate max-w-[180px] sm:max-w-[260px]">
                {activeProject.title}
              </span>
              {activeProject.venue && (
                <span className="hidden md:inline text-xs text-zinc-400 truncate max-w-[180px]">
                  · {activeProject.venue}
                </span>
              )}
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] font-medium text-zinc-300 shrink-0">
                {activeProject.activeCast}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 font-mono text-[11px] tabular-nums text-zinc-300 shrink-0">
                {activeProject.currentVersion || t('app.draft')}
                {isSealed && <Lock className="w-2.5 h-2.5 text-emerald-400" />}
              </span>
              {!isShowMode && !isPreviewingHistory && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                    isDirty ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDirty ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                  />
                  {isDirty ? t('app.edited') : t('app.saved')}
                </span>
              )}
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-500 ml-1">· {t('app.noActiveProject')}</span>
        )}
      </div>

      {/* Right: Save CTA + EDIT | SHOW Mode Switch */}
      <div className="flex items-center gap-2 shrink-0">
        {activeProject && !isShowMode && !isPreviewingHistory && (
          <button
            type="button"
            onClick={onOpenSaveModal}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
              isDirty
                ? 'bg-[#0A84FF] hover:bg-[#409CFF] text-white shadow-sm'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700'
            }`}
            title="Save version (⌘S / Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t('app.save')}</span>
          </button>
        )}

        {activeProject && (
          <div className="inline-flex items-center bg-zinc-900 border border-zinc-800 rounded-md p-0.5">
            <button
              type="button"
              onClick={() => onChangeMode('edit')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold tracking-wide transition-colors ${
                !isShowMode
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Pencil className="w-2.5 h-2.5" />
              <span>{t('app.editMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('show')}
              disabled={isPreviewingHistory}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-bold tracking-wide transition-colors disabled:opacity-40 ${
                isShowMode
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-zinc-400 hover:text-rose-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isShowMode ? 'bg-rose-500 animate-pulse' : 'bg-zinc-600'
                }`}
              />
              <Radio className="w-2.5 h-2.5" />
              <span>{t('app.showMode')}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
