import React, { useState, useMemo } from 'react';
import { useLang } from '../../i18n/LangContext.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import ShowGeneralTab from '../settings/ShowGeneralTab.jsx';
import ShowTeamTab from '../settings/ShowTeamTab.jsx';
import ShowCommsTab from '../settings/ShowCommsTab.jsx';
import ShowLibrariesTab from '../settings/ShowLibrariesTab.jsx';

export default function ShowSettingsView({
  project,
  allProjects = [],
  operators = [],
  isReadOnly = false,
  userDefaults = null,
  onUpdateProject
}) {
  const { t } = useLang();
  const [activeSubTab, setActiveSubTab] = useState('general');

  const subTabs = useMemo(
    () => [
      { value: 'general', label: t('settings.tabGeneral') },
      { value: 'team', label: t('settings.tabTeam') },
      { value: 'comms', label: t('settings.tabComms') },
      { value: 'libraries', label: t('settings.tabLibraries') }
    ],
    [t]
  );

  if (!project) return null;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-zinc-950 text-zinc-100">
      <ModuleHeader
        layout="structured"
        title={t('settings.showTitle')}
        subtitle={t('settings.showSubtitle')}
        subTabs={subTabs}
        activeSubTab={activeSubTab}
        onChangeSubTab={setActiveSubTab}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {activeSubTab === 'general' && (
            <ShowGeneralTab
              project={project}
              allProjects={allProjects}
              isReadOnly={isReadOnly}
              userDefaults={userDefaults}
              onUpdateProject={onUpdateProject}
            />
          )}

          {activeSubTab === 'team' && (
            <ShowTeamTab
              project={project}
              isReadOnly={isReadOnly}
              onUpdateProject={onUpdateProject}
            />
          )}

          {activeSubTab === 'comms' && (
            <ShowCommsTab
              project={project}
              operators={operators}
              isReadOnly={isReadOnly}
              onUpdateProject={onUpdateProject}
            />
          )}

          {activeSubTab === 'libraries' && (
            <ShowLibrariesTab
              project={project}
              isReadOnly={isReadOnly}
              userDefaults={userDefaults}
              onUpdateProject={onUpdateProject}
            />
          )}
        </div>
      </div>
    </div>
  );
}
