import React from 'react';
import { Lock, Save } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { SpotCueLogo, ProjectAvatar } from '../inputs/CommandIcons.jsx';

export default function TopBar({
  activeProject,
  isDirty,
  isSealed,
  isPreviewingHistory,
  mode,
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
              <ProjectAvatar
                logoImage={activeProject.logoImage}
                logoText={activeProject.logoText}
                logoColor={activeProject.logoColor}
                sizeClass="w-5 h-5"
              />
              <span className="text-xs font-semibold text-zinc-100 truncate max-w-[180px] sm:max-w-[260px]">
                {activeProject.title}
              </span>
              {activeProject.venue && (
                <span className="hidden md:inline text-xs text-zinc-400 truncate max-w-[180px]">
                  · {activeProject.venue}
                </span>
              )}

              {/* Cast pill (only boxed metadata badge) */}
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] font-medium text-zinc-200 shrink-0">
                {activeProject.activeCast}
              </span>

              {/* Version as clean plain monospace text */}
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-zinc-400 shrink-0">
                <span>· {activeProject.currentVersion || t('app.draft')}</span>
                {isSealed && <Lock className="w-2.5 h-2.5 text-emerald-400" />}
              </span>

              {/* Saved / Edited status as clean unboxed indicator */}
              {!isShowMode && !isPreviewingHistory && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ml-0.5 ${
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

      {/* Right: Save button only (EDIT | SHOW moved to bottom QLab StatusBar) */}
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
      </div>
    </header>
  );
}
