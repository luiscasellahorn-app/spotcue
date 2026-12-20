import React, { useState, useMemo, useEffect } from 'react';
import { Copy, X, Plus, Search, Trash2, AlertTriangle } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import { formatTargetDisplay } from '../../utils/tracking.js';
import { deepClone } from '../../utils/versioning.js';
import { sanitizeOperatorForPublic, formatPublicOperatorLabel } from '../../utils/privacy.js';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';

const CATEGORIES = ['Principal', 'Ensemble', 'Musician', 'Scenic / Prop'];

function extractCastDraft(project) {
  return {
    activeCast: project?.activeCast || 'Cast A',
    castGroups: deepClone(project?.castGroups || ['Cast A']),
    targetDisplayMode: project?.targetDisplayMode || 'character',
    characters: deepClone(project?.characters || []),
    spotOperators: Object.fromEntries(
      (project?.spots || []).map((s) => [s.id, s.operatorId || ''])
    ),
    pendingRenames: {},
    pendingDeleteTargets: []
  };
}

export default function CastConfigView({ project, operators = [], isReadOnly, onUpdateProject }) {
  const { t } = useLang();
  const [draft, setDraft] = useState(() => extractCastDraft(project));
  const [newCastName, setNewCastName] = useState('');
  const [editingCastIdx, setEditingCastIdx] = useState(null);
  const [castRenameDraft, setCastRenameDraft] = useState('');
  const [confirmDeleteCast, setConfirmDeleteCast] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [newCharName, setNewCharName] = useState('');
  const [editingCharNameId, setEditingCharNameId] = useState(null);
  const [charNameDraft, setCharNameDraft] = useState('');
  const [renameError, setRenameError] = useState('');
  const [confirmDeleteCharId, setConfirmDeleteCharId] = useState(null);

  useEffect(() => {
    setDraft(extractCastDraft(project));
    setRenameError('');
    setConfirmDeleteCast(null);
    setConfirmDeleteCharId(null);
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const baseSnapshot = useMemo(() => extractCastDraft(project), [project]);
  const isDirty = useMemo(
    () => Boolean(project) && JSON.stringify(draft) !== JSON.stringify(baseSnapshot),
    [project, draft, baseSnapshot]
  );

  const castGroups = draft.castGroups || ['Cast A'];
  const characters = draft.characters || [];

  // Map cue usage and covering followspots per normalized character name
  const usageByNormName = useMemo(() => {
    const map = new Map();
    const spotById = new Map((project.spots || []).map((s) => [s.id, s]));

    (project.cues || []).forEach((cue) => {
      const seenSpotsInCue = new Map();
      Object.entries(cue.spots || {}).forEach(([spotId, act]) => {
        const clean = String(act?.target || '').trim().toLowerCase();
        if (!clean) return;
        if (!seenSpotsInCue.has(clean)) seenSpotsInCue.set(clean, new Set());
        seenSpotsInCue.get(clean).add(spotId);
      });

      seenSpotsInCue.forEach((spotIds, normName) => {
        if (!map.has(normName)) {
          map.set(normName, { cueCount: 0, spots: new Map() });
        }
        const entry = map.get(normName);
        entry.cueCount += 1;
        spotIds.forEach((sid) => {
          const sp = spotById.get(sid);
          if (sp) entry.spots.set(sid, sp);
        });
      });
    });

    return map;
  }, [project.cues, project.spots]);

  const filteredCharacters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((ch) => {
      if (categoryFilter !== 'ALL' && ch.category !== categoryFilter) return false;
      if (!q) return true;
      if (ch.name.toLowerCase().includes(q)) return true;
      if ((ch.visualId || '').toLowerCase().includes(q)) return true;
      return Object.values(ch.casts || {}).some((actor) =>
        String(actor || '').toLowerCase().includes(q)
      );
    });
  }, [characters, categoryFilter, search]);

  // Cast Group Operations (Buffered)
  const handleAddCastGroup = (e) => {
    e.preventDefault();
    if (isReadOnly) return;
    const clean = newCastName.trim();
    if (!clean || castGroups.some((g) => g.toLowerCase() === clean.toLowerCase())) return;
    setDraft((prev) => ({
      ...prev,
      castGroups: [...(prev.castGroups || []), clean],
      characters: (prev.characters || []).map((ch) => ({
        ...ch,
        casts: { ...(ch.casts || {}), [clean]: '' }
      }))
    }));
    setNewCastName('');
  };

  const handleDuplicateCastGroup = (sourceName) => {
    if (isReadOnly) return;
    let copyName = `${sourceName} Copy`;
    let n = 2;
    while (castGroups.some((g) => g.toLowerCase() === copyName.toLowerCase())) {
      copyName = `${sourceName} Copy ${n}`;
      n += 1;
    }
    setDraft((prev) => ({
      ...prev,
      castGroups: [...(prev.castGroups || []), copyName],
      characters: (prev.characters || []).map((ch) => ({
        ...ch,
        casts: { ...(ch.casts || {}), [copyName]: ch.casts?.[sourceName] || '' }
      }))
    }));
  };

  const handleRenameCastGroup = (oldName) => {
    setEditingCastIdx(null);
    const nextName = castRenameDraft.trim();
    if (!nextName || nextName === oldName) return;
    if (castGroups.some((g) => g !== oldName && g.toLowerCase() === nextName.toLowerCase())) return;

    setDraft((prev) => ({
      ...prev,
      activeCast: prev.activeCast === oldName ? nextName : prev.activeCast,
      castGroups: (prev.castGroups || []).map((g) => (g === oldName ? nextName : g)),
      characters: (prev.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        nextCasts[nextName] = nextCasts[oldName] || '';
        delete nextCasts[oldName];
        return { ...ch, casts: nextCasts };
      })
    }));
  };

  const handleDeleteCastGroup = (castName) => {
    if (castGroups.length <= 1) return;
    setDraft((prev) => {
      const nextGroups = (prev.castGroups || []).filter((g) => g !== castName);
      const nextActive = prev.activeCast === castName ? nextGroups[0] : prev.activeCast;
      return {
        ...prev,
        castGroups: nextGroups,
        activeCast: nextActive,
        characters: (prev.characters || []).map((ch) => {
          const nextCasts = { ...(ch.casts || {}) };
          delete nextCasts[castName];
          return { ...ch, casts: nextCasts };
        })
      };
    });
    setConfirmDeleteCast(null);
  };

  // Character Operations (Buffered)
  const handleAddCharacter = (e) => {
    e.preventDefault();
    if (isReadOnly) return;
    const clean = newCharName.trim();
    if (!clean) return;
    if (characters.some((c) => c.name.trim().toLowerCase() === clean.toLowerCase())) {
      setRenameError(t('cast.duplicateNameError'));
      return;
    }
    const casts = {};
    castGroups.forEach((g) => {
      casts[g] = '';
    });
    setDraft((prev) => ({
      ...prev,
      characters: [
        ...(prev.characters || []),
        {
          id: generateId(),
          name: clean,
          category: categoryFilter !== 'ALL' ? categoryFilter : 'Principal',
          visualId: '',
          casts
        }
      ]
    }));
    setNewCharName('');
    setRenameError('');
  };

  const commitCharacterRename = (charObj) => {
    setEditingCharNameId(null);
    const nextName = charNameDraft.trim();
    if (!nextName || nextName === charObj.name) return;

    const duplicate = characters.some(
      (c) => c.id !== charObj.id && c.name.trim().toLowerCase() === nextName.toLowerCase()
    );
    if (duplicate) {
      setRenameError(t('cast.duplicateNameError'));
      return;
    }
    setRenameError('');

    const oldNorm = charObj.name.trim().toLowerCase();
    setDraft((prev) => ({
      ...prev,
      characters: (prev.characters || []).map((c) =>
        c.id === charObj.id ? { ...c, name: nextName } : c
      ),
      pendingRenames: {
        ...(prev.pendingRenames || {}),
        [oldNorm]: nextName
      }
    }));
  };

  const handleDeleteCharacter = (charObj, removeFromCues) => {
    const oldNorm = charObj.name.trim().toLowerCase();
    setDraft((prev) => ({
      ...prev,
      characters: (prev.characters || []).filter((c) => c.id !== charObj.id),
      pendingDeleteTargets: removeFromCues
        ? Array.from(new Set([...(prev.pendingDeleteTargets || []), oldNorm]))
        : prev.pendingDeleteTargets
    }));
    setConfirmDeleteCharId(null);
  };

  const handleApplyChanges = () => {
    if (isReadOnly || !isDirty) return;
    const renames = draft.pendingRenames || {};
    const deletes = new Set(draft.pendingDeleteTargets || []);
    const hasCueMutations = Object.keys(renames).length > 0 || deletes.size > 0;

    onUpdateProject((proj) => {
      const nextCues = hasCueMutations
        ? (proj.cues || []).map((cue) => {
            let changed = false;
            const nextSpots = {};
            for (const [sid, act] of Object.entries(cue.spots || {})) {
              const norm = act?.target ? act.target.trim().toLowerCase() : '';
              if (norm && deletes.has(norm)) {
                changed = true;
                nextSpots[sid] = { ...act, target: '' };
              } else if (norm && renames[norm]) {
                changed = true;
                nextSpots[sid] = { ...act, target: renames[norm] };
              } else {
                nextSpots[sid] = act;
              }
            }
            return changed ? { ...cue, spots: nextSpots } : cue;
          })
        : proj.cues;

      return {
        ...proj,
        activeCast: draft.activeCast,
        castGroups: deepClone(draft.castGroups),
        targetDisplayMode: draft.targetDisplayMode,
        characters: deepClone(draft.characters),
        spots: (proj.spots || []).map((s) =>
          Object.prototype.hasOwnProperty.call(draft.spotOperators, s.id)
            ? { ...s, operatorId: draft.spotOperators[s.id] }
            : s
        ),
        cues: nextCues
      };
    });
  };

  const handleDiscardChanges = () => {
    setDraft(baseSnapshot);
    setRenameError('');
    setConfirmDeleteCast(null);
    setConfirmDeleteCharId(null);
  };

  const previewTarget = characters[0]?.name || 'LS1';
  const modeExamples = {
    character: formatTargetDisplay(previewTarget, characters, draft.activeCast, 'character', t('cast.unassignedActor')).display,
    actor: formatTargetDisplay(previewTarget, characters, draft.activeCast, 'actor', t('cast.unassignedActor')).display,
    both: formatTargetDisplay(previewTarget, characters, draft.activeCast, 'both', t('cast.unassignedActor')).display
  };

  const categoryOptions = CATEGORIES.map((cat) => ({
    value: cat,
    label: cat
  }));

  const operatorOptions = [
    { value: '', label: `— ${t('print.unassignedOp')} —` },
    ...operators.map((op) => {
      const safe = sanitizeOperatorForPublic(op);
      return { value: safe.id, label: formatPublicOperatorLabel(safe, '') };
    })
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="structured"
        title={t('cast.moduleTitle')}
        subtitle={t('cast.moduleSubtitle')}
        badge={
          <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-mono text-zinc-300">
            {characters.length}
          </span>
        }
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Top Control Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Dynamic Cast Groups */}
          <div className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  {t('cast.castGroupsTitle')} ({castGroups.length})
                </h2>
                <p className="text-[11px] text-zinc-500 mt-0.5">{t('cast.castHelp')}</p>
              </div>
              {!isReadOnly && (
                <form onSubmit={handleAddCastGroup} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCastName}
                    onChange={(e) => setNewCastName(e.target.value)}
                    placeholder={t('cast.newCastPlaceholder')}
                    className="w-32 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('cast.addNewCast')}</span>
                  </button>
                </form>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {castGroups.map((cg, idx) => {
                const isActive = draft.activeCast === cg;
                const isEditing = editingCastIdx === idx;
                return (
                  <div
                    key={cg}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                      isActive
                        ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={castRenameDraft}
                        onChange={(e) => setCastRenameDraft(e.target.value)}
                        onBlur={() => handleRenameCastGroup(cg)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameCastGroup(cg);
                          if (e.key === 'Escape') setEditingCastIdx(null);
                        }}
                        className="w-24 bg-zinc-900 border border-[#0A84FF] rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          !isReadOnly && setDraft((p) => ({ ...p, activeCast: cg }))
                        }
                        onDoubleClick={() => {
                          if (!isReadOnly) {
                            setEditingCastIdx(idx);
                            setCastRenameDraft(cg);
                          }
                        }}
                        className="font-semibold flex items-center gap-1.5"
                      >
                        <span>{cg}</span>
                        {isActive && (
                          <span className="px-1.5 py-0.2 rounded bg-[#0A84FF] text-[9px] font-black text-white">
                            {t('cast.activeBadge')}
                          </span>
                        )}
                      </button>
                    )}

                    {!isReadOnly && (
                      <div className="flex items-center gap-0.5 ml-1 border-l border-zinc-800 pl-1.5">
                        <button
                          type="button"
                          onClick={() => handleDuplicateCastGroup(cg)}
                          title={t('cast.duplicateCast')}
                          className="p-0.5 text-zinc-500 hover:text-zinc-200"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {confirmDeleteCast === cg ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCastGroup(cg)}
                            className="px-1.5 py-0.5 rounded bg-rose-600 text-[10px] font-bold text-white"
                          >
                            {t('cueSheet.confirm')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={castGroups.length <= 1}
                            onClick={() => setConfirmDeleteCast(cg)}
                            title={t('cast.deleteCast')}
                            className="p-0.5 text-zinc-500 hover:text-rose-400 disabled:opacity-30"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Target Display Mode */}
          <div className="lg:col-span-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              {t('cast.targetDisplayMode')}
            </h2>
            <SegmentedControl
              fullWidth
              size="sm"
              disabled={isReadOnly}
              value={draft.targetDisplayMode || 'character'}
              onChange={(val) =>
                setDraft((p) => ({ ...p, targetDisplayMode: val }))
              }
              options={[
                { value: 'character', label: t('cast.modeCharacter') },
                { value: 'actor', label: t('cast.modeActor') },
                { value: 'both', label: t('cast.modeBoth') }
              ]}
            />
            <div className="text-[11px] text-zinc-400 bg-zinc-950 border border-zinc-800/80 rounded px-2.5 py-1.5 truncate">
              <span className="text-zinc-500 mr-1.5">{t('cast.preview')}:</span>
              <span className="font-semibold text-zinc-100">
                {modeExamples[draft.targetDisplayMode || 'character']}
              </span>
            </div>
          </div>

          {/* Pre-Show Check: Booth Operators */}
          <div className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
              {t('preShow.tonightOperators')}
            </h2>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {(project.spots || []).map((spot) => (
                <div key={spot.id} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: spot.accent }}
                  />
                  <span className="font-bold text-zinc-200 w-12 shrink-0 truncate">
                    {spot.name}
                  </span>
                  <SelectPopover
                    size="sm"
                    className="flex-1 min-w-0"
                    disabled={isReadOnly}
                    value={draft.spotOperators?.[spot.id] || ''}
                    onChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        spotOperators: {
                          ...(prev.spotOperators || {}),
                          [spot.id]: val
                        }
                      }))
                    }
                    options={operatorOptions}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Filter & Add Character Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {['ALL', ...CATEGORIES].map((cat) => {
              const label =
                cat === 'ALL'
                  ? t('cast.allCategories')
                  : cat === 'Principal'
                    ? t('cast.catPrincipal')
                    : cat === 'Ensemble'
                      ? t('cast.catEnsemble')
                      : cat === 'Musician'
                        ? t('cast.catMusician')
                        : t('cast.catScenic');
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#409CFF]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('cast.searchPlaceholder')}
                className="w-56 bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            {!isReadOnly && (
              <form onSubmit={handleAddCharacter} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newCharName}
                  onChange={(e) => {
                    setNewCharName(e.target.value);
                    setRenameError('');
                  }}
                  placeholder={t('cast.newCharPlaceholder')}
                  className="w-40 bg-zinc-900 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('cast.addChar').replace(/^\+\s*/, '')}</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {renameError && (
          <div className="rounded-md bg-rose-950/40 border border-rose-500/40 px-3 py-1.5 text-xs text-rose-200">
            {renameError}
          </div>
        )}

        {/* Dynamic Cast Table */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                <th className="px-3 py-2.5">{t('cast.colCharacter')}</th>
                <th className="px-3 py-2.5">{t('cast.colCategory')}</th>
                {castGroups.map((cg) => (
                  <th key={cg} className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{cg}</span>
                      {draft.activeCast === cg && (
                        <span className="w-2 h-2 rounded-full bg-[#0A84FF]" />
                      )}
                    </span>
                  </th>
                ))}
                <th className="px-3 py-2.5">{t('cast.colVisualId')}</th>
                <th className="px-3 py-2.5 text-center">{t('cast.colCues')}</th>
                <th className="px-3 py-2.5 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {filteredCharacters.map((ch) => {
                const usage = usageByNormName.get(ch.name.trim().toLowerCase());
                const cueCount = usage?.cueCount || 0;
                const spotBadges = usage ? Array.from(usage.spots.values()) : [];
                const activeActorEmpty = !String(ch.casts?.[draft.activeCast] || '').trim();

                return (
                  <tr key={ch.id} className="hover:bg-zinc-950/40">
                    {/* Character Name (Double-click / click to cascade rename) */}
                    <td className="px-3 py-2 align-top min-w-[160px]">
                      {editingCharNameId === ch.id ? (
                        <input
                          type="text"
                          autoFocus
                          value={charNameDraft}
                          onChange={(e) => setCharNameDraft(e.target.value)}
                          onBlur={() => commitCharacterRename(ch)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitCharacterRename(ch);
                            if (e.key === 'Escape') setEditingCharNameId(null);
                          }}
                          className="w-full bg-zinc-950 border border-[#0A84FF] rounded px-2 py-1 text-xs font-bold text-white focus:outline-none"
                        />
                      ) : (
                        <div className="space-y-1">
                          <button
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => {
                              if (!isReadOnly) {
                                setEditingCharNameId(ch.id);
                                setCharNameDraft(ch.name);
                              }
                            }}
                            title="Click to rename (updates all cues automatically)"
                            className="font-bold text-zinc-100 hover:text-[#409CFF] text-left"
                          >
                            {ch.name}
                          </button>
                          {activeActorEmpty && (
                            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-[10px] font-medium text-amber-300">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>
                                {t('cast.unassignedActiveTag', { cast: draft.activeCast })}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Category */}
                    <td className="px-3 py-2 align-top">
                      <SelectPopover
                        size="sm"
                        className="w-36"
                        disabled={isReadOnly}
                        value={ch.category}
                        onChange={(val) =>
                          setDraft((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === ch.id ? { ...c, category: val } : c
                            )
                          }))
                        }
                        options={categoryOptions}
                      />
                    </td>

                    {/* Dynamic Cast Columns */}
                    {castGroups.map((cg) => {
                      const val = ch.casts?.[cg] || '';
                      const isActiveCol = draft.activeCast === cg;
                      const showAmber = isActiveCol && !val.trim();
                      return (
                        <td key={cg} className="px-3 py-2 align-top min-w-[150px]">
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={val}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                characters: prev.characters.map((c) =>
                                  c.id === ch.id
                                    ? {
                                        ...c,
                                        casts: { ...(c.casts || {}), [cg]: e.target.value }
                                      }
                                    : c
                                )
                              }))
                            }
                            placeholder={t('cast.unassignedActor')}
                            className={`w-full bg-zinc-950 border rounded px-2 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none ${
                              showAmber
                                ? 'border-amber-500/70 focus:border-amber-400'
                                : 'border-zinc-800 focus:border-[#0A84FF]'
                            }`}
                          />
                        </td>
                      );
                    })}

                    {/* Visual ID / Costume */}
                    <td className="px-3 py-2 align-top min-w-[180px]">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={ch.visualId || ''}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === ch.id ? { ...c, visualId: e.target.value } : c
                            )
                          }))
                        }
                        placeholder={t('cast.visualPlaceholder')}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                      />
                    </td>

                    {/* Cue Count + Spot Badges */}
                    <td className="px-3 py-2 align-top text-center">
                      <div className="font-mono font-bold text-zinc-200">{cueCount}</div>
                      {spotBadges.length > 0 && (
                        <div className="flex items-center justify-center gap-0.5 mt-1 flex-wrap">
                          {spotBadges.map((sp) => (
                            <span
                              key={sp.id}
                              className="px-1 py-0.2 rounded text-[9px] font-bold text-white"
                              style={{ backgroundColor: sp.accent }}
                            >
                              {sp.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Safe Inline Delete */}
                    <td className="px-3 py-2 align-top text-right whitespace-nowrap">
                      {!isReadOnly && (
                        confirmDeleteCharId === ch.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-950/60 border border-rose-500/40 rounded px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteCharacter(ch, false)}
                              className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-semibold text-zinc-100"
                            >
                              {t('cast.keepTextInCues')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCharacter(ch, true)}
                              className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-[10px] font-bold text-white"
                            >
                              {t('cast.deleteFromCues')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCharId(null)}
                              className="px-1 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-200"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (cueCount === 0) {
                                handleDeleteCharacter(ch, false);
                              } else {
                                setConfirmDeleteCharId(ch.id);
                              }
                            }}
                            className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      </div>

      <SettingsApplyBar
        isDirty={isDirty}
        isReadOnly={isReadOnly}
        onApply={handleApplyChanges}
        onDiscard={handleDiscardChanges}
      />
    </div>
  );
}
