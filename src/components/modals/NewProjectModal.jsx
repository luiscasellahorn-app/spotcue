import React, { useState, useEffect, useRef } from 'react';
import { X, FolderKanban, Upload, Trash2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PROJECT_LOGO_COLORS } from '../../data/defaults.js';
import { resizeProjectLogoFile } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';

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
  onSwitchToImport
}) {
  const { t } = useLang();
  const iconFileRef = useRef(null);
  const prodLogoFileRef = useRef(null);

  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('');
  const [folder, setFolder] = useState(defaultFolder);
  const [logoText, setLogoText] = useState('SC');
  const [logoTouched, setLogoTouched] = useState(false);
  const [logoColor, setLogoColor] = useState(PROJECT_LOGO_COLORS[0]);
  const [logoImage, setLogoImage] = useState('');
  const [productionLogo, setProductionLogo] = useState('');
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
      setProductionLogo('');
      setSpotCount(Math.max(1, Math.min(12, Number(defaultSpotCount) || 4)));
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

  const handleIconUpload = async (e) => {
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

  const handleProdLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 512);
      setProductionLogo(dataUrl);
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
      productionLogo,
      spotCount: Math.max(1, Math.min(12, Number(spotCount) || 4))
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
        className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-zinc-100">{t('projects.newModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('cueSheet.cancel')}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('projects.venue')}
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder={t('projects.venuePlaceholder')}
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

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('projects.spotCount')}
            </label>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center h-[31px] bg-zinc-950 border border-zinc-700 rounded-md overflow-hidden">
                <button
                  type="button"
                  disabled={spotCount <= 1}
                  aria-label="Decrease followspots"
                  onClick={() => setSpotCount((c) => Math.max(1, c - 1))}
                  className="w-8 h-full flex items-center justify-center text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                >
                  −
                </button>
                <span
                  data-testid="np-spot-count-value"
                  className="min-w-[36px] text-center font-mono text-xs font-bold tabular-nums text-zinc-100 border-x border-zinc-700 leading-[29px]"
                >
                  {spotCount}
                </span>
                <button
                  type="button"
                  disabled={spotCount >= 12}
                  aria-label="Increase followspots"
                  onClick={() => setSpotCount((c) => Math.min(12, c + 1))}
                  className="w-8 h-full flex items-center justify-center text-zinc-300 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                >
                  +
                </button>
              </div>
              <span className="font-mono text-[10.5px] text-zinc-500">1–12</span>
            </div>
          </div>

          {/* Differentiated Graphic Identity: Icon (1:1) vs Production Logo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
            {/* App Icon (1:1) */}
            <div className="rounded-lg bg-zinc-950/70 border border-zinc-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-zinc-200">
                  {t('projects.appIconTitle')}
                </span>
                <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-800 font-mono text-[9.5px] text-zinc-400">
                  {t('projects.appIconBadge')}
                </span>
              </div>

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
                  className="w-16 h-[29px] bg-zinc-950 border border-zinc-700 rounded-md px-2 font-mono uppercase text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={() => iconFileRef.current?.click()}
                  className="inline-flex items-center gap-1 h-[29px] px-2 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200 shrink-0"
                >
                  <Upload className="w-3 h-3" />
                  <span>{t('projects.uploadLogo')}</span>
                </button>
                <input
                  ref={iconFileRef}
                  type="file"
                  accept="image/*"
                  data-testid="np-icon-input"
                  onChange={handleIconUpload}
                  className="hidden"
                />
                {logoImage && (
                  <button
                    type="button"
                    onClick={() => setLogoImage('')}
                    aria-label={t('projects.removeLogo')}
                    className="p-1.5 rounded-md bg-zinc-900 hover:bg-rose-950/60 border border-zinc-800 text-rose-300 shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {PROJECT_LOGO_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setLogoColor(c)}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ${
                      logoColor === c
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Production Logo (wide, 512px) */}
            <div className="rounded-lg bg-zinc-950/70 border border-zinc-800 p-3 space-y-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-zinc-200">
                  {t('projects.prodLogoTitle')}
                </span>
                <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-800 font-mono text-[9.5px] text-zinc-400">
                  {t('projects.prodLogoBadge')}
                </span>
              </div>

              {productionLogo ? (
                <div className="flex items-center justify-between gap-2 rounded-md bg-zinc-900 border border-zinc-700 p-1.5">
                  <img
                    src={productionLogo}
                    alt=""
                    className="h-9 max-w-[140px] object-contain"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => prodLogoFileRef.current?.click()}
                      className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10.5px] font-medium text-zinc-200"
                    >
                      {t('projects.uploadLogo')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductionLogo('')}
                      aria-label={t('projects.removeLogo')}
                      className="p-1 rounded bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => prodLogoFileRef.current?.click()}
                  className="h-12 w-full rounded-md border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950 flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-400 hover:text-sky-300 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('projects.uploadWideLogo')}</span>
                </button>
              )}

              <input
                ref={prodLogoFileRef}
                type="file"
                accept="image/*"
                data-testid="np-prod-logo-input"
                onChange={handleProdLogoUpload}
                className="hidden"
              />

              <p className="text-[10px] text-zinc-500 leading-tight">
                {t('projects.prodLogoHint')}
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between gap-2">
          {onSwitchToImport ? (
            <button
              type="button"
              onClick={onSwitchToImport}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>{t('projects.importBtn')}</span>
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
