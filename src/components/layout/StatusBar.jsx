import React from 'react';
import { useLang } from '../../i18n/LangContext.jsx';

/**
 * QLab-inspired persistent bottom Status Bar (28px).
 * Houses text-only EDIT | SHOW switch with external red LED indicator on the right.
 * Leaves center/right clean for future Stage 2 live console/timecode/network telemetry.
 */
export default function StatusBar({
  activeProject,
  isPreviewingHistory,
  mode,
  onChangeMode
}) {
  const { t } = useLang();
  const isShowMode = mode === 'show';

  return (
    <footer
      className={`no-print h-7 shrink-0 bg-zinc-950 border-t px-2.5 flex items-center justify-between select-none z-30 transition-colors ${
        isShowMode ? 'border-rose-500/60' : 'border-zinc-800'
      }`}
    >
      {/* Bottom-Left: Text-only EDIT | SHOW switch + external LED */}
      <div className="flex items-center">
        {activeProject ? (
          <div className="flex items-center">
            <div className="inline-flex items-center bg-zinc-900 border border-zinc-800 rounded p-0.5">
              <button
                type="button"
                onClick={() => onChangeMode('edit')}
                className={`px-2.5 py-0.5 rounded-[3px] text-[10px] font-extrabold uppercase tracking-wider leading-none transition-colors ${
                  !isShowMode
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {t('app.editMode')}
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('show')}
                disabled={isPreviewingHistory}
                className={`px-2.5 py-0.5 rounded-[3px] text-[10px] font-extrabold uppercase tracking-wider leading-none transition-colors disabled:opacity-35 ${
                  isShowMode
                    ? 'bg-rose-500/25 text-rose-300 border border-rose-500/50'
                    : 'text-zinc-500 hover:text-rose-300'
                }`}
              >
                {t('app.showMode')}
              </button>
            </div>

            {/* External status LED outside the right border of the switch */}
            <span
              aria-label={isShowMode ? t('statusBar.showModeActive') : t('statusBar.editModeActive')}
              title={isShowMode ? t('statusBar.showModeTooltip') : t('statusBar.editModeTooltip')}
              className={`ml-2 w-2.5 h-2.5 rounded-full transition-all shrink-0 ${
                isShowMode
                  ? 'bg-rose-500 border border-rose-300/80 shadow-[0_0_8px_2px_rgba(244,63,94,0.8)] animate-pulse'
                  : 'bg-zinc-800 border border-zinc-700'
              }`}
            />
          </div>
        ) : (
          <span className="text-[10px] font-mono text-zinc-600">{t('app.noActiveProject')}</span>
        )}
      </div>

      {/* Right: Reserved quiet telemetry / branding area */}
      <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-600">
        <span>{t('cueSheet.statusBarTag')}</span>
      </div>
    </footer>
  );
}
