import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ShieldAlert, Lock, Plus, Camera, X } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { resizeProjectLogoFile, generateId } from '../../utils/storage.js';
import { deepClone } from '../../utils/versioning.js';
import { appendCommsChannel } from '../../utils/comms.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';
import DatePickerField from '../ui/DatePickerField.jsx';
import CommsChannelSelect from '../ui/CommsChannelSelect.jsx';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return 'OP';
}

export default function OperatorsCrewTab({
  operators = [],
  activeProject,
  focusOperatorId = null,
  onAddOperator,
  onUpdateOperator,
  onDeleteOperator,
  onUpdateProject
}) {
  const { t } = useLang();
  const [selectedId, setSelectedId] = useState(() => focusOperatorId || operators[0]?.id || null);
  const fileRef = useRef(null);
  const nameInputRef = useRef(null);
  const [avatarError, setAvatarError] = useState('');
  const [opNameError, setOpNameError] = useState('');

  useEffect(() => {
    if (focusOperatorId) {
      setSelectedId(focusOperatorId);
    }
  }, [focusOperatorId]);

  const selected = operators.find((o) => o.id === selectedId) || operators[0] || null;
  const [draftOp, setDraftOp] = useState(() => (selected ? deepClone(selected) : null));

  useEffect(() => {
    setDraftOp(selected ? deepClone(selected) : null);
    setAvatarError('');
    setOpNameError('');
  }, [selected]);

  const isDirty = useMemo(
    () => Boolean(draftOp && selected) && JSON.stringify(draftOp) !== JSON.stringify(selected),
    [draftOp, selected]
  );

  const patchDraftOp = (patch) => {
    setDraftOp((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleApplyOperator = () => {
    if (!draftOp || !selected) return;
    const trimmedName = String(draftOp.name || '').trim();
    if (!trimmedName) {
      setOpNameError(t('validation.nameRequired'));
      nameInputRef.current?.focus();
      return;
    }
    setOpNameError('');
    onUpdateOperator(selected.id, { ...draftOp, name: trimmedName });
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !draftOp) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setAvatarError('');
      patchDraftOp({ avatarImage: dataUrl });
    } catch {
      setAvatarError(t('followspots.photoError'));
    } finally {
      e.target.value = '';
    }
  };

  const getAssignedSpots = (opId) =>
    (activeProject?.spots || []).filter((s) => s.operatorId === opId);

  const activeAssignedSpots = draftOp ? getAssignedSpots(draftOp.id) : [];

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden w-full">
      {/* Left Master Rail */}
      <aside className="w-full lg:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('followspots.operatorsTitle')} ({operators.length})
            </h2>
          </div>
          <div className="inline-flex items-center px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/30 text-[10px] font-semibold text-sky-300">
            {t('followspots.globalDirectoryBadge')}
          </div>
        </div>

        <div className="space-y-2">
          {operators.map((op) => {
            const isSelected = selected?.id === op.id;
            const bdaySoon = isBirthdayUpcoming(op.birthday);
            const assignedSpots = getAssignedSpots(op.id);

            return (
              <div
                key={op.id}
                onClick={() => setSelectedId(op.id)}
                className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                    : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {op.avatarImage ? (
                      <img
                        src={op.avatarImage}
                        alt={op.name}
                        className="w-7 h-7 rounded-md object-cover border border-zinc-700 shrink-0"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center font-mono font-bold text-[10px] text-zinc-200 shrink-0">
                        {getInitials(op.name)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5 truncate">
                        <span className="truncate">{op.name || 'New Operator'}</span>
                        {op.callsign && (
                          <span className="text-zinc-400 font-normal">"{op.callsign}"</span>
                        )}
                        {bdaySoon && <span title={t('followspots.birthdaySoon')}>🎂</span>}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{op.role}</span>
                        {op.preferredBooth && <span>· {op.preferredBooth}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {assignedSpots.map((sp) => (
                      <span
                        key={sp.id}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                        style={{ backgroundColor: sp.accent }}
                      >
                        {sp.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {onAddOperator && (
            <button
              type="button"
              onClick={() => {
                const created = onAddOperator();
                if (created?.id) setSelectedId(created.id);
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950/40 hover:bg-[#0A84FF]/10 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>{t('followspots.addOperator')}</span>
            </button>
          )}
        </div>

        {/* Privacy Boundary Notice */}
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-2.5 flex items-start gap-2 text-[11px] text-emerald-200">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span className="leading-snug">{t('followspots.crewPrivacyBanner')}</span>
        </div>
      </aside>

      {/* Right Detail Pane with pinned bottom SettingsApplyBar */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5">
          {draftOp && (
            <div className="max-w-4xl space-y-5">
              {/* 1. Operational Profile Card */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-1.5 flex-wrap">
                      <span>
                        {t('followspots.operationalProfileTitle')} — {draftOp.name || 'New Operator'}
                      </span>
                      {isBirthdayUpcoming(draftOp.birthday) && (
                        <span title={t('followspots.birthdaySoon')}>🎂</span>
                      )}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {t('followspots.operationalProfileTip')}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <InlineConfirmDelete
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() => onDeleteOperator(draftOp.id)}
                    />
                  </div>
                </div>

                {avatarError && (
                  <div className="rounded-md bg-rose-950/40 border border-rose-500/40 px-3 py-1.5 text-xs text-rose-200">
                    {avatarError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  {/* 56x56 Circular Person Photo (fixed width, zero layout shift) */}
                  <div className="w-[72px] shrink-0 flex flex-col items-center gap-1.5">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <div className="relative w-14 h-14">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        title={t('followspots.uploadPhotoBtn')}
                        className="group/avatar relative w-14 h-14 rounded-full bg-zinc-950 border border-zinc-700 hover:border-[#0A84FF] overflow-hidden flex items-center justify-center font-mono font-bold text-sm text-zinc-200 transition-colors"
                      >
                        {draftOp.avatarImage ? (
                          <img
                            src={draftOp.avatarImage}
                            alt={draftOp.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{getInitials(draftOp.name)}</span>
                        )}
                        <span className="absolute inset-0 bg-black/55 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                          <Camera className="w-4 h-4 text-white" />
                        </span>
                      </button>
                      {draftOp.avatarImage && (
                        <button
                          type="button"
                          title={t('followspots.removePhotoTitle')}
                          onClick={() => patchDraftOp({ avatarImage: '' })}
                          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-zinc-900 hover:bg-rose-600 border border-zinc-600 hover:border-rose-400 text-zinc-300 hover:text-white flex items-center justify-center shadow transition-colors z-10"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-medium text-zinc-300 transition-colors"
                    >
                      <Camera className="w-2.5 h-2.5 text-[#0A84FF]" />
                      <span>{t('followspots.uploadPhotoBtn')}</span>
                    </button>
                  </div>

                  {/* Fields */}
                  <div className="flex-1 min-w-0 space-y-3 text-xs w-full">
                    {/* Row 1: Full Name (5) + Callsign (3) + Role (4) */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5 space-y-1">
                        <label className="block text-[11px] font-semibold text-zinc-400">
                          {t('followspots.fullName')}
                        </label>
                        <input
                          ref={nameInputRef}
                          type="text"
                          value={draftOp.name}
                          onChange={(e) => {
                            setOpNameError('');
                            patchDraftOp({ name: e.target.value });
                          }}
                          className={`w-full h-[31px] bg-zinc-950 border rounded-md px-2.5 text-zinc-100 focus:outline-none ${
                            opNameError
                              ? 'border-rose-500 focus:border-rose-400'
                              : 'border-zinc-800 focus:border-[#0A84FF]'
                          }`}
                        />
                        {opNameError && (
                          <p className="text-[11px] text-rose-400">{opNameError}</p>
                        )}
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-[11px] font-semibold text-zinc-400">
                          {t('followspots.callsign')}
                        </label>
                        <input
                          type="text"
                          value={draftOp.callsign || ''}
                          onChange={(e) => patchDraftOp({ callsign: e.target.value })}
                          className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>

                      <div className="sm:col-span-4 space-y-1">
                        <label className="block text-[11px] font-semibold text-zinc-400">
                          {t('followspots.role')}
                        </label>
                        <SegmentedControl
                          fullWidth
                          size="sm"
                          value={draftOp.role || 'Principal'}
                          onChange={(val) => patchDraftOp({ role: val })}
                          options={[
                            { value: 'Principal', label: t('followspots.rolePrincipal') },
                            { value: 'Swing', label: t('followspots.roleSwing') },
                            { value: 'Freelance', label: t('followspots.roleFreelance') }
                          ]}
                        />
                      </div>
                    </div>

                    {/* Row 2: Preferred Booth (5) + Assigned in active show (7) */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5 space-y-1">
                        <label className="block text-[11px] font-semibold text-zinc-400">
                          {t('followspots.preferredBooth')}
                        </label>
                        <input
                          type="text"
                          value={draftOp.preferredBooth || ''}
                          onChange={(e) => patchDraftOp({ preferredBooth: e.target.value })}
                          className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>

                      <div className="sm:col-span-7 space-y-1">
                        <label className="block text-[11px] font-semibold text-zinc-400">
                          {t('followspots.assignedToSpots')}
                        </label>
                        <div className="min-h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1 flex items-center flex-wrap gap-1.5">
                          {activeAssignedSpots.length > 0 ? (
                            activeAssignedSpots.map((sp) => (
                              <span
                                key={sp.id}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-900 border border-zinc-700 text-zinc-100"
                              >
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: sp.accent }}
                                />
                                <span>{sp.name}</span>
                                {sp.location && (
                                  <span className="text-zinc-400 font-normal">· {sp.location}</span>
                                )}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-zinc-500">
                              {t('followspots.notAssignedInShow')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Intermediate Card: Contact & In-Venue Location */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.contactLocationTitle')}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {t('followspots.contactLocationTip')}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] font-semibold text-zinc-300 shrink-0">
                    <Lock className="w-2.5 h-2.5 text-zinc-400" />
                    <span>{t('followspots.internalContactBadge')}</span>
                  </span>
                </div>

                {/* Direct Contact: Phone, WhatsApp, Email */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.phoneOnlyLabel')}
                    </label>
                    <input
                      type="tel"
                      value={draftOp.phone || ''}
                      onChange={(e) => patchDraftOp({ phone: e.target.value })}
                      placeholder="+44 7700 900000"
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-semibold text-zinc-400">
                        {t('followspots.whatsappLabel')}
                      </label>
                      {draftOp.phone && draftOp.whatsapp !== draftOp.phone && (
                        <button
                          type="button"
                          onClick={() => patchDraftOp({ whatsapp: draftOp.phone })}
                          className="px-1.5 py-0.2 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[9.5px] font-mono font-semibold text-[#409CFF]"
                        >
                          {t('followspots.sameAsPhoneBtn')}
                        </button>
                      )}
                    </div>
                    <input
                      type="tel"
                      value={draftOp.whatsapp || ''}
                      onChange={(e) => patchDraftOp({ whatsapp: e.target.value })}
                      placeholder="+44 7700 900000"
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.emailLabel')}
                    </label>
                    <input
                      type="email"
                      value={draftOp.email || ''}
                      onChange={(e) => patchDraftOp({ email: e.target.value })}
                      placeholder="operator@crew.example"
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>

                {/* In-Venue Location & Comms: Internal Ext, Break Room, Intercom, Radio/Handy */}
                <div className="border-t border-zinc-800/80 pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.venueExtLabel')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.venueExt || ''}
                      onChange={(e) => patchDraftOp({ venueExt: e.target.value })}
                      placeholder={t('followspots.venueExtPlaceholder')}
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.breakRoomLabel')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.breakRoom || ''}
                      onChange={(e) => patchDraftOp({ breakRoom: e.target.value })}
                      placeholder={t('followspots.breakRoomPlaceholder')}
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.crewIntercomLabel')}
                    </label>
                    <CommsChannelSelect
                      type="intercom"
                      size="sm"
                      commsConfig={activeProject?.commsConfig}
                      value={draftOp.intercomChannel || ''}
                      onChange={(val) => patchDraftOp({ intercomChannel: val })}
                      onCreateChannel={
                        onUpdateProject
                          ? (text) => {
                              const { nextCommsConfig, formattedValue } = appendCommsChannel(
                                activeProject?.commsConfig,
                                'intercom',
                                text,
                                generateId
                              );
                              if (!formattedValue) return;
                              onUpdateProject((proj) => ({
                                ...proj,
                                commsConfig: nextCommsConfig
                              }));
                              patchDraftOp({ intercomChannel: formattedValue });
                            }
                          : null
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.handyChannelLabel')}
                    </label>
                    <CommsChannelSelect
                      type="radio"
                      size="sm"
                      commsConfig={activeProject?.commsConfig}
                      value={draftOp.handyChannel || ''}
                      onChange={(val) => patchDraftOp({ handyChannel: val })}
                      onCreateChannel={
                        onUpdateProject
                          ? (text) => {
                              const { nextCommsConfig, formattedValue } = appendCommsChannel(
                                activeProject?.commsConfig,
                                'radio',
                                text,
                                generateId
                              );
                              if (!formattedValue) return;
                              onUpdateProject((proj) => ({
                                ...proj,
                                commsConfig: nextCommsConfig
                              }));
                              patchDraftOp({ handyChannel: formattedValue });
                            }
                          : null
                      }
                    />
                  </div>
                </div>
              </div>

              {/* 3. Strictly Private Personal & Good Vibes Card */}
              <div className="rounded-xl border border-amber-500/35 bg-zinc-900 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      💬 {t('followspots.goodVibesTitle')}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {t('followspots.goodVibesTip')}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-200 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    <span>{t('followspots.privateBadge')}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      🎂 {t('followspots.birthday')}
                    </label>
                    <DatePickerField
                      tone="amber"
                      clearable
                      value={draftOp.birthday || ''}
                      onChange={(val) => patchDraftOp({ birthday: val })}
                      placeholder="—"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      🏆 {t('followspots.sportTeam')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.teamSport || ''}
                      onChange={(e) => patchDraftOp({ teamSport: e.target.value })}
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      ☕ {t('followspots.favoriteDrink')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.drink || ''}
                      onChange={(e) => patchDraftOp({ drink: e.target.value })}
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.chatNotes')}
                  </label>
                  <textarea
                    rows={3}
                    value={draftOp.vibesNotes || ''}
                    onChange={(e) => patchDraftOp({ vibesNotes: e.target.value })}
                    placeholder={t('followspots.chatNotesPlaceholder')}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {draftOp && selected && (
          <SettingsApplyBar
            isDirty={isDirty}
            error={opNameError}
            onApply={handleApplyOperator}
            onDiscard={() => {
              setOpNameError('');
              setDraftOp(deepClone(selected));
            }}
          />
        )}
      </div>
    </div>
  );
}
