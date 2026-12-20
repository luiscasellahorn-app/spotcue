import React, { useState, useEffect } from 'react';
import { useLang } from '../../i18n/LangContext.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import { resolveDefaultPresets } from '../../utils/defaultPresets.js';

export default function PreferencesView({
  appPreferences,
  onUpdatePreferences,
  onSelectView
}) {
  const { lang, setLang, t } = useLang();

  const [draftLang, setDraftLang] = useState(lang);
  const [draftSidebarCollapsed, setDraftSidebarCollapsed] = useState(
    Boolean(appPreferences.sidebarCollapsed)
  );
  const [draftShowTooltips, setDraftShowTooltips] = useState(
    appPreferences.showTooltips !== false
  );

  useEffect(() => {
    setDraftLang(lang);
    setDraftSidebarCollapsed(Boolean(appPreferences.sidebarCollapsed));
    setDraftShowTooltips(appPreferences.showTooltips !== false);
  }, [lang, appPreferences.sidebarCollapsed, appPreferences.showTooltips]);

  const isDirty =
    draftLang !== lang ||
    draftSidebarCollapsed !== Boolean(appPreferences.sidebarCollapsed) ||
    draftShowTooltips !== (appPreferences.showTooltips !== false);

  const handleApply = () => {
    if (draftLang !== lang) {
      setLang(draftLang);
    }
    if (
      draftSidebarCollapsed !== Boolean(appPreferences.sidebarCollapsed) ||
      draftShowTooltips !== (appPreferences.showTooltips !== false)
    ) {
      onUpdatePreferences({
        sidebarCollapsed: draftSidebarCollapsed,
        showTooltips: draftShowTooltips
      });
    }
  };

  const handleDiscard = () => {
    setDraftLang(lang);
    setDraftSidebarCollapsed(Boolean(appPreferences.sidebarCollapsed));
    setDraftShowTooltips(appPreferences.showTooltips !== false);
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
            headerRight={
              <ResetDefaultsButton
                isAtDefaults={
                  draftLang === 'en' && !draftSidebarCollapsed && draftShowTooltips
                }
                onReset={() => {
                  const p = resolveDefaultPresets().appPreferences;
                  setDraftLang(p.lang);
                  setDraftSidebarCollapsed(p.sidebarCollapsed);
                  setDraftShowTooltips(p.showTooltips);
                }}
              />
            }
          >
            {/* Interface Language */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-semibold text-zinc-200">
                {t('settings.uiLangLabel')}
              </span>
              <SegmentedControl
                value={draftLang}
                onChange={setDraftLang}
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
                value={draftSidebarCollapsed ? 'collapsed' : 'expanded'}
                onChange={(val) => setDraftSidebarCollapsed(val === 'collapsed')}
                options={[
                  { value: 'expanded', label: t('settings.sidebarExpanded') },
                  { value: 'collapsed', label: t('settings.sidebarCollapsed') }
                ]}
              />
            </div>

            {/* Show Tooltips */}
            <div className="pt-4 border-t border-zinc-800">
              <ToggleSwitch
                checked={draftShowTooltips}
                onChange={setDraftShowTooltips}
                label={t('settings.tooltipsLabel')}
              />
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
