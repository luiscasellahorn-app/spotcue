import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Radio, GripVertical } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import {
  DEFAULT_INTERCOM_CHANNELS,
  DEFAULT_RADIO_CHANNELS,
  normalizeCommsConfig,
  formatCommsChannel,
  appendCommsChannel
} from '../../utils/comms.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import CardStatusBadges from '../ui/CardStatusBadges.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import CommsChannelSelect from '../ui/CommsChannelSelect.jsx';

function toDirDraftRows(list = []) {
  return list.map((ch) => ({
    id: ch.id || generateId(),
    code: String(ch.code || ''),
    label: String(ch.label || ''),
    originalFormatted: formatCommsChannel(ch)
  }));
}

function stripDirForCompare(rows = []) {
  return rows.map((r) => ({
    code: String(r.code || '').trim(),
    label: String(r.label || '').trim()
  }));
}

function extractSpotCommsDraft(project) {
  return Array.isArray(project?.spots)
    ? project.spots.map((s) => ({
        id: s.id,
        name: s.name || 'FS',
        location: s.location || '',
        accent: s.accent || '#A855F7',
        intercomChannel: String(s.intercomChannel || ''),
        radioChannel: String(s.radioChannel || '')
      }))
    : [];
}

export default function ShowCommsTab({
  project,
  isReadOnly = false,
  onUpdateProject
}) {
  const { t } = useLang();

  const normalizedBase = useMemo(
    () => normalizeCommsConfig(project?.commsConfig, generateId),
    [project?.commsConfig]
  );

  // Card 1: Comms Channels Directory (Mode + Intercom list + Radio list)
  const [dirMode, setDirMode] = useState(() => normalizedBase.mode);
  const [intercomDraft, setIntercomDraft] = useState(() =>
    toDirDraftRows(normalizedBase.intercomChannels)
  );
  const [radioDraft, setRadioDraft] = useState(() =>
    toDirDraftRows(normalizedBase.radioChannels)
  );
  const [newChInputs, setNewChInputs] = useState({
    intercom: { code: '', label: '' },
    radio: { code: '', label: '' }
  });
  const [dirErrors, setDirErrors] = useState({ intercom: '', radio: '' });
  const [dragCh, setDragCh] = useState(null); // { key: 'intercom' | 'radio', idx }
  const [chDragOver, setChDragOver] = useState(null); // { key, idx, pos }

  // Card 2: Comms & Stations Matrix
  const [stationsDraft, setStationsDraft] = useState(() =>
    normalizedBase.channels.map((c) => ({ ...c }))
  );
  const [spotCommsDraft, setSpotCommsDraft] = useState(() =>
    extractSpotCommsDraft(project)
  );
  const [newStationRole, setNewStationRole] = useState('');
  const [newStationIntercom, setNewStationIntercom] = useState('');
  const [newStationRadio, setNewStationRadio] = useState('');

  // Card 3: Comms Ring / Patch Notes
  const [patchSummaryDraft, setPatchSummaryDraft] = useState(
    () => project?.intercomInfo || ''
  );

  useEffect(() => {
    if (!project) return;
    const norm = normalizeCommsConfig(project.commsConfig, generateId);
    setDirMode(norm.mode);
    setIntercomDraft(toDirDraftRows(norm.intercomChannels));
    setRadioDraft(toDirDraftRows(norm.radioChannels));
    setDirErrors({ intercom: '', radio: '' });
    setStationsDraft(norm.channels.map((c) => ({ ...c })));
    setSpotCommsDraft(extractSpotCommsDraft(project));
    setPatchSummaryDraft(project.intercomInfo || '');
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirDirty = useMemo(() => {
    if (!project) return false;
    return (
      dirMode !== normalizedBase.mode ||
      JSON.stringify(stripDirForCompare(intercomDraft)) !==
        JSON.stringify(stripDirForCompare(normalizedBase.intercomChannels)) ||
      JSON.stringify(stripDirForCompare(radioDraft)) !==
        JSON.stringify(stripDirForCompare(normalizedBase.radioChannels))
    );
  }, [project, dirMode, intercomDraft, radioDraft, normalizedBase]);

  const dirAtDefaults = useMemo(() => {
    return (
      dirMode === 'both' &&
      JSON.stringify(stripDirForCompare(intercomDraft)) ===
        JSON.stringify(stripDirForCompare(DEFAULT_INTERCOM_CHANNELS)) &&
      JSON.stringify(stripDirForCompare(radioDraft)) ===
        JSON.stringify(stripDirForCompare(DEFAULT_RADIO_CHANNELS))
    );
  }, [dirMode, intercomDraft, radioDraft]);

  const spotCommsBase = useMemo(() => extractSpotCommsDraft(project), [project]);
  const matrixDirty = useMemo(() => {
    if (!project) return false;
    return (
      JSON.stringify(stationsDraft) !== JSON.stringify(normalizedBase.channels) ||
      JSON.stringify(spotCommsDraft) !== JSON.stringify(spotCommsBase)
    );
  }, [project, stationsDraft, normalizedBase.channels, spotCommsDraft, spotCommsBase]);

  const patchDirty = useMemo(
    () => Boolean(project) && patchSummaryDraft !== (project.intercomInfo || ''),
    [project, patchSummaryDraft]
  );

  if (!project) return null;

  // --- Card 1: Directory handlers ---
  const showDirIntercom = dirMode !== 'radio';
  const showDirRadio = dirMode !== 'intercom';

  const getDirSetter = (key) => (key === 'radio' ? setRadioDraft : setIntercomDraft);
  const getDirList = (key) => (key === 'radio' ? radioDraft : intercomDraft);

  const handleAddDirectoryChannel = (key) => {
    if (isReadOnly) return;
    const raw = newChInputs[key];
    const code = String(raw.code || '').trim();
    const label = String(raw.label || '').trim();
    if (!code) {
      setDirErrors((prev) => ({ ...prev, [key]: t('settings.channelEmptyError') }));
      return;
    }
    const candidateFmt = formatCommsChannel({ code, label }).toLowerCase();
    const current = getDirList(key);
    const dup = current.some(
      (item) => formatCommsChannel(item).toLowerCase() === candidateFmt
    );
    if (dup) {
      setDirErrors((prev) => ({ ...prev, [key]: t('settings.channelDupError') }));
      return;
    }
    getDirSetter(key)((prev) => [
      ...prev,
      { id: generateId(), code, label, originalFormatted: '' }
    ]);
    setNewChInputs((prev) => ({ ...prev, [key]: { code: '', label: '' } }));
    setDirErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleReorderDirectory = (key, fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    getDirSetter(key)((prev) => {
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

  const validateDirList = (rows) => {
    const seen = new Set();
    for (const r of rows) {
      const code = String(r.code || '').trim();
      if (!code) return t('settings.channelEmptyError');
      const fmt = formatCommsChannel(r).toLowerCase();
      if (seen.has(fmt)) return t('settings.channelDupError');
      seen.add(fmt);
    }
    return '';
  };

  const handleApplyDirectory = () => {
    if (isReadOnly) return;
    const nextErrs = {
      intercom: validateDirList(intercomDraft),
      radio: validateDirList(radioDraft)
    };
    setDirErrors(nextErrs);
    if (nextErrs.intercom || nextErrs.radio) return;

    const buildRenameMap = (rows) => {
      const map = new Map();
      rows.forEach((r) => {
        const nextFmt = formatCommsChannel(r);
        if (r.originalFormatted && r.originalFormatted !== nextFmt) {
          map.set(r.originalFormatted, nextFmt);
        }
      });
      return map;
    };

    const icRename = buildRenameMap(intercomDraft);
    const rdRename = buildRenameMap(radioDraft);

    const cleanIc = intercomDraft.map((r) => ({
      id: r.id || generateId(),
      code: r.code.trim(),
      label: r.label.trim()
    }));
    const cleanRd = radioDraft.map((r) => ({
      id: r.id || generateId(),
      code: r.code.trim(),
      label: r.label.trim()
    }));

    onUpdateProject((proj) => {
      const norm = normalizeCommsConfig(proj.commsConfig, generateId);
      const nextStations = norm.channels.map((ch) => ({
        ...ch,
        intercom: icRename.has(ch.intercom) ? icRename.get(ch.intercom) : ch.intercom,
        radio: rdRename.has(ch.radio) ? rdRename.get(ch.radio) : ch.radio
      }));
      const nextSpots = (proj.spots || []).map((sp) => ({
        ...sp,
        intercomChannel: icRename.has(sp.intercomChannel)
          ? icRename.get(sp.intercomChannel)
          : sp.intercomChannel,
        radioChannel: rdRename.has(sp.radioChannel)
          ? rdRename.get(sp.radioChannel)
          : sp.radioChannel
      }));
      const nextTeam = (proj.creativeTeam || []).map((m) => ({
        ...m,
        intercomChannel: icRename.has(m.intercomChannel)
          ? icRename.get(m.intercomChannel)
          : m.intercomChannel,
        radioChannel: rdRename.has(m.radioChannel)
          ? rdRename.get(m.radioChannel)
          : m.radioChannel
      }));

      return {
        ...proj,
        commsConfig: {
          mode: dirMode,
          intercomChannels: cleanIc,
          radioChannels: cleanRd,
          channels: nextStations
        },
        spots: nextSpots,
        creativeTeam: nextTeam
      };
    });
  };

  const handleDiscardDirectory = () => {
    setDirMode(normalizedBase.mode);
    setIntercomDraft(toDirDraftRows(normalizedBase.intercomChannels));
    setRadioDraft(toDirDraftRows(normalizedBase.radioChannels));
    setDirErrors({ intercom: '', radio: '' });
  };

  // --- Card 2: Matrix handlers ---
  const activeMatrixMode = normalizedBase.mode;
  const showMatrixIntercom = activeMatrixMode !== 'radio';
  const showMatrixRadio = activeMatrixMode !== 'intercom';

  const handleCreateChannelFromMatrix = (type, rawText, onCreatedValue) => {
    if (isReadOnly) return;
    const { nextCommsConfig, formattedValue } = appendCommsChannel(
      project.commsConfig,
      type,
      rawText,
      generateId
    );
    if (!formattedValue) return;
    onUpdateProject((proj) => ({
      ...proj,
      commsConfig: nextCommsConfig
    }));
    onCreatedValue?.(formattedValue);
  };

  const updateSpotComms = (spotId, patch) => {
    if (isReadOnly) return;
    setSpotCommsDraft((prev) =>
      prev.map((s) => (s.id === spotId ? { ...s, ...patch } : s))
    );
  };

  const updateStationChannel = (channelId, patch) => {
    if (isReadOnly) return;
    setStationsDraft((prev) =>
      prev.map((ch) => (ch.id === channelId ? { ...ch, ...patch } : ch))
    );
  };

  const removeStationChannel = (channelId) => {
    if (isReadOnly) return;
    setStationsDraft((prev) => prev.filter((ch) => ch.id !== channelId));
  };

  const handleAddStation = () => {
    if (isReadOnly) return;
    const role = newStationRole.trim();
    if (!role) return;
    setStationsDraft((prev) => [
      ...prev,
      {
        id: generateId(),
        role,
        intercom: newStationIntercom.trim(),
        radio: newStationRadio.trim(),
        notes: ''
      }
    ]);
    setNewStationRole('');
    setNewStationIntercom('');
    setNewStationRadio('');
  };

  const handleApplyMatrix = () => {
    if (isReadOnly) return;
    const spotMap = new Map(spotCommsDraft.map((s) => [s.id, s]));
    const cleanChannels = stationsDraft
      .filter(
        (ch) =>
          String(ch.role || '').trim() ||
          String(ch.intercom || '').trim() ||
          String(ch.radio || '').trim()
      )
      .map((ch) => ({
        id: ch.id || generateId(),
        role: String(ch.role || '').trim(),
        intercom: String(ch.intercom || '').trim(),
        radio: String(ch.radio || '').trim(),
        notes: String(ch.notes || '').trim()
      }));

    onUpdateProject((proj) => {
      const norm = normalizeCommsConfig(proj.commsConfig, generateId);
      return {
        ...proj,
        commsConfig: {
          ...norm,
          channels: cleanChannels
        },
        spots: (proj.spots || []).map((sp) => {
          const edited = spotMap.get(sp.id);
          if (!edited) return sp;
          return {
            ...sp,
            intercomChannel: edited.intercomChannel.trim(),
            radioChannel: edited.radioChannel.trim()
          };
        })
      };
    });
  };

  const handleDiscardMatrix = () => {
    setStationsDraft(normalizedBase.channels.map((c) => ({ ...c })));
    setSpotCommsDraft(extractSpotCommsDraft(project));
    setNewStationRole('');
    setNewStationIntercom('');
    setNewStationRadio('');
  };

  const dirColumns = [
    ...(showDirIntercom
      ? [
          {
            key: 'intercom',
            title: t('settings.intercomChannelsCol'),
            codePh: t('settings.channelCodePlaceholder')
          }
        ]
      : []),
    ...(showDirRadio
      ? [
          {
            key: 'radio',
            title: t('settings.radioChannelsCol'),
            codePh: t('settings.radioCodePlaceholder')
          }
        ]
      : [])
  ];

  return (
    <div className="space-y-5">
      {/* Card 1: COMMS CHANNELS DIRECTORY */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.commsDirectoryTitle')}
              </h2>
              <CardStatusBadges isDirty={dirDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.commsDirectoryDesc')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-56">
              <SegmentedControl
                fullWidth
                size="sm"
                disabled={isReadOnly}
                value={dirMode}
                onChange={setDirMode}
                options={[
                  { value: 'intercom', label: t('settings.commsModeIntercom') },
                  { value: 'radio', label: t('settings.commsModeRadio') },
                  { value: 'both', label: t('settings.commsModeBoth') }
                ]}
              />
            </div>

            <ResetDefaultsButton
              isReadOnly={isReadOnly}
              isAtDefaults={dirAtDefaults}
              onReset={() => {
                setDirMode('both');
                setIntercomDraft(
                  DEFAULT_INTERCOM_CHANNELS.map((c) => ({
                    id: generateId(),
                    code: c.code,
                    label: c.label,
                    originalFormatted: ''
                  }))
                );
                setRadioDraft(
                  DEFAULT_RADIO_CHANNELS.map((c) => ({
                    id: generateId(),
                    code: c.code,
                    label: c.label,
                    originalFormatted: ''
                  }))
                );
                setDirErrors({ intercom: '', radio: '' });
              }}
            />
          </div>
        </div>

        <div
          className={`grid gap-4 ${
            dirColumns.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-lg'
          }`}
        >
          {dirColumns.map(({ key, title, codePh }) => {
            const list = getDirList(key);
            const colError = dirErrors[key];
            const inputs = newChInputs[key];
            return (
              <div
                key={key}
                className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    {title}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">{list.length}</span>
                </div>

                <div className="space-y-1.5">
                  {list.map((entry, idx) => {
                    const isDropHere =
                      chDragOver?.key === key && chDragOver?.idx === idx;
                    const dropPos = isDropHere ? chDragOver.pos : null;
                    const isEmptyCode = !entry.code.trim();
                    return (
                      <div
                        key={entry.id}
                        draggable={!isReadOnly}
                        onDragStart={(e) => {
                          setDragCh({ key, idx });
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `${key}:${idx}`);
                        }}
                        onDragOver={(e) => {
                          if (
                            isReadOnly ||
                            !dragCh ||
                            dragCh.key !== key ||
                            dragCh.idx === idx
                          ) {
                            return;
                          }
                          e.preventDefault();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pos =
                            e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                          setChDragOver({ key, idx, pos });
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget)) {
                            setChDragOver((prev) =>
                              prev?.key === key && prev?.idx === idx ? null : prev
                            );
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (!dragCh || dragCh.key !== key) return;
                          const pos =
                            chDragOver?.key === key && chDragOver?.idx === idx
                              ? chDragOver.pos
                              : 'before';
                          handleReorderDirectory(key, dragCh.idx, idx, pos);
                          setDragCh(null);
                          setChDragOver(null);
                        }}
                        onDragEnd={() => {
                          setDragCh(null);
                          setChDragOver(null);
                        }}
                        className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg border bg-zinc-950 transition-colors ${
                          isEmptyCode && colError
                            ? 'border-rose-500'
                            : 'border-zinc-800 hover:border-zinc-700'
                        } ${dragCh?.key === key && dragCh?.idx === idx ? 'opacity-50' : ''}`}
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
                          type="text"
                          disabled={isReadOnly}
                          value={entry.code}
                          onChange={(e) => {
                            const val = e.target.value;
                            getDirSetter(key)((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, code: val } : item
                              )
                            );
                            if (colError) setDirErrors((prev) => ({ ...prev, [key]: '' }));
                          }}
                          placeholder={codePh}
                          className="w-20 shrink-0 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                        />
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={entry.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            getDirSetter(key)((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: val } : item
                              )
                            );
                            if (colError) setDirErrors((prev) => ({ ...prev, [key]: '' }));
                          }}
                          placeholder={t('settings.channelLabelPlaceholder')}
                          className="flex-1 min-w-0 bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none disabled:opacity-50"
                        />
                        <InlineConfirmDelete
                          disabled={isReadOnly || list.length <= 1}
                          confirmLabel={t('cueSheet.confirm')}
                          onConfirm={() => {
                            getDirSetter(key)((prev) => prev.filter((_, i) => i !== idx));
                            setDirErrors((prev) => ({ ...prev, [key]: '' }));
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {!isReadOnly && (
                  <div className="space-y-1 mt-auto pt-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={inputs.code}
                        onChange={(e) => {
                          setNewChInputs((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], code: e.target.value }
                          }));
                          if (colError) setDirErrors((prev) => ({ ...prev, [key]: '' }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddDirectoryChannel(key);
                          }
                        }}
                        placeholder={codePh}
                        className="w-20 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                      />
                      <input
                        type="text"
                        value={inputs.label}
                        onChange={(e) => {
                          setNewChInputs((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], label: e.target.value }
                          }));
                          if (colError) setDirErrors((prev) => ({ ...prev, [key]: '' }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddDirectoryChannel(key);
                          }
                        }}
                        placeholder={t('settings.channelLabelPlaceholder')}
                        className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddDirectoryChannel(key)}
                        className="inline-flex items-center gap-1 px-2.5 h-[28px] rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('settings.addChannelBtn')}</span>
                      </button>
                    </div>
                    {colError && <p className="text-rose-400 text-[10.5px]">{colError}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <BlockApplyFooter
          isDirty={dirDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyDirectory}
          onDiscard={handleDiscardDirectory}
        />
      </section>

      {/* Card 2: COMMS & STATIONS MATRIX */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.commsMatrixTitle')}
              </h2>
              <CardStatusBadges isDirty={matrixDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.commsMatrixDesc')}</p>
          </div>
        </div>

        {/* Structured Comms Table */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <th className="py-2 px-3 min-w-[180px]">{t('settings.commsStationCol')}</th>
                {showMatrixIntercom && (
                  <th className="py-2 px-2.5 w-[185px]">{t('settings.intercomChLabel')}</th>
                )}
                {showMatrixRadio && (
                  <th className="py-2 px-2.5 w-[175px]">{t('settings.radioChLabel')}</th>
                )}
                <th className="py-2 px-2.5 min-w-[160px]">{t('settings.commsNotesCol')}</th>
                <th className="py-2 px-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {/* Group 1: Synced Followspots */}
              {spotCommsDraft.length > 0 && (
                <>
                  <tr className="bg-zinc-900/40">
                    <td
                      colSpan={
                        2 + (showMatrixIntercom ? 1 : 0) + (showMatrixRadio ? 1 : 0) + 1
                      }
                      className="py-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400"
                    >
                      {t('settings.commsGroupFollowspots')}
                    </td>
                  </tr>
                  {spotCommsDraft.map((spot) => (
                    <tr key={spot.id} className="hover:bg-zinc-900/30">
                      <td className="py-1.5 px-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: spot.accent }}
                          />
                          <span className="font-semibold text-zinc-100 shrink-0">
                            {spot.name}
                          </span>
                          {spot.location && (
                            <span className="text-[11px] text-zinc-500 truncate">
                              · {spot.location}
                            </span>
                          )}
                        </div>
                      </td>
                      {showMatrixIntercom && (
                        <td className="py-1.5 px-2.5">
                          <CommsChannelSelect
                            type="intercom"
                            size="sm"
                            disabled={isReadOnly}
                            commsConfig={project.commsConfig}
                            value={spot.intercomChannel}
                            onChange={(val) =>
                              updateSpotComms(spot.id, { intercomChannel: val })
                            }
                            onCreateChannel={(text) =>
                              handleCreateChannelFromMatrix('intercom', text, (val) =>
                                updateSpotComms(spot.id, { intercomChannel: val })
                              )
                            }
                          />
                        </td>
                      )}
                      {showMatrixRadio && (
                        <td className="py-1.5 px-2.5">
                          <CommsChannelSelect
                            type="radio"
                            size="sm"
                            disabled={isReadOnly}
                            commsConfig={project.commsConfig}
                            value={spot.radioChannel}
                            onChange={(val) =>
                              updateSpotComms(spot.id, { radioChannel: val })
                            }
                            onCreateChannel={(text) =>
                              handleCreateChannelFromMatrix('radio', text, (val) =>
                                updateSpotComms(spot.id, { radioChannel: val })
                              )
                            }
                          />
                        </td>
                      )}
                      <td className="py-1.5 px-2.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-[10px] font-medium text-sky-300">
                          <Radio className="w-2.5 h-2.5" />
                          <span>{t('settings.commsSyncedBadge')}</span>
                        </span>
                      </td>
                      <td className="py-1.5 px-2" />
                    </tr>
                  ))}
                </>
              )}

              {/* Group 2: Production & Booth Stations */}
              <tr className="bg-zinc-900/40">
                <td
                  colSpan={
                    2 + (showMatrixIntercom ? 1 : 0) + (showMatrixRadio ? 1 : 0) + 1
                  }
                  className="py-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400"
                >
                  {t('settings.commsGroupProduction')}
                </td>
              </tr>
              {stationsDraft.map((ch) => (
                <tr key={ch.id} className="hover:bg-zinc-900/30">
                  <td className="py-1.5 px-3">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={ch.role}
                      onChange={(e) =>
                        updateStationChannel(ch.id, { role: e.target.value })
                      }
                      placeholder={t('settings.commsStationPlaceholder')}
                      className="w-full h-[29px] bg-zinc-900 border border-zinc-800 rounded px-2 text-[11px] font-medium text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  {showMatrixIntercom && (
                    <td className="py-1.5 px-2.5">
                      <CommsChannelSelect
                        type="intercom"
                        size="sm"
                        disabled={isReadOnly}
                        commsConfig={project.commsConfig}
                        value={ch.intercom}
                        onChange={(val) =>
                          updateStationChannel(ch.id, { intercom: val })
                        }
                        onCreateChannel={(text) =>
                          handleCreateChannelFromMatrix('intercom', text, (val) =>
                            updateStationChannel(ch.id, { intercom: val })
                          )
                        }
                      />
                    </td>
                  )}
                  {showMatrixRadio && (
                    <td className="py-1.5 px-2.5">
                      <CommsChannelSelect
                        type="radio"
                        size="sm"
                        disabled={isReadOnly}
                        commsConfig={project.commsConfig}
                        value={ch.radio}
                        onChange={(val) =>
                          updateStationChannel(ch.id, { radio: val })
                        }
                        onCreateChannel={(text) =>
                          handleCreateChannelFromMatrix('radio', text, (val) =>
                            updateStationChannel(ch.id, { radio: val })
                          )
                        }
                      />
                    </td>
                  )}
                  <td className="py-1.5 px-2.5">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={ch.notes}
                      onChange={(e) =>
                        updateStationChannel(ch.id, { notes: e.target.value })
                      }
                      placeholder={t('settings.commsNotesPlaceholder')}
                      className="w-full h-[29px] bg-zinc-900 border border-zinc-800 rounded px-2 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-right">
                    <InlineConfirmDelete
                      disabled={isReadOnly}
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() => removeStationChannel(ch.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Inline Add Station Bar */}
        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <input
              type="text"
              value={newStationRole}
              onChange={(e) => setNewStationRole(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddStation();
                }
              }}
              placeholder={t('settings.commsStationPlaceholder')}
              className="flex-1 min-w-[160px] max-w-xs h-[30px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
            {showMatrixIntercom && (
              <div className="w-40 shrink-0">
                <CommsChannelSelect
                  type="intercom"
                  size="sm"
                  commsConfig={project.commsConfig}
                  value={newStationIntercom}
                  placeholder={t('settings.intercomChLabel')}
                  onChange={setNewStationIntercom}
                  onCreateChannel={(text) =>
                    handleCreateChannelFromMatrix('intercom', text, setNewStationIntercom)
                  }
                />
              </div>
            )}
            {showMatrixRadio && (
              <div className="w-36 shrink-0">
                <CommsChannelSelect
                  type="radio"
                  size="sm"
                  commsConfig={project.commsConfig}
                  value={newStationRadio}
                  placeholder={t('settings.radioChLabel')}
                  onChange={setNewStationRadio}
                  onCreateChannel={(text) =>
                    handleCreateChannelFromMatrix('radio', text, setNewStationRadio)
                  }
                />
              </div>
            )}
            <button
              type="button"
              onClick={handleAddStation}
              className="inline-flex items-center gap-1 px-3 h-[30px] rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('settings.addStationBtn')}</span>
            </button>
          </div>
        )}

        <BlockApplyFooter
          isDirty={matrixDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyMatrix}
          onDiscard={handleDiscardMatrix}
        />
      </section>

      {/* Card 3: COMMS RING & PATCH NOTES */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.commsPatchNotesTitle')}
              </h2>
              <CardStatusBadges isDirty={patchDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.commsPatchNotesDesc')}</p>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-zinc-400">
            {t('settings.commsSummaryLabel')}
          </label>
          <input
            type="text"
            disabled={isReadOnly}
            value={patchSummaryDraft}
            onChange={(e) => setPatchSummaryDraft(e.target.value)}
            placeholder={t('settings.intercomInfoPlaceholder')}
            className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
          />
        </div>

        <BlockApplyFooter
          isDirty={patchDirty}
          isReadOnly={isReadOnly}
          onApply={() =>
            onUpdateProject((proj) => ({
              ...proj,
              intercomInfo: patchSummaryDraft.trim()
            }))
          }
          onDiscard={() => setPatchSummaryDraft(project.intercomInfo || '')}
        />
      </section>
    </div>
  );
}
