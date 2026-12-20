import React, { useEffect, useMemo, useState } from 'react';
import ModuleHeader from '../ui/ModuleHeader';
import SettingsApplyBar from '../ui/SettingsApplyBar';
import CastLineupsTab from './CastLineupsTab';
import CharactersDirectoryTab from './CharactersDirectoryTab';
import PerformersDirectoryTab from './PerformersDirectoryTab';
import { useLang } from '../../i18n/LangContext';

function buildDraftFromProject(project) {
  const casts = Array.isArray(project?.casts)
    ? project.casts.map((c) => ({ ...c }))
    : [];
  const characters = Array.isArray(project?.characters)
    ? project.characters.map((ch) => ({
        ...ch,
        casts: { ...(ch.casts || {}) },
      }))
    : [];
  const performers = Array.isArray(project?.performers)
    ? project.performers.map((p) => ({ ...p }))
    : [];
  const spots = Array.isArray(project?.spots) ? project.spots : [];
  const spotOperators = Object.fromEntries(
    spots.map((s) => [s.id, s.operatorId || ''])
  );
  return {
    activeCast: project?.activeCast || casts[0]?.name || '',
    casts,
    castGroups: Array.isArray(project?.castGroups)
      ? [...project.castGroups]
      : casts.filter((c) => c.status !== 'archived').map((c) => c.name),
    targetDisplayMode: project?.targetDisplayMode || 'both',
    characters,
    performers,
    spotOperators,
    spots,
    pendingRenames: {},
    pendingDeleteTargets: [],
  };
}

function serializeComparable(d) {
  return JSON.stringify({
    activeCast: d.activeCast,
    casts: d.casts,
    castGroups: d.castGroups,
    targetDisplayMode: d.targetDisplayMode,
    characters: d.characters,
    performers: d.performers,
    spotOperators: d.spotOperators,
  });
}

export default function CastConfigView({
  project,
  operators = [],
  isReadOnly = false,
  userDefaults = null,
  onUpdateProject,
}) {
  const { t } = useLang();
  const [activeSubTab, setActiveSubTab] = useState('casts');
  const [draft, setDraft] = useState(() => buildDraftFromProject(project));
  const [selectedCastName, setSelectedCastName] = useState(
    () => project?.activeCast || project?.casts?.[0]?.name || ''
  );
  const [selectedCharId, setSelectedCharId] = useState(
    () => project?.characters?.[0]?.id || null
  );
  const [selectedPerformerId, setSelectedPerformerId] = useState(
    () => project?.performers?.[0]?.id || null
  );

  const baselineSerialized = useMemo(
    () => serializeComparable(buildDraftFromProject(project)),
    [project]
  );
  const draftSerialized = useMemo(() => serializeComparable(draft), [draft]);
  const isDirty =
    baselineSerialized !== draftSerialized ||
    Object.keys(draft.pendingRenames || {}).length > 0 ||
    (draft.pendingDeleteTargets || []).length > 0;

  useEffect(() => {
    setDraft(buildDraftFromProject(project));
    setSelectedCastName(project?.activeCast || project?.casts?.[0]?.name || '');
    setSelectedCharId(project?.characters?.[0]?.id || null);
    setSelectedPerformerId(project?.performers?.[0]?.id || null);
  }, [project?.id]);

  // Keep draft in sync when external changes occur (e.g. Cue Sheet quick-add) and not dirty
  useEffect(() => {
    if (!isDirty) {
      setDraft(buildDraftFromProject(project));
    }
  }, [baselineSerialized]);

  const handleApply = () => {
    if (isReadOnly || !isDirty) return;
    const renames = draft.pendingRenames || {};
    const deletes = (draft.pendingDeleteTargets || []).map((s) =>
      s.trim().toLowerCase()
    );

    onUpdateProject((proj) => {
      let nextCues = proj.cues || [];
      const hasRename = Object.keys(renames).length > 0;
      const hasDelete = deletes.length > 0;

      if (hasRename || hasDelete) {
        nextCues = nextCues.map((cue) => {
          let cueChanged = false;
          const nextSpots = { ...(cue.spots || {}) };
          Object.keys(nextSpots).forEach((spotId) => {
            const sp = nextSpots[spotId];
            if (!sp?.target) return;
            const currentTarget = sp.target;
            const lower = currentTarget.trim().toLowerCase();

            if (hasDelete && deletes.includes(lower)) {
              nextSpots[spotId] = { ...sp, target: '' };
              cueChanged = true;
              return;
            }

            if (hasRename) {
              const matchedOld = Object.keys(renames).find(
                (oldName) => oldName.trim().toLowerCase() === lower
              );
              if (matchedOld && renames[matchedOld]) {
                nextSpots[spotId] = { ...sp, target: renames[matchedOld] };
                cueChanged = true;
              }
            }
          });
          return cueChanged ? { ...cue, spots: nextSpots } : cue;
        });
      }

      const cleanCharacters = (draft.characters || []).map((ch) => ({
        ...ch,
        name: ch.name.trim() || ch.name,
      }));
      const cleanPerformers = (draft.performers || []).map((p) => ({
        ...p,
        name: p.name.trim() || p.name,
      }));
      const cleanCasts = (draft.casts || []).map((c) => ({
        ...c,
        name: c.name.trim() || c.name,
      }));
      const availableNames = cleanCasts
        .filter((c) => c.status !== 'archived')
        .map((c) => c.name);

      return {
        ...proj,
        activeCast: draft.activeCast,
        casts: cleanCasts,
        castGroups: availableNames,
        targetDisplayMode: draft.targetDisplayMode,
        characters: cleanCharacters,
        performers: cleanPerformers,
        spots: (proj.spots || []).map((s) =>
          Object.prototype.hasOwnProperty.call(draft.spotOperators || {}, s.id)
            ? { ...s, operatorId: draft.spotOperators[s.id] }
            : s
        ),
        cues: nextCues,
      };
    });

    setDraft((prev) => ({
      ...prev,
      pendingRenames: {},
      pendingDeleteTargets: [],
    }));
  };

  const handleDiscard = () => {
    setDraft(buildDraftFromProject(project));
  };

  const subTabs = useMemo(
    () => [
      {
        value: 'casts',
        label: t('cast.tabCasts'),
        count: (draft.casts || []).filter((c) => c.status !== 'archived').length,
      },
      {
        value: 'characters',
        label: t('cast.tabCharacters'),
        count: (draft.characters || []).length,
      },
      {
        value: 'performers',
        label: t('cast.tabPerformers'),
        count: (draft.performers || []).length,
      },
    ],
    [t, draft.casts, draft.characters, draft.performers]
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
            draft={draft}
            setDraft={setDraft}
            selectedCastName={selectedCastName}
            setSelectedCastName={setSelectedCastName}
            operators={operators}
            isReadOnly={isReadOnly}
            userDefaults={userDefaults}
            t={t}
          />
        )}

        {activeSubTab === 'characters' && (
          <CharactersDirectoryTab
            draft={draft}
            setDraft={setDraft}
            cues={project?.cues || []}
            selectedCharId={selectedCharId}
            setSelectedCharId={setSelectedCharId}
            isReadOnly={isReadOnly}
            t={t}
          />
        )}

        {activeSubTab === 'performers' && (
          <PerformersDirectoryTab
            draft={draft}
            setDraft={setDraft}
            selectedPerformerId={selectedPerformerId}
            setSelectedPerformerId={setSelectedPerformerId}
            isReadOnly={isReadOnly}
            t={t}
          />
        )}
      </div>

      <SettingsApplyBar
        isDirty={isDirty}
        isReadOnly={isReadOnly}
        onApply={handleApply}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
