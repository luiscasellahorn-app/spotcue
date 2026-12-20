import React, { useMemo, useState } from 'react';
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
  UserCheck,
} from 'lucide-react';
import SegmentedControl from '../ui/SegmentedControl';
import SelectPopover from '../ui/SelectPopover';
import ToggleSwitch from '../ui/ToggleSwitch';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import { resolveDefaultPresets } from '../../utils/defaultPresets.js';
import PerformerPicker from './PerformerPicker';
import {
  CAST_CATEGORIES,
  getInitials,
  getNextBlankCastName,
  getNextVariationCastName,
} from '../../utils/castModel';
import { generateId } from '../../utils/storage';
import { formatTargetDisplay } from '../../utils/tracking';
import { formatPublicOperatorLabel } from '../../utils/privacy';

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

export default function CastLineupsTab({
  draft,
  setDraft,
  selectedCastName,
  setSelectedCastName,
  operators = [],
  isReadOnly = false,
  userDefaults = null,
  t,
}) {
  const activeCastTargetDefault = useMemo(
    () => resolveDefaultPresets(userDefaults).castTargetDisplayMode,
    [userDefaults]
  );
  const [railFilter, setRailFilter] = useState('available');
  const [newCharName, setNewCharName] = useState('');

  const casts = draft.casts || [];
  const characters = draft.characters || [];
  const performers = draft.performers || [];
  const spots = draft.spots || [];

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

  const isLocked = Boolean(selectedCast?.locked) || isReadOnly;
  const isCastLockedOnly = Boolean(selectedCast?.locked) && !isReadOnly;

  const countAssignedForCast = (castName) =>
    characters.filter((ch) => Boolean((ch.casts || {})[castName]?.trim())).length;

  const handleAddBlankCast = () => {
    if (isReadOnly) return;
    const nextName = getNextBlankCastName(casts);
    const newCast = {
      id: generateId(),
      name: nextName,
      category: 'Principal',
      period: '',
      notes: '',
      status: 'available',
      locked: false,
      parentCastName: '',
      createdAt: new Date().toISOString(),
    };
    setDraft((prev) => ({
      ...prev,
      casts: [...(prev.casts || []), newCast],
      castGroups: [...(prev.castGroups || []), nextName],
    }));
    setRailFilter('available');
    setSelectedCastName(nextName);
  };

  const handleCreateVariation = (sourceCast = selectedCast) => {
    if (isReadOnly || !sourceCast) return;
    const nextName = getNextVariationCastName(sourceCast.name, casts);
    const newCast = {
      id: generateId(),
      name: nextName,
      category: sourceCast.category || 'Principal',
      period: sourceCast.period || '',
      notes: sourceCast.notes || '',
      status: 'available',
      locked: false,
      parentCastName: sourceCast.name,
      createdAt: new Date().toISOString(),
    };
    setDraft((prev) => ({
      ...prev,
      casts: [...(prev.casts || []), newCast],
      castGroups: [...(prev.castGroups || []), nextName],
      characters: (prev.characters || []).map((ch) => ({
        ...ch,
        casts: {
          ...(ch.casts || {}),
          [nextName]: (ch.casts || {})[sourceCast.name] || '',
        },
      })),
    }));
    setRailFilter('available');
    setSelectedCastName(nextName);
  };

  const updateSelectedCast = (patch) => {
    if (!selectedCast || isLocked) return;
    setDraft((prev) => ({
      ...prev,
      casts: (prev.casts || []).map((c) =>
        c.name === selectedCast.name ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleRenameCast = (rawNextName) => {
    if (!selectedCast || isLocked) return;
    const nextName = rawNextName;
    const oldName = selectedCast.name;
    if (nextName === oldName) return;
    const trimmed = nextName.trim();
    if (
      trimmed &&
      casts.some((c) => c.name !== oldName && c.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      return;
    }

    setDraft((prev) => ({
      ...prev,
      activeCast: prev.activeCast === oldName ? nextName : prev.activeCast,
      casts: (prev.casts || []).map((c) => {
        if (c.name === oldName) return { ...c, name: nextName };
        if (c.parentCastName === oldName) return { ...c, parentCastName: nextName };
        return c;
      }),
      castGroups: (prev.castGroups || []).map((g) => (g === oldName ? nextName : g)),
      characters: (prev.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        if (Object.prototype.hasOwnProperty.call(nextCasts, oldName)) {
          nextCasts[nextName] = nextCasts[oldName];
          delete nextCasts[oldName];
        }
        return { ...ch, casts: nextCasts };
      }),
    }));
    setSelectedCastName(nextName);
  };

  const handleToggleLock = (nextLocked) => {
    if (!selectedCast || isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      casts: (prev.casts || []).map((c) =>
        c.name === selectedCast.name ? { ...c, locked: nextLocked } : c
      ),
    }));
  };

  const handleToggleArchive = () => {
    if (!selectedCast || isReadOnly) return;
    const nextStatus = selectedCast.status === 'archived' ? 'available' : 'archived';
    if (nextStatus === 'archived' && availableCasts.length <= 1) return;

    setDraft((prev) => {
      const nextCasts = (prev.casts || []).map((c) =>
        c.name === selectedCast.name ? { ...c, status: nextStatus } : c
      );
      const nextAvailable = nextCasts.filter((c) => c.status !== 'archived');
      const nextActive =
        prev.activeCast === selectedCast.name && nextStatus === 'archived'
          ? nextAvailable[0]?.name || prev.activeCast
          : prev.activeCast;
      return {
        ...prev,
        activeCast: nextActive,
        casts: nextCasts,
        castGroups: nextAvailable.map((c) => c.name),
      };
    });
    if (nextStatus === 'archived') {
      setRailFilter('archived');
    } else {
      setRailFilter('available');
    }
  };

  const handleDeleteCast = () => {
    if (!selectedCast || isReadOnly) return;
    if (selectedCast.status !== 'archived' && availableCasts.length <= 1) return;

    const targetName = selectedCast.name;
    const remaining = casts.filter((c) => c.name !== targetName);
    const remainingAvailable = remaining.filter((c) => c.status !== 'archived');

    setDraft((prev) => ({
      ...prev,
      activeCast:
        prev.activeCast === targetName
          ? remainingAvailable[0]?.name || remaining[0]?.name || ''
          : prev.activeCast,
      casts: remaining,
      castGroups: remainingAvailable.map((c) => c.name),
      characters: (prev.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        delete nextCasts[targetName];
        return { ...ch, casts: nextCasts };
      }),
    }));
    setSelectedCastName(remainingAvailable[0]?.name || remaining[0]?.name || '');
  };

  const handleAssignPerformer = (charId, performerName) => {
    if (!selectedCast || isLocked) return;
    setDraft((prev) => ({
      ...prev,
      characters: (prev.characters || []).map((ch) =>
        ch.id === charId
          ? {
              ...ch,
              casts: {
                ...(ch.casts || {}),
                [selectedCast.name]: performerName,
              },
            }
          : ch
      ),
    }));
  };

  const handleCreateAndAssignPerformer = (charId, rawName) => {
    const clean = rawName.trim();
    if (!clean || !selectedCast || isLocked) return;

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
        characters: (prev.characters || []).map((ch) =>
          ch.id === charId
            ? {
                ...ch,
                casts: {
                  ...(ch.casts || {}),
                  [selectedCast.name]: clean,
                },
              }
            : ch
        ),
      };
    });
  };

  const handleQuickAddCharacter = () => {
    const clean = newCharName.trim();
    if (!clean || isReadOnly) return;
    if (characters.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return;
    setDraft((prev) => ({
      ...prev,
      characters: [
        ...(prev.characters || []),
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

  const categoryOptions = useMemo(
    () =>
      CAST_CATEGORIES.map((cat) => ({
        value: cat,
        label: getCategoryLabel(cat, t),
      })),
    [t]
  );

  const previewSample = useMemo(() => {
    const sampleChar =
      characters.find((c) => (c.casts || {})[selectedCast?.name || '']) || characters[0];
    if (!sampleChar) return '—';
    const res = formatTargetDisplay(
      sampleChar.name,
      characters,
      selectedCast?.name || draft.activeCast,
      draft.targetDisplayMode || 'both',
      t('cast.unassignedActor')
    );
    return res?.display || '—';
  }, [characters, selectedCast, draft.activeCast, draft.targetDisplayMode, t]);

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
            const isActive = draft.activeCast === c.name;
            const assigned = countAssignedForCast(c.name);
            return (
              <button
                key={c.id || c.name}
                type="button"
                onClick={() => setSelectedCastName(c.name)}
                className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-zinc-900 border-sky-500/60 text-zinc-100'
                    : 'bg-transparent border-transparent hover:bg-zinc-900/60 text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold truncate">{c.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {c.locked && <Lock className="w-3 h-3 text-amber-400" />}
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
                    {c.period ? ` · ${c.period}` : ''}
                  </span>
                  <span className="font-mono shrink-0">
                    {assigned}/{characters.length}
                  </span>
                </div>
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
            onClick={handleAddBlankCast}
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
      <div className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-6">
        {selectedCast && (
          <>
            {/* Consolidated Lock Banner */}
            {isCastLockedOnly && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-amber-200">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t('cast.lockedBannerText')}</span>
                </div>
                <div className="flex items-center gap-2">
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
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition-colors"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>{t('cast.unlockTempBtn')}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Section 1: Cast Configuration */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    {t('cast.castConfigTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{t('cast.castConfigTip')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {draft.activeCast !== selectedCast.name && selectedCast.status !== 'archived' && (
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, activeCast: selectedCast.name }))
                      }
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('cast.setActiveBtn')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={
                      isReadOnly ||
                      (selectedCast.status !== 'archived' && availableCasts.length <= 1)
                    }
                    onClick={handleToggleArchive}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 disabled:opacity-40 transition-colors"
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

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    {t('cast.castNameLabel')}
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={selectedCast.name}
                    onChange={(e) => handleRenameCast(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    {t('cast.castCategoryLabel')}
                  </label>
                  <SelectPopover
                    size="sm"
                    disabled={isLocked}
                    value={selectedCast.category || 'Principal'}
                    onChange={(val) => updateSelectedCast({ category: val })}
                    options={categoryOptions}
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    {t('cast.castPeriodLabel')}
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={selectedCast.period || ''}
                    onChange={(e) => updateSelectedCast({ period: e.target.value })}
                    placeholder={t('cast.castPeriodPlaceholder')}
                    className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                <div className="md:col-span-7">
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                    {t('cast.castNotesLabel')}
                  </label>
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    value={selectedCast.notes || ''}
                    onChange={(e) => updateSelectedCast({ notes: e.target.value })}
                    placeholder={t('cast.castNotesPlaceholder')}
                    className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500 resize-none disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-5 pt-4 md:pt-5 flex flex-col gap-1.5">
                  <ToggleSwitch
                    disabled={isReadOnly}
                    checked={Boolean(selectedCast.locked)}
                    onChange={handleToggleLock}
                    label={t('cast.consolidatedLockLabel')}
                  />
                  <p className="text-[11px] text-zinc-500 leading-snug">
                    {t('cast.consolidatedLockHint')}
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: Target Display Mode & Booth Operators */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-zinc-200">
                    {t('cast.targetDisplayMode')}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-zinc-500">
                      {t('cast.preview')}:{' '}
                      <span className="text-zinc-200 font-medium">{previewSample}</span>
                    </span>
                    <ResetDefaultsButton
                      isReadOnly={isReadOnly}
                      isAtDefaults={(draft.targetDisplayMode || 'both') === activeCastTargetDefault}
                      onReset={() =>
                        setDraft((prev) => ({
                          ...prev,
                          targetDisplayMode: activeCastTargetDefault
                        }))
                      }
                    />
                  </div>
                </div>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  disabled={isReadOnly}
                  value={draft.targetDisplayMode || 'both'}
                  onChange={(val) =>
                    setDraft((prev) => ({ ...prev, targetDisplayMode: val }))
                  }
                  options={[
                    { value: 'character', label: t('cast.modeCharacter') },
                    { value: 'actor', label: t('cast.modeActor') },
                    { value: 'both', label: t('cast.modeBoth') },
                  ]}
                />
              </div>

              <div className="lg:col-span-5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t('preShow.tonightOperators')}</span>
                </div>
                <div className="space-y-1.5">
                  {spots.map((spot) => {
                    const opId = (draft.spotOperators || {})[spot.id] || '';
                    return (
                      <div key={spot.id} className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: spot.accent || '#38bdf8' }}
                        />
                        <span className="text-xs font-semibold text-zinc-200 w-14 shrink-0 truncate">
                          {spot.name}
                        </span>
                        <SelectPopover
                          size="sm"
                          className="flex-1 min-w-0"
                          disabled={isReadOnly}
                          value={opId}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              spotOperators: {
                                ...(prev.spotOperators || {}),
                                [spot.id]: val,
                              },
                            }))
                          }
                          options={[
                            { value: '', label: t('cast.unassignedActor') },
                            ...operators.map((op) => ({
                              value: op.id,
                              label: formatPublicOperatorLabel(op, op.name),
                            })),
                          ]}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section 3: Character Assignments */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    {t('cast.characterAssignmentsTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('cast.characterAssignmentsTip')}
                  </p>
                </div>
                <span className="text-xs font-mono px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
                  {t('cast.assignedCountOf', {
                    assigned: countAssignedForCast(selectedCast.name),
                    total: characters.length,
                  })}
                </span>
              </div>

              <div className="divide-y divide-zinc-800/70 border border-zinc-800/80 rounded-lg bg-zinc-950/60 overflow-hidden">
                {characters.map((ch) => {
                  const assignedPerformer = (ch.casts || {})[selectedCast.name] || '';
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
                          <div className="flex items-center gap-2">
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
                          disabled={isLocked}
                          unassignedLabel={t('cast.unassignedActor')}
                          searchPlaceholder={t('cast.searchPlaceholder')}
                          createLabelPrefix={t('cast.addPerformer')}
                          onChange={(val) => handleAssignPerformer(ch.id, val)}
                          onCreatePerformer={(name) =>
                            handleCreateAndAssignPerformer(ch.id, name)
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick inline + Character */}
              {!isReadOnly && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1 max-w-xs">
                    <Sparkles className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={newCharName}
                      onChange={(e) => setNewCharName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAddCharacter();
                        }
                      }}
                      placeholder={t('cast.newCharPlaceholder')}
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!newCharName.trim()}
                    onClick={handleQuickAddCharacter}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 disabled:opacity-40 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-sky-400" />
                    <span>{t('cast.addChar')}</span>
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
