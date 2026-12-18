import React from 'react';
import { UserCircle2, ShieldCheck } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function AccountView({ appPreferences, onUpdatePreferences }) {
  const { t } = useLang();

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            <UserCircle2 className="w-5 h-5 text-[#0A84FF]" />
            <span>{t('settings.accountTitle')}</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('settings.accountSubtitle')}</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-4 text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.designerNameLabel')}
            </label>
            <input
              type="text"
              value={appPreferences.designerName || ''}
              onChange={(e) => onUpdatePreferences({ designerName: e.target.value })}
              placeholder="e.g. Alex Mercer (LD)"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.defaultVenueLabel')}
            </label>
            <input
              type="text"
              value={appPreferences.defaultVenue || ''}
              onChange={(e) => onUpdatePreferences({ defaultVenue: e.target.value })}
              placeholder="e.g. Royal Court Theatre"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>
        </div>

        <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 flex items-start gap-3 text-xs">
          <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-sky-200">{t('settings.stage2CardTitle')}</div>
            <p className="text-sky-100/80 leading-relaxed">{t('settings.stage2CardDesc')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
