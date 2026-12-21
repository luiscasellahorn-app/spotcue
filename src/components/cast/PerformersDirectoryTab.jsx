import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Upload } from 'lucide-react';
import SelectPopover from '../ui/SelectPopover';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import BlockApplyFooter from '../ui/BlockApplyFooter';
import CardStatusBadges from '../ui/CardStatusBadges';
import DatePickerField from '../ui/DatePickerField';
import { PerformerAvatar } from './PerformerPicker';
import { PERFORMER_ROLES, mergeUniqueStrings, getInitials } from '../../utils/castModel';
import { resizeProjectLogoFile } from '../../utils/storage';

function getRoleLabel(role, t) {
  switch (role) {
    case 'Principal':
      return t('followspots.rolePrincipal');
    case 'Vocalist':
      return t('cast.roleVocalist');
    case 'Dancer':
      return t('cast.roleDancer');
    case 'Swing':
      return t('cast.roleSwing');
    case 'Musician':
      return t('cast.roleMusician');
    default:
      return role;
  }
}

function buildProfileSlice(p) {
  return {
    name: p?.name || '',
    role: p?.role || 'Principal',
    contractTag: p?.contractTag || '',
    startDate: p?.startDate || '',
    endDate: p?.endDate || '',
    visualNotes: p?.visualNotes || '',
    avatarImage: p?.avatarImage || '',
  };
}

export default function PerformersDirectoryTab({
  project,
  selectedPerformerId,
  setSelectedPerformerId,
  focusNewNameToken = 0,
  onAddPerformer,
  isReadOnly = false,
  onUpdateProject,
  t,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [photoError, setPhotoError] = useState('');
  const [profileNameError, setProfileNameError] = useState('');
  const [dateError, setDateError] = useState('');
  const fileInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const lastFocusTokenRef = useRef(focusNewNameToken);

  const performers = project?.performers || [];
  const characters = project?.characters || [];
  const casts = project?.casts || [];
  const activeCast = project?.activeCast || '';

  const performerRoleList = useMemo(
    () =>
      mergeUniqueStrings(
        Array.isArray(project?.performerRoles) && project.performerRoles.length > 0
          ? project.performerRoles
          : PERFORMER_ROLES,
        performers.map((p) => p.role)
      ),
    [project?.performerRoles, performers]
  );

  const filteredPerformers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return performers.filter((p) => {
      if (roleFilter !== 'ALL' && (p.role || 'Principal') !== roleFilter) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.contractTag || '').toLowerCase().includes(q) ||
        (p.visualNotes || '').toLowerCase().includes(q)
      );
    });
  }, [performers, search, roleFilter]);

  const selectedPerformer = useMemo(
    () =>
      performers.find((p) => p.id === selectedPerformerId) ||
      filteredPerformers[0] ||
      performers[0] ||
      null,
    [performers, selectedPerformerId, filteredPerformers]
  );

  // --- Card 1 Buffered Draft (Performer Profile) ---
  const committedProfile = useMemo(
    () => buildProfileSlice(selectedPerformer),
    [
      selectedPerformer?.name,
      selectedPerformer?.role,
      selectedPerformer?.contractTag,
      selectedPerformer?.startDate,
      selectedPerformer?.endDate,
      selectedPerformer?.visualNotes,
      selectedPerformer?.avatarImage,
    ]
  );
  const committedProfileKey = useMemo(
    () => JSON.stringify(committedProfile),
    [committedProfile]
  );
  const [profileDraft, setProfileDraft] = useState(committedProfile);

  useEffect(() => {
    setProfileDraft(committedProfile);
    setProfileNameError('');
    setDateError('');
    setPhotoError('');
  }, [selectedPerformer?.id, committedProfileKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focusNewNameToken > lastFocusTokenRef.current) {
      lastFocusTokenRef.current = focusNewNameToken;
      setTimeout(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      }, 20);
    }
  }, [focusNewNameToken]);

  const profileDirty = useMemo(
    () => Boolean(selectedPerformer) && JSON.stringify(profileDraft) !== committedProfileKey,
    [selectedPerformer, profileDraft, committedProfileKey]
  );

  const assignedEntries = useMemo(() => {
    if (!selectedPerformer) return [];
    const results = [];
    characters.forEach((ch) => {
      casts.forEach((c) => {
        if ((ch.casts || {})[c.name] === selectedPerformer.name) {
          results.push({ character: ch, cast: c });
        }
      });
    });
    return results;
  }, [selectedPerformer, characters, casts]);

  // Inherited contract dates from the performer's primary cast (prefers activeCast, then available cast with dates)
  const inheritedCast = useMemo(() => {
    if (!selectedPerformer) return null;
    const assignedCasts = [];
    const seen = new Set();
    assignedEntries.forEach(({ cast }) => {
      if (cast && !seen.has(cast.name)) {
        seen.add(cast.name);
        assignedCasts.push(cast);
      }
    });
    if (assignedCasts.length === 0) return null;
    return (
      assignedCasts.find((c) => c.name === activeCast && (c.startDate || c.endDate)) ||
      assignedCasts.find((c) => c.status !== 'archived' && (c.startDate || c.endDate)) ||
      assignedCasts.find((c) => c.startDate || c.endDate) ||
      null
    );
  }, [selectedPerformer, assignedEntries, activeCast]);

  const handleDeletePerformer = () => {
    if (!selectedPerformer || isReadOnly) return;
    const oldName = selectedPerformer.name;
    const targetId = selectedPerformer.id;
    const remaining = performers.filter((p) => p.id !== targetId);

    onUpdateProject((proj) => ({
      ...proj,
      performers: (proj.performers || []).filter((p) => p.id !== targetId),
      characters: (proj.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        let changed = false;
        Object.keys(nextCasts).forEach((castName) => {
          if (nextCasts[castName] === oldName) {
            nextCasts[castName] = '';
            changed = true;
          }
        });
        return changed ? { ...ch, casts: nextCasts } : ch;
      }),
    }));
    setSelectedPerformerId(remaining[0]?.id || null);
  };

  const handleCreatePerformerRole = (rawRole) => {
    const clean = String(rawRole || '').trim();
    if (!clean || isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      performerRoles: mergeUniqueStrings(
        proj.performerRoles?.length ? proj.performerRoles : PERFORMER_ROLES,
        [clean]
      ),
    }));
    setProfileDraft((prev) => ({ ...prev, role: clean }));
  };

  // --- Card 1 Apply / Discard (with explicit visual validation) ---
  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedPerformer || isReadOnly) return;
    try {
      setPhotoError('');
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setProfileDraft((prev) => ({ ...prev, avatarImage: dataUrl }));
    } catch {
      setPhotoError(t('followspots.photoError'));
    }
  };

  const applyProfileCard = () => {
    if (!selectedPerformer || isReadOnly || !profileDirty) return;
    const oldName = selectedPerformer.name;
    const trimmedName = profileDraft.name.trim();

    if (!trimmedName) {
      setProfileNameError(t('validation.nameRequired'));
      nameInputRef.current?.focus();
      return;
    }

    const dup = performers.some(
      (p) =>
        p.id !== selectedPerformer.id &&
        p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (dup) {
      setProfileNameError(t('validation.duplicateName'));
      nameInputRef.current?.focus();
      return;
    }

    if (
      profileDraft.startDate &&
      profileDraft.endDate &&
      profileDraft.endDate < profileDraft.startDate
    ) {
      setDateError(t('validation.invalidDateRange'));
      return;
    }

    setProfileNameError('');
    setDateError('');

    onUpdateProject((proj) => ({
      ...proj,
      performers: (proj.performers || []).map((p) =>
        p.id === selectedPerformer.id
          ? {
              ...p,
              name: trimmedName,
              role: profileDraft.role || 'Principal',
              contractTag: profileDraft.contractTag || '',
              startDate: profileDraft.startDate || '',
              endDate: profileDraft.endDate || '',
              visualNotes: profileDraft.visualNotes || '',
              avatarImage: profileDraft.avatarImage || '',
            }
          : p
      ),
      characters:
        trimmedName !== oldName
          ? (proj.characters || []).map((ch) => {
              const nextCasts = { ...(ch.casts || {}) };
              let changed = false;
              Object.keys(nextCasts).forEach((castName) => {
                if (nextCasts[castName] === oldName) {
                  nextCasts[castName] = trimmedName;
                  changed = true;
                }
              });
              return changed ? { ...ch, casts: nextCasts } : ch;
            })
          : proj.characters || [],
    }));
  };

  const discardProfileCard = () => {
    setProfileDraft(committedProfile);
    setProfileNameError('');
    setDateError('');
    setPhotoError('');
  };

  const roleOptions = useMemo(
    () =>
      performerRoleList.map((r) => ({
        value: r,
        label: getRoleLabel(r, t),
      })),
    [performerRoleList, t]
  );

  const inheritedHint = inheritedCast
    ? t('cast.inheritedFromCast', { cast: inheritedCast.name })
    : '';

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Left Rail */}
      <aside className="w-64 lg:w-72 shrink-0 border-r border-zinc-800/80 bg-zinc-950/60 flex flex-col min-h-0">
        <div className="p-3 border-b border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {t('cast.performersRailTitle')}
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {filteredPerformers.length}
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

            <div className="w-[112px] shrink-0">
              <SelectPopover
                size="sm"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[{ value: 'ALL', label: t('cast.allRoles') }, ...roleOptions]}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredPerformers.map((p) => {
            const isSelected = selectedPerformer?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPerformerId(p.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg border flex items-center gap-2.5 transition-colors ${
                  isSelected
                    ? 'bg-zinc-900 border-[#0A84FF]/70 text-zinc-100'
                    : 'bg-transparent border-transparent hover:bg-zinc-900/60 text-zinc-300'
                }`}
              >
                <PerformerAvatar performer={p} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{p.name}</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    {[getRoleLabel(p.role || 'Principal', t), p.contractTag]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </button>
            );
          })}

          {!isReadOnly && onAddPerformer && (
            <button
              type="button"
              onClick={() => onAddPerformer(roleFilter !== 'ALL' ? roleFilter : 'Principal')}
              className="w-full mt-1 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950/40 hover:bg-[#0A84FF]/10 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>{t('cast.addPerformer')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Right Detail Pane */}
      <div className="flex-1 overflow-y-auto p-5">
        {selectedPerformer && (
          <div className="max-w-5xl space-y-5">
            {/* Card 1: Performer Profile */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('cast.performerProfileTitle')} — {selectedPerformer.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={profileDirty}
                      isReadOnly={isReadOnly}
                      showSync={false}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('cast.performerProfileTip')}
                  </p>
                </div>

                {!isReadOnly && (
                  <div className="shrink-0">
                    <InlineConfirmDelete
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={handleDeletePerformer}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* 56x56 Circular Performer Photo (fixed width, zero layout shift) */}
                <div className="w-[72px] shrink-0 flex flex-col items-center gap-1.5">
                  <div className="relative w-14 h-14">
                    {profileDraft.avatarImage ? (
                      <img
                        src={profileDraft.avatarImage}
                        alt={profileDraft.name}
                        className="w-14 h-14 rounded-full object-cover border border-zinc-700 bg-zinc-950"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-300">
                        {getInitials(profileDraft.name)}
                      </div>
                    )}
                    {profileDraft.avatarImage && !isReadOnly && (
                      <button
                        type="button"
                        title={t('followspots.removePhotoTitle')}
                        onClick={() =>
                          setProfileDraft((prev) => ({ ...prev, avatarImage: '' }))
                        }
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

                {/* Fields: 1 proportional row on desktop + Visual Notes below */}
                <div className="flex-1 min-w-0 space-y-3 w-full text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(160px,1.35fr)_minmax(125px,0.9fr)_minmax(125px,0.95fr)_146px_146px] gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.performerNameLabel')}
                      </label>
                      <input
                        ref={nameInputRef}
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.name}
                        onChange={(e) => {
                          setProfileNameError('');
                          setProfileDraft((prev) => ({ ...prev, name: e.target.value }));
                        }}
                        className={`w-full h-[31px] px-2.5 rounded-md bg-zinc-950 border text-xs text-zinc-100 focus:outline-none disabled:opacity-50 ${
                          profileNameError
                            ? 'border-rose-500 focus:border-rose-400'
                            : 'border-zinc-800 focus:border-[#0A84FF]'
                        }`}
                      />
                      {profileNameError && (
                        <p className="text-[11px] text-rose-400">{profileNameError}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.performerRoleLabel')}
                      </label>
                      <SelectPopover
                        searchable
                        searchPlaceholder={t('cast.searchOrCreateRole')}
                        createOptionLabel={t('cast.createRoleLabel')}
                        onCreateOption={!isReadOnly ? handleCreatePerformerRole : null}
                        size="sm"
                        disabled={isReadOnly}
                        value={profileDraft.role || 'Principal'}
                        onChange={(val) =>
                          setProfileDraft((prev) => ({ ...prev, role: val }))
                        }
                        options={roleOptions}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.performerContractLabel')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileDraft.contractTag || ''}
                        onChange={(e) =>
                          setProfileDraft((prev) => ({ ...prev, contractTag: e.target.value }))
                        }
                        placeholder={t('cast.performerContractPlaceholder')}
                        className="w-full h-[31px] px-2.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.contractStartLabel')}
                      </label>
                      <DatePickerField
                        disabled={isReadOnly}
                        clearable
                        value={profileDraft.startDate}
                        inheritedValue={inheritedCast?.startDate || ''}
                        inheritedHint={inheritedHint}
                        onChange={(val) => {
                          setDateError('');
                          setProfileDraft((prev) => ({ ...prev, startDate: val }));
                        }}
                        placeholder="—"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('cast.contractEndLabel')}
                      </label>
                      <DatePickerField
                        disabled={isReadOnly}
                        clearable
                        error={Boolean(dateError)}
                        value={profileDraft.endDate}
                        inheritedValue={inheritedCast?.endDate || ''}
                        inheritedHint={inheritedCast?.endDate ? inheritedHint : ''}
                        onChange={(val) => {
                          setDateError('');
                          setProfileDraft((prev) => ({ ...prev, endDate: val }));
                        }}
                        placeholder={t('cast.endDatePlaceholder')}
                      />
                      {dateError && <p className="text-[11px] text-rose-400">{dateError}</p>}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('cast.performerNotesLabel')}
                    </label>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={profileDraft.visualNotes || ''}
                      onChange={(e) =>
                        setProfileDraft((prev) => ({ ...prev, visualNotes: e.target.value }))
                      }
                      placeholder={t('cast.performerNotesPlaceholder')}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              <BlockApplyFooter
                isDirty={profileDirty}
                isReadOnly={isReadOnly}
                canApplyAll={false}
                onApply={applyProfileCard}
                onDiscard={discardProfileCard}
              />
            </section>

            {/* Card 2: Assigned Characters across casts */}
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="border-b border-zinc-800 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  {t('cast.assignedCharactersTitle')}
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {t('cast.assignedCharactersTip')}
                </p>
              </div>

              {assignedEntries.length === 0 ? (
                <div className="px-4 py-6 rounded-lg border border-dashed border-zinc-800 text-center text-xs text-zinc-500">
                  {t('cast.noAssignmentsYet')}
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/70 border border-zinc-800 rounded-lg bg-zinc-950/70 overflow-hidden">
                  {assignedEntries.map(({ character, cast }) => (
                    <div
                      key={`${character.id}-${cast.name}`}
                      className="px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-zinc-100 truncate">
                          {character.name}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                          {character.category || 'Principal'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-zinc-300">{cast.name}</span>
                        {cast.name === activeCast && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {t('cast.activeBadge')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
