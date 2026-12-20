import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Upload, Trash2, AlertTriangle } from 'lucide-react';
import SelectPopover from '../ui/SelectPopover';
import ToggleSwitch from '../ui/ToggleSwitch';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import PerformerPicker from './PerformerPicker';
import { CHARACTER_CATEGORIES, getInitials } from '../../utils/castModel';
import { generateId, resizeProjectLogoFile } from '../../utils/storage';

function getCharCategoryLabel(cat, t) {
  switch (cat) {
    case 'Principal':
      return t('cast.catPrincipal');
    case 'Ensemble':
      return t('cast.catEnsemble');
    case 'Musician':
      return t('cast.catMusician');
    case 'Scenic / Prop':
      return t('cast.catScenic');
    default:
      return cat;
  }
}

export default function CharactersDirectoryTab({
  draft,
  setDraft,
  cues = [],
  selectedCharId,
  setSelectedCharId,
  isReadOnly = false,
  t,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [newCharName, setNewCharName] = useState('');
  const [showArchivedCasts, setShowArchivedCasts] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [dupError, setDupError] = useState('');
  const [deleteStep, setDeleteStep] = useState(false);
  const fileInputRef = useRef(null);

  const characters = draft.characters || [];
  const casts = draft.casts || [];
  const performers = draft.performers || [];

  const filteredChars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((ch) => {
      if (catFilter !== 'ALL' && (ch.category || 'Principal') !== catFilter) return false;
      if (!q) return true;
      return (
        (ch.name || '').toLowerCase().includes(q) ||
        (ch.visualId || '').toLowerCase().includes(q)
      );
    });
  }, [characters, search, catFilter]);

  const selectedChar = useMemo(
    () =>
      characters.find((c) => c.id === selectedCharId) ||
      filteredChars[0] ||
      characters[0] ||
      null,
    [characters, selectedCharId, filteredChars]
  );

  const visibleCasts = useMemo(
    () =>
      casts.filter((c) => showArchivedCasts || c.status !== 'archived'),
    [casts, showArchivedCasts]
  );

  const cueUsageCount = useMemo(() => {
    if (!selectedChar) return 0;
    let count = 0;
    cues.forEach((cue) => {
      Object.values(cue.spots || {}).forEach((sp) => {
        if ((sp?.target || '').trim().toLowerCase() === selectedChar.name.trim().toLowerCase()) {
          count += 1;
        }
      });
    });
    return count;
  }, [cues, selectedChar]);

  const handleAddCharacter = () => {
    const clean = newCharName.trim();
    if (!clean || isReadOnly) return;
    if (characters.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      setDupError(t('cast.duplicateNameError'));
      return;
    }
    setDupError('');
    const nextChar = {
      id: generateId(),
      name: clean,
      category: catFilter !== 'ALL' ? catFilter : 'Principal',
      visualId: '',
      photoImage: '',
      casts: {},
    };
    setDraft((prev) => ({
      ...prev,
      characters: [...(prev.characters || []), nextChar],
    }));
    setSelectedCharId(nextChar.id);
    setNewCharName('');
  };

  const handleRenameChar = (nextName) => {
    if (!selectedChar || isReadOnly) return;
    const oldName = selectedChar.name;
    const trimmed = nextName.trim();
    if (
      trimmed &&
      characters.some((c) => c.id !== selectedChar.id && c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setDupError(t('cast.duplicateNameError'));
    } else {
      setDupError('');
    }
    setDraft((prev) => {
      const nextRenames = { ...(prev.pendingRenames || {}) };
      const rootOld =
        Object.keys(nextRenames).find((k) => nextRenames[k] === oldName) || oldName;
      if (trimmed && trimmed !== rootOld) {
        nextRenames[rootOld] = trimmed;
      }
      return {
        ...prev,
        pendingRenames: nextRenames,
        characters: (prev.characters || []).map((c) =>
          c.id === selectedChar.id ? { ...c, name: nextName } : c
        ),
      };
    });
  };

  const updateSelectedChar = (patch) => {
    if (!selectedChar || isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      characters: (prev.characters || []).map((c) =>
        c.id === selectedChar.id ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedChar || isReadOnly) return;
    try {
      setPhotoError('');
      const dataUrl = await resizeProjectLogoFile(file, 160);
      updateSelectedChar({ photoImage: dataUrl });
    } catch {
      setPhotoError(t('followspots.photoError'));
    }
  };

  const handleDeleteChar = (mode) => {
    if (!selectedChar || isReadOnly) return;
    const charName = selectedChar.name;
    const remaining = characters.filter((c) => c.id !== selectedChar.id);
    setDraft((prev) => ({
      ...prev,
      characters: remaining,
      pendingDeleteTargets:
        mode === 'deleteCues'
          ? [...(prev.pendingDeleteTargets || []), charName]
          : prev.pendingDeleteTargets || [],
    }));
    setDeleteStep(false);
    setSelectedCharId(remaining[0]?.id || null);
  };

  const handleAssignForCast = (castName, performerName) => {
    if (!selectedChar || isReadOnly) return;
    updateSelectedChar({
      casts: {
        ...(selectedChar.casts || {}),
        [castName]: performerName,
      },
    });
  };

  const handleCreateAndAssignForCast = (castName, rawName) => {
    const clean = rawName.trim();
    if (!clean || !selectedChar || isReadOnly) return;
    setDraft((prev) => {
      const exists = (prev.performers || []).some(
        (p) => p.name.toLowerCase() === clean.toLowerCase()
      );
      const nextPerformers = exists
        ? prev.performers || []
        : [
            ...(prev.performers || []),
            {
              id: generateId(),
              name: clean,
              role: 'Principal',
              avatarImage: '',
              contractTag: '',
              visualNotes: '',
            },
          ];
      return {
        ...prev,
        performers: nextPerformers,
        characters: (prev.characters || []).map((c) =>
          c.id === selectedChar.id
            ? {
                ...c,
                casts: {
                  ...(c.casts || {}),
                  [castName]: clean,
                },
              }
            : c
        ),
      };
    });
  };

  const categoryOptions = useMemo(
    () =>
      CHARACTER_CATEGORIES.map((c) => ({
        value: c,
        label: getCharCategoryLabel(c, t),
      })),
    [t]
  );

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Left Rail */}
      <aside className="w-64 lg:w-72 shrink-0 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col min-h-0">
        <div className="p-3 border-b border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('cast.charactersRailTitle')}
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {filteredChars.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('cast.searchPlaceholder')}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <SelectPopover
            size="sm"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { value: 'ALL', label: t('cast.allCategories') },
              ...categoryOptions,
            ]}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredChars.map((ch) => {
            const isSelected = selectedChar?.id === ch.id;
            const activeAssigned = (ch.casts || {})[draft.activeCast] || '';
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setSelectedCharId(ch.id);
                  setDeleteStep(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg border flex items-center gap-2.5 transition-colors ${
                  isSelected
                    ? 'bg-zinc-900 border-sky-500/60 text-zinc-100'
                    : 'bg-transparent border-transparent hover:bg-zinc-900/60 text-zinc-300'
                }`}
              >
                {ch.photoImage ? (
                  <img
                    src={ch.photoImage}
                    alt={ch.name}
                    className="w-7 h-7 rounded-md object-cover border border-zinc-700 shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                    {getInitials(ch.name)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{ch.name}</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    {activeAssigned || t('cast.unassignedActiveTag', { cast: draft.activeCast })}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {!isReadOnly && (
          <div className="p-2.5 border-t border-zinc-800/80 space-y-1.5 bg-zinc-950/80">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCharName}
                onChange={(e) => setNewCharName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCharacter();
                  }
                }}
                placeholder={t('cast.newCharPlaceholder')}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                disabled={!newCharName.trim()}
                onClick={handleAddCharacter}
                title={t('cast.addChar')}
                className="p-1.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 disabled:opacity-40 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {dupError && <p className="text-[10px] text-rose-400">{dupError}</p>}
          </div>
        )}
      </aside>

      {/* Right Detail Pane */}
      <div className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-6">
        {selectedChar && (
          <>
            {/* Character Sheet */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    {t('cast.characterSheetTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('cast.characterSheetTip')}
                  </p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    {cueUsageCount > 0 ? (
                      !deleteStep ? (
                        <button
                          type="button"
                          onClick={() => setDeleteStep(true)}
                          className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-zinc-950 border border-rose-500/40 rounded-lg px-2 py-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px] text-zinc-300">
                            {cueUsageCount} cues:
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteChar('keepText')}
                            className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-200"
                          >
                            {t('cast.keepTextInCues')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChar('deleteCues')}
                            className="px-2 py-0.5 rounded bg-rose-600/80 hover:bg-rose-600 text-[11px] text-white"
                          >
                            {t('cast.deleteFromCues')}
                          </button>
                        </div>
                      )
                    ) : (
                      <InlineConfirmDelete
                        confirmLabel={t('cast.deleteFromCues')}
                        onConfirm={() => handleDeleteChar('keepText')}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* 56x56 Character Photo */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div className="relative group">
                    {selectedChar.photoImage ? (
                      <img
                        src={selectedChar.photoImage}
                        alt={selectedChar.name}
                        className="w-14 h-14 rounded-xl object-cover border border-zinc-700 bg-zinc-950"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-400">
                        {getInitials(selectedChar.name)}
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadPhoto}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-300 disabled:opacity-40"
                    >
                      <Upload className="w-2.5 h-2.5" />
                      <span>{t('followspots.uploadPhotoBtn')}</span>
                    </button>
                    {selectedChar.photoImage && !isReadOnly && (
                      <button
                        type="button"
                        title={t('followspots.removePhotoTitle')}
                        onClick={() => updateSelectedChar({ photoImage: '' })}
                        className="px-1.5 py-0.5 rounded bg-zinc-950 hover:bg-rose-500/20 border border-zinc-800 text-[10px] text-zinc-400 hover:text-rose-300"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {photoError && (
                    <span className="text-[10px] text-rose-400">{photoError}</span>
                  )}
                </div>

                {/* Fields */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 w-full">
                  <div className="md:col-span-7">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.charNameLabel')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedChar.name}
                      onChange={(e) => handleRenameChar(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.charCategoryLabel')}
                    </label>
                    <SelectPopover
                      size="sm"
                      disabled={isReadOnly}
                      value={selectedChar.category || 'Principal'}
                      onChange={(val) => updateSelectedChar({ category: val })}
                      options={categoryOptions}
                    />
                  </div>
                  <div className="md:col-span-12">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.visualRefLabel')}
                    </label>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={selectedChar.visualId || ''}
                      onChange={(e) => updateSelectedChar({ visualId: e.target.value })}
                      placeholder={t('cast.visualPlaceholder')}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500 resize-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Performers Across Casts */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    {t('cast.performersAcrossCastsTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('cast.performersAcrossCastsTip')}
                  </p>
                </div>
                <ToggleSwitch
                  checked={showArchivedCasts}
                  onChange={setShowArchivedCasts}
                  label={t('cast.showArchivedCasts')}
                />
              </div>

              <div className="divide-y divide-zinc-800/70 border border-zinc-800/80 rounded-lg bg-zinc-950/60 overflow-hidden">
                {visibleCasts.map((c) => {
                  const assigned = (selectedChar.casts || {})[c.name] || '';
                  const castLocked = Boolean(c.locked) || isReadOnly;
                  return (
                    <div
                      key={c.id || c.name}
                      className="px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-zinc-200 truncate">
                          {c.name}
                        </span>
                        {c.name === draft.activeCast && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {t('cast.activeBadge')}
                          </span>
                        )}
                        {c.status === 'archived' && (
                          <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                            {t('cast.archivedTab')}
                          </span>
                        )}
                      </div>

                      <div className="w-full sm:w-64 shrink-0">
                        <PerformerPicker
                          value={assigned}
                          performers={performers}
                          disabled={castLocked}
                          unassignedLabel={t('cast.unassignedActor')}
                          searchPlaceholder={t('cast.searchPlaceholder')}
                          createLabelPrefix={t('cast.addPerformer')}
                          onChange={(val) => handleAssignForCast(c.name, val)}
                          onCreatePerformer={(name) =>
                            handleCreateAndAssignForCast(c.name, name)
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
