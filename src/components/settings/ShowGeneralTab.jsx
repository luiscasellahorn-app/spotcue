import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Upload, Trash2, Check } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS } from '../../data/defaults.js';
import { convertProjectIntensities } from '../../utils/intensity.js';
import { resizeProjectLogoFile } from '../../utils/storage.js';
import { formatTargetDisplay } from '../../utils/tracking.js';
import { resolveDefaultPresets } from '../../utils/defaultPresets.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import SpotTagColorPicker from '../followspots/SpotTagColorPicker.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import CardStatusBadges from '../ui/CardStatusBadges.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';

function extractIdentityDraft(project) {
  return {
    title: project?.title || '',
    venue: project?.venue || '',
    logoText: project?.logoText || 'SC',
    logoColor: project?.logoColor || '#0A84FF',
    logoImage: project?.logoImage || ''
  };
}

function extractFormatsDraft(project) {
  return {
    defaultTimeMode: project?.defaultTimeMode || 'tc',
    intensityFormat: project?.intensityFormat || 'off_full',
    targetDisplayMode: project?.targetDisplayMode || 'character'
  };
}

export default function ShowGeneralTab({
  project,
  allProjects = [],
  isReadOnly = false,
  userDefaults = null,
  onUpdateProject
}) {
  const { t } = useLang();
  const activePresets = useMemo(() => resolveDefaultPresets(userDefaults), [userDefaults]);

  const fileRef = useRef(null);
  const titleInputRef = useRef(null);

  const [identityDraft, setIdentityDraft] = useState(() => extractIdentityDraft(project));
  const [titleError, setTitleError] = useState('');
  const [logoError, setLogoError] = useState('');

  const [formatsDraft, setFormatsDraft] = useState(() => extractFormatsDraft(project));

  useEffect(() => {
    if (!project) return;
    setIdentityDraft(extractIdentityDraft(project));
    setTitleError('');
    setLogoError('');
    setFormatsDraft(extractFormatsDraft(project));
  }, [project?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const identityBase = useMemo(() => extractIdentityDraft(project), [project]);
  const identityDirty = useMemo(
    () => Boolean(project) && JSON.stringify(identityDraft) !== JSON.stringify(identityBase),
    [project, identityDraft, identityBase]
  );

  const formatsBase = useMemo(() => extractFormatsDraft(project), [project]);
  const formatsDirty = useMemo(
    () => Boolean(project) && JSON.stringify(formatsDraft) !== JSON.stringify(formatsBase),
    [project, formatsDraft, formatsBase]
  );

  // Pick a real character/performer sample from the active cast for the Target Display live preview
  const targetPreviewSample = useMemo(() => {
    const activeCast = project?.activeCast || 'Cast A';
    const chars = Array.isArray(project?.characters) ? project.characters : [];
    const assigned = chars.find(
      (c) => String(c?.name || '').trim() && String(c?.casts?.[activeCast] || '').trim()
    );
    const fallbackChars = assigned
      ? chars
      : [
          {
            id: 'sample',
            name: 'Host',
            casts: { [activeCast]: 'Arthur Pendelton' }
          }
        ];
    const sampleName = assigned ? assigned.name : 'Host';
    const formatted = formatTargetDisplay(
      sampleName,
      fallbackChars,
      activeCast,
      formatsDraft.targetDisplayMode,
      t('cueSheet.unassigned')
    );
    return {
      activeCast,
      display: formatted.display,
      isFallback: !assigned
    };
  }, [project?.activeCast, project?.characters, formatsDraft.targetDisplayMode, t]);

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
    setIdentityDraft((prev) => ({ ...prev, title: val }));
    if (titleError) {
      setTitleError(validateTitle(val));
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || isReadOnly) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 128);
      setLogoError('');
      setIdentityDraft((prev) => ({ ...prev, logoImage: dataUrl }));
    } catch {
      setLogoError('Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyIdentity = () => {
    if (isReadOnly) return;
    const err = validateTitle(identityDraft.title);
    if (err) {
      setTitleError(err);
      titleInputRef.current?.focus();
      return;
    }
    setTitleError('');
    const cleanTitle = identityDraft.title.trim();
    const nextLogoText = (identityDraft.logoText.trim() || cleanTitle.slice(0, 2))
      .slice(0, 4)
      .toUpperCase();

    onUpdateProject((proj) => ({
      ...proj,
      title: cleanTitle,
      venue: identityDraft.venue.trim(),
      logoText: nextLogoText,
      logoColor: identityDraft.logoColor,
      logoImage: identityDraft.logoImage
    }));
  };

  const handleDiscardIdentity = () => {
    setIdentityDraft(extractIdentityDraft(project));
    setTitleError('');
    setLogoError('');
  };

  const handleApplyFormats = () => {
    if (isReadOnly) return;
    onUpdateProject((proj) => {
      let next = {
        ...proj,
        defaultTimeMode: formatsDraft.defaultTimeMode,
        targetDisplayMode: formatsDraft.targetDisplayMode
      };
      if (formatsDraft.intensityFormat !== proj.intensityFormat) {
        next = convertProjectIntensities(next, formatsDraft.intensityFormat);
      }
      return next;
    });
  };

  const handleDiscardFormats = () => {
    setFormatsDraft(extractFormatsDraft(project));
  };

  const formatsAtDefaults =
    formatsDraft.defaultTimeMode === activePresets.showFormats.defaultTimeMode &&
    formatsDraft.intensityFormat === activePresets.showFormats.intensityFormat &&
    formatsDraft.targetDisplayMode === activePresets.castTargetDisplayMode;

  const intensityCards = [
    {
      value: 'off_full',
      title: t('settings.intensityPreviewOffFullTitle'),
      subtitle: t('settings.intensityOffFull'),
      steps: [
        { label: 'FULL', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold' },
        { label: '75%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-200' },
        { label: '50%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-300' },
        { label: '25%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-400' },
        { label: 'OFF', cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold' }
      ]
    },
    {
      value: 'percent',
      title: t('settings.intensityPreviewPercentTitle'),
      subtitle: t('settings.intensityPercent'),
      steps: [
        { label: '100%', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold' },
        { label: '75%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-200' },
        { label: '50%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-300' },
        { label: '25%', cls: 'bg-zinc-900 border-zinc-800 text-zinc-400' },
        { label: '0%', cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold' }
      ]
    }
  ];

  return (
    <div className="space-y-5">
      {/* Card 1: SHOW IDENTITY */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.showIdentityTitle')}
              </h2>
              <CardStatusBadges isDirty={identityDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.showIdentityDesc')}</p>
          </div>
        </div>

        {/* Row 1: Show Title & Venue */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('settings.titleLabel')}
            </label>
            <input
              ref={titleInputRef}
              type="text"
              disabled={isReadOnly}
              value={identityDraft.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className={`w-full bg-zinc-950 border rounded-md px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none disabled:opacity-50 ${
                titleError
                  ? 'border-rose-500 ring-1 ring-rose-500/40 focus:border-rose-400'
                  : 'border-zinc-800 focus:border-[#0A84FF]'
              }`}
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
              value={identityDraft.venue}
              onChange={(e) =>
                setIdentityDraft((prev) => ({ ...prev, venue: e.target.value }))
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
            />
          </div>
        </div>

        {/* Row 2: Visual Identity — Logo + Badge + Color in one compact horizontal row */}
        <div className="border-t border-zinc-800/80 pt-3.5 space-y-2">
          <span className="block text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
            {t('settings.visualIdentityLabel')}
          </span>

          <div className="flex flex-wrap items-end gap-5">
            {/* Logo */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.productionLogoLabel')}
              </label>
              <div className="flex items-center gap-2.5">
                <ProjectAvatar
                  logoImage={identityDraft.logoImage}
                  logoText={identityDraft.logoText || 'SC'}
                  logoColor={identityDraft.logoColor || '#0A84FF'}
                  sizeClass="w-9 h-9"
                  roundedClass="rounded-lg"
                />
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 h-[31px] rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 disabled:opacity-40 transition-colors"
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
                {identityDraft.logoImage && !isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setIdentityDraft((prev) => ({ ...prev, logoImage: '' }))
                    }
                    className="inline-flex items-center gap-1 px-2 h-[31px] rounded-md bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-xs text-rose-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('projects.removeLogo')}</span>
                  </button>
                )}
              </div>
              {logoError && <p className="text-rose-400 text-[11px]">{logoError}</p>}
            </div>

            {/* Badge (1-4 chars) */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.badgeShortLabel')}
              </label>
              <input
                type="text"
                maxLength={4}
                disabled={isReadOnly}
                value={identityDraft.logoText}
                onChange={(e) =>
                  setIdentityDraft((prev) => ({
                    ...prev,
                    logoText: e.target.value.toUpperCase().slice(0, 4)
                  }))
                }
                className="w-24 h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2 font-mono text-xs uppercase text-center tracking-wider text-zinc-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
              />
            </div>

            {/* Badge Color (SpotTagColorPicker) */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('settings.logoColorLabel')}
              </label>
              <SpotTagColorPicker
                value={identityDraft.logoColor || '#0A84FF'}
                palette={PROJECT_LOGO_COLORS}
                disabled={isReadOnly}
                onChange={(hex) =>
                  setIdentityDraft((prev) => ({ ...prev, logoColor: hex }))
                }
              />
            </div>
          </div>
        </div>

        <BlockApplyFooter
          isDirty={identityDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyIdentity}
          onDiscard={handleDiscardIdentity}
        />
      </section>

      {/* Card 2: CUE SHEET FORMATS */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                {t('settings.cueSheetFormatsTitle')}
              </h2>
              <CardStatusBadges isDirty={formatsDirty} isReadOnly={isReadOnly} t={t} />
            </div>
            <p className="text-[11px] text-zinc-400">{t('settings.cueSheetFormatsDesc')}</p>
          </div>

          <ResetDefaultsButton
            isReadOnly={isReadOnly}
            isAtDefaults={formatsAtDefaults}
            onReset={() => {
              const p = resolveDefaultPresets(userDefaults);
              setFormatsDraft({
                defaultTimeMode: p.showFormats.defaultTimeMode,
                intensityFormat: p.showFormats.intensityFormat,
                targetDisplayMode: p.castTargetDisplayMode
              });
            }}
          />
        </div>

        {/* Default Time Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <label className="block text-xs font-semibold text-zinc-200">
              {t('settings.defaultTimeModeLabel')}
            </label>
            <p className="text-[11px] text-zinc-400">
              {formatsDraft.defaultTimeMode === 'tc'
                ? t('settings.timeModeTcDesc')
                : t('settings.timeModeRelDesc')}
            </p>
          </div>
          <div className="w-44 shrink-0">
            <SegmentedControl
              fullWidth
              size="sm"
              disabled={isReadOnly}
              value={formatsDraft.defaultTimeMode}
              onChange={(val) =>
                setFormatsDraft((prev) => ({ ...prev, defaultTimeMode: val }))
              }
              options={[
                { value: 'tc', label: 'TC', activeClass: 'bg-emerald-600 text-white shadow-sm' },
                { value: 'rel', label: 'REL' }
              ]}
            />
          </div>
        </div>

        {/* Intensity Display Format — iPhone-style visual preview cards */}
        <div className="border-t border-zinc-800/80 pt-4 space-y-2.5">
          <label className="block text-xs font-semibold text-zinc-200">
            {t('settings.intensityFormatLabel')}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {intensityCards.map((card) => {
              const active = formatsDraft.intensityFormat === card.value;
              return (
                <button
                  key={card.value}
                  type="button"
                  disabled={isReadOnly}
                  onClick={() =>
                    setFormatsDraft((prev) => ({ ...prev, intensityFormat: card.value }))
                  }
                  className={`text-left rounded-xl border p-3.5 transition-all space-y-3 disabled:opacity-50 ${
                    active
                      ? 'border-[#0A84FF] bg-[#0A84FF]/[0.08] ring-1 ring-[#0A84FF]/40'
                      : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">{card.title}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{card.subtitle}</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        active
                          ? 'border-[#0A84FF] bg-[#0A84FF] text-white'
                          : 'border-zinc-600 bg-zinc-900'
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                  </div>

                  {/* Mini visual scale preview */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {card.steps.map((step) => (
                      <span
                        key={step.label}
                        className={`px-2 py-0.5 rounded-md border font-mono text-[11px] tabular-nums ${step.cls}`}
                      >
                        {step.label}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Display Mode + live Cue Sheet Preview */}
        <div className="border-t border-zinc-800/80 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="block text-xs font-semibold text-zinc-200">
              {t('cast.targetDisplayMode')}
            </label>
            <div className="w-full sm:w-80">
              <SegmentedControl
                fullWidth
                size="sm"
                disabled={isReadOnly}
                value={formatsDraft.targetDisplayMode}
                onChange={(val) =>
                  setFormatsDraft((prev) => ({ ...prev, targetDisplayMode: val }))
                }
                options={[
                  { value: 'character', label: t('cast.modeCharacter') },
                  { value: 'actor', label: t('cast.modeActor') },
                  { value: 'both', label: t('cast.modeBoth') }
                ]}
              />
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
                {t('settings.targetPreviewLabel')}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-100 truncate">
                {targetPreviewSample.display}
              </span>
            </div>
            <span className="text-[10.5px] text-zinc-500 font-mono">
              {targetPreviewSample.activeCast}
              {targetPreviewSample.isFallback ? ` · ${t('settings.targetPreviewSampleNote')}` : ''}
            </span>
          </div>
        </div>

        <BlockApplyFooter
          isDirty={formatsDirty}
          isReadOnly={isReadOnly}
          onApply={handleApplyFormats}
          onDiscard={handleDiscardFormats}
        />
      </section>
    </div>
  );
}
