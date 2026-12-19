import React, { useState, useEffect, useRef } from 'react';
import { SlidersHorizontal, Check, Upload, Trash2, Plus, Lock, Users, Radio } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS, DEFAULT_STAGE_POSITIONS } from '../../data/defaults.js';
import { convertProjectIntensities } from '../../utils/intensity.js';
import { resizeProjectLogoFile, generateId } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';

const STANDARD_CREATIVE_ROLES = [
  'Lighting Designer',
  'Associate LD',
  'Assistant LD',
  'Spot Caller',
  'Stage Manager',
  'Chief LX'
];

export default function ShowSettingsView({
  project,
  allProjects = [],
  isReadOnly,
  onUpdateProject
}) {
  const { t, resolveStagePosition } = useLang();
  const fileRef = useRef(null);
  const [title, setTitle] = useState(project?.title || '');
  const [venue, setVenue] = useState(project?.venue || '');
  const [folder, setFolder] = useState(project?.folder || '');
  const [logoText, setLogoText] = useState(project?.logoText || 'SC');
  const [logoColor, setLogoColor] = useState(project?.logoColor || '#0A84FF');
  const [logoImage, setLogoImage] = useState(project?.logoImage || '');
  const [defaultTimeMode, setDefaultTimeMode] = useState(project?.defaultTimeMode || 'tc');
  const [intensityFormat, setIntensityFormat] = useState(project?.intensityFormat || 'off_full');
  const [creativeTeam, setCreativeTeam] = useState(() =>
    Array.isArray(project?.creativeTeam) ? project.creativeTeam : []
  );
  const [customRoleDraft, setCustomRoleDraft] = useState('');
  const [intercomInfo, setIntercomInfo] = useState(project?.intercomInfo || '');
  const [houseNotes, setHouseNotes] = useState(project?.houseNotes || '');
  const [stagePositions, setStagePositions] = useState(
    () => project?.stagePositions || DEFAULT_STAGE_POSITIONS
  );
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosLabel, setNewPosLabel] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!project) return;
    setTitle(project.title || '');
    setVenue(project.venue || '');
    setFolder(project.folder || '');
    setLogoText(project.logoText || 'SC');
    setLogoColor(project.logoColor || '#0A84FF');
    setLogoImage(project.logoImage || '');
    setDefaultTimeMode(project.defaultTimeMode || 'tc');
    setIntensityFormat(project.intensityFormat || 'off_full');
    setCreativeTeam(Array.isArray(project.creativeTeam) ? project.creativeTeam : []);
    setIntercomInfo(project.intercomInfo || '');
    setHouseNotes(project.houseNotes || '');
    setStagePositions(project.stagePositions || DEFAULT_STAGE_POSITIONS);
    setError('');
  }, [project]);

  if (!project) return null;

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setLogoImage(dataUrl);
    } catch {
      setError('Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const addCreativeMember = (roleLabel) => {
    const cleanRole = String(roleLabel || '').trim();
    if (!cleanRole || isReadOnly) return;
    setCreativeTeam((prev) => [
      ...prev,
      { id: generateId(), role: cleanRole, name: '', phone: '', email: '' }
    ]);
  };

  const updateCreativeMember = (id, patch) => {
    setCreativeTeam((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeCreativeMember = (id) => {
    setCreativeTeam((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isReadOnly) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(t('settings.titleError'));
      return;
    }
    const dup = allProjects.some(
      (p) => p.id !== project.id && p.title.trim().toLowerCase() === cleanTitle.toLowerCase()
    );
    if (dup) {
      setError(t('settings.titleError'));
      return;
    }
    setError('');

    onUpdateProject((proj) => {
      let next = {
        ...proj,
        title: cleanTitle,
        venue: venue.trim(),
        folder: folder.trim() || 'Season 2026',
        logoText: (logoText.trim() || cleanTitle.slice(0, 2)).slice(0, 4).toUpperCase(),
        logoColor,
        logoImage,
        defaultTimeMode,
        creativeTeam: creativeTeam.filter((m) => m.role.trim() || m.name.trim()),
        intercomInfo: intercomInfo.trim(),
        houseNotes: houseNotes.trim(),
        stagePositions
      };
      if (intensityFormat !== proj.intensityFormat) {
        next = convertProjectIntensities(next, intensityFormat);
      }
      return next;
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-5">
        <div>
          <h1 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#0A84FF]" />
            <span>{t('settings.showTitle')}</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('settings.showSubtitle')}</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.titleLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError('');
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.venueLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.folderLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.logoTextLabel')}
              </label>
              <div className="flex items-center gap-2">
                <ProjectAvatar
                  logoImage={logoImage}
                  logoText={logoText}
                  logoColor={logoColor}
                  sizeClass="w-8 h-8"
                  roundedClass="rounded-md"
                />
                <input
                  type="text"
                  maxLength={4}
                  disabled={isReadOnly}
                  value={logoText}
                  onChange={(e) => setLogoText(e.target.value.toUpperCase())}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 font-mono uppercase text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.productionLogoLabel')}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 disabled:opacity-40"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('projects.uploadLogo')}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              {logoImage && !isReadOnly && (
                <button
                  type="button"
                  onClick={() => setLogoImage('')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-xs text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t('projects.removeLogo')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.logoColorLabel')}
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PROJECT_LOGO_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setLogoColor(hex)}
                  className={`w-6 h-6 rounded-full border-2 ${
                    logoColor === hex ? 'border-white scale-110' : 'border-transparent opacity-75'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                disabled={isReadOnly}
                value={logoColor}
                onChange={(e) => setLogoColor(e.target.value)}
                className="w-6 h-6 bg-transparent border-0 cursor-pointer p-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.defaultTimeModeLabel')}
              </label>
              <div className="grid grid-cols-2 rounded-md bg-zinc-950 border border-zinc-800 p-0.5">
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setDefaultTimeMode('tc')}
                  className={`py-1.5 rounded font-mono font-bold ${
                    defaultTimeMode === 'tc' ? 'bg-emerald-600 text-white' : 'text-zinc-400'
                  }`}
                >
                  TC
                </button>
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setDefaultTimeMode('rel')}
                  className={`py-1.5 rounded font-mono font-bold ${
                    defaultTimeMode === 'rel' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400'
                  }`}
                >
                  REL
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.intensityFormatLabel')}
              </label>
              <div className="grid grid-cols-2 rounded-md bg-zinc-950 border border-zinc-800 p-0.5">
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setIntensityFormat('off_full')}
                  className={`py-1.5 rounded text-[11px] font-semibold ${
                    intensityFormat === 'off_full' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400'
                  }`}
                >
                  {t('settings.intensityOffFull')}
                </button>
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => setIntensityFormat('percent')}
                  className={`py-1.5 rounded text-[11px] font-semibold ${
                    intensityFormat === 'percent' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400'
                  }`}
                >
                  {t('settings.intensityPercent')}
                </button>
              </div>
            </div>
          </div>

          {/* Creative & Production Team */}
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#0A84FF]" />
                <span>{t('settings.creativeTeamTitle')}</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-200">
                <Lock className="w-2.5 h-2.5" />
                <span>{t('followspots.privateBadge')}</span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">{t('settings.creativePrivacyNote')}</p>

            <div className="space-y-1.5">
              {creativeTeam.map((member) => (
                <div
                  key={member.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center rounded-lg bg-zinc-950 border border-zinc-800 p-2"
                >
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={member.role}
                    onChange={(e) => updateCreativeMember(member.id, { role: e.target.value })}
                    placeholder="Role..."
                    className="sm:col-span-3 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] font-semibold text-zinc-200 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={member.name}
                    onChange={(e) => updateCreativeMember(member.id, { name: e.target.value })}
                    placeholder={t('settings.memberNamePlaceholder')}
                    className="sm:col-span-3 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="tel"
                    disabled={isReadOnly}
                    value={member.phone || ''}
                    onChange={(e) => updateCreativeMember(member.id, { phone: e.target.value })}
                    placeholder={t('followspots.phoneLabel')}
                    className="sm:col-span-3 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 font-mono text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                  />
                  <div className="sm:col-span-3 flex items-center gap-1">
                    <input
                      type="email"
                      disabled={isReadOnly}
                      value={member.email || ''}
                      onChange={(e) => updateCreativeMember(member.id, { email: e.target.value })}
                      placeholder={t('followspots.emailLabel')}
                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                    />
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => removeCreativeMember(member.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {!isReadOnly && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {STANDARD_CREATIVE_ROLES.map((roleLabel) => (
                    <button
                      key={roleLabel}
                      type="button"
                      onClick={() => addCreativeMember(roleLabel)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10.5px] font-medium text-zinc-300 hover:text-white transition-colors"
                    >
                      <Plus className="w-2.5 h-2.5 text-[#0A84FF]" />
                      <span>{roleLabel}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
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
                    className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customRoleDraft.trim()) {
                        addCreativeMember(customRoleDraft);
                        setCustomRoleDraft('');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{t('settings.addRoleBtn').replace(/^\+\s*/, '')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Venue, Intercom & House Notes */}
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('settings.venueIntercomTitle')}</span>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.intercomInfoLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={intercomInfo}
                onChange={(e) => setIntercomInfo(e.target.value)}
                placeholder={t('settings.intercomInfoPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.houseNotesLabel')}
              </label>
              <textarea
                rows={2}
                disabled={isReadOnly}
                value={houseNotes}
                onChange={(e) => setHouseNotes(e.target.value)}
                placeholder={t('settings.houseNotesPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none"
              />
            </div>
          </div>

          {/* Stage Positions Taxonomy */}
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              {t('settings.positionsTitle')}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {stagePositions.map((pos, idx) => {
                const resolved = resolveStagePosition(pos, stagePositions);
                return (
                  <div
                    key={`${resolved.code}-${idx}`}
                    className="flex items-center gap-1.5 rounded bg-zinc-950 border border-zinc-800 px-2 py-1"
                  >
                    <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-100 shrink-0">
                      {resolved.code}
                    </span>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={typeof pos === 'object' ? pos.label : resolved.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStagePositions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { code: resolved.code, label: val } : item
                          )
                        );
                      }}
                      placeholder={resolved.label}
                      className="flex-1 min-w-0 bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none"
                    />
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() =>
                          setStagePositions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-0.5 text-zinc-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {!isReadOnly && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={8}
                  value={newPosCode}
                  onChange={(e) => setNewPosCode(e.target.value.toUpperCase())}
                  placeholder={t('settings.posCodePlaceholder')}
                  className="w-24 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <input
                  type="text"
                  value={newPosLabel}
                  onChange={(e) => setNewPosLabel(e.target.value)}
                  placeholder={t('settings.posLabelPlaceholder')}
                  className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const code = newPosCode.trim().toUpperCase().slice(0, 8);
                    const label = newPosLabel.trim() || code;
                    if (!code) return;
                    if (stagePositions.some((p) => (p.code || '').toUpperCase() === code)) {
                      setNewPosCode('');
                      setNewPosLabel('');
                      return;
                    }
                    setStagePositions((prev) => [...prev, { code, label }]);
                    setNewPosCode('');
                    setNewPosLabel('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('followspots.add')}</span>
                </button>
              </div>
            )}
          </div>

          {error && <p className="text-rose-400 text-xs">{error}</p>}
        </div>

        {!isReadOnly && (
          <div className="flex items-center justify-end gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                <span>{t('settings.savedFeedback')}</span>
              </span>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
            >
              {t('settings.saveSettings')}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
