import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Upload } from 'lucide-react';
import SelectPopover from '../ui/SelectPopover';
import InlineConfirmDelete from '../ui/InlineConfirmDelete';
import { PerformerAvatar } from './PerformerPicker';
import { PERFORMER_ROLES, getInitials } from '../../utils/castModel';
import { generateId, resizeProjectLogoFile } from '../../utils/storage';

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

export default function PerformersDirectoryTab({
  draft,
  setDraft,
  selectedPerformerId,
  setSelectedPerformerId,
  isReadOnly = false,
  t,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [newPerformerName, setNewPerformerName] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [dupError, setDupError] = useState('');
  const fileInputRef = useRef(null);

  const performers = draft.performers || [];
  const characters = draft.characters || [];
  const casts = draft.casts || [];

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

  const handleAddPerformer = () => {
    const clean = newPerformerName.trim();
    if (!clean || isReadOnly) return;
    if (performers.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
      setDupError(t('cast.duplicateNameError'));
      return;
    }
    setDupError('');
    const next = {
      id: generateId(),
      name: clean,
      role: roleFilter !== 'ALL' ? roleFilter : 'Principal',
      avatarImage: '',
      contractTag: '',
      visualNotes: '',
    };
    setDraft((prev) => ({
      ...prev,
      performers: [...(prev.performers || []), next],
    }));
    setSelectedPerformerId(next.id);
    setNewPerformerName('');
  };

  const updateSelectedPerformer = (patch) => {
    if (!selectedPerformer || isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      performers: (prev.performers || []).map((p) =>
        p.id === selectedPerformer.id ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleRenamePerformer = (nextName) => {
    if (!selectedPerformer || isReadOnly) return;
    const oldName = selectedPerformer.name;
    const trimmed = nextName.trim();
    if (
      trimmed &&
      performers.some(
        (p) => p.id !== selectedPerformer.id && p.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setDupError(t('cast.duplicateNameError'));
    } else {
      setDupError('');
    }

    setDraft((prev) => ({
      ...prev,
      performers: (prev.performers || []).map((p) =>
        p.id === selectedPerformer.id ? { ...p, name: nextName } : p
      ),
      characters: (prev.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        let changed = false;
        Object.keys(nextCasts).forEach((castName) => {
          if (nextCasts[castName] === oldName) {
            nextCasts[castName] = nextName;
            changed = true;
          }
        });
        return changed ? { ...ch, casts: nextCasts } : ch;
      }),
    }));
  };

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedPerformer || isReadOnly) return;
    try {
      setPhotoError('');
      const dataUrl = await resizeProjectLogoFile(file, 128);
      updateSelectedPerformer({ avatarImage: dataUrl });
    } catch {
      setPhotoError(t('followspots.photoError'));
    }
  };

  const handleDeletePerformer = () => {
    if (!selectedPerformer || isReadOnly) return;
    const oldName = selectedPerformer.name;
    const remaining = performers.filter((p) => p.id !== selectedPerformer.id);
    setDraft((prev) => ({
      ...prev,
      performers: remaining,
      characters: (prev.characters || []).map((ch) => {
        const nextCasts = { ...(ch.casts || {}) };
        Object.keys(nextCasts).forEach((castName) => {
          if (nextCasts[castName] === oldName) {
            nextCasts[castName] = '';
          }
        });
        return { ...ch, casts: nextCasts };
      }),
    }));
    setSelectedPerformerId(remaining[0]?.id || null);
  };

  const roleOptions = useMemo(
    () =>
      PERFORMER_ROLES.map((r) => ({
        value: r,
        label: getRoleLabel(r, t),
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
              {t('cast.performersRailTitle')}
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              {filteredPerformers.length}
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
            value={roleFilter}
            onChange={setRoleFilter}
            options={[{ value: 'ALL', label: t('cast.allRoles') }, ...roleOptions]}
          />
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
                    ? 'bg-zinc-900 border-sky-500/60 text-zinc-100'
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
        </div>

        {!isReadOnly && (
          <div className="p-2.5 border-t border-zinc-800/80 space-y-1.5 bg-zinc-950/80">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newPerformerName}
                onChange={(e) => setNewPerformerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPerformer();
                  }
                }}
                placeholder={t('cast.newPerformerPlaceholder')}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                disabled={!newPerformerName.trim()}
                onClick={handleAddPerformer}
                title={t('cast.addPerformer')}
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
        {selectedPerformer && (
          <>
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">
                    {t('cast.performerProfileTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('cast.performerProfileTip')}
                  </p>
                </div>

                {!isReadOnly && (
                  <InlineConfirmDelete
                    confirmLabel={t('cast.deleteFromCues')}
                    onConfirm={handleDeletePerformer}
                  />
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* 56x56 Performer Photo */}
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  {selectedPerformer.avatarImage ? (
                    <img
                      src={selectedPerformer.avatarImage}
                      alt={selectedPerformer.name}
                      className="w-14 h-14 rounded-full object-cover border border-zinc-700 bg-zinc-950"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-300">
                      {getInitials(selectedPerformer.name)}
                    </div>
                  )}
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
                    {selectedPerformer.avatarImage && !isReadOnly && (
                      <button
                        type="button"
                        title={t('followspots.removePhotoTitle')}
                        onClick={() => updateSelectedPerformer({ avatarImage: '' })}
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
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.performerNameLabel')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedPerformer.name}
                      onChange={(e) => handleRenamePerformer(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.performerRoleLabel')}
                    </label>
                    <SelectPopover
                      size="sm"
                      disabled={isReadOnly}
                      value={selectedPerformer.role || 'Principal'}
                      onChange={(val) => updateSelectedPerformer({ role: val })}
                      options={roleOptions}
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.performerContractLabel')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedPerformer.contractTag || ''}
                      onChange={(e) =>
                        updateSelectedPerformer({ contractTag: e.target.value })
                      }
                      placeholder={t('cast.performerContractPlaceholder')}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-12">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      {t('cast.performerNotesLabel')}
                    </label>
                    <textarea
                      rows={3}
                      disabled={isReadOnly}
                      value={selectedPerformer.visualNotes || ''}
                      onChange={(e) =>
                        updateSelectedPerformer({ visualNotes: e.target.value })
                      }
                      placeholder={t('cast.performerNotesPlaceholder')}
                      className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-sky-500 resize-none disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Assigned Characters across casts */}
            <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  {t('cast.assignedCharactersTitle')}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {t('cast.assignedCharactersTip')}
                </p>
              </div>

              {assignedEntries.length === 0 ? (
                <div className="px-4 py-6 rounded-lg border border-dashed border-zinc-800 text-center text-xs text-zinc-500">
                  {t('cast.noAssignmentsYet')}
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/70 border border-zinc-800/80 rounded-lg bg-zinc-950/60 overflow-hidden">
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
                        {cast.name === draft.activeCast && (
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
          </>
        )}
      </div>
    </div>
  );
}
