import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, GripVertical } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { DEFAULT_STAGE_POSITIONS, DEFAULT_BEAM_SIZES } from '../../data/defaults.js';
import {
  DEFAULT_CAST_CATEGORIES,
  DEFAULT_CHARACTER_CATEGORIES,
  DEFAULT_PERFORMER_ROLES
} from '../../utils/castModel.js';
import { generateId } from '../../utils/storage.js';
import {
  resolveDefaultPresets,
  areCodeLabelListsEqual
} from '../../utils/defaultPresets.js';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import CardStatusBadges from '../ui/CardStatusBadges.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';

function extractStagePositions(project) {
  return (project?.stagePositions || DEFAULT_STAGE_POSITIONS).map((p) => {
    const obj = typeof p === 'object' ? p : { code: String(p), label: String(p) };
    return {
      _uid: generateId(),
      code: String(obj.code || ''),
      label: String(obj.label || '')
    };
  });
}

function extractBeamSizes(project) {
  return (project?.beamSizes || DEFAULT_BEAM_SIZES).map((b) => {
    const obj =
      typeof b === 'object'
        ? b
        : { code: String(b).slice(0, 5).toUpperCase(), label: String(b) };
    return {
      _uid: generateId(),
      code: String(obj.code || ''),
      label: String(obj.label || '')
    };
  });
}

function stripUidList(list = []) {
  return list.map((item) => ({
    code: String(item?.code || '').trim(),
    label: String(item?.label || '').trim()
  }));
}

function toCategoryEntries(list = [], fallback = []) {
  const source = Array.isArray(list) && list.length > 0 ? list : fallback;
  return source.map((val, idx) => ({
    id: `${idx}-${val}`,
    original: String(val),
    value: String(val)
  }));
}

function areStringArraysEqual(a = [], b = []) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (String(a[i]).trim() !== String(b[i]).trim()) return false;
  }
  return true;
}

export default function ShowLibrariesTab({
  project,
  isReadOnly = false,
  userDefaults = null,
  onUpdateProject
}) {
  const { t, resolveStagePosition, resolveBeamSize } = useLang();
  const activePresets = useMemo(() => resolveDefaultPresets(userDefaults), [userDefaults]);

  // Autofocus refs for button-first creation
  const posCodeRefs = useRef({});
  const beamCodeRefs = useRef({});
  const catInputRefs = useRef({});

  // Card 1: Stage Positions
  const [posDraft, setPosDraft] = useState(() => extractStagePositions(project));
  const [posError, setPosError] = useState('');
  const [dragPosIdx, setDragPosIdx] = useState(null);
  const [posDragOver, setPosDragOver] = useState(null);

  // Card 2: Beam Sizes
  const [beamDraft, setBeamDraft] = useState(() => extractBeamSizes(project));
  const [beamError, setBeamError] = useState('');
  const [dragBeamIdx, setDragBeamIdx] = useState(null);
  const [beamDragOver, setBeamDragOver] = useState(null);

  // Card 3: Categories (Cast, Character, Performer)
  const [catsDraft, setCatsDraft] = useState(() => ({
    castCategories: toCategoryEntries(project?.castCategories, DEFAULT_CAST_CATEGORIES),
    characterCategories: toCategoryEntries(
      project?.characterCategories,
      DEFAULT_CHARACTER_CATEGORIES
    ),
    performerRoles: toCategoryEntries(project?.performerRoles, DEFAULT_PERFORMER_ROLES)
  }));
  const [catErrors, setCatErrors] = useState({
    castCategories: '',
    characterCategories: '',
    performerRoles: ''
  });
  const [dragCat, setDragCat] = useState(null); // { key, idx }
  const [catDragOver, setCatDragOver] = useState(null); // { key, idx, pos }

  useEffect(() => {
    if (!project) return;
    setPosDraft(extractStagePositions(project));
    setPosError('');
    setBeamDraft(extractBeamSizes(project));
    setBeamError('');
    setCatsDraft({
      castCategories: toCategoryEntries(project.castCategories, DEFAULT_CAST_CATEGORIES),
      characterCategories: toCategoryEntries(
        project.characterCategories,
        DEFAULT_CHARACTER_CATEGORIES
      ),
      performerRoles: toCategoryEntries(project.performerRoles, DEFAULT_PERFORMER_ROLES)
    });
    setCatErrors({ castCategories: '', characterCategories: '', performerRoles: '' });
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const posBase = useMemo(
    () => stripUidList(project?.stagePositions || DEFAULT_STAGE_POSITIONS),
    [project?.stagePositions]
  );
  const posDirty = useMemo(
    () =>
      Boolean(project) &&
      JSON.stringify(stripUidList(posDraft)) !== JSON.stringify(posBase),
    [project, posDraft, posBase]
  );

  const beamBase = useMemo(
    () => stripUidList(project?.beamSizes || DEFAULT_BEAM_SIZES),
    [project?.beamSizes]
  );
  const beamDirty = useMemo(
    () =>
      Boolean(project) &&
      JSON.stringify(stripUidList(beamDraft)) !== JSON.stringify(beamBase),
    [project, beamDraft, beamBase]
  );

  const catsBaseValues = useMemo(
    () => ({
      castCategories:
        Array.isArray(project?.castCategories) && project.castCategories.length > 0
          ? project.castCategories
          : DEFAULT_CAST_CATEGORIES,
      characterCategories:
        Array.isArray(project?.characterCategories) && project.characterCategories.length > 0
          ? project.characterCategories
          : DEFAULT_CHARACTER_CATEGORIES,
      performerRoles:
        Array.isArray(project?.performerRoles) && project.performerRoles.length > 0
          ? project.performerRoles
          : DEFAULT_PERFORMER_ROLES
    }),
    [project]
  );

  const catsDirty = useMemo(() => {
    if (!project) return false;
    return (
      !areStringArraysEqual(
        catsDraft.castCategories.map((e) => e.value),
        catsBaseValues.castCategories
      ) ||
      !areStringArraysEqual(
        catsDraft.characterCategories.map((e) => e.value),
        catsBaseValues.characterCategories
      ) ||
      !areStringArraysEqual(
        catsDraft.performerRoles.map((e) => e.value),
        catsBaseValues.performerRoles
      )
    );
  }, [project, catsDraft, catsBaseValues]);

  const catsAtDefaults = useMemo(
    () =>
      areStringArraysEqual(
        catsDraft.castCategories.map((e) => e.value),
        DEFAULT_CAST_CATEGORIES
      ) &&
      areStringArraysEqual(
        catsDraft.characterCategories.map((e) => e.value),
        DEFAULT_CHARACTER_CATEGORIES
      ) &&
      areStringArraysEqual(
        catsDraft.performerRoles.map((e) => e.value),
        DEFAULT_PERFORMER_ROLES
      ),
    [catsDraft]
  );

  if (!project) return null;

  // --- Stage Positions handlers ---
  const handleAddPosition = () => {
    if (isReadOnly) return;
    const newUid = generateId();
    setPosDraft((prev) => [...prev, { _uid: newUid, code: '', label: '' }]);
    setPosError('');
    requestAnimationFrame(() => {
      const el = posCodeRefs.current[newUid];
      el?.scrollIntoView({ block: 'nearest' });
      el?.focus();
    });
  };

  const handleApplyPositions = () => {
    if (isReadOnly) return;
    for (const p of posDraft) {
      if (!String(p.code || '').trim()) {
        setPosError(t('settings.posCodeRequiredError'));
        return;
      }
    }
    setPosError('');
    const cleanPositions = posDraft.map((p) => {
      const code = String(p.code || '').trim().toUpperCase().slice(0, 8);
      const label = String(p.label || '').trim() || code;
      return { code, label };
    });
    onUpdateProject((proj) => ({
      ...proj,
      stagePositions: cleanPositions
    }));
  };

  const handleReorderPosition = (fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    setPosDraft((prev) => {
      const list = [...prev];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return prev;
      }
      const rawTarget = pos === 'after' ? toIdx + 1 : toIdx;
      const insertIdx = Math.max(0, fromIdx < rawTarget ? rawTarget - 1 : rawTarget);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return list;
    });
  };

  // --- Beam Sizes handlers ---
  const handleAddBeamSize = () => {
    if (isReadOnly) return;
    const newUid = generateId();
    setBeamDraft((prev) => [...prev, { _uid: newUid, code: '', label: '' }]);
    setBeamError('');
    requestAnimationFrame(() => {
      const el = beamCodeRefs.current[newUid];
      el?.scrollIntoView({ block: 'nearest' });
      el?.focus();
    });
  };

  const handleApplyBeamSizes = () => {
    if (isReadOnly) return;
    for (const b of beamDraft) {
      if (!String(b.code || '').trim()) {
        setBeamError(t('settings.beamCodeRequiredError'));
        return;
      }
    }
    setBeamError('');
    const cleanBeams = beamDraft.map((b) => {
      const code = String(b.code || '').trim().toUpperCase().slice(0, 6);
      const label = String(b.label || '').trim() || code;
      return { code, label };
    });
    onUpdateProject((proj) => ({
      ...proj,
      beamSizes: cleanBeams
    }));
  };

  const handleReorderBeamSize = (fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    setBeamDraft((prev) => {
      const list = [...prev];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return prev;
      }
      const rawTarget = pos === 'after' ? toIdx + 1 : toIdx;
      const insertIdx = Math.max(0, fromIdx < rawTarget ? rawTarget - 1 : rawTarget);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return list;
    });
  };

  // --- Category list handlers ---
  const handleAddCategory = (key) => {
    if (isReadOnly) return;
    const newId = generateId();
    setCatsDraft((prev) => ({
      ...prev,
      [key]: [...prev[key], { id: newId, original: '', value: '' }]
    }));
    setCatErrors((prev) => ({ ...prev, [key]: '' }));
    requestAnimationFrame(() => {
      catInputRefs.current[newId]?.focus();
    });
  };

  const handleReorderCategory = (key, fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    setCatsDraft((prev) => {
      const list = [...prev[key]];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return prev;
      }
      const rawTarget = pos === 'after' ? toIdx + 1 : toIdx;
      const insertIdx = Math.max(0, fromIdx < rawTarget ? rawTarget - 1 : rawTarget);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return { ...prev, [key]: list };
    });
  };

  const validateCategoryList = (entries) => {
    const seen = new Set();
    for (const item of entries) {
      const clean = item.value.trim();
      if (!clean) return t('settings.categoryEmptyError');
      const k = clean.toLowerCase();
      if (seen.has(k)) return t('settings.categoryDupError');
      seen.add(k);
    }
    return '';
  };

  const handleApplyCategories = () => {
    if (isReadOnly) return;
    const nextErrs = {
      castCategories: validateCategoryList(catsDraft.castCategories),
      characterCategories: validateCategoryList(catsDraft.characterCategories),
      performerRoles: validateCategoryList(catsDraft.performerRoles)
    };
    setCatErrors(nextErrs);
    if (nextErrs.castCategories || nextErrs.characterCategories || nextErrs.performerRoles) {
      return;
    }

    const buildRenameMap = (entries) => {
      const map = new Map();
      entries.forEach((e) => {
        const nextVal = e.value.trim();
        if (e.original && e.original !== nextVal) {
          map.set(e.original, nextVal);
        }
      });
      return map;
    };

    const castRename = buildRenameMap(catsDraft.castCategories);
    const charRename = buildRenameMap(catsDraft.characterCategories);
    const perfRename = buildRenameMap(catsDraft.performerRoles);

    const nextCastCategories = catsDraft.castCategories.map((e) => e.value.trim());
    const nextCharCategories = catsDraft.characterCategories.map((e) => e.value.trim());
    const nextPerformerRoles = catsDraft.performerRoles.map((e) => e.value.trim());

    onUpdateProject((proj) => ({
      ...proj,
      castCategories: nextCastCategories,
      characterCategories: nextCharCategories,
      performerRoles: nextPerformerRoles,
      casts: (proj.casts || []).map((c) =>
        castRename.has(c.category) ? { ...c, category: castRename.get(c.category) } : c
      ),
      characters: (proj.characters || []).map((ch) =>
        charRename.has(ch.category)
          ? { ...ch, category: charRename.get(ch.category) }
          : ch
      ),
      performers: (proj.performers || []).map((p) =>
        perfRename.has(p.role) ? { ...p, role: perfRename.get(p.role) } : p
      )
    }));
  };

  const handleDiscardCategories = () => {
    setCatsDraft({
      castCategories: toCategoryEntries(project.castCategories, DEFAULT_CAST_CATEGORIES),
      characterCategories: toCategoryEntries(
        project.characterCategories,
        DEFAULT_CHARACTER_CATEGORIES
      ),
      performerRoles: toCategoryEntries(project.performerRoles, DEFAULT_PERFORMER_ROLES)
    });
    setCatErrors({ castCategories: '', characterCategories: '', performerRoles: '' });
  };

  const categoryColumns = [
    {
      key: 'castCategories',
      title: t('settings.castCategoriesCol'),
      addLabel: t('settings.addCategoryBtn')
    },
    {
      key: 'characterCategories',
      title: t('settings.characterCategoriesCol'),
      addLabel: t('settings.addCategoryBtn')
    },
    {
      key: 'performerRoles',
      title: t('settings.performerRolesCol'),
      addLabel: t('settings.addRoleItemBtn')
    }
  ];

  return (
    <div className="space-y-5">
      {/* Card 1: STAGE POSITIONS LIBRARY */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.positionsLibraryTitle')}
              </h2>
              <CardStatusBadges isDirty={posDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.dictionariesSubtitle')}</p>
          </div>

          <ResetDefaultsButton
            isReadOnly={isReadOnly}
            isAtDefaults={areCodeLabelListsEqual(
              stripUidList(posDraft),
              activePresets.stagePositions
            )}
            onReset={() => {
              setPosDraft(
                resolveDefaultPresets(userDefaults).stagePositions.map((p) => ({
                  _uid: generateId(),
                  code: p.code,
                  label: p.label
                }))
              );
              setPosError('');
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
          {posDraft.map((pos, idx) => {
            const resolved = resolveStagePosition(pos, posDraft);
            const posDrop = posDragOver?.idx === idx ? posDragOver.pos : null;
            const isEmptyCode = !String(pos.code || '').trim();
            return (
              <div
                key={pos._uid}
                draggable={!isReadOnly}
                onDragStart={(e) => {
                  setDragPosIdx(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  if (isReadOnly || dragPosIdx === null || dragPosIdx === idx) return;
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const dropPos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                  setPosDragOver({ idx, pos: dropPos });
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setPosDragOver((prev) => (prev?.idx === idx ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropPos = posDragOver?.idx === idx ? posDragOver.pos : 'before';
                  handleReorderPosition(dragPosIdx, idx, dropPos);
                  setDragPosIdx(null);
                  setPosDragOver(null);
                }}
                onDragEnd={() => {
                  setDragPosIdx(null);
                  setPosDragOver(null);
                }}
                className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg border bg-zinc-950 transition-colors ${
                  isEmptyCode && posError
                    ? 'border-rose-500'
                    : 'border-zinc-800 hover:border-zinc-700'
                } ${dragPosIdx === idx ? 'opacity-50' : ''}`}
              >
                {posDrop === 'before' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
                {posDrop === 'after' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
                {!isReadOnly && (
                  <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                )}
                <input
                  ref={(el) => {
                    if (el) posCodeRefs.current[pos._uid] = el;
                    else delete posCodeRefs.current[pos._uid];
                  }}
                  type="text"
                  maxLength={8}
                  disabled={isReadOnly}
                  value={pos.code}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setPosDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, code: val } : item))
                    );
                    if (posError) setPosError('');
                  }}
                  placeholder={t('settings.posCodePlaceholder')}
                  className="w-16 shrink-0 h-[28px] bg-zinc-900 border border-zinc-800 rounded-md px-1.5 text-center font-mono font-bold text-[11px] uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={pos.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPosDraft((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                    );
                  }}
                  placeholder={resolved.label || t('settings.posLabelPlaceholder')}
                  className="flex-1 min-w-0 h-[28px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
                <InlineConfirmDelete
                  disabled={isReadOnly}
                  confirmLabel={t('cueSheet.confirm')}
                  onConfirm={() => {
                    setPosDraft((prev) => prev.filter((_, i) => i !== idx));
                    if (posError) setPosError('');
                  }}
                />
              </div>
            );
          })}
        </div>

        {!isReadOnly && (
          <div className="space-y-1 pt-0.5">
            <button
              type="button"
              onClick={handleAddPosition}
              className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('settings.addPosBtn')}</span>
            </button>
            {posError && <p className="text-rose-400 text-[10.5px]">{posError}</p>}
          </div>
        )}

        <BlockApplyFooter
          isDirty={posDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyPositions}
          onDiscard={() => {
            setPosDraft(extractStagePositions(project));
            setPosError('');
          }}
        />
      </section>

      {/* Card 2: BEAM SIZES LIBRARY */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.beamLibraryTitle')}
              </h2>
              <CardStatusBadges isDirty={beamDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.beamLibraryDesc')}</p>
          </div>

          <ResetDefaultsButton
            isReadOnly={isReadOnly}
            isAtDefaults={areCodeLabelListsEqual(
              stripUidList(beamDraft),
              activePresets.beamLibrary
            )}
            onReset={() => {
              setBeamDraft(
                resolveDefaultPresets(userDefaults).beamLibrary.map((b) => ({
                  _uid: generateId(),
                  code: b.code,
                  label: b.label
                }))
              );
              setBeamError('');
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
          {beamDraft.map((sz, idx) => {
            const item = resolveBeamSize(sz, beamDraft);
            const beamDrop = beamDragOver?.idx === idx ? beamDragOver.pos : null;
            const isEmptyCode = !String(sz.code || '').trim();
            return (
              <div
                key={sz._uid}
                draggable={!isReadOnly}
                onDragStart={(e) => {
                  setDragBeamIdx(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  if (isReadOnly || dragBeamIdx === null || dragBeamIdx === idx) return;
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const dropPos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                  setBeamDragOver({ idx, pos: dropPos });
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setBeamDragOver((prev) => (prev?.idx === idx ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropPos = beamDragOver?.idx === idx ? beamDragOver.pos : 'before';
                  handleReorderBeamSize(dragBeamIdx, idx, dropPos);
                  setDragBeamIdx(null);
                  setBeamDragOver(null);
                }}
                onDragEnd={() => {
                  setDragBeamIdx(null);
                  setBeamDragOver(null);
                }}
                className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg border bg-zinc-950 transition-colors ${
                  isEmptyCode && beamError
                    ? 'border-rose-500'
                    : 'border-zinc-800 hover:border-zinc-700'
                } ${dragBeamIdx === idx ? 'opacity-50' : ''}`}
              >
                {beamDrop === 'before' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
                {beamDrop === 'after' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
                {!isReadOnly && (
                  <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                )}
                <input
                  ref={(el) => {
                    if (el) beamCodeRefs.current[sz._uid] = el;
                    else delete beamCodeRefs.current[sz._uid];
                  }}
                  type="text"
                  maxLength={6}
                  disabled={isReadOnly}
                  value={sz.code}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setBeamDraft((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, code: val } : b))
                    );
                    if (beamError) setBeamError('');
                  }}
                  placeholder={t('followspots.beamCodePlaceholder')}
                  className="w-16 shrink-0 h-[28px] bg-zinc-900 border border-zinc-800 rounded-md px-1.5 text-center font-mono font-bold text-[11px] uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={sz.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBeamDraft((prev) =>
                      prev.map((b, i) => (i === idx ? { ...b, label: val } : b))
                    );
                  }}
                  placeholder={item.label || t('followspots.addBeamPlaceholder')}
                  className="flex-1 min-w-0 h-[28px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
                <InlineConfirmDelete
                  disabled={isReadOnly || beamDraft.length <= 1}
                  confirmLabel={t('cueSheet.confirm')}
                  onConfirm={() => {
                    setBeamDraft((prev) => prev.filter((_, i) => i !== idx));
                    if (beamError) setBeamError('');
                  }}
                />
              </div>
            );
          })}
        </div>

        {!isReadOnly && (
          <div className="space-y-1 pt-0.5">
            <button
              type="button"
              onClick={handleAddBeamSize}
              className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('followspots.addSizeBtn')}</span>
            </button>
            {beamError && <p className="text-rose-400 text-[10.5px]">{beamError}</p>}
          </div>
        )}

        <BlockApplyFooter
          isDirty={beamDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyBeamSizes}
          onDiscard={() => {
            setBeamDraft(extractBeamSizes(project));
            setBeamError('');
          }}
        />
      </section>

      {/* Card 3: CAST, CHARACTER & PERFORMER CATEGORIES */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.categoriesLibraryTitle')}
              </h2>
              <CardStatusBadges isDirty={catsDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">
              {t('settings.categoriesLibraryDesc')}
            </p>
          </div>

          <ResetDefaultsButton
            isReadOnly={isReadOnly}
            isAtDefaults={catsAtDefaults}
            onReset={() => {
              setCatsDraft({
                castCategories: toCategoryEntries(DEFAULT_CAST_CATEGORIES),
                characterCategories: toCategoryEntries(DEFAULT_CHARACTER_CATEGORIES),
                performerRoles: toCategoryEntries(DEFAULT_PERFORMER_ROLES)
              });
              setCatErrors({
                castCategories: '',
                characterCategories: '',
                performerRoles: ''
              });
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categoryColumns.map(({ key, title, addLabel }) => {
            const list = catsDraft[key] || [];
            const colError = catErrors[key];
            return (
              <div
                key={key}
                className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    {title}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {list.map((entry, idx) => {
                    const isDropHere =
                      catDragOver?.key === key && catDragOver?.idx === idx;
                    const dropPos = isDropHere ? catDragOver.pos : null;
                    const isEmptyItem = !entry.value.trim();
                    return (
                      <div
                        key={entry.id}
                        draggable={!isReadOnly}
                        onDragStart={(e) => {
                          setDragCat({ key, idx });
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `${key}:${idx}`);
                        }}
                        onDragOver={(e) => {
                          if (
                            isReadOnly ||
                            !dragCat ||
                            dragCat.key !== key ||
                            dragCat.idx === idx
                          ) {
                            return;
                          }
                          e.preventDefault();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pos =
                            e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                          setCatDragOver({ key, idx, pos });
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget)) {
                            setCatDragOver((prev) =>
                              prev?.key === key && prev?.idx === idx ? null : prev
                            );
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (!dragCat || dragCat.key !== key) return;
                          const pos =
                            catDragOver?.key === key && catDragOver?.idx === idx
                              ? catDragOver.pos
                              : 'before';
                          handleReorderCategory(key, dragCat.idx, idx, pos);
                          setDragCat(null);
                          setCatDragOver(null);
                        }}
                        onDragEnd={() => {
                          setDragCat(null);
                          setCatDragOver(null);
                        }}
                        className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg border bg-zinc-950 transition-colors ${
                          isEmptyItem && colError
                            ? 'border-rose-500'
                            : 'border-zinc-800 hover:border-zinc-700'
                        } ${dragCat?.key === key && dragCat?.idx === idx ? 'opacity-50' : ''}`}
                      >
                        {dropPos === 'before' && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                          />
                        )}
                        {dropPos === 'after' && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                          />
                        )}
                        {!isReadOnly && (
                          <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                        )}
                        <input
                          ref={(el) => {
                            if (el) catInputRefs.current[entry.id] = el;
                            else delete catInputRefs.current[entry.id];
                          }}
                          type="text"
                          disabled={isReadOnly}
                          value={entry.value}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCatsDraft((prev) => ({
                              ...prev,
                              [key]: prev[key].map((item, i) =>
                                i === idx ? { ...item, value: val } : item
                              )
                            }));
                            if (colError) {
                              setCatErrors((prev) => ({ ...prev, [key]: '' }));
                            }
                          }}
                          placeholder={t('settings.newCategoryPlaceholder')}
                          className="flex-1 min-w-0 h-[28px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                        />
                        <InlineConfirmDelete
                          disabled={isReadOnly || list.length <= 1}
                          confirmLabel={t('cueSheet.confirm')}
                          onConfirm={() => {
                            setCatsDraft((prev) => ({
                              ...prev,
                              [key]: prev[key].filter((_, i) => i !== idx)
                            }));
                            setCatErrors((prev) => ({ ...prev, [key]: '' }));
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {!isReadOnly && (
                  <div className="space-y-1 mt-auto pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddCategory(key)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-[28px] rounded-md bg-zinc-800/90 hover:bg-[#0A84FF] text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addLabel}</span>
                    </button>
                    {colError && <p className="text-rose-400 text-[10.5px]">{colError}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <BlockApplyFooter
          isDirty={catsDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyCategories}
          onDiscard={handleDiscardCategories}
        />
      </section>
    </div>
  );
}
