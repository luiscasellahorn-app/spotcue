import React, { useState, useEffect, useRef } from 'react';
import { X, FolderKanban, Upload, Trash2, Sparkles } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS } from '../../data/defaults.js';
import { resizeProjectLogoFile } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';

function suggestLogoText(title) {
  const words = String(title || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return 'SC';
}

function getUniqueUntitledName(existingProjects, baseName) {
  const cleanBase = String(baseName || 'Untitled Show').trim();
  const used = new Set(
    (existingProjects || []).map((p) => String(p.title || '').trim().toLowerCase())
  );
  if (!used.has(cleanBase.toLowerCase())) return cleanBase;
  let n = 2;
  while (used.has(`${cleanBase} ${n}`.toLowerCase())) {
    n += 1;
  }
  return `${cleanBase} ${n}`;
}

export default function NewProjectModal({
  isOpen,
  existingProjects = [],
  defaultVenue = '',
  defaultSpotCount = 4,
  defaultFolder = 'Season 2026',
  onClose,
  onCreate,
  onSwitchToAiImport
}) {
  const { t } = useLang();
  const fileRef = useRef(null);
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState(defaultVenue);
  const [folder, setFolder] = useState(defaultFolder);
  const [logoText, setLogoText] = useState('SC');
  const [logoTouched, setLogoTouched] = useState(false);
  const [logoColor, setLogoColor] = useState(PROJECT_LOGO_COLORS[0]);
  const [logoImage, setLogoImage] = useState('');
  const [spotCount, setSpotCount] = useState(defaultSpotCount);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultTitle = getUniqueUntitledName(
        existingProjects,
        t('projects.untitledShow')
      );
      setTitle(defaultTitle);
      setVenue(defaultVenue || '');
      setFolder(defaultFolder || 'Season 2026');
      setLogoText(suggestLogoText(defaultTitle));
      setLogoTouched(false);
      setLogoColor(PROJECT_LOGO_COLORS[0]);
      setLogoImage('');
      setSpotCount(Math.max(1, Math.min(6, Number(defaultSpotCount) || 4)));
      setError('');
    }
  }, [isOpen, defaultVenue, defaultSpotCount, defaultFolder]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const existingFolders = Array.from(
    new Set(['Season 2026', 'Repertory', ...existingProjects.map((p) => p.folder).filter(Boolean)])
  );

  const handleTitleChange = (val) => {
    setTitle(val);
    setError('');
    if (!logoTouched) {
      setLogoText(suggestLogoText(val));
    }
  };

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed =
      title.trim() ||
      getUniqueUntitledName(existingProjects, t('projects.untitledShow'));
    const duplicate = existingProjects.some(
      (p) => p.title.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(t('projects.titleDuplicate'));
      return;
    }
    onCreate({
      title: trimmed,
      venue: venue.trim(),
      folder: folder.trim() || 'Season 2026',
      logoText: (logoText.trim() || suggestLogoText(trimmed)).slice(0, 4).toUpperCase(),
      logoColor,
      logoImage,
      spotCount
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-zinc-100">{t('projects.newModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('projects.projectTitle')}
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onFocus={(e) => e.target.select()}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder={t('projects.untitledShow')}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
            />
            {error && <p className="text-[11px] text-rose-400">{error}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.venue')}
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Theatre / Venue"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.folder')}
              </label>
              <input
                type="text"
                list="spotcue-folder-list"
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              />
              <datalist id="spotcue-folder-list">
                {existingFolders.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.logoText')}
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
                  value={logoText}
                  onChange={(e) => {
                    setLogoTouched(true);
                    setLogoText(e.target.value.toUpperCase());
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 font-mono uppercase text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.spotCount')}
              </label>
              <SegmentedControl
                fullWidth
                size="sm"
                value={String(spotCount)}
                onChange={(val) => setSpotCount(Number(val))}
                options={[1, 2, 3, 4, 5, 6].map((n) => ({
                  value: String(n),
                  label: String(n)
                }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('projects.productionLogo')}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200"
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
              {logoImage && (
                <button
                  type="button"
                  onClick={() => setLogoImage('')}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-[11px] text-rose-300"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{t('projects.removeLogo')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('projects.logoColor')}
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PROJECT_LOGO_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLogoColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    logoColor === c ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between gap-2">
          {onSwitchToAiImport ? (
            <button
              type="button"
              onClick={onSwitchToAiImport}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              <span>{t('projects.importAiBtn')}</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300"
            >
              {t('cueSheet.cancel')}
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
            >
              {t('projects.create')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
