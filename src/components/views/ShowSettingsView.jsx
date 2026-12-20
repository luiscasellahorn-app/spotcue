import React, { useState, useEffect, useRef } from 'react';
import { Upload, Plus, Lock, GripVertical, Trash2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS, DEFAULT_STAGE_POSITIONS } from '../../data/defaults.js';
import { convertProjectIntensities } from '../../utils/intensity.js';
import { resizeProjectLogoFile, generateId } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SettingsSection from '../ui/SettingsSection.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';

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

  const [titleDraft, setTitleDraft] = useState(project?.title || '');
  const [titleError, setTitleError] = useState('');
  const [customRoleDraft, setCustomRoleDraft] = useState('');
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosLabel, setNewPosLabel] = useState('');
  const [dragPosIdx, setDragPosIdx] = useState(null);
  const [logoError, setLogoError] = useState('');

  useEffect(() => {
    if (!project) return;
    setTitleDraft(project.title || '');
    setTitleError('');
  }, [project?.id, project?.title]);

  if (!project) return null;

  const creativeTeam = Array.isArray(project.creativeTeam) ? project.creativeTeam : [];
  const stagePositions = project.stagePositions || DEFAULT_STAGE_POSITIONS;

  const handleTitleChange = (val) => {
    setTitleDraft(val);
    if (isReadOnly) return;
    const clean = val.trim();
    if (!clean) {
      setTitleError(t('settings.titleError'));
      return;
    }
    const dup = allProjects.some(
      (p) => p.id !== project.id && p.title.trim().toLowerCase() === clean.toLowerCase()
    );
    if (dup) {
      setTitleError(t('settings.titleError'));
      return;
    }
    setTitleError('');
    if (clean !== project.title) {
      onUpdateProject((proj) => ({ ...proj, title: clean }));
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isReadOnly) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setLogoError('');
      onUpdateProject((proj) => ({ ...proj, logoImage: dataUrl }));
    } catch {
      setLogoError('Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const addCreativeMember = (roleLabel) => {
    const cleanRole = String(roleLabel || '').trim();
    if (!cleanRole || isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      creativeTeam: [
        ...(Array.isArray(proj.creativeTeam) ? proj.creativeTeam : []),
        { id: generateId(), role: cleanRole, name: '', phone: '', email: '' }
      ]
    }));
  };

  const updateCreativeMember = (id, patch) => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      creativeTeam: (Array.isArray(proj.creativeTeam) ? proj.creativeTeam : []).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      )
    }));
  };

  const removeCreativeMember = (id) => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      creativeTeam: (Array.isArray(proj.creativeTeam) ? proj.creativeTeam : []).filter(
        (m) => m.id !== id
      )
    }));
  };

  const handleAddPosition = () => {
    if (isReadOnly) return;
    const code = newPosCode.trim().toUpperCase().slice(0, 8);
    const label = newPosLabel.trim() || code;
    if (!code) return;
    if (stagePositions.some((p) => (p.code || '').toUpperCase() === code)) {
      setNewPosCode('');
      setNewPosLabel('');
      return;
    }
    onUpdateProject((proj) => ({
      ...proj,
      stagePositions: [...(proj.stagePositions || DEFAULT_STAGE_POSITIONS), { code, label }]
    }));
    setNewPosCode('');
    setNewPosLabel('');
  };

  const handleReorderPosition = (fromIdx, toIdx) => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    onUpdateProject((proj) => {
      const list = [...(proj.stagePositions || DEFAULT_STAGE_POSITIONS)];
      if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) {
        return proj;
      }
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...proj, stagePositions: list };
    });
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
            title={project.title || t('settings.showTitle')}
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
                  value={titleDraft}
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
                  value={project.venue || ''}
                  onChange={(e) =>
                    onUpdateProject((proj) => ({ ...proj, venue: e.target.value }))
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
                  value={project.folder || ''}
                  onChange={(e) =>
                    onUpdateProject((proj) => ({ ...proj, folder: e.target.value }))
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
                    logoImage={project.logoImage || ''}
                    logoText={project.logoText || 'SC'}
                    logoColor={project.logoColor || '#0A84FF'}
                    sizeClass="w-8 h-8"
                    roundedClass="rounded-md"
                  />
                  <input
                    type="text"
                    maxLength={4}
                    disabled={isReadOnly}
                    value={project.logoText || ''}
                    onChange={(e) =>
                      onUpdateProject((proj) => ({
                        ...proj,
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
                  {project.logoImage && !isReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((proj) => ({ ...proj, logoImage: '' }))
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
                        onUpdateProject((proj) => ({ ...proj, logoColor: hex }))
                      }
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        project.logoColor === hex
                          ? 'border-white scale-110'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    disabled={isReadOnly}
                    value={project.logoColor || '#0A84FF'}
                    onChange={(e) =>
                      onUpdateProject((proj) => ({ ...proj, logoColor: e.target.value }))
                    }
                    className="w-6 h-6 bg-transparent border-0 cursor-pointer p-0"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.defaultTimeModeLabel')}
                </label>
                <SegmentedControl
                  fullWidth
                  disabled={isReadOnly}
                  value={project.defaultTimeMode || 'tc'}
                  onChange={(val) =>
                    onUpdateProject((proj) => ({ ...proj, defaultTimeMode: val }))
                  }
                  options={[
                    { value: 'tc', label: 'TC', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                    { value: 'rel', label: 'REL' }
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('settings.intensityFormatLabel')}
                </label>
                <SegmentedControl
                  fullWidth
                  disabled={isReadOnly}
                  value={project.intensityFormat || 'off_full'}
                  onChange={(val) =>
                    onUpdateProject((proj) => convertProjectIntensities(proj, val))
                  }
                  options={[
                    { value: 'off_full', label: t('settings.intensityOffFull') },
                    { value: 'percent', label: t('settings.intensityPercent') }
                  ]}
                />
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
                    <span>{t('settings.addRoleBtn').replace(/^\+\s*/, '')}</span>
                  </button>
                </div>
              </div>
            )}
          </SettingsSection>

          {/* 3. Venue, Intercom & House Notes */}
          <SettingsSection title={t('settings.venueIntercomTitle')}>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.intercomInfoLabel')}
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={project.intercomInfo || ''}
                onChange={(e) =>
                  onUpdateProject((proj) => ({ ...proj, intercomInfo: e.target.value }))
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
                value={project.houseNotes || ''}
                onChange={(e) =>
                  onUpdateProject((proj) => ({ ...proj, houseNotes: e.target.value }))
                }
                placeholder={t('settings.houseNotesPlaceholder')}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-none disabled:opacity-50"
              />
            </div>
          </SettingsSection>

          {/* 4. Stage Positions Taxonomy */}
          <SettingsSection title={t('settings.positionsTitle')}>
            <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-64 overflow-y-auto">
              {stagePositions.map((pos, idx) => {
                const resolved = resolveStagePosition(pos, stagePositions);
                return (
                  <div
                    key={`${resolved.code}-${idx}`}
                    draggable={!isReadOnly}
                    onDragStart={() => setDragPosIdx(idx)}
                    onDragOver={(e) => {
                      if (!isReadOnly) e.preventDefault();
                    }}
                    onDrop={() => {
                      handleReorderPosition(dragPosIdx, idx);
                      setDragPosIdx(null);
                    }}
                    onDragEnd={() => setDragPosIdx(null)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 hover:bg-zinc-900/60 transition-colors ${
                      dragPosIdx === idx ? 'opacity-50' : ''
                    }`}
                  >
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
                        onUpdateProject((proj) => ({
                          ...proj,
                          stagePositions: (proj.stagePositions || DEFAULT_STAGE_POSITIONS).map(
                            (item, i) => (i === idx ? { code: resolved.code, label: val } : item)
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
                        onUpdateProject((proj) => ({
                          ...proj,
                          stagePositions: (proj.stagePositions || DEFAULT_STAGE_POSITIONS).filter(
                            (_, i) => i !== idx
                          )
                        }))
                      }
                    />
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
                  className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={handleAddPosition}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('followspots.add')}</span>
                </button>
              </div>
            )}
          </SettingsSection>
        </div>
      </div>
    </div>
  );
}
