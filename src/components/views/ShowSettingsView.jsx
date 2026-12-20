import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Upload, Plus, Lock, GripVertical, Trash2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS, DEFAULT_STAGE_POSITIONS, DEFAULT_BEAM_SIZES } from '../../data/defaults.js';
import { convertProjectIntensities } from '../../utils/intensity.js';
import { resizeProjectLogoFile, generateId } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import SettingsApplyBar from '../ui/SettingsApplyBar.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import {
  resolveDefaultPresets,
  areCodeLabelListsEqual
} from '../../utils/defaultPresets.js';

const STANDARD_CREATIVE_ROLES = [
  'Lighting Designer',
  'Associate LD',
  'Assistant LD',
  'Spot Caller',
  'Stage Manager',
  'Chief LX'
];

function extractDraftFromProject(project) {
  return {
    title: project?.title || '',
    venue: project?.venue || '',
    folder: project?.folder || '',
    logoText: project?.logoText || 'SC',
    logoColor: project?.logoColor || '#0A84FF',
    logoImage: project?.logoImage || '',
    defaultTimeMode: project?.defaultTimeMode || 'tc',
    intensityFormat: project?.intensityFormat || 'off_full',
    targetDisplayMode: project?.targetDisplayMode || 'character',
    creativeTeam: Array.isArray(project?.creativeTeam)
      ? project.creativeTeam.map((m) => ({ ...m }))
      : [],
    intercomInfo: project?.intercomInfo || '',
    houseNotes: project?.houseNotes || '',
    stagePositions: (project?.stagePositions || DEFAULT_STAGE_POSITIONS).map((p) =>
      typeof p === 'object' ? { ...p } : { code: String(p), label: String(p) }
    ),
    beamSizes: (project?.beamSizes || DEFAULT_BEAM_SIZES).map((b) =>
      typeof b === 'object' ? { ...b } : { code: String(b).slice(0, 5).toUpperCase(), label: String(b) }
    )
  };
}

export default function ShowSettingsView({
  project,
  allProjects = [],
  isReadOnly,
  userDefaults = null,
  onUpdateProject
}) {
  const { t, resolveStagePosition, resolveBeamSize } = useLang();
  const activePresets = useMemo(() => resolveDefaultPresets(userDefaults), [userDefaults]);
  const fileRef = useRef(null);

  const [draft, setDraft] = useState(() => extractDraftFromProject(project));
  const [titleError, setTitleError] = useState('');
  const [customRoleDraft, setCustomRoleDraft] = useState('');
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosLabel, setNewPosLabel] = useState('');
  const [dragPosIdx, setDragPosIdx] = useState(null);
  const [posDragOver, setPosDragOver] = useState(null); // { idx, pos: 'before' | 'after' }
  const [newBeamCode, setNewBeamCode] = useState('');
  const [newBeamLabel, setNewBeamLabel] = useState('');
  const [dragBeamIdx, setDragBeamIdx] = useState(null);
  const [beamDragOver, setBeamDragOver] = useState(null); // { idx, pos: 'before' | 'after' }
  const [logoError, setLogoError] = useState('');

  useEffect(() => {
    if (!project) return;
    setDraft(extractDraftFromProject(project));
    setTitleError('');
    setLogoError('');
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const baseSnapshot = useMemo(() => extractDraftFromProject(project), [project]);
  const isDirty = useMemo(
    () => Boolean(project) && JSON.stringify(draft) !== JSON.stringify(baseSnapshot),
    [project, draft, baseSnapshot]
  );

  if (!project) return null;

  const validateTitle = (val) => {
    const clean = String(val || '').trim();
    if (!clean) return t('settings.titleError');
    const dup = allProjects.some(
      (p) => p.id !== project.id && p.title.trim().toLowerCase() === clean.toLowerCase()
    );
    return dup ? t('settings.titleError') : '';
  };

  const handleTitleChange = (val) => {
    setDraft((prev) => ({ ...prev, title: val }));
    setTitleError(validateTitle(val));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isReadOnly) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setLogoError('');
      setDraft((prev) => ({ ...prev, logoImage: dataUrl }));
    } catch {
      setLogoError('Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const addCreativeMember = (roleLabel) => {
    const cleanRole = String(roleLabel || '').trim();
    if (!cleanRole || isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      creativeTeam: [
        ...prev.creativeTeam,
        { id: generateId(), role: cleanRole, name: '', phone: '', email: '' }
      ]
    }));
  };

  const updateCreativeMember = (id, patch) => {
    if (isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      creativeTeam: prev.creativeTeam.map((m) => (m.id === id ? { ...m, ...patch } : m))
    }));
  };

  const removeCreativeMember = (id) => {
    if (isReadOnly) return;
    setDraft((prev) => ({
      ...prev,
      creativeTeam: prev.creativeTeam.filter((m) => m.id !== id)
    }));
  };

  const handleAddPosition = () => {
    if (isReadOnly) return;
    const code = newPosCode.trim().toUpperCase().slice(0, 8);
    const label = newPosLabel.trim() || code;
    if (!code) return;
    if (draft.stagePositions.some((p) => (p.code || '').toUpperCase() === code)) {
      setNewPosCode('');
      setNewPosLabel('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      stagePositions: [...prev.stagePositions, { code, label }]
    }));
    setNewPosCode('');
    setNewPosLabel('');
  };

  const handleReorderPosition = (fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    setDraft((prev) => {
      const list = [...prev.stagePositions];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return prev;
      }
      const rawTarget = pos === 'after' ? toIdx + 1 : toIdx;
      const insertIdx = Math.max(0, fromIdx < rawTarget ? rawTarget - 1 : rawTarget);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return { ...prev, stagePositions: list };
    });
  };

  const handleAddBeamSize = () => {
    if (isReadOnly) return;
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;
    const dup = draft.beamSizes.some((b) => {
      const item = resolveBeamSize(b, draft.beamSizes);
      return (
        item.code.toLowerCase() === finalCode.toLowerCase() ||
        item.label.toLowerCase() === finalLabel.toLowerCase()
      );
    });
    if (dup) {
      setNewBeamCode('');
      setNewBeamLabel('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      beamSizes: [...prev.beamSizes, { code: finalCode, label: finalLabel }]
    }));
    setNewBeamCode('');
    setNewBeamLabel('');
  };

  const handleReorderBeamSize = (fromIdx, toIdx, pos = 'before') => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    setDraft((prev) => {
      const list = [...prev.beamSizes];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return prev;
      }
      const rawTarget = pos === 'after' ? toIdx + 1 : toIdx;
      const insertIdx = Math.max(0, fromIdx < rawTarget ? rawTarget - 1 : rawTarget);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return { ...prev, beamSizes: list };
    });
  };

  const handleApply = () => {
    if (isReadOnly) return;
    const err = validateTitle(draft.title);
    if (err) {
      setTitleError(err);
      return;
    }
    setTitleError('');
    const cleanTitle = draft.title.trim();
    const nextLogoText = (draft.logoText.trim() || cleanTitle.slice(0, 2))
      .slice(0, 4)
      .toUpperCase();

    onUpdateProject((proj) => {
      let next = {
        ...proj,
        title: cleanTitle,
        venue: draft.venue.trim(),
        folder: draft.folder.trim() || 'Season 2026',
        logoText: nextLogoText,
        logoColor: draft.logoColor,
        logoImage: draft.logoImage,
        defaultTimeMode: draft.defaultTimeMode,
        targetDisplayMode: draft.targetDisplayMode,
        creativeTeam: draft.creativeTeam.filter(
          (m) => String(m.role || '').trim() || String(m.name || '').trim()
        ),
        intercomInfo: draft.intercomInfo.trim(),
        houseNotes: draft.houseNotes.trim(),
        stagePositions: draft.stagePositions,
        beamSizes: draft.beamSizes
      };
      if (draft.intensityFormat !== proj.intensityFormat) {
        next = convertProjectIntensities(next, draft.intensityFormat);
      }
      return next;
    });
  };

  const handleDiscard = () => {
    setDraft(extractDraftFromProject(project));
    setTitleError('');
    setLogoError('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="structured"
        title={t('settings.showTitle')}
        subtitle={t('settings.showSubtitle')}
      />

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-5xl mx-auto">
          {/* 1. Show Identity & Cue Defaults */}
          <SettingsSection
            title={draft.title.trim() || project.title || t('settings.showTitle')}
            description={t('settings.showSubtitle')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.titleLabel')}
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
                {titleError && <p className="text-rose-400 text-[11px]">{titleError}</p>}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.venueLabel')}
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.venue}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, venue: e.target.value }))
                  }
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.folderLabel')}
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.folder}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, folder: e.target.value }))
                  }
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.logoTextLabel')}
                </label>
                <div className="flex items-center gap-2">
                  <ProjectAvatar
                    logoImage={draft.logoImage}
                    logoText={draft.logoText || 'SC'}
                    logoColor={draft.logoColor || '#0A84FF'}
                    sizeClass="w-8 h-8"
                    roundedClass="rounded-md"
                  />
                  <input
                    type="text"
                    maxLength={4}
                    disabled={isReadOnly}
                    value={draft.logoText}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        logoText: e.target.value.toUpperCase().slice(0, 4)
                      }))
                    }
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 font-mono uppercase text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.productionLogoLabel')}
                </label>
                <div className="flex items-center gap-2 flex-wrap">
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
                  {draft.logoImage && !isReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, logoImage: '' }))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-xs text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('projects.removeLogo')}</span>
                    </button>
                  )}
                </div>
                {logoError && <p className="text-rose-400 text-[11px]">{logoError}</p>}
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
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, logoColor: hex }))
                      }
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        draft.logoColor === hex
                          ? 'border-white scale-110'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    disabled={isReadOnly}
                    value={draft.logoColor || '#0A84FF'}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, logoColor: e.target.value }))
                    }
                    className="w-6 h-6 bg-transparent border-0 cursor-pointer p-0"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('settings.cueFormatDefaultsTitle')}
                </span>
                <ResetDefaultsButton
                  isReadOnly={isReadOnly}
                  isAtDefaults={
                    draft.defaultTimeMode === activePresets.showFormats.defaultTimeMode &&
                    draft.intensityFormat === activePresets.showFormats.intensityFormat &&
                    draft.targetDisplayMode === activePresets.castTargetDisplayMode
                  }
                  onReset={() => {
                    const p = resolveDefaultPresets(userDefaults);
                    setDraft((prev) => ({
                      ...prev,
                      ...p.showFormats,
                      targetDisplayMode: p.castTargetDisplayMode
                    }));
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-4 space-y-1.5">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('settings.defaultTimeModeLabel')}
                  </label>
                  <SegmentedControl
                    fullWidth
                    size="sm"
                    disabled={isReadOnly}
                    value={draft.defaultTimeMode}
                    onChange={(val) =>
                      setDraft((prev) => ({ ...prev, defaultTimeMode: val }))
                    }
                    options={[
                      { value: 'tc', label: 'TC', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                      { value: 'rel', label: 'REL' }
                    ]}
                  />
                </div>

                <div className="sm:col-span-8 space-y-1.5">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('settings.intensityFormatLabel')}
                  </label>
                  <SegmentedControl
                    fullWidth
                    size="sm"
                    disabled={isReadOnly}
                    value={draft.intensityFormat}
                    onChange={(val) =>
                      setDraft((prev) => ({ ...prev, intensityFormat: val }))
                    }
                    options={[
                      { value: 'off_full', label: t('settings.intensityOffFull') },
                      { value: 'percent', label: t('settings.intensityPercent') }
                    ]}
                  />
                </div>

                <div className="sm:col-span-12 space-y-1.5">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('cast.targetDisplayMode')}
                  </label>
                  <div className="max-w-md">
                    <SegmentedControl
                      fullWidth
                      size="sm"
                      disabled={isReadOnly}
                      value={draft.targetDisplayMode}
                      onChange={(val) =>
                        setDraft((prev) => ({ ...prev, targetDisplayMode: val }))
                      }
                      options={[
                        { value: 'character', label: t('cast.modeCharacter') },
                        { value: 'actor', label: t('cast.modeActor') },
                        { value: 'both', label: t('cast.modeBoth') }
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SettingsSection>

          {/* 2. Creative & Production Team */}
          <SettingsSection
            title={t('settings.creativeTeamTitle')}
            description={t('settings.creativePrivacyNote')}
            badge={
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-200">
                <Lock className="w-2.5 h-2.5" />
                <span>{t('followspots.privateBadge')}</span>
              </span>
            }
          >
            <div className="space-y-1.5">
              {draft.creativeTeam.map((member) => (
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
                    <InlineConfirmDelete
                      disabled={isReadOnly}
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() => removeCreativeMember(member.id)}
                    />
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
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-zinc-300 hover:text-white transition-colors"
                    >
                      <Plus className="w-3 h-3 text-[#0A84FF]" />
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
          </SettingsSection>

          {/* 3. Venue, Intercom & House Notes */}
          <SettingsSection
            title={t('settings.venueIntercomTitle')}
            description={t('settings.venueIntercomDesc')}
          >
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.intercomInfoLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={draft.intercomInfo}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, intercomInfo: e.target.value }))
                }
                placeholder={t('settings.intercomInfoPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.houseNotesLabel')}
              </label>
              <textarea
                rows={2}
                disabled={isReadOnly}
                value={draft.houseNotes}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, houseNotes: e.target.value }))
                }
                placeholder={t('settings.houseNotesPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none disabled:opacity-50"
              />
            </div>
          </SettingsSection>

          {/* 4. Cue Dictionaries: Stage Positions (Compact 2-Column Grid) */}
          <SettingsSection
            title={t('settings.positionsTitle')}
            description={t('settings.dictionariesSubtitle')}
            headerRight={
              <ResetDefaultsButton
                isReadOnly={isReadOnly}
                isAtDefaults={areCodeLabelListsEqual(
                  draft.stagePositions,
                  activePresets.stagePositions
                )}
                onReset={() =>
                  setDraft((prev) => ({
                    ...prev,
                    stagePositions: resolveDefaultPresets(userDefaults).stagePositions
                  }))
                }
              />
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
              {draft.stagePositions.map((pos, idx) => {
                const resolved = resolveStagePosition(pos, draft.stagePositions);
                const posDrop = posDragOver?.idx === idx ? posDragOver.pos : null;
                return (
                  <div
                    key={`${resolved.code}-${idx}`}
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
                      const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                      setPosDragOver({ idx, pos });
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget)) {
                        setPosDragOver((prev) => (prev?.idx === idx ? null : prev));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const pos = posDragOver?.idx === idx ? posDragOver.pos : 'before';
                      handleReorderPosition(dragPosIdx, idx, pos);
                      setDragPosIdx(null);
                      setPosDragOver(null);
                    }}
                    onDragEnd={() => {
                      setDragPosIdx(null);
                      setPosDragOver(null);
                    }}
                    className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:border-zinc-700 transition-colors ${
                      dragPosIdx === idx ? 'opacity-50' : ''
                    }`}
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
                    <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-100 shrink-0">
                      {resolved.code}
                    </span>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={typeof pos === 'object' ? pos.label : resolved.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          stagePositions: prev.stagePositions.map((item, i) =>
                            i === idx ? { code: resolved.code, label: val } : item
                          )
                        }));
                      }}
                      placeholder={resolved.label}
                      className="flex-1 min-w-0 bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none"
                    />
                    <InlineConfirmDelete
                      disabled={isReadOnly}
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() =>
                        setDraft((prev) => ({
                          ...prev,
                          stagePositions: prev.stagePositions.filter((_, i) => i !== idx)
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>

            {!isReadOnly && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  maxLength={8}
                  value={newPosCode}
                  onChange={(e) => setNewPosCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPosition();
                    }
                  }}
                  placeholder={t('settings.posCodePlaceholder')}
                  className="w-24 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <input
                  type="text"
                  value={newPosLabel}
                  onChange={(e) => setNewPosLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPosition();
                    }
                  }}
                  placeholder={t('settings.posLabelPlaceholder')}
                  className="flex-1 min-w-0 max-w-xs bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={handleAddPosition}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('settings.addPosBtn')}</span>
                </button>
              </div>
            )}
          </SettingsSection>

          {/* 5. Cue Dictionaries: Beam Size Library (Compact 2-Column Grid) */}
          <SettingsSection
            title={t('settings.beamLibraryTitle')}
            description={t('settings.beamLibraryDesc')}
            headerRight={
              <ResetDefaultsButton
                isReadOnly={isReadOnly}
                isAtDefaults={areCodeLabelListsEqual(
                  draft.beamSizes.map((b) => resolveBeamSize(b, draft.beamSizes)),
                  activePresets.beamLibrary
                )}
                onReset={() =>
                  setDraft((prev) => ({
                    ...prev,
                    beamSizes: resolveDefaultPresets(userDefaults).beamLibrary
                  }))
                }
              />
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
              {draft.beamSizes.map((sz, idx) => {
                const item = resolveBeamSize(sz, draft.beamSizes);
                const beamDrop = beamDragOver?.idx === idx ? beamDragOver.pos : null;
                return (
                  <div
                    key={`${item.code}-${idx}`}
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
                      const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                      setBeamDragOver({ idx, pos });
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget)) {
                        setBeamDragOver((prev) => (prev?.idx === idx ? null : prev));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const pos = beamDragOver?.idx === idx ? beamDragOver.pos : 'before';
                      handleReorderBeamSize(dragBeamIdx, idx, pos);
                      setDragBeamIdx(null);
                      setBeamDragOver(null);
                    }}
                    onDragEnd={() => {
                      setDragBeamIdx(null);
                      setBeamDragOver(null);
                    }}
                    className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:border-zinc-700 transition-colors ${
                      dragBeamIdx === idx ? 'opacity-50' : ''
                    }`}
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
                    <span className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-100 shrink-0">
                      {item.code}
                    </span>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={typeof sz === 'object' ? sz.label : item.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          beamSizes: prev.beamSizes.map((b, i) =>
                            i === idx ? { code: item.code, label: val } : b
                          )
                        }));
                      }}
                      placeholder={item.label}
                      className="flex-1 min-w-0 bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none"
                    />
                    <InlineConfirmDelete
                      disabled={isReadOnly || draft.beamSizes.length <= 1}
                      confirmLabel={t('cueSheet.confirm')}
                      onConfirm={() =>
                        setDraft((prev) => ({
                          ...prev,
                          beamSizes: prev.beamSizes.filter((_, i) => i !== idx)
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>

            {!isReadOnly && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  maxLength={6}
                  value={newBeamCode}
                  onChange={(e) => setNewBeamCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddBeamSize();
                    }
                  }}
                  placeholder={t('followspots.beamCodePlaceholder')}
                  className="w-24 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <input
                  type="text"
                  value={newBeamLabel}
                  onChange={(e) => setNewBeamLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddBeamSize();
                    }
                  }}
                  placeholder={t('followspots.addBeamPlaceholder')}
                  className="flex-1 min-w-0 max-w-xs bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={handleAddBeamSize}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('followspots.addSizeBtn')}</span>
                </button>
              </div>
            )}
          </SettingsSection>
        </div>
      </div>

      <SettingsApplyBar
        isDirty={isDirty}
        isReadOnly={isReadOnly}
        error={titleError}
        onApply={handleApply}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
