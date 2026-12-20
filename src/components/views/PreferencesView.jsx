import React from 'react';
import { useLang } from '../../i18n/LangContext.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';

export default function PreferencesView({
  appPreferences,
  onUpdatePreferences,
  onSelectView
}) {
  const { lang, setLang, t } = useLang();

  const appSubTabs = onSelectView
    ? [
        { value: 'preferences', label: t('nav.preferences') },
        { value: 'backups', label: t('nav.backups') },
        { value: 'account', label: t('nav.account') }
      ]
    : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="structured"
        title={t('settings.prefsTitle')}
        subtitle={t('settings.prefsSubtitle')}
        subTabs={appSubTabs}
        activeSubTab="preferences"
        onChangeSubTab={onSelectView}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto">
          <SettingsSection
            title={t('nav.preferences')}
            description={t('settings.prefsSubtitle')}
          >
            {/* Interface Language */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold text-zinc-200">
                {t('settings.uiLangLabel')}
              </span>
              <SegmentedControl
                value={lang}
                onChange={setLang}
                options={[
                  { value: 'en', label: 'English (EN)' },
                  { value: 'es', label: 'Español (ES)' }
                ]}
              />
            </div>

            {/* Sidebar Default State */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-800">
              <span className="font-semibold text-zinc-200">
                {t('settings.sidebarDefaultLabel')}
              </span>
              <SegmentedControl
                value={appPreferences.sidebarCollapsed ? 'collapsed' : 'expanded'}
                onChange={(val) =>
                  onUpdatePreferences({ sidebarCollapsed: val === 'collapsed' })
                }
                options={[
                  { value: 'expanded', label: t('settings.sidebarExpanded') },
                  { value: 'collapsed', label: t('settings.sidebarCollapsed') }
                ]}
              />
            </div>

            {/* Show Tooltips */}
            <div className="pt-4 border-t border-zinc-800">
              <ToggleSwitch
                checked={appPreferences.showTooltips !== false}
                onChange={(next) => onUpdatePreferences({ showTooltips: next })}
                label={t('settings.tooltipsLabel')}
              />
            </div>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}
