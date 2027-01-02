import React from 'react';
import { Save, Printer, Users } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { SpotCueLogo, ProjectAvatar } from '../inputs/CommandIcons.jsx';

export default function TopBar({
  activeProject,
  activeView = '',
  isDirty,
  isSealed,
  isPreviewingHistory,
  isReadOnly = false,
  mode,
  onOpenSaveModal,
  onOpenExport,
  onNavigateHome,
  onOpenCast
}) {
  const { t } = useLang();
  const isShowMode = mode === 'show';

  let borderClasses =
    'border-b border-zinc-800/95 shadow-[0_1px_0_rgba(255,255,255,0.03),0_4px_12px_rgba(0,0,0,0.4)]';
  if (isShowMode) {
    borderClasses = 'border-b-2 border-rose-500 shadow-[0_1px_14px_rgba(244,63,94,0.32)]';
  } else if (isDirty && !isPreviewingHistory && activeProject) {
    borderClasses = 'border-b border-amber-400 shadow-[0_1px_12px_rgba(251,191,36,0.22)]';
  }

  const venueText = activeProject?.venue ? String(activeProject.venue).trim() : '';
  const canNavigateCast = Boolean(
    activeProject && onOpenCast && !isReadOnly && !isShowMode && !isPreviewingHistory
  );

  return (
    <header
      className={`no-print spotcue-titlebar h-11 shrink-0 bg-zinc-950 px-4 flex items-center justify-between select-none z-30 transition-colors ${borderClasses}`}
    >
      {/* Left: Compact Brand + Active Project Identity + Version/Consolidated + Saved/Edited + Save */}
      <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
        <button
          type="button"
          onClick={onNavigateHome}
          className="spotcue-no-drag inline-flex items-center gap-2 font-black text-[15px] tracking-tight text-white hover:text-zinc-200 transition-colors shrink-0 rounded-md px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
          title={t('app.tagline')}
        >
          <SpotCueLogo className="w-5 h-5 shrink-0" />
          <span>{t('app.name')}</span>
        </button>

        {activeProject ? (
          <>
            <span className="h-4 w-px bg-zinc-800 shrink-0" />
            <div className="flex items-center gap-2.5 min-w-0">
              <ProjectAvatar
                logoImage={activeProject.logoImage}
                logoText={activeProject.logoText}
                logoColor={activeProject.logoColor}
                sizeClass="w-5 h-5"
              />
              <span className="text-[13.5px] font-bold text-zinc-100 truncate max-w-[180px] sm:max-w-[260px]">
                {activeProject.title}
              </span>
              {venueText && (
                <span className="hidden md:inline text-xs font-normal text-zinc-400 truncate max-w-[200px]">
                  {venueText}
                </span>
              )}

              {/* Informational Cast Badge (no dropdown chevron, clicks navigate to Cast module) */}
              {activeProject.activeCast &&
                (canNavigateCast ? (
                  <button
                    type="button"
                    onClick={onOpenCast}
                    title={t('app.castBadgeTooltip')}
                    className="spotcue-no-drag hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
                  >
                    <Users className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span>{activeProject.activeCast}</span>
                  </button>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700/90 text-[11px] font-semibold text-zinc-200 shrink-0">
                    <Users className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span>{activeProject.activeCast}</span>
                  </span>
                ))}

              {/* Version + optional emerald Consolidated status pill (only when sealed) */}
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-xs tabular-nums text-zinc-400">
                  {activeProject.currentVersion || t('app.draft')}
                </span>
                {isSealed && (
                  <span
                    title={t('app.consolidatedTooltip')}
                    className="spotcue-no-drag inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10.5px] font-semibold text-emerald-300 cursor-help shrink-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span>{t('app.consolidatedBadge')}</span>
                  </span>
                )}
              </span>

              {/* Saved/Edited + Save grouped immediately after version */}
              {!isShowMode && !isPreviewingHistory && (
                <>
                  <span className="h-4 w-px bg-zinc-800 shrink-0 mx-0.5" />
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${
                      isDirty ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isDirty ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    {isDirty ? t('app.edited') : t('app.saved')}
                  </span>

                  <button
                    type="button"
                    onClick={onOpenSaveModal}
                    className={`spotcue-no-drag inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
                      isDirty
                        ? 'bg-[#0A84FF] hover:bg-[#409CFF] text-white shadow-sm'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800'
                    }`}
                    title={t('app.saveTooltip')}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('app.save')}</span>
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-500 ml-1">{t('app.noActiveProject')}</span>
        )}
      </div>

      {/* Right edge: Print is the sole anchored action */}
      <div className="shrink-0 flex items-center">
        {activeProject && !isShowMode && !isPreviewingHistory && onOpenExport && (
          <button
            type="button"
            onClick={onOpenExport}
            title={t('app.printTooltip')}
            className={`spotcue-no-drag inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
              activeView === 'print'
                ? 'bg-zinc-800 text-white border-zinc-600'
                : 'bg-zinc-900/60 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800/90'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('app.exportBtn')}</span>
          </button>
        )}
      </div>
    </header>
  );
}
