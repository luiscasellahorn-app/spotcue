import React from 'react';
import { Lock, Save, Printer } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';

export default function TopBar({
  activeProject,
  activeView = '',
  isDirty,
  isSealed,
  isPreviewingHistory,
  mode,
  onOpenSaveModal,
  onOpenExport,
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
      className={`no-print h-8 shrink-0 bg-zinc-950 px-3 flex items-center justify-between select-none z-30 transition-colors ${borderClasses}`}
    >
      {/* Left: Compact SpotCue text + Active Project Identity + Grouped Status/Save/Export */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-extrabold text-[13px] tracking-tight text-white hover:text-zinc-200 transition-colors shrink-0"
          title={t('app.tagline')}
        >
          {t('app.name')}
        </button>

        {activeProject ? (
          <>
            <span className="h-3.5 w-px bg-zinc-800 shrink-0" />
            <div className="flex items-center gap-1.5 min-w-0">
              <ProjectAvatar
                logoImage={activeProject.logoImage}
                logoText={activeProject.logoText}
                logoColor={activeProject.logoColor}
                sizeClass="w-4 h-4"
              />
              <span className="text-xs font-bold text-zinc-100 truncate max-w-[160px] sm:max-w-[240px]">
                {activeProject.title}
              </span>
              {activeProject.venue && (
                <span className="hidden md:inline text-[11px] font-normal text-zinc-400 truncate max-w-[180px]">
                  {activeProject.venue}
                </span>
              )}

              {/* Cast pill */}
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700/90 text-[10px] font-medium text-zinc-200 shrink-0">
                {activeProject.activeCast}
              </span>

              {/* Version as clean plain monospace text */}
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-zinc-400 shrink-0">
                <span>{activeProject.currentVersion || t('app.draft')}</span>
                {isSealed && <Lock className="w-2.5 h-2.5 text-emerald-400" />}
              </span>

              {/* Saved/Edited + Save + Export grouped right next to version */}
              {!isShowMode && !isPreviewingHistory && (
                <>
                  <span className="h-3.5 w-px bg-zinc-800 shrink-0 mx-0.5" />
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

                  <button
                    type="button"
                    onClick={onOpenSaveModal}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors shrink-0 ${
                      isDirty
                        ? 'bg-[#0A84FF] hover:bg-[#409CFF] text-white shadow-sm'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800'
                    }`}
                    title="Save version (⌘S / Ctrl+S)"
                  >
                    <Save className="w-3 h-3" />
                    <span>{t('app.save')}</span>
                  </button>

                  {onOpenExport && (
                    <button
                      type="button"
                      onClick={onOpenExport}
                      title={t('app.exportTooltip')}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border transition-colors shrink-0 ${
                        activeView === 'print'
                          ? 'bg-zinc-800 text-white border-zinc-600'
                          : 'bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800/90'
                      }`}
                    >
                      <Printer className="w-3 h-3" />
                      <span>{t('app.exportBtn')}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-500 ml-1">{t('app.noActiveProject')}</span>
        )}
      </div>

      {/* Right spacer */}
      <div className="shrink-0" />
    </header>
  );
}
