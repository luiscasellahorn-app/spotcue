import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Lock, Radio, Copy } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import {
  normalizeCommsConfig,
  normalizeCreativeTeamMember
} from '../../utils/comms.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import CardStatusBadges from '../ui/CardStatusBadges.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';

const STANDARD_CREATIVE_ROLES = [
  'Lighting Designer',
  'Associate LD',
  'Assistant LD',
  'Spot Caller',
  'Stage Manager',
  'Chief LX'
];

const CORE_PRELOAD_ROLES = [
  'Lighting Designer',
  'Associate LD',
  'Spot Caller',
  'Stage Manager'
];

function extractTeamDraft(project) {
  return Array.isArray(project?.creativeTeam)
    ? project.creativeTeam.map((m) => normalizeCreativeTeamMember(m, generateId))
    : [];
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

function extractNotesDraft(project) {
  return {
    intercomInfo: project?.intercomInfo || '',
    houseNotes: project?.houseNotes || ''
  };
}

export default function ShowTeamCommsTab({
  project,
  isReadOnly = false,
  onUpdateProject
}) {
  const { t } = useLang();

  // Card 1: Creative & Production Team
  const [teamDraft, setTeamDraft] = useState(() => extractTeamDraft(project));
  const [customRoleDraft, setCustomRoleDraft] = useState('');

  // Card 2: Comms & Channels Matrix
  const [commsDraft, setCommsDraft] = useState(() =>
    normalizeCommsConfig(project?.commsConfig, generateId)
  );
  const [spotCommsDraft, setSpotCommsDraft] = useState(() =>
    extractSpotCommsDraft(project)
  );
  const [newStationRole, setNewStationRole] = useState('');
  const [newStationIntercom, setNewStationIntercom] = useState('');
  const [newStationRadio, setNewStationRadio] = useState('');

  // Card 3: Venue & House Notes
  const [notesDraft, setNotesDraft] = useState(() => extractNotesDraft(project));

  useEffect(() => {
    if (!project) return;
    setTeamDraft(extractTeamDraft(project));
    setCommsDraft(normalizeCommsConfig(project.commsConfig, generateId));
    setSpotCommsDraft(extractSpotCommsDraft(project));
    setNotesDraft(extractNotesDraft(project));
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const teamBase = useMemo(() => extractTeamDraft(project), [project]);
  const teamDirty = useMemo(
    () => Boolean(project) && JSON.stringify(teamDraft) !== JSON.stringify(teamBase),
    [project, teamDraft, teamBase]
  );

  const commsBase = useMemo(
    () => normalizeCommsConfig(project?.commsConfig, generateId),
    [project]
  );
  const spotCommsBase = useMemo(() => extractSpotCommsDraft(project), [project]);
  const commsDirty = useMemo(
    () =>
      Boolean(project) &&
      (JSON.stringify(commsDraft) !== JSON.stringify(commsBase) ||
        JSON.stringify(spotCommsDraft) !== JSON.stringify(spotCommsBase)),
    [project, commsDraft, commsBase, spotCommsDraft, spotCommsBase]
  );

  const notesBase = useMemo(() => extractNotesDraft(project), [project]);
  const notesDirty = useMemo(
    () => Boolean(project) && JSON.stringify(notesDraft) !== JSON.stringify(notesBase),
    [project, notesDraft, notesBase]
  );

  if (!project) return null;

  // --- Team handlers ---
  const addCreativeMember = (roleLabel) => {
    const cleanRole = String(roleLabel || '').trim();
    if (!cleanRole || isReadOnly) return;
    setTeamDraft((prev) => [
      ...prev,
      normalizeCreativeTeamMember({ id: generateId(), role: cleanRole }, generateId)
    ]);
  };

  const handlePreloadCoreRoles = () => {
    if (isReadOnly) return;
    setTeamDraft((prev) => [
      ...prev,
      ...CORE_PRELOAD_ROLES.map((role) =>
        normalizeCreativeTeamMember({ id: generateId(), role }, generateId)
      )
    ]);
  };

  const updateCreativeMember = (id, patch) => {
    if (isReadOnly) return;
    setTeamDraft((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeCreativeMember = (id) => {
    if (isReadOnly) return;
    setTeamDraft((prev) => prev.filter((m) => m.id !== id));
  };

  const handleApplyTeam = () => {
    if (isReadOnly) return;
    const cleaned = teamDraft
      .filter((m) => String(m.role || '').trim() || String(m.name || '').trim())
      .map((m) => normalizeCreativeTeamMember(m, generateId));
    onUpdateProject((proj) => ({
      ...proj,
      creativeTeam: cleaned
    }));
  };

  const handleDiscardTeam = () => {
    setTeamDraft(extractTeamDraft(project));
    setCustomRoleDraft('');
  };

  // --- Comms Matrix handlers ---
  const showIntercomCol = commsDraft.mode !== 'radio';
  const showRadioCol = commsDraft.mode !== 'intercom';

  const updateSpotComms = (spotId, patch) => {
    if (isReadOnly) return;
    setSpotCommsDraft((prev) =>
      prev.map((s) => (s.id === spotId ? { ...s, ...patch } : s))
    );
  };

  const updateStationChannel = (channelId, patch) => {
    if (isReadOnly) return;
    setCommsDraft((prev) => ({
      ...prev,
      channels: prev.channels.map((ch) =>
        ch.id === channelId ? { ...ch, ...patch } : ch
      )
    }));
  };

  const removeStationChannel = (channelId) => {
    if (isReadOnly) return;
    setCommsDraft((prev) => ({
      ...prev,
      channels: prev.channels.filter((ch) => ch.id !== channelId)
    }));
  };

  const handleAddStation = () => {
    if (isReadOnly) return;
    const role = newStationRole.trim();
    if (!role) return;
    setCommsDraft((prev) => ({
      ...prev,
      channels: [
        ...prev.channels,
        {
          id: generateId(),
          role,
          intercom: newStationIntercom.trim(),
          radio: newStationRadio.trim(),
          notes: ''
        }
      ]
    }));
    setNewStationRole('');
    setNewStationIntercom('');
    setNewStationRadio('');
  };

  const handleApplyComms = () => {
    if (isReadOnly) return;
    const spotMap = new Map(spotCommsDraft.map((s) => [s.id, s]));
    const cleanChannels = commsDraft.channels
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

    onUpdateProject((proj) => ({
      ...proj,
      commsConfig: {
        mode: commsDraft.mode,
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
    }));
  };

  const handleDiscardComms = () => {
    setCommsDraft(normalizeCommsConfig(project.commsConfig, generateId));
    setSpotCommsDraft(extractSpotCommsDraft(project));
    setNewStationRole('');
    setNewStationIntercom('');
    setNewStationRadio('');
  };

  // --- Venue Notes handlers ---
  const handleApplyNotes = () => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      intercomInfo: notesDraft.intercomInfo.trim(),
      houseNotes: notesDraft.houseNotes.trim()
    }));
  };

  const handleDiscardNotes = () => {
    setNotesDraft(extractNotesDraft(project));
  };

  return (
    <div className="space-y-5">
      {/* Card 1: CREATIVE & PRODUCTION TEAM */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.creativeTeamTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-200">
                <Lock className="w-2.5 h-2.5" />
                <span>{t('followspots.privateBadge')}</span>
              </span>
              <CardStatusBadges isDirty={teamDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.creativePrivacyNote')}</p>
          </div>
        </div>

        {teamDraft.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 px-4 py-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">{t('settings.creativePrivacyNote')}</span>
            {!isReadOnly && (
              <button
                type="button"
                onClick={handlePreloadCoreRoles}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('settings.preloadRolesBtn')}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {teamDraft.map((member) => {
              const canSyncWhatsapp =
                !isReadOnly &&
                Boolean(member.phone.trim()) &&
                member.whatsapp.trim() !== member.phone.trim();
              return (
                <div
                  key={member.id}
                  className="rounded-lg bg-zinc-950 border border-zinc-800 p-3 space-y-2.5"
                >
                  {/* Row 1: Role, Name, Email, Delete */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={member.role}
                      onChange={(e) =>
                        updateCreativeMember(member.id, { role: e.target.value })
                      }
                      placeholder={t('settings.addRoleBtn')}
                      className="sm:col-span-3 bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1.5 text-xs font-semibold text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={member.name}
                      onChange={(e) =>
                        updateCreativeMember(member.id, { name: e.target.value })
                      }
                      placeholder={t('settings.memberNamePlaceholder')}
                      className="sm:col-span-4 bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                    <input
                      type="email"
                      disabled={isReadOnly}
                      value={member.email}
                      onChange={(e) =>
                        updateCreativeMember(member.id, { email: e.target.value })
                      }
                      placeholder={t('followspots.emailLabel')}
                      className="sm:col-span-4 bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                    />
                    <div className="sm:col-span-1 flex justify-end">
                      <InlineConfirmDelete
                        disabled={isReadOnly}
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() => removeCreativeMember(member.id)}
                      />
                    </div>
                  </div>

                  {/* Row 2: Private Contact & Comms */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        {t('settings.phoneOnlyLabel')}
                      </label>
                      <input
                        type="tel"
                        disabled={isReadOnly}
                        value={member.phone}
                        onChange={(e) =>
                          updateCreativeMember(member.id, { phone: e.target.value })
                        }
                        placeholder="+44..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 font-mono text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <label className="block text-[10px] font-medium text-zinc-500">
                          {t('settings.whatsappLabel')}
                        </label>
                        {canSyncWhatsapp && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCreativeMember(member.id, { whatsapp: member.phone })
                            }
                            title={t('settings.copyPhoneToWhatsapp')}
                            className="inline-flex items-center gap-0.5 text-[9.5px] font-semibold text-[#60A5FA] hover:text-white"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>=</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="tel"
                        disabled={isReadOnly}
                        value={member.whatsapp}
                        onChange={(e) =>
                          updateCreativeMember(member.id, { whatsapp: e.target.value })
                        }
                        placeholder="+44..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 font-mono text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        {t('settings.venueExtLabel')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={member.venueExt}
                        onChange={(e) =>
                          updateCreativeMember(member.id, { venueExt: e.target.value })
                        }
                        placeholder="Ext. 201"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        {t('settings.intercomChLabel')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={member.intercomChannel}
                        onChange={(e) =>
                          updateCreativeMember(member.id, {
                            intercomChannel: e.target.value
                          })
                        }
                        placeholder="Ch A"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <label className="block text-[10px] font-medium text-zinc-500">
                        {t('settings.radioChLabel')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={member.radioChannel}
                        onChange={(e) =>
                          updateCreativeMember(member.id, {
                            radioChannel: e.target.value
                          })
                        }
                        placeholder="Ch 4 (LX)"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isReadOnly && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {STANDARD_CREATIVE_ROLES.map((roleLabel) => (
                <button
                  key={roleLabel}
                  type="button"
                  onClick={() => addCreativeMember(roleLabel)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  <Plus className="w-3 h-3 text-[#0A84FF]" />
                  <span>{roleLabel}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 max-w-md">
              <input
                type="text"
                value={customRoleDraft}
                onChange={(e) => setCustomRoleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (customRoleDraft.trim()) {
                      addCreativeMember(customRoleDraft);
                      setCustomRoleDraft('');
                    }
                  }
                }}
                placeholder={t('settings.customRolePlaceholder')}
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
              <button
                type="button"
                onClick={() => {
                  if (customRoleDraft.trim()) {
                    addCreativeMember(customRoleDraft);
                    setCustomRoleDraft('');
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('settings.addRoleBtn')}</span>
              </button>
            </div>
          </div>
        )}

        <BlockApplyFooter
          isDirty={teamDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyTeam}
          onDiscard={handleDiscardTeam}
        />
      </section>

      {/* Card 2: COMMS & CHANNELS MATRIX */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.commsMatrixTitle')}
              </h2>
              <CardStatusBadges isDirty={commsDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.commsMatrixDesc')}</p>
          </div>

          <div className="w-full sm:w-auto sm:min-w-[260px]">
            <SegmentedControl
              fullWidth
              size="sm"
              disabled={isReadOnly}
              value={commsDraft.mode}
              onChange={(val) => setCommsDraft((prev) => ({ ...prev, mode: val }))}
              options={[
                { value: 'intercom', label: t('settings.commsModeIntercom') },
                { value: 'radio', label: t('settings.commsModeRadio') },
                { value: 'both', label: t('settings.commsModeBoth') }
              ]}
            />
          </div>
        </div>

        {/* Structured Comms Table */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <th className="py-2 px-3 min-w-[170px]">{t('settings.commsStationCol')}</th>
                {showIntercomCol && (
                  <th className="py-2 px-2.5 min-w-[140px]">
                    {t('settings.intercomChLabel')}
                  </th>
                )}
                {showRadioCol && (
                  <th className="py-2 px-2.5 min-w-[140px]">
                    {t('settings.radioChLabel')}
                  </th>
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
                      colSpan={2 + (showIntercomCol ? 1 : 0) + (showRadioCol ? 1 : 0) + 1}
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
                      {showIntercomCol && (
                        <td className="py-1.5 px-2.5">
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={spot.intercomChannel}
                            onChange={(e) =>
                              updateSpotComms(spot.id, {
                                intercomChannel: e.target.value
                              })
                            }
                            placeholder="Ch A (Spots)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                          />
                        </td>
                      )}
                      {showRadioCol && (
                        <td className="py-1.5 px-2.5">
                          <input
                            type="text"
                            disabled={isReadOnly}
                            value={spot.radioChannel}
                            onChange={(e) =>
                              updateSpotComms(spot.id, { radioChannel: e.target.value })
                            }
                            placeholder="Ch 4 (LX)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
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
                  colSpan={2 + (showIntercomCol ? 1 : 0) + (showRadioCol ? 1 : 0) + 1}
                  className="py-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400"
                >
                  {t('settings.commsGroupProduction')}
                </td>
              </tr>
              {commsDraft.channels.map((ch) => (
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
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] font-medium text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                    />
                  </td>
                  {showIntercomCol && (
                    <td className="py-1.5 px-2.5">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={ch.intercom}
                        onChange={(e) =>
                          updateStationChannel(ch.id, { intercom: e.target.value })
                        }
                        placeholder="Ch B"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                      />
                    </td>
                  )}
                  {showRadioCol && (
                    <td className="py-1.5 px-2.5">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={ch.radio}
                        onChange={(e) =>
                          updateStationChannel(ch.id, { radio: e.target.value })
                        }
                        placeholder="Ch 1"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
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
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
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
              className="flex-1 min-w-[160px] max-w-xs bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
            {showIntercomCol && (
              <input
                type="text"
                value={newStationIntercom}
                onChange={(e) => setNewStationIntercom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStation();
                  }
                }}
                placeholder={t('settings.intercomChLabel')}
                className="w-32 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            )}
            {showRadioCol && (
              <input
                type="text"
                value={newStationRadio}
                onChange={(e) => setNewStationRadio(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStation();
                  }
                }}
                placeholder={t('settings.radioChLabel')}
                className="w-32 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            )}
            <button
              type="button"
              onClick={handleAddStation}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('settings.addStationBtn')}</span>
            </button>
          </div>
        )}

        <BlockApplyFooter
          isDirty={commsDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyComms}
          onDiscard={handleDiscardComms}
        />
      </section>

      {/* Card 3: VENUE & HOUSE NOTES */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.venueNotesTitle')}
              </h2>
              <CardStatusBadges isDirty={notesDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.venueNotesDesc')}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.commsSummaryLabel')}
            </label>
            <input
              type="text"
              disabled={isReadOnly}
              value={notesDraft.intercomInfo}
              onChange={(e) =>
                setNotesDraft((prev) => ({ ...prev, intercomInfo: e.target.value }))
              }
              placeholder={t('settings.intercomInfoPlaceholder')}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.houseNotesLabel')}
            </label>
            <textarea
              rows={3}
              disabled={isReadOnly}
              value={notesDraft.houseNotes}
              onChange={(e) =>
                setNotesDraft((prev) => ({ ...prev, houseNotes: e.target.value }))
              }
              placeholder={t('settings.houseNotesPlaceholder')}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-y disabled:opacity-50"
            />
          </div>
        </div>

        <BlockApplyFooter
          isDirty={notesDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyNotes}
          onDiscard={handleDiscardNotes}
        />
      </section>
    </div>
  );
}
