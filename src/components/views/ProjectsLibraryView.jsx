import React, { useState, useMemo, useRef } from 'react';
import {
  Folder,
  FolderPlus,
  Search,
  Plus,
  Upload,
  ArrowLeft,
  Trash2,
  Lock,
  ExternalLink,
  Star,
  LayoutGrid,
  List,
  Copy,
  FileJson,
  Sparkles,
  Pencil,
  Check,
  X,
  Tag
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { computeIsDirty } from '../../utils/versioning.js';
import { estimateSizeKB } from '../../utils/storage.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';

export default function ProjectsLibraryView({
  projects = [],
  folders = [],
  activeProjectId,
  onOpenProject,
  onOpenNewModal,
  onDeleteProject,
  onImportSpotcue,
  onOpenImportAiModal,
  onBackToActive,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onUpdateProjectMeta,
  onDuplicateProject,
  onExportProjectSpotcue
}) {
  const { t } = useLang();
  const [selectedFolder, setSelectedFolder] = useState('ALL'); // 'ALL' | 'FAV' | folderPath
  const [selectedTag, setSelectedTag] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updated'); // 'updated' | 'title' | 'venue' | 'cues' | 'size'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [importFeedback, setImportFeedback] = useState(null);
  const fileInputRef = useRef(null);

  // Folder inline CRUD state
  const [addingFolderParent, setAddingFolderParent] = useState(null); // null | '' (root) | parentPath
  const [newFolderName, setNewFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState(null); // folderPath
  const [renameFolderVal, setRenameFolderVal] = useState('');
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState(null);

  // Inline tag input per project
  const [addingTagProjectId, setAddingTagProjectId] = useState(null);
  const [newTagInput, setNewTagInput] = useState('');

  const allFolderPaths = useMemo(() => {
    const set = new Set(folders);
    projects.forEach((p) => {
      if (p.folder && String(p.folder).trim()) {
        const parts = String(p.folder).trim().split('/');
        let acc = '';
        parts.forEach((part) => {
          acc = acc ? `${acc}/${part}` : part;
          set.add(acc);
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [folders, projects]);

  const allTags = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => {
      (p.tags || []).forEach((tg) => {
        if (tg && String(tg).trim()) set.add(String(tg).trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const favoritesCount = useMemo(
    () => projects.filter((p) => Boolean(p.pinned)).length,
    [projects]
  );

  const countForFolder = (folderPath) =>
    projects.filter(
      (p) => p.folder === folderPath || (p.folder || '').startsWith(`${folderPath}/`)
    ).length;

  const projectSizes = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => map.set(p.id, estimateSizeKB(p)));
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (selectedFolder === 'FAV' && !p.pinned) return false;
      if (
        selectedFolder !== 'ALL' &&
        selectedFolder !== 'FAV' &&
        p.folder !== selectedFolder &&
        !(p.folder || '').startsWith(`${selectedFolder}/`)
      ) {
        return false;
      }
      if (selectedTag !== 'ALL' && !(p.tags || []).includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      const teamText = (p.creativeTeam || [])
        .map((m) => `${m.name || ''} ${m.role || ''}`)
        .join(' ')
        .toLowerCase();
      const tagsText = (p.tags || []).join(' ').toLowerCase();
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.venue || '').toLowerCase().includes(q) ||
        (p.folder || '').toLowerCase().includes(q) ||
        tagsText.includes(q) ||
        teamText.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned && sortBy === 'updated') {
        return a.pinned ? -1 : 1;
      }
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      if (sortBy === 'venue') return (a.venue || '').localeCompare(b.venue || '');
      if (sortBy === 'cues') return (b.cues?.length || 0) - (a.cues?.length || 0);
      if (sortBy === 'size') {
        return (projectSizes.get(b.id) || 0) - (projectSizes.get(a.id) || 0);
      }
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    });
  }, [projects, selectedFolder, selectedTag, search, sortBy, projectSizes]);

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

  const submitNewFolder = () => {
    const clean = newFolderName.trim().replace(/\//g, '-');
    if (!clean || !onCreateFolder) {
      setAddingFolderParent(null);
      setNewFolderName('');
      return;
    }
    const fullPath = addingFolderParent ? `${addingFolderParent}/${clean}` : clean;
    onCreateFolder(fullPath);
    setSelectedFolder(fullPath);
    setAddingFolderParent(null);
    setNewFolderName('');
  };

  const submitRenameFolder = (oldPath) => {
    const clean = renameFolderVal.trim().replace(/\//g, '-');
    if (!clean || !onRenameFolder) {
      setRenamingFolder(null);
      return;
    }
    const parent = oldPath.includes('/') ? oldPath.slice(0, oldPath.lastIndexOf('/')) : '';
    const newPath = parent ? `${parent}/${clean}` : clean;
    if (newPath !== oldPath) {
      onRenameFolder(oldPath, newPath);
      if (selectedFolder === oldPath) setSelectedFolder(newPath);
    }
    setRenamingFolder(null);
  };

  const handleAddTagToProject = (proj) => {
    const clean = newTagInput.trim();
    if (clean && onUpdateProjectMeta) {
      const current = Array.isArray(proj.tags) ? proj.tags : [];
      if (!current.includes(clean)) {
        onUpdateProjectMeta(proj.id, { tags: [...current, clean] });
      }
    }
    setAddingTagProjectId(null);
    setNewTagInput('');
  };

  const handleRemoveTagFromProject = (proj, tagToRemove) => {
    if (!onUpdateProjectMeta) return;
    const next = (proj.tags || []).filter((tg) => tg !== tagToRemove);
    onUpdateProjectMeta(proj.id, { tags: next });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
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
            {onOpenImportAiModal && (
              <button
                type="button"
                onClick={onOpenImportAiModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-violet-950/60 hover:bg-violet-900/70 border border-violet-500/40 text-xs font-semibold text-violet-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                <span>{t('projects.importAiBtn')}</span>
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
              accept=".spotcue,.json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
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
              className="text-zinc-400 hover:text-zinc-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2-Pane File Manager Layout */}
        <div className="flex flex-col md:flex-row gap-5 items-start">
          {/* Left Pane: Folder & Subfolder Tree */}
          <aside className="w-full md:w-60 shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 space-y-2 text-xs">
            <button
              type="button"
              onClick={() => setSelectedFolder('ALL')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                selectedFolder === 'ALL'
                  ? 'bg-[#0A84FF]/15 text-[#60A5FA] border border-[#0A84FF]/30'
                  : 'text-zinc-300 hover:bg-zinc-800/70'
              }`}
            >
              <span className="flex items-center gap-2">
                <Folder className="w-3.5 h-3.5" />
                <span>{t('projects.allFolders')}</span>
              </span>
              <span className="font-mono text-[10px] text-zinc-400">{projects.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedFolder('FAV')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                selectedFolder === 'FAV'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'text-zinc-300 hover:bg-zinc-800/70'
              }`}
            >
              <span className="flex items-center gap-2">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('projects.favoritesFilter')}</span>
              </span>
              <span className="font-mono text-[10px] text-zinc-400">{favoritesCount}</span>
            </button>

            <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {t('projects.foldersTitle')}
              </span>
              {onCreateFolder && (
                <button
                  type="button"
                  onClick={() => {
                    setAddingFolderParent('');
                    setNewFolderName('');
                  }}
                  className="text-[10px] font-semibold text-[#60A5FA] hover:text-white inline-flex items-center gap-1"
                >
                  <FolderPlus className="w-3 h-3" />
                  <span>{t('projects.newFolderBtn')}</span>
                </button>
              )}
            </div>

            {addingFolderParent === '' && (
              <div className="flex items-center gap-1 py-1">
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitNewFolder();
                    if (e.key === 'Escape') setAddingFolderParent(null);
                  }}
                  placeholder={t('projects.folderNamePlaceholder')}
                  className="w-full bg-zinc-950 border border-[#0A84FF] rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={submitNewFolder}
                  className="p-1 rounded bg-[#0A84FF] text-white"
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="space-y-0.5">
              {allFolderPaths.map((path) => {
                const depth = path.split('/').length - 1;
                const name = path.split('/').pop();
                const isSelected = selectedFolder === path;
                const isRenaming = renamingFolder === path;
                const isDeleting = confirmDeleteFolder === path;

                return (
                  <div key={path} className="space-y-1">
                    <div
                      className={`group flex items-center justify-between rounded-md px-2 py-1.5 transition-colors ${
                        isSelected
                          ? 'bg-[#0A84FF]/15 text-[#60A5FA]'
                          : 'text-zinc-300 hover:bg-zinc-800/70'
                      }`}
                      style={{ paddingLeft: `${8 + depth * 14}px` }}
                    >
                      {isRenaming ? (
                        <div className="flex items-center gap-1 w-full">
                          <input
                            type="text"
                            autoFocus
                            value={renameFolderVal}
                            onChange={(e) => setRenameFolderVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') submitRenameFolder(path);
                              if (e.key === 'Escape') setRenamingFolder(null);
                            }}
                            className="w-full bg-zinc-950 border border-[#0A84FF] rounded px-1.5 py-0.5 text-xs text-zinc-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => submitRenameFolder(path)}
                            className="p-0.5 rounded bg-[#0A84FF] text-white"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setSelectedFolder(path)}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                          >
                            <Folder className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
                            <span className="truncate font-medium">{name}</span>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="font-mono text-[10px] text-zinc-500 group-hover:hidden">
                              {countForFolder(path)}
                            </span>
                            <div className="hidden group-hover:flex items-center gap-0.5">
                              {onCreateFolder && depth < 2 && (
                                <button
                                  type="button"
                                  title={t('projects.newSubfolderBtn')}
                                  onClick={() => {
                                    setAddingFolderParent(path);
                                    setNewFolderName('');
                                  }}
                                  className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100"
                                >
                                  <FolderPlus className="w-3 h-3" />
                                </button>
                              )}
                              {onRenameFolder && (
                                <button
                                  type="button"
                                  title={t('projects.renameFolder')}
                                  onClick={() => {
                                    setRenamingFolder(path);
                                    setRenameFolderVal(name);
                                  }}
                                  className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              )}
                              {onDeleteFolder && (
                                <button
                                  type="button"
                                  title={t('projects.deleteFolder')}
                                  onClick={() => {
                                    if (isDeleting) {
                                      onDeleteFolder(path);
                                      if (selectedFolder === path) setSelectedFolder('ALL');
                                      setConfirmDeleteFolder(null);
                                    } else {
                                      setConfirmDeleteFolder(path);
                                    }
                                  }}
                                  className={`p-0.5 rounded ${
                                    isDeleting
                                      ? 'bg-rose-600 text-white'
                                      : 'hover:bg-zinc-700 text-zinc-400 hover:text-rose-400'
                                  }`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {addingFolderParent === path && (
                      <div
                        className="flex items-center gap-1 pr-2"
                        style={{ paddingLeft: `${20 + depth * 14}px` }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') submitNewFolder();
                            if (e.key === 'Escape') setAddingFolderParent(null);
                          }}
                          placeholder={t('projects.folderNamePlaceholder')}
                          className="w-full bg-zinc-950 border border-[#0A84FF] rounded px-2 py-0.5 text-xs text-zinc-100 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={submitNewFolder}
                          className="p-1 rounded bg-[#0A84FF] text-white"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Pane: Search, Tags, Sort, Grid/List & Project Items */}
          <div className="flex-1 min-w-0 space-y-3 w-full">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('projects.searchPlaceholder')}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label={t('projects.sortBy')}
                  className="bg-zinc-900 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#0A84FF]"
                >
                  <option value="updated">{t('projects.sortUpdated')}</option>
                  <option value="title">{t('projects.sortTitle')}</option>
                  <option value="venue">{t('projects.sortVenue')}</option>
                  <option value="cues">{t('projects.sortCues')}</option>
                  <option value="size">{t('projects.sortSize')}</option>
                </select>

                <div className="inline-flex rounded-md bg-zinc-900 border border-zinc-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    title={t('projects.viewGrid')}
                    className={`p-1.5 rounded ${
                      viewMode === 'grid'
                        ? 'bg-[#0A84FF] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    title={t('projects.viewList')}
                    className={`p-1.5 rounded ${
                      viewMode === 'list'
                        ? 'bg-[#0A84FF] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Tag filter pills */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag className="w-3 h-3 text-zinc-500 mr-0.5" />
                <button
                  type="button"
                  onClick={() => setSelectedTag('ALL')}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                    selectedTag === 'ALL'
                      ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {t('projects.tagsFilterAll')}
                </button>
                {allTags.map((tg) => (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => setSelectedTag(selectedTag === tg ? 'ALL' : tg)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                      selectedTag === tg
                        ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-[#60A5FA]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    #{tg}
                  </button>
                ))}
              </div>
            )}

            {/* Projects Grid or List */}
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-2'
              }
            >
              {filteredProjects.map((proj) => {
                const isActive = proj.id === activeProjectId;
                const currentVer = (proj.versions || []).find(
                  (v) => v.id === proj.currentVersionId
                );
                const dirty = computeIsDirty(proj);
                const sizeKB = projectSizes.get(proj.id) || 1;
                const isConfirming = confirmDeleteId === proj.id;

                if (viewMode === 'list') {
                  return (
                    <div
                      key={proj.id}
                      className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-zinc-900 border-[#0A84FF]/60'
                          : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {onUpdateProjectMeta && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProjectMeta(proj.id, { pinned: !proj.pinned })
                            }
                            title={
                              proj.pinned
                                ? t('projects.unpinFavorite')
                                : t('projects.pinFavorite')
                            }
                            className={`p-1 rounded transition-colors ${
                              proj.pinned
                                ? 'text-amber-400'
                                : 'text-zinc-600 hover:text-amber-300'
                            }`}
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={proj.pinned ? 'currentColor' : 'none'}
                            />
                          </button>
                        )}
                        <ProjectAvatar project={proj} size={32} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-zinc-100 truncate">
                              {proj.title}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300">
                              {proj.currentVersion || 'v1.0'}
                            </span>
                            {dirty && (
                              <span className="text-[10px] text-amber-400 font-semibold">
                                ● {t('app.edited')}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-400 flex flex-wrap items-center gap-2">
                            <span>{proj.venue || '—'}</span>
                            <span>·</span>
                            <span>{proj.folder || '—'}</span>
                            <span>·</span>
                            <span>
                              {proj.cues.length} {t('projects.cues')}
                            </span>
                            <span>·</span>
                            <span className="font-mono text-zinc-500">~{sizeKB} KB</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 border border-[#0A84FF]/40 text-xs font-semibold text-[#60A5FA]"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{t('projects.open')}</span>
                        </button>
                        {onDuplicateProject && (
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(proj.id)}
                            title={t('projects.duplicateProject')}
                            className="p-1.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onExportProjectSpotcue && (
                          <button
                            type="button"
                            onClick={() => onExportProjectSpotcue(proj.id)}
                            title={t('projects.exportSpotcueShort')}
                            className="p-1.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-sky-300"
                          >
                            <FileJson className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirming) {
                                onDeleteProject(proj.id);
                                setConfirmDeleteId(null);
                              } else {
                                setConfirmDeleteId(proj.id);
                              }
                            }}
                            className={`px-2 py-1 rounded text-xs font-medium inline-flex items-center gap-1 ${
                              isConfirming
                                ? 'bg-rose-600 text-white'
                                : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300'
                            }`}
                          >
                            <Trash2 className="w-3 h-3" />
                            {isConfirming && <span>{t('projects.confirmDelete')}</span>}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // Grid card
                return (
                  <div
                    key={proj.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isActive
                        ? 'bg-zinc-900 border-[#0A84FF]/60 shadow-lg shadow-[#0A84FF]/5'
                        : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProjectAvatar project={proj} size={36} />
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-zinc-100 truncate">
                              {proj.title}
                            </h3>
                            <p className="text-xs text-zinc-400 truncate">
                              {proj.venue || '—'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onUpdateProjectMeta && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateProjectMeta(proj.id, { pinned: !proj.pinned })
                              }
                              title={
                                proj.pinned
                                  ? t('projects.unpinFavorite')
                                  : t('projects.pinFavorite')
                              }
                              className={`p-1 rounded transition-colors ${
                                proj.pinned
                                  ? 'text-amber-400'
                                  : 'text-zinc-600 hover:text-amber-300'
                              }`}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={proj.pinned ? 'currentColor' : 'none'}
                              />
                            </button>
                          )}
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold uppercase text-emerald-300">
                              {t('projects.active')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Badges & Folder move */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {onUpdateProjectMeta ? (
                          <select
                            value={proj.folder || ''}
                            onChange={(e) =>
                              onUpdateProjectMeta(proj.id, { folder: e.target.value })
                            }
                            aria-label={t('projects.moveFolder')}
                            className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 text-[11px] focus:outline-none focus:border-[#0A84FF]"
                          >
                            <option value="">—</option>
                            {allFolderPaths.map((fp) => (
                              <option key={fp} value={fp}>
                                📁 {fp}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
                            {proj.folder || '—'}
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-zinc-300 inline-flex items-center gap-1">
                          {currentVer?.isSealed && (
                            <Lock className="w-2.5 h-2.5 text-emerald-400" />
                          )}
                          {proj.currentVersion || 'v1.0'}
                        </span>

                        <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-[10px] text-zinc-400">
                          ~{sizeKB} KB
                        </span>

                        {dirty && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-medium">
                            {t('app.edited')}
                          </span>
                        )}
                      </div>

                      {/* Tags row */}
                      <div className="flex flex-wrap items-center gap-1">
                        {(proj.tags || []).map((tg) => (
                          <span
                            key={tg}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300"
                          >
                            #{tg}
                            {onUpdateProjectMeta && (
                              <button
                                type="button"
                                onClick={() => handleRemoveTagFromProject(proj, tg)}
                                className="text-zinc-500 hover:text-rose-400"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                        {onUpdateProjectMeta &&
                          (addingTagProjectId === proj.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={newTagInput}
                              onChange={(e) => setNewTagInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleAddTagToProject(proj);
                                if (e.key === 'Escape') {
                                  setAddingTagProjectId(null);
                                  setNewTagInput('');
                                }
                              }}
                              onBlur={() => handleAddTagToProject(proj)}
                              placeholder={t('projects.addTagPlaceholder')}
                              className="w-24 bg-zinc-950 border border-[#0A84FF] rounded px-1.5 py-0.5 text-[10px] text-zinc-100 focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingTagProjectId(proj.id);
                                setNewTagInput('');
                              }}
                              className="px-1.5 py-0.5 rounded border border-dashed border-zinc-700 text-[10px] text-zinc-400 hover:text-zinc-200 hover:border-zinc-500"
                            >
                              + {t('projects.editTags')}
                            </button>
                          ))}
                      </div>

                      <div className="flex items-center gap-4 text-[11px] text-zinc-400">
                        <span>
                          <strong className="text-zinc-200 font-mono">
                            {proj.cues.length}
                          </strong>{' '}
                          {t('projects.cues')}
                        </span>
                        <span>
                          <strong className="text-zinc-200 font-mono">
                            {proj.spots.length}
                          </strong>{' '}
                          {t('projects.spots')}
                        </span>
                        <span className="ml-auto text-[10px] text-zinc-500">
                          {t('projects.updated')}{' '}
                          {new Date(proj.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 border border-[#0A84FF]/40 text-xs font-semibold text-[#60A5FA]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t('projects.open')}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {onDuplicateProject && (
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(proj.id)}
                            title={t('projects.duplicateProject')}
                            className="p-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onExportProjectSpotcue && (
                          <button
                            type="button"
                            onClick={() => onExportProjectSpotcue(proj.id)}
                            title={t('projects.exportSpotcueShort')}
                            className="p-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-sky-300"
                          >
                            <FileJson className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirming) {
                                onDeleteProject(proj.id);
                                setConfirmDeleteId(null);
                              } else {
                                setConfirmDeleteId(proj.id);
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 ${
                              isConfirming
                                ? 'bg-rose-600 text-white'
                                : 'text-zinc-400 hover:text-rose-300 hover:bg-zinc-800'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                              {isConfirming
                                ? t('projects.confirmDelete')
                                : t('projects.delete')}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
