import React, { useEffect, useMemo, useState } from 'react';
import ModuleHeader from '../ui/ModuleHeader';
import CastLineupsTab from './CastLineupsTab';
import CharactersDirectoryTab from './CharactersDirectoryTab';
import PerformersDirectoryTab from './PerformersDirectoryTab';
import { useLang } from '../../i18n/LangContext';

export default function CastConfigView({
  project,
  isReadOnly = false,
  onUpdateProject,
}) {
  const { t } = useLang();
  const [activeSubTab, setActiveSubTab] = useState('casts');
  const [selectedCastName, setSelectedCastName] = useState(
    () => project?.activeCast || project?.casts?.[0]?.name || ''
  );
  const [selectedCharId, setSelectedCharId] = useState(
    () => project?.characters?.[0]?.id || null
  );
  const [selectedPerformerId, setSelectedPerformerId] = useState(
    () => project?.performers?.[0]?.id || null
  );

  useEffect(() => {
    setSelectedCastName(project?.activeCast || project?.casts?.[0]?.name || '');
    setSelectedCharId(project?.characters?.[0]?.id || null);
    setSelectedPerformerId(project?.performers?.[0]?.id || null);
  }, [project?.id]);

  const casts = project?.casts || [];
  const characters = project?.characters || [];
  const performers = project?.performers || [];

  const subTabs = useMemo(
    () => [
      {
        value: 'casts',
        label: t('cast.tabCasts'),
        count: casts.filter((c) => c.status !== 'archived').length,
      },
      {
        value: 'characters',
        label: t('cast.tabCharacters'),
        count: characters.length,
      },
      {
        value: 'performers',
        label: t('cast.tabPerformers'),
        count: performers.length,
      },
    ],
    [t, casts, characters, performers]
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 text-zinc-100">
      <ModuleHeader
        layout="split"
        title={t('cast.moduleTitle')}
        subtitle={t('cast.moduleSubtitle')}
        subTabs={subTabs}
        activeSubTab={activeSubTab}
        onChangeSubTab={setActiveSubTab}
      />

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSubTab === 'casts' && (
          <CastLineupsTab
            project={project}
            selectedCastName={selectedCastName}
            setSelectedCastName={setSelectedCastName}
            isReadOnly={isReadOnly}
            onUpdateProject={onUpdateProject}
            t={t}
          />
        )}

        {activeSubTab === 'characters' && (
          <CharactersDirectoryTab
            project={project}
            selectedCharId={selectedCharId}
            setSelectedCharId={setSelectedCharId}
            isReadOnly={isReadOnly}
            onUpdateProject={onUpdateProject}
            t={t}
          />
        )}

        {activeSubTab === 'performers' && (
          <PerformersDirectoryTab
            project={project}
            selectedPerformerId={selectedPerformerId}
            setSelectedPerformerId={setSelectedPerformerId}
            isReadOnly={isReadOnly}
            onUpdateProject={onUpdateProject}
            t={t}
          />
        )}
      </div>
    </div>
  );
}
