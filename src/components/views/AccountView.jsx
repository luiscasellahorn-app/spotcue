import React, { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';

export default function AccountView({
  appPreferences,
  onUpdatePreferences,
  onSelectView
}) {
  const { t } = useLang();

  const [draftDesignerName, setDraftDesignerName] = useState(
    appPreferences.designerName || ''
  );
  const [draftDefaultVenue, setDraftDefaultVenue] = useState(
    appPreferences.defaultVenue || ''
  );

  useEffect(() => {
    setDraftDesignerName(appPreferences.designerName || '');
    setDraftDefaultVenue(appPreferences.defaultVenue || '');
  }, [appPreferences.designerName, appPreferences.defaultVenue]);

  const isDirty =
    draftDesignerName !== (appPreferences.designerName || '') ||
    draftDefaultVenue !== (appPreferences.defaultVenue || '');

  const handleApply = () => {
    onUpdatePreferences({
      designerName: draftDesignerName.trim(),
      defaultVenue: draftDefaultVenue.trim()
    });
  };

  const handleDiscard = () => {
    setDraftDesignerName(appPreferences.designerName || '');
    setDraftDefaultVenue(appPreferences.defaultVenue || '');
  };

  const appSubTabs = onSelectView
    ? [
        { value: 'preferences', label: t('nav.preferences') },
        { value: 'userDefaults', label: t('settings.userDefaultsTab') },
        { value: 'backups', label: t('nav.backups') },
        { value: 'account', label: t('nav.account') }
      ]
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="structured"
        title={t('settings.accountTitle')}
        subtitle={t('settings.accountSubtitle')}
        subTabs={appSubTabs}
        activeSubTab="account"
        onChangeSubTab={onSelectView}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto">
          <SettingsSection
            title={t('nav.account')}
            description={t('settings.accountSubtitle')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.designerNameLabel')}
                </label>
                <input
                  type="text"
                  value={draftDesignerName}
                  onChange={(e) => setDraftDesignerName(e.target.value)}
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
                  value={draftDefaultVenue}
                  onChange={(e) => setDraftDefaultVenue(e.target.value)}
                  placeholder="e.g. Royal Court Theatre"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            </div>
          </SettingsSection>

          <SettingsSection title={t('settings.stage2CardTitle')}>
            <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 p-3.5 flex items-start gap-3 text-xs">
              <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <p className="text-sky-100/80 leading-relaxed">
                {t('settings.stage2CardDesc')}
              </p>
            </div>
          </SettingsSection>
        </div>
      </div>

      <SettingsApplyBar
        isDirty={isDirty}
        onApply={handleApply}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
