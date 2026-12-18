import React from 'react';
import { Settings2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function PreferencesView({ appPreferences, onUpdatePreferences }) {
  const { lang, setLang, t } = useLang();

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#0A84FF]" />
            <span>{t('settings.prefsTitle')}</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('settings.prefsSubtitle')}</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-5 text-xs">
          {/* Interface Language */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-zinc-200">{t('settings.uiLangLabel')}</span>
            <div className="inline-flex rounded-md bg-zinc-950 border border-zinc-800 p-0.5">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded font-bold ${
                  lang === 'en' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-3 py-1 rounded font-bold ${
                  lang === 'es' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Español (ES)
              </button>
            </div>
          </div>

          {/* Sidebar Initial / Current State */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-800">
            <span className="font-semibold text-zinc-200">{t('settings.sidebarDefaultLabel')}</span>
            <div className="inline-flex rounded-md bg-zinc-950 border border-zinc-800 p-0.5">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ sidebarCollapsed: false })}
                className={`px-3 py-1 rounded font-semibold ${
                  !appPreferences.sidebarCollapsed
                    ? 'bg-[#0A84FF] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('settings.sidebarExpanded')}
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ sidebarCollapsed: true })}
                className={`px-3 py-1 rounded font-semibold ${
                  appPreferences.sidebarCollapsed
                    ? 'bg-[#0A84FF] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('settings.sidebarCollapsed')}
              </button>
            </div>
          </div>

          {/* Show Tooltips */}
          <label className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-800 cursor-pointer">
            <span className="font-semibold text-zinc-200">{t('settings.tooltipsLabel')}</span>
            <input
              type="checkbox"
              checked={appPreferences.showTooltips !== false}
              onChange={(e) => onUpdatePreferences({ showTooltips: e.target.checked })}
              className="w-4 h-4 accent-[#0A84FF]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
