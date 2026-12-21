import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Upload, Trash2, AlertTriangle } from 'lucide-react';
import SelectPopover from '../ui/SelectPopover';
import ToggleSwitch from '../ui/ToggleSwitch';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import BlockApplyFooter from '../ui/BlockApplyFooter';
import CardStatusBadges from '../ui/CardStatusBadges';
import PerformerPicker from './PerformerPicker';
import { CHARACTER_CATEGORIES, mergeUniqueStrings, getInitials } from '../../utils/castModel';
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

function buildCharSheetSlice(ch) {
  return {
    name: ch?.name || '',
    category: ch?.category || 'Principal',
    visualId: ch?.visualId || '',
    photoImage: ch?.photoImage || '',
  };
}

function buildCharCastsMap(ch, casts) {
  const map = {};
  (casts || []).forEach((c) => {
    map[c.name] = (ch?.casts || {})[c.name] || '';
  });
  return map;
}

export default function CharactersDirectoryTab({
  project,
  selectedCharId,
  setSelectedCharId,
  focusNewNameToken = 0,
  onAddCharacter,
  isReadOnly = false,
  onUpdateProject,
  t,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [showArchivedCasts, setShowArchivedCasts] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [sheetNameError, setSheetNameError] = useState('');
  const [deleteStep, setDeleteStep] = useState(false);
  const fileInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const lastFocusTokenRef = useRef(focusNewNameToken);

  const characters = project?.characters || [];
  const casts = project?.casts || [];
  const performers = project?.performers || [];
  const cues = project?.cues || [];
  const activeCast = project?.activeCast || '';

  const charCategoryList = useMemo(
    () =>
      mergeUniqueStrings(
        Array.isArray(project?.characterCategories) && project.characterCategories.length > 0
          ? project.characterCategories
          : CHARACTER_CATEGORIES,
        characters.map((ch) => ch.category)
      ),
    [project?.characterCategories, characters]
  );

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
    () => casts.filter((c) => showArchivedCasts || c.status !== 'archived'),
    [casts, showArchivedCasts]
  );

  // --- Card 1 Buffered Draft (Character Sheet) ---
  const committedSheet = useMemo(
    () => buildCharSheetSlice(selectedChar),
    [selectedChar?.name, selectedChar?.category, selectedChar?.visualId, selectedChar?.photoImage]
  );
  const committedSheetKey = useMemo(() => JSON.stringify(committedSheet), [committedSheet]);
  const [sheetDraft, setSheetDraft] = useState(committedSheet);

  useEffect(() => {
    setSheetDraft(committedSheet);
    setSheetNameError('');
    setPhotoError('');
    setDeleteStep(false);
  }, [selectedChar?.id, committedSheetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focusNewNameToken > lastFocusTokenRef.current) {
      lastFocusTokenRef.current = focusNewNameToken;
      setTimeout(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      }, 20);
    }
  }, [focusNewNameToken]);

  const sheetDirty = useMemo(
    () => Boolean(selectedChar) && JSON.stringify(sheetDraft) !== committedSheetKey,
    [selectedChar, sheetDraft, committedSheetKey]
  );

  // --- Card 2 Buffered Draft (Performers Across Casts) ---
  const committedAcross = useMemo(
    () => buildCharCastsMap(selectedChar, casts),
    [selectedChar, casts]
  );
  const committedAcrossKey = useMemo(() => JSON.stringify(committedAcross), [committedAcross]);
  const [acrossDraft, setAcrossDraft] = useState(committedAcross);

  useEffect(() => {
    setAcrossDraft(committedAcross);
  }, [selectedChar?.id, committedAcrossKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const acrossDirty = useMemo(
    () => Boolean(selectedChar) && JSON.stringify(acrossDraft) !== committedAcrossKey,
    [selectedChar, acrossDraft, committedAcrossKey]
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

  const handleDeleteChar = (mode) => {
    if (!selectedChar || isReadOnly) return;
    const charId = selectedChar.id;
    const charNameLower = selectedChar.name.trim().toLowerCase();
    const remaining = characters.filter((c) => c.id !== charId);

    onUpdateProject((proj) => {
      let nextCues = proj.cues || [];
      if (mode === 'deleteCues') {
        nextCues = nextCues.map((cue) => {
          let changed = false;
          const nextSpots = { ...(cue.spots || {}) };
          Object.keys(nextSpots).forEach((spotId) => {
            const sp = nextSpots[spotId];
            if (sp?.target && sp.target.trim().toLowerCase() === charNameLower) {
              nextSpots[spotId] = { ...sp, target: '' };
              changed = true;
            }
          });
          return changed ? { ...cue, spots: nextSpots } : cue;
        });
      }
      return {
        ...proj,
        characters: (proj.characters || []).filter((c) => c.id !== charId),
        cues: nextCues,
      };
    });
    setDeleteStep(false);
    setSelectedCharId(remaining[0]?.id || null);
  };

  const handleCreateCharCategory = (rawCat) => {
    const clean = String(rawCat || '').trim();
    if (!clean || isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      characterCategories: mergeUniqueStrings(
        proj.characterCategories?.length ? proj.characterCategories : CHARACTER_CATEGORIES,
        [clean]
      ),
    }));
    setSheetDraft((prev) => ({ ...prev, category: clean }));
  };

  // --- Card 1 Apply / Discard (with explicit visual validation) ---
  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedChar || isReadOnly) return;
    try {
      setPhotoError('');
      const dataUrl = await resizeProjectLogoFile(file, 160);
      setSheetDraft((prev) => ({ ...prev, photoImage: dataUrl }));
    } catch {
      setPhotoError(t('followspots.photoError'));
    }
  };

  const applySheetCard = () => {
    if (!selectedChar || isReadOnly || !sheetDirty) return;
    const oldName = selectedChar.name;
    const trimmedName = sheetDraft.name.trim();

    if (!trimmedName) {
      setSheetNameError(t('validation.nameRequired'));
      nameInputRef.current?.focus();
      return;
    }

    const dup = characters.some(
      (c) => c.id !== selectedChar.id && c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (dup) {
      setSheetNameError(t('validation.duplicateName'));
      nameInputRef.current?.focus();
      return;
    }
    setSheetNameError('');

    onUpdateProject((proj) => {
      let nextCues = proj.cues || [];
      if (trimmedName !== oldName) {
        const oldLower = oldName.trim().toLowerCase();
        nextCues = nextCues.map((cue) => {
          let changed = false;
          const nextSpots = { ...(cue.spots || {}) };
          Object.keys(nextSpots).forEach((spotId) => {
            const sp = nextSpots[spotId];
            if (sp?.target && sp.target.trim().toLowerCase() === oldLower) {
              nextSpots[spotId] = { ...sp, target: trimmedName };
              changed = true;
            }
          });
          return changed ? { ...cue, spots: nextSpots } : cue;
        });
      }

      return {
        ...proj,
        characters: (proj.characters || []).map((c) =>
          c.id === selectedChar.id
            ? {
                ...c,
                name: trimmedName,
                category: sheetDraft.category || 'Principal',
                visualId: sheetDraft.visualId || '',
                photoImage: sheetDraft.photoImage || '',
              }
            : c
        ),
        cues: nextCues,
      };
    });
  };

  const discardSheetCard = () => {
    setSheetDraft(committedSheet);
    setSheetNameError('');
    setPhotoError('');
  };

  // --- Card 2 Apply / Discard ---
  const handleCreateAndAssignForCast = (castName, rawName) => {
    const clean = rawName.trim();
    if (!clean || !selectedChar || isReadOnly) return;
    const exists = performers.some((p) => p.name.toLowerCase() === clean.toLowerCase());
    if (!exists) {
      onUpdateProject((proj) => ({
        ...proj,
        performers: [
          ...(proj.performers || []),
          {
            id: generateId(),
            name: clean,
            role: 'Principal',
            avatarImage: '',
            contractTag: '',
            startDate: '',
            endDate: '',
            visualNotes: '',
          },
        ],
      }));
    }
    setAcrossDraft((prev) => ({
      ...prev,
      [castName]: clean,
    }));
  };

  const applyAcrossCard = () => {
    if (!selectedChar || isReadOnly || !acrossDirty) return;
    onUpdateProject((proj) => ({
      ...proj,
      characters: (proj.characters || []).map((c) =>
        c.id === selectedChar.id
          ? {
              ...c,
              casts: {
                ...(c.casts || {}),
                ...acrossDraft,
              },
            }
          : c
      ),
    }));
  };

  const discardAcrossCard = () => {
    setAcrossDraft(committedAcross);
  };

  const categoryOptions = useMemo(
    () =>
      charCategoryList.map((c) => ({
        value: c,
        label: getCharCategoryLabel(c, t),
      })),
    [charCategoryList, t]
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

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('cast.searchPlaceholder')}
                className="w-full h-[30px] pl-8 pr-2 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="w-[118px] shrink-0">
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
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredChars.map((ch) => {
            const isSelected = selectedChar?.id === ch.id;
            const activeAssigned = (ch.casts || {})[activeCast] || '';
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
                    ? 'bg-zinc-900 border-[#0A84FF]/70 text-zinc-100'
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
                    {activeAssigned || t('cast.unassignedActiveTag', { cast: activeCast })}
                  </div>
                </div>
              </button>
            );
          })}

          {!isReadOnly && onAddCharacter && (
            <button
              type="button"
              onClick={() => onAddCharacter(catFilter !== 'ALL' ? catFilter : 'Principal')}
              className="w-full mt-1 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950/40 hover:bg-[#0A84FF]/10 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>{t('cast.addChar')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Right Detail Pane */}
      <div className="flex-1 overflow-y-auto p-5">
        {selectedChar && (
          <div className="max-w-5xl space-y-5">
            {/* Card 1: Character Sheet */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('cast.characterSheetTitle')} — {selectedChar.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={sheetDirty}
                      isReadOnly={isReadOnly}
                      showSync={false}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('cast.characterSheetTip')}
                  </p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2 shrink-0">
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
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() => handleDeleteChar('keepText')}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* 56x56 Character Photo (fixed width, zero layout shift) */}
                <div className="w-[72px] shrink-0 flex flex-col items-center gap-1.5">
                  <div className="relative w-14 h-14">
                    {sheetDraft.photoImage ? (
                      <img
                        src={sheetDraft.photoImage}
                        alt={sheetDraft.name}
                        className="w-14 h-14 rounded-xl object-cover border border-zinc-700 bg-zinc-950"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-400">
                        {getInitials(sheetDraft.name)}
                      </div>
                    )}
                    {sheetDraft.photoImage && !isReadOnly && (
                      <button
                        type="button"
                        title={t('followspots.removePhotoTitle')}
                        onClick={() => setSheetDraft((prev) => ({ ...prev, photoImage: '' }))}
                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-zinc-900 hover:bg-rose-600 border border-zinc-600 hover:border-rose-400 text-zinc-300 hover:text-white flex items-center justify-center text-[10px] leading-none shadow transition-colors z-10"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadPhoto}
                  />
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-300 disabled:opacity-40 transition-colors"
                  >
                    <Upload className="w-2.5 h-2.5" />
                    <span>{t('followspots.uploadPhotoBtn')}</span>
                  </button>
                  {photoError && (
                    <span className="text-[10px] text-rose-400 text-center">{photoError}</span>
                  )}
                </div>

                {/* Fields (sized-to-content) */}
                <div className="flex-1 min-w-0 space-y-3 w-full text-xs">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="w-full sm:w-64 space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.charNameLabel')}
                      </label>
                      <input
                        ref={nameInputRef}
                        type="text"
                        disabled={isReadOnly}
                        value={sheetDraft.name}
                        onChange={(e) => {
                          setSheetNameError('');
                          setSheetDraft((prev) => ({ ...prev, name: e.target.value }));
                        }}
                        className={`w-full h-[31px] px-2.5 rounded-md bg-zinc-950 border text-xs text-zinc-100 focus:outline-none disabled:opacity-50 ${
                          sheetNameError
                            ? 'border-rose-500 focus:border-rose-400'
                            : 'border-zinc-800 focus:border-[#0A84FF]'
                        }`}
                      />
                      {sheetNameError && (
                        <p className="text-[11px] text-rose-400">{sheetNameError}</p>
                      )}
                    </div>
                    <div className="w-full sm:w-48 space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.charCategoryLabel')}
                      </label>
                      <SelectPopover
                        searchable
                        searchPlaceholder={t('cast.searchOrCreateCat')}
                        createOptionLabel={t('cast.createCategoryLabel')}
                        onCreateOption={!isReadOnly ? handleCreateCharCategory : null}
                        size="sm"
                        disabled={isReadOnly}
                        value={sheetDraft.category || 'Principal'}
                        onChange={(val) =>
                          setSheetDraft((prev) => ({ ...prev, category: val }))
                        }
                        options={categoryOptions}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('cast.visualRefLabel')}
                    </label>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={sheetDraft.visualId || ''}
                      onChange={(e) =>
                        setSheetDraft((prev) => ({ ...prev, visualId: e.target.value }))
                      }
                      placeholder={t('cast.visualPlaceholder')}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              <BlockApplyFooter
                isDirty={sheetDirty}
                isReadOnly={isReadOnly}
                canApplyAll={false}
                onApply={applySheetCard}
                onDiscard={discardSheetCard}
              />
            </section>

            {/* Card 2: Performers Across Casts */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('cast.performersAcrossCastsTitle')}
                    </h3>
                    <CardStatusBadges
                      isDirty={acrossDirty}
                      isReadOnly={isReadOnly}
                      showSync={false}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('cast.performersAcrossCastsTip')}
                  </p>
                </div>
                <ToggleSwitch
                  checked={showArchivedCasts}
                  onChange={setShowArchivedCasts}
                  label={t('cast.showArchivedCasts')}
                />
              </div>

              <div className="divide-y divide-zinc-800/70 border border-zinc-800 rounded-lg bg-zinc-950/70 overflow-hidden">
                {visibleCasts.map((c) => {
                  const assigned = acrossDraft[c.name] ?? '';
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
                        {c.name === activeCast && (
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
                          onChange={(val) =>
                            setAcrossDraft((prev) => ({ ...prev, [c.name]: val }))
                          }
                          onCreatePerformer={(name) =>
                            handleCreateAndAssignForCast(c.name, name)
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <BlockApplyFooter
                isDirty={acrossDirty}
                isReadOnly={isReadOnly}
                canApplyAll={false}
                onApply={applyAcrossCard}
                onDiscard={discardAcrossCard}
              />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
