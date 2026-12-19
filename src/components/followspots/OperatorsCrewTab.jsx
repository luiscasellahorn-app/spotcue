import React, { useState, useEffect } from 'react';
import { ShieldAlert, Lock, Plus, Trash2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { isBirthdayUpcoming } from '../../utils/privacy.js';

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
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (focusOperatorId) {
      setSelectedId(focusOperatorId);
    }
  }, [focusOperatorId]);

  const selected = operators.find((o) => o.id === selectedId) || operators[0] || null;

  const getAssignedSpots = (opId) =>
    (activeProject?.spots || []).filter((s) => s.operatorId === opId);

  const handleCreate = () => {
    const newOp = onAddOperator();
    if (newOp?.id) setSelectedId(newOp.id);
  };

  return (
    <div className="space-y-4">
      {/* Privacy Boundary Notice */}
      <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-200">
        <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{t('followspots.crewPrivacyBanner')}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 4 cols: Shared Crew List */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              {t('followspots.operatorsTitle')} ({operators.length})
            </h2>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-[11px] font-semibold text-white"
            >
              <Plus className="w-3 h-3" />
              <span>{t('followspots.addOperator').replace(/^\+\s*/, '')}</span>
            </button>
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
          </div>
        </div>

        {/* Right 8 cols: Public Operational Fields + Private Good Vibes Card */}
        {selected && (
          <div className="lg:col-span-8 space-y-4">
            {/* Operational Card */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center font-mono font-bold text-xs text-zinc-100 shrink-0">
                    {getInitials(selected.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-100 flex items-center gap-1.5 truncate">
                      <span>{selected.name || 'New Operator'}</span>
                      {isBirthdayUpcoming(selected.birthday) && <span>🎂</span>}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {selected.role} · {selected.preferredBooth || '—'}
                    </div>
                  </div>
                </div>

                {confirmDeleteId === selected.id ? (
                  <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 rounded px-2.5 py-1 text-xs">
                    <span className="text-rose-200">
                      {t('followspots.confirmDeleteOp', { name: selected.name })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteOperator(selected.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold"
                    >
                      {t('cueSheet.confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[11px]"
                    >
                      {t('cueSheet.cancel')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selected.id)}
                    title={t('followspots.deleteOperator')}
                    className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.fullName')}
                  </label>
                  <input
                    type="text"
                    value={selected.name}
                    onChange={(e) => onUpdateOperator(selected.id, { name: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.callsign')}
                  </label>
                  <input
                    type="text"
                    value={selected.callsign || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { callsign: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.preferredBooth')}
                  </label>
                  <input
                    type="text"
                    value={selected.preferredBooth || ''}
                    onChange={(e) =>
                      onUpdateOperator(selected.id, { preferredBooth: e.target.value })
                    }
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.role')}
                  </label>
                  <select
                    value={selected.role || 'Principal'}
                    onChange={(e) => onUpdateOperator(selected.id, { role: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    <option value="Principal">{t('followspots.rolePrincipal')}</option>
                    <option value="Swing">{t('followspots.roleSwing')}</option>
                    <option value="Freelance">{t('followspots.roleFreelance')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Strictly Private Good Vibes / Crew Notes Card */}
            <div className="rounded-xl border border-amber-500/35 bg-zinc-900 p-4 space-y-3">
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
                    value={selected.phone || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { phone: e.target.value })}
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
                    value={selected.email || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { email: e.target.value })}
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
                    value={selected.birthday || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { birthday: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 font-mono text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    🏆 {t('followspots.sportTeam')}
                  </label>
                  <input
                    type="text"
                    value={selected.teamSport || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { teamSport: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    ☕ {t('followspots.favoriteDrink')}
                  </label>
                  <input
                    type="text"
                    value={selected.drink || ''}
                    onChange={(e) => onUpdateOperator(selected.id, { drink: e.target.value })}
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
                  value={selected.vibesNotes || ''}
                  onChange={(e) => onUpdateOperator(selected.id, { vibesNotes: e.target.value })}
                  placeholder={t('followspots.chatNotesPlaceholder')}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
