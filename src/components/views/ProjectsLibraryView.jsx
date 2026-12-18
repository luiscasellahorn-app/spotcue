import React, { useState, useMemo, useRef } from 'react';
import {
  Folder,
  Search,
  Plus,
  Upload,
  ArrowLeft,
  Trash2,
  Lock,
  ExternalLink
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { computeIsDirty } from '../../utils/versioning.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';

export default function ProjectsLibraryView({
  projects,
  activeProjectId,
  onOpenProject,
  onOpenNewModal,
  onDeleteProject,
  onImportSpotcue,
  onBackToActive
}) {
  const { t } = useLang();
  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [importFeedback, setImportFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const folders = useMemo(() => {
    const set = new Set(['Season 2026', 'Repertory']);
    projects.forEach((p) => {
      if (p.folder) set.add(p.folder);
    });
    return Array.from(set);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (selectedFolder !== 'ALL' && p.folder !== selectedFolder) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.venue || '').toLowerCase().includes(q) ||
        (p.folder || '').toLowerCase().includes(q)
      );
    });
  }, [projects, selectedFolder, search]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = onImportSpotcue(text);
      setImportFeedback({
        type: 'success',
        text: t('projects.importSuccess', { title: imported.title })
      });
    } catch {
      setImportFeedback({
        type: 'error',
        text: t('projects.importError')
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-zinc-100">{t('projects.title')}</h1>
            <p className="text-xs text-zinc-400 mt-0.5">{t('projects.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {activeProjectId && (
              <button
                type="button"
                onClick={onBackToActive}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('projects.backToActive')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('projects.importSpotcue')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".spotcue,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('projects.newProject')}</span>
            </button>
          </div>
        </div>

        {importFeedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between ${
              importFeedback.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
            }`}
          >
            <span>{importFeedback.text}</span>
            <button
              type="button"
              onClick={() => setImportFeedback(null)}
              className="text-zinc-400 hover:text-zinc-100 ml-3"
            >
              ✕
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedFolder('ALL')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                selectedFolder === 'ALL'
                  ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#409CFF]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t('projects.allFolders')} ({projects.length})
            </button>
            {folders.map((folder) => {
              const count = projects.filter((p) => p.folder === folder).length;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setSelectedFolder(folder)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    selectedFolder === folder
                      ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#409CFF]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Folder className="w-3 h-3" />
                  <span>{folder}</span>
                  <span className="text-[10px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('projects.searchPlaceholder')}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>
        </div>

        {/* Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((project) => {
            const isActive = project.id === activeProjectId;
            const isDirty = computeIsDirty(project);
            const curVer = (project.versions || []).find((v) => v.id === project.currentVersionId);
            const isSealed = Boolean(curVer?.isSealed);

            return (
              <div
                key={project.id}
                className={`rounded-xl border p-4 bg-zinc-900 flex flex-col justify-between gap-4 transition-colors ${
                  isActive ? 'border-[#0A84FF]/60 shadow-[0_0_0_1px_rgba(10,132,255,0.2)]' : 'border-zinc-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ProjectAvatar
                      logoImage={project.logoImage}
                      logoText={project.logoText}
                      logoColor={project.logoColor}
                      sizeClass="w-10 h-10"
                      roundedClass="rounded-lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-zinc-100 truncate">
                          {project.title}
                        </h3>
                        {isActive && (
                          <span className="px-1.5 py-0.5 rounded bg-[#0A84FF]/15 text-[#409CFF] text-[10px] font-bold">
                            {t('projects.active')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {project.venue || '—'} · {project.folder}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                      isDirty ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isDirty ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    {isDirty ? t('app.edited') : t('app.saved')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-zinc-400">
                  <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200">
                    {project.activeCast}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
                    {project.currentVersion || t('app.draft')}
                    {isSealed && <Lock className="w-2.5 h-2.5 text-emerald-400" />}
                  </span>
                  <span>
                    {project.spots?.length || 0} {t('projects.spots')}
                  </span>
                  <span>·</span>
                  <span>
                    {project.cues?.length || 0} {t('projects.cues')}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 gap-2">
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {t('projects.updated')}: {new Date(project.updatedAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-2">
                    {confirmDeleteId === project.id ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-rose-300">{t('projects.confirmDelete')}</span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(project.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white"
                        >
                          {t('cueSheet.confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300"
                        >
                          {t('cueSheet.cancel')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(project.id)}
                          className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                          title={t('projects.delete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-100 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{t('projects.open')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
