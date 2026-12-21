import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Radio, GripVertical, Headphones } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import {
  DEFAULT_INTERCOM_CHANNELS,
  DEFAULT_RADIO_CHANNELS,
  normalizeCommsConfig,
  formatCommsChannel,
  appendCommsChannel,
  stripChPrefix,
  getNextChannelCode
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
    code: stripChPrefix(ch.code),
    label: String(ch.label || ''),
    units: String(ch.units ?? ''),
    originalFormatted: formatCommsChannel(ch)
  }));
}

function stripDirForCompare(rows = []) {
  return rows.map((r) => ({
    code: stripChPrefix(r.code),
    label: String(r.label || '').trim(),
    units: String(r.units || '').replace(/[^\d]/g, '')
  }));
}

function extractSpotCommsDraft(project) {
  return Array.isArray(project?.spots)
    ? project.spots.map((s) => ({
        id: s.id,
        name: s.name || 'FS',
        location: s.location || '',
        accent: s.accent || '#A855F7',
        operatorId: s.operatorId || '',
        intercomChannel: String(s.intercomChannel || ''),
        radioChannel: String(s.radioChannel || '')
      }))
    : [];
}

function parsePositiveQty(val) {
  const n = parseInt(String(val || '').replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export default function ShowCommsTab({
  project,
  operators = [],
  isReadOnly = false,
  onUpdateProject
}) {
  const { t } = useLang();

  const normalizedBase = useMemo(
    () => normalizeCommsConfig(project?.commsConfig, generateId),
    [project?.commsConfig]
  );

  const operatorMap = useMemo(() => {
    const map = new Map();
    (operators || []).forEach((op) => {
      if (op?.id) map.set(op.id, op);
    });
    return map;
  }, [operators]);

  // Refs for button-first autofocus
  const channelLabelRefs = useRef({});
  const stationRoleRefs = useRef({});

  // Card 1: Comms Channels Directory (Mode + Intercom list + Radio list)
  const [dirMode, setDirMode] = useState(() => normalizedBase.mode);
  const [intercomDraft, setIntercomDraft] = useState(() =>
    toDirDraftRows(normalizedBase.intercomChannels)
  );
  const [radioDraft, setRadioDraft] = useState(() =>
    toDirDraftRows(normalizedBase.radioChannels)
  );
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

  // Live Assigned Load per channel from Followspots (qty 1 each) + Production stations (qty)
  const assignedLoad = useMemo(() => {
    const ic = new Map();
    const rd = new Map();
    const addCount = (map, rawVal, count) => {
      const key = String(rawVal || '').trim();
      if (!key) return;
      map.set(key, (map.get(key) || 0) + count);
    };
    spotCommsDraft.forEach((sp) => {
      addCount(ic, sp.intercomChannel, 1);
      addCount(rd, sp.radioChannel, 1);
    });
    stationsDraft.forEach((st) => {
      const qty = parsePositiveQty(st.qty);
      addCount(ic, st.intercom, qty);
      addCount(rd, st.radio, qty);
    });
    return { intercom: ic, radio: rd };
  }, [spotCommsDraft, stationsDraft]);

  if (!project) return null;

  // --- Card 1: Directory handlers ---
  const showDirIntercom = dirMode !== 'radio';
  const showDirRadio = dirMode !== 'intercom';

  const getDirSetter = (key) => (key === 'radio' ? setRadioDraft : setIntercomDraft);
  const getDirList = (key) => (key === 'radio' ? radioDraft : intercomDraft);

  const handleAddDirectoryChannel = (key) => {
    if (isReadOnly) return;
    const current = getDirList(key);
    const nextCode = getNextChannelCode(current, key);
    const newId = generateId();
    getDirSetter(key)((prev) => [
      ...prev,
      { id: newId, code: nextCode, label: '', units: '', originalFormatted: '' }
    ]);
    setDirErrors((prev) => ({ ...prev, [key]: '' }));
    requestAnimationFrame(() => {
      channelLabelRefs.current[newId]?.focus();
    });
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
      const code = stripChPrefix(r.code);
      if (!code) return t('settings.channelEmptyError');
      const fmt = formatCommsChannel({ code, label: r.label }).toLowerCase();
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
        const nextFmt = formatCommsChannel({
          code: stripChPrefix(r.code),
          label: r.label
        });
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
      code: stripChPrefix(r.code),
      label: r.label.trim(),
      units: String(r.units || '').replace(/[^\d]/g, '').slice(0, 3)
    }));
    const cleanRd = radioDraft.map((r) => ({
      id: r.id || generateId(),
      code: stripChPrefix(r.code),
      label: r.label.trim(),
      units: String(r.units || '').replace(/[^\d]/g, '').slice(0, 3)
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

  const matrixColCount =
    4 + (showMatrixIntercom ? 1 : 0) + (showMatrixRadio ? 1 : 0) + 1;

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
    const newId = generateId();
    setStationsDraft((prev) => [
      ...prev,
      {
        id: newId,
        role: '',
        person: '',
        intercom: '',
        radio: '',
        qty: '1',
        notes: ''
      }
    ]);
    requestAnimationFrame(() => {
      stationRoleRefs.current[newId]?.focus();
    });
  };

  const handleApplyMatrix = () => {
    if (isReadOnly) return;
    const spotMap = new Map(spotCommsDraft.map((s) => [s.id, s]));
    const cleanChannels = stationsDraft
      .filter(
        (ch) =>
          String(ch.role || '').trim() ||
          String(ch.person || '').trim() ||
          String(ch.intercom || '').trim() ||
          String(ch.radio || '').trim()
      )
      .map((ch) => ({
        id: ch.id || generateId(),
        role: String(ch.role || '').trim(),
        person: String(ch.person || '').trim(),
        intercom: String(ch.intercom || '').trim(),
        radio: String(ch.radio || '').trim(),
        qty: String(parsePositiveQty(ch.qty)),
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
  };

  const dirColumns = [
    ...(showDirIntercom
      ? [
          {
            key: 'intercom',
            title: t('settings.intercomChannelsCol'),
            codePh: t('settings.channelCodePlaceholder'),
            labelPh: t('settings.intercomLabelPlaceholder')
          }
        ]
      : []),
    ...(showDirRadio
      ? [
          {
            key: 'radio',
            title: t('settings.radioChannelsCol'),
            codePh: t('settings.radioCodePlaceholder'),
            labelPh: t('settings.radioLabelPlaceholder')
          }
        ]
      : [])
  ];

  // Build ordered load pills for Card 2 summary strip
  const icLoadEntries = showMatrixIntercom ? Array.from(assignedLoad.intercom.entries()) : [];
  const rdLoadEntries = showMatrixRadio ? Array.from(assignedLoad.radio.entries()) : [];
  const hasLoadSummary = icLoadEntries.length > 0 || rdLoadEntries.length > 0;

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
                    units: c.units,
                    originalFormatted: ''
                  }))
                );
                setRadioDraft(
                  DEFAULT_RADIO_CHANNELS.map((c) => ({
                    id: generateId(),
                    code: c.code,
                    label: c.label,
                    units: c.units,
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
          {dirColumns.map(({ key, title, codePh, labelPh }) => {
            const list = getDirList(key);
            const colError = dirErrors[key];
            const totalUnits = list.reduce(
              (acc, item) => acc + (parseInt(item.units, 10) || 0),
              0
            );
            return (
              <div
                key={key}
                className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 pb-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    {title}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {t('settings.commsChannelsCount', {
                      ch: list.length,
                      units: totalUnits
                    })}
                  </span>
                </div>

                {/* Mini column headers */}
                <div className="flex items-center gap-1.5 px-2 text-[9.5px] font-bold uppercase tracking-wider text-zinc-500">
                  {!isReadOnly && <span className="w-3.5 shrink-0" />}
                  <span className="w-12 shrink-0 text-center">
                    {t('settings.channelIdCol')}
                  </span>
                  <span className="flex-1 min-w-0 px-0.5">
                    {t('settings.channelUseCol')}
                  </span>
                  <span className="w-14 shrink-0 text-center">
                    {t('settings.channelUnitsCol')}
                  </span>
                  <span className="w-6 shrink-0" />
                </div>

                <div className="space-y-1.5">
                  {list.map((entry, idx) => {
                    const isDropHere =
                      chDragOver?.key === key && chDragOver?.idx === idx;
                    const dropPos = isDropHere ? chDragOver.pos : null;
                    const isEmptyCode = !stripChPrefix(entry.code);
                    const formatted = formatCommsChannel(entry);
                    const liveAssigned = assignedLoad[key]?.get(formatted) || 0;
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
                          className="w-12 shrink-0 h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-1.5 text-center font-mono text-[11px] font-bold text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                        />
                        <input
                          ref={(el) => {
                            if (el) channelLabelRefs.current[entry.id] = el;
                            else delete channelLabelRefs.current[entry.id];
                          }}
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
                          placeholder={labelPh}
                          className="flex-1 min-w-0 h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={3}
                          disabled={isReadOnly}
                          value={entry.units}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                            getDirSetter(key)((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, units: val } : item
                              )
                            );
                          }}
                          placeholder={String(liveAssigned || 0)}
                          className="w-14 shrink-0 h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-1.5 text-center font-mono text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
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
                    <button
                      type="button"
                      onClick={() => handleAddDirectoryChannel(key)}
                      className="inline-flex items-center gap-1.5 px-2.5 h-[28px] rounded-md bg-zinc-800/90 hover:bg-[#0A84FF] text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t('settings.addChannelBtn')}</span>
                    </button>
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

        {/* Live Assigned Load Summary Strip */}
        {hasLoadSummary && (
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
              {t('settings.commsLoadSummaryLabel')}:
            </span>
            {icLoadEntries.map(([ch, count]) => (
              <span
                key={`ic-${ch}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-[10.5px] text-sky-200"
              >
                <Headphones className="w-2.5 h-2.5 text-sky-400 shrink-0" />
                <span>{ch}</span>
                <span className="font-mono font-bold text-sky-300">×{count}</span>
              </span>
            ))}
            {rdLoadEntries.map(([ch, count]) => (
              <span
                key={`rd-${ch}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10.5px] text-amber-200"
              >
                <Radio className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                <span>{ch}</span>
                <span className="font-mono font-bold text-amber-300">×{count}</span>
              </span>
            ))}
          </div>
        )}

        {/* Structured Comms Table */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <th className="py-2 px-3 min-w-[145px]">{t('settings.commsStationCol')}</th>
                <th className="py-2 px-2 w-[130px]">{t('settings.commsAssignedCol')}</th>
                {showMatrixIntercom && (
                  <th className="py-2 px-2 w-[155px]">{t('settings.intercomChLabel')}</th>
                )}
                {showMatrixRadio && (
                  <th className="py-2 px-2 w-[140px]">{t('settings.radioChLabel')}</th>
                )}
                <th className="py-2 px-1.5 w-[54px] text-center">
                  {t('settings.commsQtyCol')}
                </th>
                <th className="py-2 px-2 min-w-[130px]">{t('settings.commsNotesCol')}</th>
                <th className="py-2 px-2 w-9" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {/* Group 1: Synced Followspots */}
              {spotCommsDraft.length > 0 && (
                <>
                  <tr className="bg-zinc-900/40">
                    <td
                      colSpan={matrixColCount}
                      className="py-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400"
                    >
                      {t('settings.commsGroupFollowspots')}
                    </td>
                  </tr>
                  {spotCommsDraft.map((spot) => {
                    const op = spot.operatorId ? operatorMap.get(spot.operatorId) : null;
                    const assignedLabel = op ? op.callsign || op.name : '';
                    return (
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
                        <td className="py-1.5 px-2">
                          <span
                            className={`block truncate text-[11px] ${
                              assignedLabel ? 'text-zinc-200 font-medium' : 'text-zinc-600'
                            }`}
                            title={op ? `${op.name}${op.callsign ? ` (${op.callsign})` : ''}` : ''}
                          >
                            {assignedLabel || '—'}
                          </span>
                        </td>
                        {showMatrixIntercom && (
                          <td className="py-1.5 px-2">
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
                          <td className="py-1.5 px-2">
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
                        <td className="py-1.5 px-1.5 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-[24px] rounded bg-zinc-900/70 border border-zinc-800/80 font-mono text-[11px] text-zinc-400">
                            1
                          </span>
                        </td>
                        <td className="py-1.5 px-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-[10px] font-medium text-sky-300">
                            <Radio className="w-2.5 h-2.5" />
                            <span>{t('settings.commsSyncedBadge')}</span>
                          </span>
                        </td>
                        <td className="py-1.5 px-2" />
                      </tr>
                    );
                  })}
                </>
              )}

              {/* Group 2: Production & Booth Stations */}
              <tr className="bg-zinc-900/40">
                <td
                  colSpan={matrixColCount}
                  className="py-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400"
                >
                  {t('settings.commsGroupProduction')}
                </td>
              </tr>
              {stationsDraft.map((ch) => (
                <tr key={ch.id} className="hover:bg-zinc-900/30">
                  <td className="py-1.5 px-3">
                    <input
                      ref={(el) => {
                        if (el) stationRoleRefs.current[ch.id] = el;
                        else delete stationRoleRefs.current[ch.id];
                      }}
                      type="text"
                      disabled={isReadOnly}
                      value={ch.role}
                      onChange={(e) =>
                        updateStationChannel(ch.id, { role: e.target.value })
                      }
                      placeholder={t('settings.commsStationPlaceholder')}
                      className="w-full h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-[11px] font-medium text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  <td className="py-1.5 px-2">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={ch.person || ''}
                      onChange={(e) =>
                        updateStationChannel(ch.id, { person: e.target.value })
                      }
                      placeholder={t('settings.commsPersonPlaceholder')}
                      className="w-full h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  {showMatrixIntercom && (
                    <td className="py-1.5 px-2">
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
                    <td className="py-1.5 px-2">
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
                  <td className="py-1.5 px-1.5 text-center">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      disabled={isReadOnly}
                      value={ch.qty ?? '1'}
                      onChange={(e) =>
                        updateStationChannel(ch.id, {
                          qty: e.target.value.replace(/[^\d]/g, '').slice(0, 2)
                        })
                      }
                      placeholder="1"
                      className="w-11 mx-auto h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-1 text-center font-mono text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  <td className="py-1.5 px-2">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={ch.notes}
                      onChange={(e) =>
                        updateStationChannel(ch.id, { notes: e.target.value })
                      }
                      placeholder={t('settings.commsNotesPlaceholder')}
                      className="w-full h-[29px] bg-zinc-900 border border-zinc-800 rounded-md px-2 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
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

        {/* Button-first Station Creation */}
        {!isReadOnly && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={handleAddStation}
              className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors"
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
