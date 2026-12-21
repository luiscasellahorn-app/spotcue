import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Lock,
  Unlock,
  Archive,
  ArchiveRestore,
  Copy,
  CheckCircle2,
  Zap,
  Sparkles,
} from 'lucide-react';
import SegmentedControl from '../ui/SegmentedControl';
import SelectPopover from '../ui/SelectPopover';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import BlockApplyFooter from '../ui/BlockApplyFooter';
import CardStatusBadges from '../ui/CardStatusBadges';
import DatePickerField from '../ui/DatePickerField';
import PerformerPicker from './PerformerPicker';
import {
  CAST_CATEGORIES,
  mergeUniqueStrings,
  getInitials,
  getNextVariationCastName,
} from '../../utils/castModel';
import { generateId } from '../../utils/storage';
import { formatDateRange } from '../../utils/dates';

function getCategoryLabel(cat, t) {
  switch (cat) {
    case 'Principal':
      return t('cast.catCastPrincipal');
    case 'Alternate':
      return t('cast.catCastAlternate');
    case 'Swing':
      return t('cast.catCastSwing');
    case 'Upcoming':
      return t('cast.catCastUpcoming');
    default:
      return cat;
  }
}

function buildConfigSlice(cast) {
  return {
    name: cast?.name || '',
    category: cast?.category || 'Principal',
    startDate: cast?.startDate || '',
    endDate: cast?.endDate || '',
    notes: cast?.notes || '',
  };
}

function buildAssignmentsMap(characters, castName) {
  if (!castName) return {};
  const map = {};
  (characters || []).forEach((ch) => {
    map[ch.id] = (ch.casts || {})[castName] || '';
  });
  return map;
}

export default function CastLineupsTab({
  project,
  selectedCastName,
  setSelectedCastName,
  focusNewNameToken = 0,
  onAddBlankCast,
  isReadOnly = false,
  onUpdateProject,
  lang = 'en',
  t,
}) {
  const [railFilter, setRailFilter] = useState('available');
  const [addingCharInline, setAddingCharInline] = useState(false);
  const [newCharName, setNewCharName] = useState('');
  const [nameError, setNameError] = useState('');
  const [dateError, setDateError] = useState('');
  const nameInputRef = useRef(null);
  const newCharInputRef = useRef(null);
  const lastFocusTokenRef = useRef(focusNewNameToken);

  const casts = project?.casts || [];
  const characters = project?.characters || [];
  const performers = project?.performers || [];
  const activeCast = project?.activeCast || '';

  const castCategoryList = useMemo(
    () =>
      mergeUniqueStrings(
        Array.isArray(project?.castCategories) && project.castCategories.length > 0
          ? project.castCategories
          : CAST_CATEGORIES,
        casts.map((c) => c.category)
      ),
    [project?.castCategories, casts]
  );

  const availableCasts = useMemo(
    () => casts.filter((c) => c.status !== 'archived'),
    [casts]
  );
  const archivedCasts = useMemo(
    () => casts.filter((c) => c.status === 'archived'),
    [casts]
  );

  const visibleCasts = railFilter === 'archived' ? archivedCasts : availableCasts;

  const selectedCast = useMemo(
    () =>
      casts.find((c) => c.name === selectedCastName) ||
      visibleCasts[0] ||
      casts[0] ||
      null,
    [casts, selectedCastName, visibleCasts]
  );

  const assignmentsLocked = Boolean(selectedCast?.locked) || isReadOnly;
  const isCastLockedOnly = Boolean(selectedCast?.locked) && !isReadOnly;

  // --- Card 1 Buffered Draft (Cast Configuration — always editable when !isReadOnly) ---
  const committedConfig = useMemo(
    () => buildConfigSlice(selectedCast),
    [
      selectedCast?.name,
      selectedCast?.category,
      selectedCast?.startDate,
      selectedCast?.endDate,
      selectedCast?.notes,
    ]
  );
  const committedConfigKey = useMemo(
    () => JSON.stringify(committedConfig),
    [committedConfig]
  );
  const [configDraft, setConfigDraft] = useState(committedConfig);

  useEffect(() => {
    setConfigDraft(committedConfig);
    setNameError('');
    setDateError('');
  }, [selectedCast?.id, committedConfigKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focusNewNameToken > lastFocusTokenRef.current) {
      lastFocusTokenRef.current = focusNewNameToken;
      setRailFilter('available');
      setTimeout(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      }, 20);
    }
  }, [focusNewNameToken]);

  const configDirty = useMemo(
    () => Boolean(selectedCast) && JSON.stringify(configDraft) !== committedConfigKey,
    [selectedCast, configDraft, committedConfigKey]
  );

  // --- Card 2 Buffered Draft (Character Assignments) ---
  const committedAssignments = useMemo(
    () => buildAssignmentsMap(characters, selectedCast?.name || ''),
    [characters, selectedCast?.name]
  );
  const committedAssignmentsKey = useMemo(
    () => JSON.stringify(committedAssignments),
    [committedAssignments]
  );
  const [assignmentsDraft, setAssignmentsDraft] = useState(committedAssignments);

  useEffect(() => {
    setAssignmentsDraft(committedAssignments);
  }, [selectedCast?.id, selectedCast?.name, committedAssignmentsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const assignmentsDirty = useMemo(
    () => Boolean(selectedCast) && JSON.stringify(assignmentsDraft) !== committedAssignmentsKey,
    [selectedCast, assignmentsDraft, committedAssignmentsKey]
  );

  // Performers assigned ONLY to archived casts (and zero available casts)
  const archivedOnlyPerformerNames = useMemo(() => {
    const availNames = new Set(availableCasts.map((c) => c.name));
    const archNames = new Set(archivedCasts.map((c) => c.name));
    if (archNames.size === 0) return new Set();

    const inAvailable = new Set();
    const inArchived = new Set();
    characters.forEach((ch) => {
      Object.entries(ch.casts || {}).forEach(([cName, pName]) => {
        const clean = String(pName || '').trim().toLowerCase();
        if (!clean) return;
        if (availNames.has(cName)) inAvailable.add(clean);
        else if (archNames.has(cName)) inArchived.add(clean);
      });
    });

    const result = new Set();
    inArchived.forEach((name) => {
      if (!inAvailable.has(name)) result.add(name);
    });
    return result;
  }, [availableCasts, archivedCasts, characters]);

  const countAssignedForCast = (castName) =>
    characters.filter((ch) => Boolean((ch.casts || {})[castName]?.trim())).length;

  const draftAssignedCount = useMemo(
    () => characters.filter((ch) => Boolean((assignmentsDraft[ch.id] || '').trim())).length,
    [characters, assignmentsDraft]
  );

  // --- Immediate Rail & Header Structural Actions ---
  const handleCreateVariation = (sourceCast = selectedCast) => {
    if (isReadOnly || !sourceCast) return;
    const nextName = getNextVariationCastName(sourceCast.name, casts);
    const newCast = {
      id: generateId(),
      name: nextName,
      category: sourceCast.category || 'Principal',
      period: sourceCast.period || '',
      startDate: sourceCast.startDate || '',
      endDate: sourceCast.endDate || '',
      sealedInVersion: '',
      notes: sourceCast.notes || '',
      status: 'available',
      locked: false,
      parentCastName: sourceCast.name,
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
            [nextName]: (ch.casts || {})[sourceCast.name] || '',
          },
        })),
      };
    });
    setRailFilter('available');
    setSelectedCastName(nextName);
  };

  const handleSetActive = () => {
    if (!selectedCast || isReadOnly || selectedCast.status === 'archived') return;
    onUpdateProject((proj) => ({
      ...proj,
      activeCast: selectedCast.name,
    }));
  };

  const handleToggleLock = (nextLocked) => {
    if (!selectedCast || isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      casts: (proj.casts || []).map((c) =>
        c.name === selectedCast.name ? { ...c, locked: nextLocked } : c
      ),
    }));
  };

  const handleToggleArchive = () => {
    if (!selectedCast || isReadOnly) return;
    const nextStatus = selectedCast.status === 'archived' ? 'available' : 'archived';
    if (nextStatus === 'archived' && availableCasts.length <= 1) return;

    onUpdateProject((proj) => {
      const nextCasts = (proj.casts || []).map((c) =>
        c.name === selectedCast.name ? { ...c, status: nextStatus } : c
      );
      const nextAvailable = nextCasts.filter((c) => c.status !== 'archived');
      const nextActive =
        proj.activeCast === selectedCast.name && nextStatus === 'archived'
          ? nextAvailable[0]?.name || proj.activeCast
          : proj.activeCast;
      return {
        ...proj,
        activeCast: nextActive,
        casts: nextCasts,
        castGroups: nextAvailable.map((c) => c.name),
      };
    });
    setRailFilter(nextStatus === 'archived' ? 'archived' : 'available');
  };

  const handleDeleteCast = () => {
    if (!selectedCast || isReadOnly) return;
    if (selectedCast.status !== 'archived' && availableCasts.length <= 1) return;

    const targetName = selectedCast.name;
    const remaining = casts.filter((c) => c.name !== targetName);
    const remainingAvailable = remaining.filter((c) => c.status !== 'archived');

    onUpdateProject((proj) => {
      const nextCasts = (proj.casts || []).filter((c) => c.name !== targetName);
      const nextAvail = nextCasts.filter((c) => c.status !== 'archived');
      return {
        ...proj,
        activeCast:
          proj.activeCast === targetName
            ? nextAvail[0]?.name || nextCasts[0]?.name || ''
            : proj.activeCast,
        casts: nextCasts,
        castGroups: nextAvail.map((c) => c.name),
        characters: (proj.characters || []).map((ch) => {
          const nextMap = { ...(ch.casts || {}) };
          delete nextMap[targetName];
          return { ...ch, casts: nextMap };
        }),
      };
    });
    setSelectedCastName(remainingAvailable[0]?.name || remaining[0]?.name || '');
  };

  const handleQuickAddCharacter = () => {
    const clean = newCharName.trim();
    if (!clean || isReadOnly) return;
    if (characters.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return;
    onUpdateProject((proj) => ({
      ...proj,
      characters: [
        ...(proj.characters || []),
        {
          id: generateId(),
          name: clean,
          category: 'Principal',
          visualId: '',
          photoImage: '',
          casts: {},
        },
      ],
    }));
    setNewCharName('');
  };

  const handleCreateCastCategory = (rawCat) => {
    const clean = String(rawCat || '').trim();
    if (!clean || isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      castCategories: mergeUniqueStrings(
        proj.castCategories?.length ? proj.castCategories : CAST_CATEGORIES,
        [clean]
      ),
    }));
    setConfigDraft((prev) => ({ ...prev, category: clean }));
  };

  // --- Card 1 Apply / Discard (with explicit field validation) ---
  const applyConfigCard = () => {
    if (!selectedCast || isReadOnly || !configDirty) return;
    const oldName = selectedCast.name;
    const trimmedName = configDraft.name.trim();

    if (!trimmedName) {
      setNameError(t('validation.nameRequired'));
      nameInputRef.current?.focus();
      return;
    }

    const duplicate = casts.some(
      (c) => c.name !== oldName && c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setNameError(t('validation.duplicateName'));
      nameInputRef.current?.focus();
      return;
    }

    if (
      configDraft.startDate &&
      configDraft.endDate &&
      configDraft.endDate < configDraft.startDate
    ) {
      setDateError(t('validation.invalidDateRange'));
      return;
    }

    setNameError('');
    setDateError('');

    onUpdateProject((proj) => {
      const nextCasts = (proj.casts || []).map((c) => {
        if (c.name === oldName) {
          return {
            ...c,
            name: trimmedName,
            category: configDraft.category || 'Principal',
            startDate: configDraft.startDate || '',
            endDate: configDraft.endDate || '',
            notes: configDraft.notes || '',
          };
        }
        if (c.parentCastName === oldName) {
          return { ...c, parentCastName: trimmedName };
        }
        return c;
      });
      const nextChars =
        trimmedName !== oldName
          ? (proj.characters || []).map((ch) => {
              const nextMap = { ...(ch.casts || {}) };
              if (Object.prototype.hasOwnProperty.call(nextMap, oldName)) {
                nextMap[trimmedName] = nextMap[oldName];
                delete nextMap[oldName];
              }
              return { ...ch, casts: nextMap };
            })
          : proj.characters || [];

      return {
        ...proj,
        activeCast: proj.activeCast === oldName ? trimmedName : proj.activeCast,
        casts: nextCasts,
        castGroups: nextCasts.filter((c) => c.status !== 'archived').map((c) => c.name),
        characters: nextChars,
      };
    });
    if (trimmedName !== oldName) {
      setSelectedCastName(trimmedName);
    }
  };

  const discardConfigCard = () => {
    setConfigDraft(committedConfig);
    setNameError('');
    setDateError('');
  };

  // --- Card 2 Apply / Discard ---
  const handleAssignPerformerDraft = (charId, performerName) => {
    if (!selectedCast || assignmentsLocked) return;
    setAssignmentsDraft((prev) => ({
      ...prev,
      [charId]: performerName,
    }));
  };

  const handleCreateAndAssignPerformer = (charId, rawName) => {
    const clean = rawName.trim();
    if (!clean || !selectedCast || assignmentsLocked) return;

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
    setAssignmentsDraft((prev) => ({
      ...prev,
      [charId]: clean,
    }));
  };

  const applyAssignmentsCard = () => {
    if (!selectedCast || assignmentsLocked || !assignmentsDirty) return;
    const castName = selectedCast.name;
    onUpdateProject((proj) => ({
      ...proj,
      characters: (proj.characters || []).map((ch) =>
        Object.prototype.hasOwnProperty.call(assignmentsDraft, ch.id)
          ? {
              ...ch,
              casts: {
                ...(ch.casts || {}),
                [castName]: assignmentsDraft[ch.id] || '',
              },
            }
          : ch
      ),
    }));
  };

  const discardAssignmentsCard = () => {
    setAssignmentsDraft(committedAssignments);
  };

  const categoryOptions = useMemo(
    () =>
      castCategoryList.map((cat) => ({
        value: cat,
        label: getCategoryLabel(cat, t),
      })),
    [castCategoryList, t]
  );

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Left Rail */}
      <aside className="w-64 lg:w-72 shrink-0 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col min-h-0">
        <div className="p-3 border-b border-zinc-800/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('cast.castsRailTitle')}
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {visibleCasts.length}
            </span>
          </div>
          <SegmentedControl
            fullWidth
            size="sm"
            value={railFilter}
            onChange={(val) => {
              setRailFilter(val);
              const nextList = val === 'archived' ? archivedCasts : availableCasts;
              if (nextList.length > 0 && !nextList.some((c) => c.name === selectedCast?.name)) {
                setSelectedCastName(nextList[0].name);
              }
            }}
            options={[
              { value: 'available', label: `${t('cast.availableTab')} (${availableCasts.length})` },
              { value: 'archived', label: `${t('cast.archivedTab')} (${archivedCasts.length})` },
            ]}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {visibleCasts.map((c) => {
            const isSelected = selectedCast?.name === c.name;
            const isActive = activeCast === c.name;
            const assigned = countAssignedForCast(c.name);
            const dateRangeStr =
              formatDateRange(c.startDate, c.endDate, lang, t('validation.ongoing')) ||
              c.period ||
              '';
            return (
              <button
                key={c.id || c.name}
                type="button"
                onClick={() => setSelectedCastName(c.name)}
                className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-zinc-900 border-[#0A84FF]/70 text-zinc-100'
                    : 'bg-transparent border-transparent hover:bg-zinc-900/60 text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold truncate">{c.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {c.locked && (
                      <Lock
                        className="w-3 h-3 text-amber-400"
                        title={
                          c.sealedInVersion
                            ? t('cast.sealedBadge', { version: c.sealedInVersion })
                            : t('cast.consolidatedBadge')
                        }
                      />
                    )}
                    {isActive && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        {t('cast.activeBadge')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-zinc-500">
                  <span className="truncate">
                    {getCategoryLabel(c.category || 'Principal', t)}
                  </span>
                  <span className="font-mono shrink-0">
                    {assigned}/{characters.length}
                  </span>
                </div>
                {dateRangeStr && (
                  <div className="mt-0.5 font-mono text-[9.5px] text-zinc-500 truncate">
                    {dateRangeStr}
                  </div>
                )}
                {c.parentCastName && (
                  <div className="mt-0.5 text-[10px] text-sky-400/80 truncate">
                    ↳ {c.parentCastName}
                  </div>
                )}
              </button>
            );
          })}

          {visibleCasts.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-zinc-500">
              {railFilter === 'archived' ? t('cast.archivedTab') : t('cast.availableTab')}: 0
            </div>
          )}
        </div>

        <div className="p-2.5 border-t border-zinc-800/80 grid grid-cols-2 gap-1.5 bg-zinc-950/80">
          <button
            type="button"
            disabled={isReadOnly}
            onClick={onAddBlankCast}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-sky-400" />
            <span>{t('cast.addNewCast')}</span>
          </button>
          <button
            type="button"
            disabled={isReadOnly || !selectedCast}
            onClick={() => handleCreateVariation(selectedCast)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 disabled:opacity-40 transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('cast.newVariationBtn')}</span>
          </button>
        </div>
      </aside>

      {/* Right Detail Pane */}
      <div className="flex-1 overflow-y-auto p-5">
        {selectedCast && (
          <div className="max-w-5xl space-y-5">
            {/* Card 1: Cast Configuration (always editable when !isReadOnly) */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('cast.castConfigTitle')} — {selectedCast.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={configDirty}
                      isReadOnly={isReadOnly}
                      showSync={false}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{t('cast.castConfigTip')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {activeCast !== selectedCast.name && selectedCast.status !== 'archived' && (
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={handleSetActive}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('cast.setActiveBtn')}</span>
                    </button>
                  )}

                  {/* Compact Consolidated / Sealed Lock Pill */}
                  <button
                    type="button"
                    disabled={isReadOnly}
                    title={t('cast.lockAssignmentsTitle')}
                    onClick={() => handleToggleLock(!selectedCast.locked)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-40 ${
                      selectedCast.locked
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-200'
                        : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                    }`}
                  >
                    {selectedCast.locked ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          {selectedCast.sealedInVersion
                            ? t('cast.sealedBadge', { version: selectedCast.sealedInVersion })
                            : t('cast.consolidatedBadge')}
                        </span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{t('cast.unlockedBadge')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={
                      isReadOnly ||
                      (selectedCast.status !== 'archived' && availableCasts.length <= 1)
                    }
                    onClick={handleToggleArchive}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 disabled:opacity-40 transition-colors"
                  >
                    {selectedCast.status === 'archived' ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>{t('cast.unarchiveBtn')}</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>{t('cast.archiveBtn')}</span>
                      </>
                    )}
                  </button>

                  {(selectedCast.status === 'archived' || availableCasts.length > 1) && (
                    <InlineConfirmDelete
                      disabled={isReadOnly}
                      confirmLabel={t('cast.confirmDeleteCast', { name: selectedCast.name })}
                      onConfirm={handleDeleteCast}
                    />
                  )}
                </div>
              </div>

              {/* Row 1: Cast Name + Category + Start Date + End Date on ONE proportional row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[minmax(170px,1.4fr)_minmax(145px,1fr)_152px_152px] gap-3 text-xs">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('cast.castNameLabel')}
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    disabled={isReadOnly}
                    value={configDraft.name}
                    onChange={(e) => {
                      setNameError('');
                      setConfigDraft((prev) => ({ ...prev, name: e.target.value }));
                    }}
                    className={`w-full h-[31px] px-2.5 rounded-md bg-zinc-950 border text-xs text-zinc-100 focus:outline-none disabled:opacity-50 ${
                      nameError
                        ? 'border-rose-500 focus:border-rose-400'
                        : 'border-zinc-800 focus:border-[#0A84FF]'
                    }`}
                  />
                  {nameError && <p className="text-[11px] text-rose-400">{nameError}</p>}
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('cast.castCategoryLabel')}
                  </label>
                  <SelectPopover
                    searchable
                    searchPlaceholder={t('cast.searchOrCreateCat')}
                    createOptionLabel={t('cast.createCategoryLabel')}
                    onCreateOption={!isReadOnly ? handleCreateCastCategory : null}
                    size="sm"
                    disabled={isReadOnly}
                    value={configDraft.category || 'Principal'}
                    onChange={(val) =>
                      setConfigDraft((prev) => ({ ...prev, category: val }))
                    }
                    options={categoryOptions}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('cast.startDateLabel')}
                  </label>
                  <DatePickerField
                    disabled={isReadOnly}
                    value={configDraft.startDate}
                    onChange={(val) => {
                      setDateError('');
                      setConfigDraft((prev) => ({ ...prev, startDate: val }));
                    }}
                    placeholder="—"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('cast.endDateLabel')}
                  </label>
                  <DatePickerField
                    disabled={isReadOnly}
                    clearable
                    error={Boolean(dateError)}
                    value={configDraft.endDate}
                    onChange={(val) => {
                      setDateError('');
                      setConfigDraft((prev) => ({ ...prev, endDate: val }));
                    }}
                    placeholder={t('cast.endDatePlaceholder')}
                  />
                  {dateError && <p className="text-[11px] text-rose-400">{dateError}</p>}
                </div>
              </div>

              {/* Row 2: Lineup Notes */}
              <div className="space-y-1 text-xs">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('cast.castNotesLabel')}
                </label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={configDraft.notes || ''}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder={t('cast.castNotesPlaceholder')}
                  className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none disabled:opacity-50"
                />
              </div>

              <BlockApplyFooter
                isDirty={configDirty}
                isReadOnly={isReadOnly}
                canApplyAll={false}
                onApply={applyConfigCard}
                onDiscard={discardConfigCard}
              />
            </section>

            {/* Card 2: Character Assignments */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('cast.characterAssignmentsTitle')} — {selectedCast.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={assignmentsDirty}
                      isReadOnly={assignmentsLocked}
                      showSync={false}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {draftAssignedCount === 0 && characters.length > 0
                      ? t('cast.newBlankCastHint')
                      : t('cast.characterAssignmentsTip')}
                  </p>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 shrink-0">
                  {t('cast.assignedCountOf', {
                    assigned: draftAssignedCount,
                    total: characters.length,
                  })}
                </span>
              </div>

              {/* Traceability Banner inside Card 2 when assignments are locked */}
              {isCastLockedOnly && (
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-amber-200 min-w-0 flex-1">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="leading-snug">
                      {selectedCast.sealedInVersion
                        ? t('cast.lockedBannerSealed', {
                            version: selectedCast.sealedInVersion,
                            name: getNextVariationCastName(selectedCast.name, casts),
                          })
                        : t('cast.lockedBannerManual', {
                            name: getNextVariationCastName(selectedCast.name, casts),
                          })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCreateVariation(selectedCast)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-100 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {t('cast.createVariationBtn', {
                          name: getNextVariationCastName(selectedCast.name, casts),
                        })}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleLock(false)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition-colors"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>{t('cast.unlockAssignmentsBtn')}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="divide-y divide-zinc-800/70 border border-zinc-800 rounded-lg bg-zinc-950/70 overflow-hidden">
                {characters.map((ch) => {
                  const assignedPerformer = assignmentsDraft[ch.id] ?? '';
                  const parentVal = selectedCast.parentCastName
                    ? (ch.casts || {})[selectedCast.parentCastName] || ''
                    : null;
                  const changedVsParent =
                    Boolean(selectedCast.parentCastName) &&
                    assignedPerformer !== parentVal;

                  return (
                    <div
                      key={ch.id}
                      className="px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-zinc-900/40 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {ch.photoImage ? (
                          <img
                            src={ch.photoImage}
                            alt={ch.name}
                            className="w-8 h-8 rounded-md object-cover border border-zinc-700 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-400 shrink-0">
                            {getInitials(ch.name)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-zinc-100 truncate">
                              {ch.name}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 shrink-0">
                              {ch.category || 'Principal'}
                            </span>
                            {changedVsParent && (
                              <span
                                title={t('cast.changedVsParent', {
                                  parent: selectedCast.parentCastName,
                                })}
                                className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 shrink-0"
                              >
                                <Zap className="w-2.5 h-2.5" />
                                <span>
                                  {t('cast.changedVsParent', {
                                    parent: selectedCast.parentCastName,
                                  })}
                                </span>
                              </span>
                            )}
                          </div>
                          {ch.visualId && (
                            <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                              {ch.visualId}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="w-full sm:w-64 shrink-0">
                        <PerformerPicker
                          value={assignedPerformer}
                          performers={performers}
                          archivedPerformerNames={archivedOnlyPerformerNames}
                          archivedGroupLabel={t('cast.archivedPerformersGroup', {
                            count: archivedOnlyPerformerNames.size,
                          })}
                          disabled={assignmentsLocked}
                          unassignedLabel={t('cast.unassignedActor')}
                          searchPlaceholder={t('cast.searchPlaceholder')}
                          createLabelPrefix={t('cast.addPerformer')}
                          onChange={(val) => handleAssignPerformerDraft(ch.id, val)}
                          onCreatePerformer={(name) =>
                            handleCreateAndAssignPerformer(ch.id, name)
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Button-first + Character creation */}
              {!isReadOnly && (
                <div className="pt-1">
                  {!addingCharInline ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCharInline(true);
                        setTimeout(() => newCharInputRef.current?.focus(), 20);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950/60 hover:bg-[#0A84FF]/10 text-xs font-semibold text-zinc-300 hover:text-zinc-100 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
                      <span>{t('cast.addChar')}</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[200px] max-w-xs">
                        <Sparkles className="w-3.5 h-3.5 text-[#0A84FF] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          ref={newCharInputRef}
                          type="text"
                          value={newCharName}
                          onChange={(e) => setNewCharName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (newCharName.trim()) {
                                handleQuickAddCharacter();
                                setAddingCharInline(false);
                              }
                            } else if (e.key === 'Escape') {
                              setNewCharName('');
                              setAddingCharInline(false);
                            }
                          }}
                          placeholder={t('cast.newCharPlaceholder')}
                          className="w-full h-[31px] pl-8 pr-2.5 rounded-md bg-zinc-950 border border-[#0A84FF] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!newCharName.trim()}
                        onClick={() => {
                          handleQuickAddCharacter();
                          setAddingCharInline(false);
                        }}
                        className="px-3 h-[31px] rounded-md text-xs font-semibold bg-[#0A84FF] hover:bg-[#409CFF] text-white disabled:opacity-40 transition-colors"
                      >
                        {t('cueSheet.confirm')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCharName('');
                          setAddingCharInline(false);
                        }}
                        className="px-2.5 h-[31px] rounded-md text-xs font-medium bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition-colors"
                      >
                        {t('cueSheet.cancel')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <BlockApplyFooter
                isDirty={assignmentsDirty}
                isReadOnly={assignmentsLocked}
                canApplyAll={false}
                onApply={applyAssignmentsCard}
                onDiscard={discardAssignmentsCard}
              />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
