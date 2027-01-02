import React, { useState, useEffect } from 'react';
import { useLang } from '../../i18n/LangContext.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import UserDefaultsView from './UserDefaultsView.jsx';

export default function PreferencesView({
  appPreferences,
  activeProject,
  onUpdatePreferences
}) {
  const { lang, setLang, t } = useLang();

  // Buffered local state for Profile block only (Interface applies immediately)
  const [draftName, setDraftName] = useState(appPreferences?.designerName || '');
  const [draftRole, setDraftRole] = useState(appPreferences?.designerRole || '');
  const [draftCompany, setDraftCompany] = useState(appPreferences?.companyName || '');

  useEffect(() => {
    setDraftName(appPreferences?.designerName || '');
    setDraftRole(appPreferences?.designerRole || '');
    setDraftCompany(appPreferences?.companyName || '');
  }, [
    appPreferences?.designerName,
    appPreferences?.designerRole,
    appPreferences?.companyName
  ]);

  const profileDirty =
    draftName !== (appPreferences?.designerName || '') ||
    draftRole !== (appPreferences?.designerRole || '') ||
    draftCompany !== (appPreferences?.companyName || '');

  const handleApplyProfile = () => {
    onUpdatePreferences({
      designerName: draftName.trim(),
      designerRole: draftRole.trim(),
      companyName: draftCompany.trim()
    });
  };

  const handleDiscardProfile = () => {
    setDraftName(appPreferences?.designerName || '');
    setDraftRole(appPreferences?.designerRole || '');
    setDraftCompany(appPreferences?.companyName || '');
  };

  const sidebarCollapsed = Boolean(appPreferences?.sidebarCollapsed);
  const showTooltips = appPreferences?.showTooltips !== false;
  const warnTrackingCollisions = appPreferences?.warnTrackingCollisions !== false;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Clean single-page ModuleHeader aligned to max-w-[880px], NO sub-tabs, NO green status badge */}
      <header className="no-print shrink-0 border-b border-zinc-800 bg-zinc-900/60 px-6 py-4">
        <div className="max-w-[880px] mx-auto space-y-1">
          <h1 className="text-lg font-extrabold text-zinc-50 tracking-tight">
            {t('settings.prefsTitle')}
          </h1>
          <p className="text-[12.5px] text-zinc-400">{t('settings.prefsSubtitle')}</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-[880px] mx-auto space-y-7 pb-8">
          {/* Block 1: Profile (buffered BlockApplyFooter only when dirty) */}
          <section className="space-y-2.5">
            <div className="space-y-0.5">
              <h2 className="text-[13px] font-bold text-zinc-100">
                {t('settings.profileBlockTitle')}
              </h2>
              <p className="text-xs text-zinc-400">{t('settings.profileBlockDesc')}</p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 text-xs">
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-1.5 w-full sm:w-56">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('settings.profileNameLabel')}
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={t('settings.profileNamePlaceholder')}
                    className="w-full h-[32px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1.5 w-full sm:w-52">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('settings.profileRoleLabel')}
                  </label>
                  <input
                    type="text"
                    value={draftRole}
                    onChange={(e) => setDraftRole(e.target.value)}
                    placeholder={t('settings.profileRolePlaceholder')}
                    className="w-full h-[32px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1.5 w-full sm:w-52">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('settings.profileCompanyLabel')}
                  </label>
                  <input
                    type="text"
                    value={draftCompany}
                    onChange={(e) => setDraftCompany(e.target.value)}
                    placeholder={t('settings.profileCompanyPlaceholder')}
                    className="w-full h-[32px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <BlockApplyFooter
                isDirty={profileDirty}
                onApply={handleApplyProfile}
                onDiscard={handleDiscardProfile}
              />
            </div>
          </section>

          {/* Block 2: Interface (Instant apply, NO Apply bar) */}
          <section className="space-y-2.5">
            <div className="space-y-0.5">
              <h2 className="text-[13px] font-bold text-zinc-100">
                {t('settings.interfaceBlockTitle')}
              </h2>
              <p className="text-xs text-zinc-400">{t('settings.interfaceBlockDesc')}</p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 text-xs space-y-4">
              <div className="flex flex-wrap items-center gap-7">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-200 whitespace-nowrap">
                    {t('settings.uiLangLabel')}
                  </span>
                  <SegmentedControl
                    size="sm"
                    value={lang}
                    onChange={(nextLang) => {
                      if (nextLang !== lang) setLang(nextLang);
                    }}
                    options={[
                      { value: 'en', label: 'English' },
                      { value: 'es', label: 'Español' }
                    ]}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-200 whitespace-nowrap">
                    {t('settings.sidebarDefaultLabel')}
                  </span>
                  <SegmentedControl
                    size="sm"
                    value={sidebarCollapsed ? 'collapsed' : 'expanded'}
                    onChange={(val) =>
                      onUpdatePreferences({ sidebarCollapsed: val === 'collapsed' })
                    }
                    options={[
                      { value: 'expanded', label: t('settings.sidebarExpanded') },
                      { value: 'collapsed', label: t('settings.sidebarCollapsed') }
                    ]}
                  />
                </div>
              </div>

              <div className="pt-3.5 border-t border-zinc-800/80 space-y-3">
                <ToggleSwitch
                  checked={showTooltips}
                  onChange={(val) => onUpdatePreferences({ showTooltips: val })}
                  label={t('settings.tooltipsLabel')}
                  description={t('settings.tooltipsDesc')}
                />
                <ToggleSwitch
                  checked={warnTrackingCollisions}
                  onChange={(val) => onUpdatePreferences({ warnTrackingCollisions: val })}
                  label={t('settings.warnCollisionsLabel')}
                  description={t('settings.warnCollisionsDesc')}
                />
              </div>
            </div>
          </section>

          {/* Block 3: New Show Defaults (embedded) */}
          <UserDefaultsView
            appPreferences={appPreferences}
            activeProject={activeProject}
            onUpdatePreferences={onUpdatePreferences}
          />
        </div>
      </div>
    </div>
  );
}
