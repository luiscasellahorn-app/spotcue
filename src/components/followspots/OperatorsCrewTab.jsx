import React, { useState, useEffect, useMemo } from 'react';
import { ShieldAlert, Lock, Plus } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { deepClone } from '../../utils/versioning.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';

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
  onDeleteOperator
}) {
  const { t } = useLang();
  const [selectedId, setSelectedId] = useState(() => focusOperatorId || operators[0]?.id || null);

  useEffect(() => {
    if (focusOperatorId) {
      setSelectedId(focusOperatorId);
    }
  }, [focusOperatorId]);

  const selected = operators.find((o) => o.id === selectedId) || operators[0] || null;
  const [draftOp, setDraftOp] = useState(() => (selected ? deepClone(selected) : null));

  useEffect(() => {
    setDraftOp(selected ? deepClone(selected) : null);
  }, [selected]);

  const isDirty = useMemo(
    () => Boolean(draftOp && selected) && JSON.stringify(draftOp) !== JSON.stringify(selected),
    [draftOp, selected]
  );

  const patchDraftOp = (patch) => {
    setDraftOp((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const getAssignedSpots = (opId) =>
    (activeProject?.spots || []).filter((s) => s.operatorId === opId);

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
              {/* Operational Card */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center font-mono font-bold text-xs text-zinc-100 shrink-0">
                      {getInitials(draftOp.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5 truncate">
                        <span>{draftOp.name || 'New Operator'}</span>
                        {isBirthdayUpcoming(draftOp.birthday) && <span>🎂</span>}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {draftOp.role} · {draftOp.preferredBooth || '—'}
                      </div>
                    </div>
                  </div>

                  <InlineConfirmDelete
                    confirmLabel={t('cueSheet.confirm')}
                    onConfirm={() => onDeleteOperator(draftOp.id)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.fullName')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.name}
                      onChange={(e) => patchDraftOp({ name: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.callsign')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.callsign || ''}
                      onChange={(e) => patchDraftOp({ callsign: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.preferredBooth')}
                    </label>
                    <input
                      type="text"
                      value={draftOp.preferredBooth || ''}
                      onChange={(e) => patchDraftOp({ preferredBooth: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="space-y-1">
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
              </div>

              {/* Strictly Private Good Vibes / Crew Notes Card */}
              <div className="rounded-xl border border-amber-500/35 bg-zinc-900 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    💬 {t('followspots.goodVibesTitle')}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-200">
                    <Lock className="w-2.5 h-2.5" />
                    <span>{t('followspots.privateBadge')}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pb-2 border-b border-zinc-800/80">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      📞 {t('followspots.phoneLabel')}
                    </label>
                    <input
                      type="tel"
                      value={draftOp.phone || ''}
                      onChange={(e) => patchDraftOp({ phone: e.target.value })}
                      placeholder="+44 7700 900000"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      ✉️ {t('followspots.emailLabel')}
                    </label>
                    <input
                      type="email"
                      value={draftOp.email || ''}
                      onChange={(e) => patchDraftOp({ email: e.target.value })}
                      placeholder="operator@crew.example"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      🎂 {t('followspots.birthday')}
                    </label>
                    <input
                      type="date"
                      value={draftOp.birthday || ''}
                      onChange={(e) => patchDraftOp({ birthday: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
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
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-amber-400"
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
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-amber-400"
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
            onApply={() => onUpdateOperator(selected.id, draftOp)}
            onDiscard={() => setDraftOp(deepClone(selected))}
          />
        )}
      </div>
    </div>
  );
}
