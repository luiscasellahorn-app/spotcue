import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import ModuleHeader from '../ui/ModuleHeader';
import CastLineupsTab from './CastLineupsTab';
import CharactersDirectoryTab from './CharactersDirectoryTab';
import PerformersDirectoryTab from './PerformersDirectoryTab';
import { useLang } from '../../i18n/LangContext';
import { getNextBlankCastName } from '../../utils/castModel';
import { generateId } from '../../utils/storage';
import { getTodayIsoDate } from '../../utils/dates';

function makeNextUniqueName(baseLabel, existingList) {
  const existing = new Set(
    (existingList || []).map((item) => String(item?.name || '').trim().toLowerCase())
  );
  let n = 1;
  while (existing.has(`${baseLabel} ${n}`.toLowerCase())) {
    n += 1;
  }
  return `${baseLabel} ${n}`;
}

export default function CastConfigView({
  project,
  isReadOnly = false,
  onUpdateProject,
}) {
  const { lang, t } = useLang();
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
  const [focusNewNameToken, setFocusNewNameToken] = useState(0);

  useEffect(() => {
    setSelectedCastName(project?.activeCast || project?.casts?.[0]?.name || '');
    setSelectedCharId(project?.characters?.[0]?.id || null);
    setSelectedPerformerId(project?.performers?.[0]?.id || null);
  }, [project?.id]);

  const casts = project?.casts || [];
  const characters = project?.characters || [];
  const performers = project?.performers || [];

  const handleAddBlankCast = () => {
    if (isReadOnly) return;
    const nextName = getNextBlankCastName(casts);
    const newCast = {
      id: generateId(),
      name: nextName,
      category: 'Principal',
      period: '',
      startDate: getTodayIsoDate(),
      endDate: '',
      sealedInVersion: '',
      notes: '',
      status: 'available',
      locked: false,
      parentCastName: '',
      createdAt: new Date().toISOString(),
    };
    onUpdateProject((proj) => {
      const nextCasts = [...(proj.casts || []), newCast];
      return {
        ...proj,
        casts: nextCasts,
        castGroups: nextCasts.filter((c) => c.status !== 'archived').map((c) => c.name),
        characters: (proj.characters || []).map((ch) => ({
          ...ch,
          casts: {
            ...(ch.casts || {}),
            [nextName]: '',
          },
        })),
      };
    });
    setSelectedCastName(nextName);
    setFocusNewNameToken((n) => n + 1);
  };

  const handleAddCharacter = (defaultCategory = 'Principal') => {
    if (isReadOnly) return;
    const nextName = makeNextUniqueName(t('cast.newCharDefaultName'), characters);
    const nextChar = {
      id: generateId(),
      name: nextName,
      category: defaultCategory || 'Principal',
      visualId: '',
      photoImage: '',
      casts: {},
    };
    onUpdateProject((proj) => ({
      ...proj,
      characters: [...(proj.characters || []), nextChar],
    }));
    setSelectedCharId(nextChar.id);
    setFocusNewNameToken((n) => n + 1);
  };

  const handleAddPerformer = (defaultRole = 'Principal') => {
    if (isReadOnly) return;
    const nextName = makeNextUniqueName(t('cast.newPerformerDefaultName'), performers);
    const nextPerformer = {
      id: generateId(),
      name: nextName,
      role: defaultRole || 'Principal',
      avatarImage: '',
      contractTag: '',
      startDate: '',
      endDate: '',
      visualNotes: '',
    };
    onUpdateProject((proj) => ({
      ...proj,
      performers: [...(proj.performers || []), nextPerformer],
    }));
    setSelectedPerformerId(nextPerformer.id);
    setFocusNewNameToken((n) => n + 1);
  };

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

  const headerAction = !isReadOnly ? (
    activeSubTab === 'casts' ? (
      <button
        type="button"
        onClick={handleAddBlankCast}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{t('cast.addNewCast')}</span>
      </button>
    ) : activeSubTab === 'characters' ? (
      <button
        type="button"
        onClick={() => handleAddCharacter('Principal')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{t('cast.addChar')}</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => handleAddPerformer('Principal')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{t('cast.addPerformer')}</span>
      </button>
    )
  ) : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 text-zinc-100">
      <ModuleHeader
        layout="split"
        title={t('cast.moduleTitle')}
        subtitle={t('cast.moduleSubtitle')}
        subTabs={subTabs}
        activeSubTab={activeSubTab}
        onChangeSubTab={setActiveSubTab}
        actions={headerAction}
      />

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSubTab === 'casts' && (
          <CastLineupsTab
            project={project}
            selectedCastName={selectedCastName}
            setSelectedCastName={setSelectedCastName}
            focusNewNameToken={focusNewNameToken}
            onAddBlankCast={handleAddBlankCast}
            isReadOnly={isReadOnly}
            onUpdateProject={onUpdateProject}
            lang={lang}
            t={t}
          />
        )}

        {activeSubTab === 'characters' && (
          <CharactersDirectoryTab
            project={project}
            selectedCharId={selectedCharId}
            setSelectedCharId={setSelectedCharId}
            focusNewNameToken={focusNewNameToken}
            onAddCharacter={handleAddCharacter}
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
            focusNewNameToken={focusNewNameToken}
            onAddPerformer={handleAddPerformer}
            isReadOnly={isReadOnly}
            onUpdateProject={onUpdateProject}
            lang={lang}
            t={t}
          />
        )}
      </div>
    </div>
  );
}
