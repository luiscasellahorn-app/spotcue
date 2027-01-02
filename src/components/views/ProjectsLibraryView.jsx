import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Folder,
  FolderPlus,
  Search,
  Plus,
  Upload,
  Download,
  Trash2,
  ExternalLink,
  Star,
  LayoutGrid,
  List,
  Copy,
  Pencil,
  Check,
  X,
  Tag,
  HardDriveDownload,
  Database,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { computeIsDirty } from '../../utils/versioning.js';
import {
  estimateSizeKB,
  exportBackup,
  importBackup,
  isIndexedDBAvailable
} from '../../utils/storage.js';
import { formatDisplayDate } from '../../utils/dates.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';

export default function ProjectsLibraryView({
  workspace,
  projects = [],
  folders = [],
  activeProjectId,
  initialBackupsOpen = false,
  onConsumeBackupsOpen,
  onRestoreWorkspace,
  onOpenProject,
  onOpenNewModal,
  onDeleteProject,
  onDeleteProjects,
  onMoveProjectsToFolder,
  onImportSpotcue,
  onOpenImportView,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onUpdateProjectMeta,
  onDuplicateProject,
  onExportProjectSpotcue
}) {
  const { lang, t } = useLang();
  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [selectedTag, setSelectedTag] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updated');
  const [viewMode, setViewMode] = useState('grid');

  // Integrated Backups drawer state
  const [backupsOpen, setBackupsOpen] = useState(Boolean(initialBackupsOpen));
  const [pendingRestore, setPendingRestore] = useState(null);
  const [backupFeedback, setBackupFeedback] = useState(null);
  const backupFileRef = useRef(null);

  useEffect(() => {
    if (initialBackupsOpen) {
      setBackupsOpen(true);
      onConsumeBackupsOpen?.();
    }
  }, [initialBackupsOpen, onConsumeBackupsOpen]);

  // Batch selection & DnD state
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [draggingIds, setDraggingIds] = useState([]);
  const [dropTargetFolder, setDropTargetFolder] = useState(null);

  // Version history expansion per card
  const [expandedHistoryIds, setExpandedHistoryIds] = useState({});

  // Import feedback (kept if direct importSpotcue is invoked)
  const [importFeedback, setImportFeedback] = useState(null);

  // Folder inline CRUD state
  const [addingFolderParent, setAddingFolderParent] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState(null);
  const [renameFolderVal, setRenameFolderVal] = useState('');
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState(null);

  // Inline tag input per project
  const [addingTagProjectId, setAddingTagProjectId] = useState(null);
  const [newTagInput, setNewTagInput] = useState('');

  // Keep selectedIds valid if projects list changes
  useEffect(() => {
    const valid = new Set(projects.map((p) => p.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => valid.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [projects]);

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

  const workspaceSizeKB = useMemo(
    () => (workspace ? estimateSizeKB(workspace) : estimateSizeKB({ projects })),
    [workspace, projects]
  );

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

  const handleDownloadBackup = () => {
    if (!workspace) return;
    const json = exportBackup(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `spotcue_backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePickBackupFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsedWs = importBackup(text);
      setPendingRestore({ fileName: file.name, workspace: parsedWs });
      setBackupFeedback(null);
    } catch {
      setBackupFeedback({ type: 'error', text: t('settings.restoreError') });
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

  const toggleSelectId = (projectId) => {
    setConfirmBatchDelete(false);
    setSelectedIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    );
  };

  const toggleHistoryExpanded = (projectId) => {
    setExpandedHistoryIds((prev) => ({
      ...prev,
      [projectId]: !prev[projectId]
    }));
  };

  const handleMoveIdsToFolder = (ids, targetFolder) => {
    if (!ids.length) return;
    if (onMoveProjectsToFolder) {
      onMoveProjectsToFolder(ids, targetFolder);
    } else if (onUpdateProjectMeta) {
      ids.forEach((id) => onUpdateProjectMeta(id, { folder: targetFolder }));
    }
  };

  const handleCardDragStart = (e, projectId) => {
    const ids = selectedIds.includes(projectId) ? selectedIds : [projectId];
    setDraggingIds(ids);
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-spotcue-projects', JSON.stringify(ids));
      e.dataTransfer.setData('text/plain', ids.join(','));
    } catch {
      // Ignore synthetic dragEvent limitations
    }
  };

  const handleCardDragEnd = () => {
    setDraggingIds([]);
    setDropTargetFolder(null);
  };

  const handleFolderDragOver = (e, folderPath) => {
    e.preventDefault();
    if (dropTargetFolder !== folderPath) {
      setDropTargetFolder(folderPath);
    }
  };

  const handleFolderDrop = (e, folderPath) => {
    e.preventDefault();
    let ids = draggingIds;
    if (!ids.length) {
      try {
        const raw = e.dataTransfer.getData('application/x-spotcue-projects');
        if (raw) ids = JSON.parse(raw);
      } catch {
        // Fallback ignored
      }
    }
    if (Array.isArray(ids) && ids.length > 0) {
      handleMoveIdsToFolder(ids, folderPath);
    }
    setDraggingIds([]);
    setDropTargetFolder(null);
  };

  const handleBatchExportSpotcue = () => {
    if (!onExportProjectSpotcue) return;
    selectedIds.forEach((id) => onExportProjectSpotcue(id));
  };

  const handleBatchDeleteConfirm = () => {
    if (!selectedIds.length || selectedIds.length >= projects.length) return;
    if (onDeleteProjects) {
      onDeleteProjects(selectedIds);
    } else {
      selectedIds.forEach((id) => onDeleteProject(id));
    }
    setSelectedIds([]);
    setConfirmBatchDelete(false);
  };

  const formatCueCount = (count) =>
    count === 1 ? `1 ${t('projects.cueSingular')}` : `${count} ${t('projects.cues')}`;

  const formatSpotCount = (count) =>
    count === 1 ? `1 ${t('projects.spotSingular')}` : `${count} ${t('projects.spots')}`;

  const sortOptions = [
    { value: 'updated', label: t('projects.sortUpdated') },
    { value: 'title', label: t('projects.sortTitle') },
    { value: 'venue', label: t('projects.sortVenue') },
    { value: 'cues', label: t('projects.sortCues') },
    { value: 'size', label: t('projects.sortSize') }
  ];

  const batchMoveOptions = [
    { value: '__none__', label: t('projects.noFolderLabel') },
    ...allFolderPaths.map((fp) => ({ value: fp, label: fp }))
  ];

  const storageEngineName = isIndexedDBAvailable()
    ? t('settings.storageEngineIndexedDB')
    : t('settings.storageEngineLocal');

  const canBatchDelete = selectedIds.length > 0 && selectedIds.length < projects.length;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ModuleHeader
        layout="split"
        title={t('projects.title')}
        subtitle={t('projects.subtitle')}
        badge={
          <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-mono tabular-nums text-zinc-300">
            {projects.length}
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setBackupsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
                backupsOpen
                  ? 'bg-[#0A84FF]/15 border-[#0A84FF]/45 text-[#60A5FA]'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
              }`}
            >
              <HardDriveDownload className="w-3.5 h-3.5" />
              <span>{t('projects.backupsBtn')}</span>
            </button>
            {onOpenImportView && (
              <button
                type="button"
                onClick={onOpenImportView}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
              >
                <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>{t('projects.importBtn')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('projects.newProject')}</span>
            </button>
          </>
        }
      />

      {/* 2-Pane Split Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left Rail: Folder Tree (280px, Ley 2) */}
        <aside className="w-full md:w-[280px] shrink-0 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-3.5 space-y-1 text-xs">
          <button
            type="button"
            onClick={() => setSelectedFolder('ALL')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
              selectedFolder === 'ALL'
                ? 'bg-[#0A84FF]/15 text-[#60A5FA] border border-[#0A84FF]/30'
                : 'text-zinc-300 hover:bg-zinc-800/70 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Folder className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('projects.allFolders')}</span>
            </span>
            <span className="font-mono text-[10.5px] tabular-nums text-zinc-400">
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFolder('FAV')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
              selectedFolder === 'FAV'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'text-zinc-300 hover:bg-zinc-800/70 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{t('projects.favoritesFilter')}</span>
            </span>
            <span className="font-mono text-[10.5px] tabular-nums text-zinc-400">
              {favoritesCount}
            </span>
          </button>

          <div className="pt-2.5 mt-2 border-t border-zinc-800 space-y-1">
            <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {t('projects.foldersTitle')}
            </div>

            {allFolderPaths.map((path) => {
              const depth = path.split('/').length - 1;
              const name = path.split('/').pop();
              const isSelected = selectedFolder === path;
              const isDropTarget = dropTargetFolder === path;
              const isRenaming = renamingFolder === path;
              const isDeleting = confirmDeleteFolder === path;

              return (
                <div key={path} className="space-y-1">
                  <div
                    onDragOver={(e) => handleFolderDragOver(e, path)}
                    onDragLeave={() => {
                      if (dropTargetFolder === path) setDropTargetFolder(null);
                    }}
                    onDrop={(e) => handleFolderDrop(e, path)}
                    className={`group flex items-center justify-between rounded-md px-2 py-1.5 transition-colors border ${
                      isDropTarget
                        ? 'bg-[#0A84FF]/15 border-dashed border-[#0A84FF] text-sky-200'
                        : isSelected
                          ? 'bg-[#0A84FF]/15 border-[#0A84FF]/30 text-[#60A5FA]'
                          : 'border-transparent text-zinc-300 hover:bg-zinc-800/70'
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
                          className="flex items-center gap-1.5 min-w-0 flex-1 text-left focus:outline-none"
                        >
                          <Folder
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isDropTarget ? 'text-[#60A5FA]' : 'text-zinc-400'
                            }`}
                          />
                          <span className="truncate font-medium">{name}</span>
                        </button>

                        {isDropTarget ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#0A84FF]/25 text-[9.5px] font-bold text-sky-200 shrink-0 whitespace-nowrap">
                            {t('projects.dropHere')}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="font-mono text-[10.5px] tabular-nums text-zinc-500 group-hover:hidden">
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
                        )}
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

            {addingFolderParent === '' && (
              <div className="flex items-center gap-1 pt-1">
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

            {/* Ley 2: + Carpeta immediately below last folder item (single + icon, noun only) */}
            {onCreateFolder && addingFolderParent !== '' && (
              <button
                type="button"
                onClick={() => {
                  setAddingFolderParent('');
                  setNewFolderName('');
                }}
                className="mt-1.5 w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-dashed border-zinc-700 hover:border-[#0A84FF] hover:bg-[#0A84FF]/10 text-[11.5px] font-semibold text-[#60A5FA] hover:text-sky-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{t('projects.newFolderBtn')}</span>
              </button>
            )}
          </div>
        </aside>

        {/* Right Pane */}
        <div className="flex-1 min-w-0 overflow-y-auto p-5 space-y-3.5 w-full">
          {/* Integrated Collapsible Backups Panel (NO Reset Demo Data, NO duplicate IndexedDB metric) */}
          {backupsOpen && (
            <section className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xs font-bold text-zinc-100">
                      {t('settings.workspaceStats')}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                      <Database className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{t('projects.engineBadge', { engine: storageEngineName })}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">{t('settings.backupsSubtitle')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBackupsOpen(false)}
                  aria-label={t('cueSheet.cancel')}
                  className="p-1 rounded text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {backupFeedback && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between ${
                    backupFeedback.type === 'success'
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <span>{backupFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setBackupFeedback(null)}
                    className="text-zinc-400 hover:text-zinc-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-zinc-800/80">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-800">
                    <span className="font-mono text-xs font-extrabold tabular-nums text-zinc-100">
                      {projects.length}
                    </span>
                    <span className="text-[10.5px] text-zinc-400">{t('settings.totalProjects')}</span>
                  </div>
                  <div className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-800">
                    <span className="font-mono text-xs font-extrabold tabular-nums text-zinc-100">
                      {workspace?.operators?.length || 0}
                    </span>
                    <span className="text-[10.5px] text-zinc-400">{t('settings.totalOperators')}</span>
                  </div>
                  <div className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-800">
                    <span className="font-mono text-xs font-extrabold tabular-nums text-sky-400">
                      ~{workspaceSizeKB} KB
                    </span>
                    <span className="text-[10.5px] text-zinc-400">{t('settings.workspaceSize')}</span>
                  </div>
                  <div className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-800">
                    <span className="font-mono text-xs font-extrabold tabular-nums text-emerald-400">
                      v{workspace?.schemaVersion || 1}
                    </span>
                    <span className="text-[10.5px] text-zinc-400">{t('projects.schemaMetric')}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('settings.downloadBackup')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backupFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t('settings.restoreBackup')}</span>
                  </button>
                  <input
                    ref={backupFileRef}
                    type="file"
                    accept=".json"
                    onChange={handlePickBackupFile}
                    className="hidden"
                  />
                </div>
              </div>

              {pendingRestore && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-amber-200">
                    {t('settings.restoreConfirm', { file: pendingRestore.fileName })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreWorkspace?.(pendingRestore.workspace);
                        setPendingRestore(null);
                        setBackupFeedback({ type: 'success', text: t('settings.restoreSuccess') });
                      }}
                      className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold"
                    >
                      {t('cueSheet.confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingRestore(null)}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                    >
                      {t('cueSheet.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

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

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('projects.searchPlaceholder')}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>

            <div className="flex items-center gap-2">
              <SelectPopover
                size="sm"
                align="right"
                className="w-44"
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions}
              />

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

          {/* Contextual Batch Action Bar */}
          {selectedIds.length > 0 && (
            <div className="rounded-lg border border-[#0A84FF]/35 bg-[#0A84FF]/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-full bg-[#0A84FF] text-white font-mono text-[11px] font-bold tabular-nums">
                  {selectedIds.length}
                </span>
                <span className="font-semibold text-sky-100">
                  {selectedIds.length === 1
                    ? t('projects.selectedCountOne')
                    : t('projects.selectedCount', { count: selectedIds.length })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setConfirmBatchDelete(false);
                  }}
                  className="text-[11px] text-sky-300 hover:text-white underline underline-offset-2"
                >
                  {t('projects.clearSelection')}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <SelectPopover
                  size="sm"
                  align="right"
                  className="w-44"
                  value=""
                  placeholder={t('projects.moveToFolder')}
                  onChange={(val) => {
                    handleMoveIdsToFolder(selectedIds, val === '__none__' ? '' : val);
                    setSelectedIds([]);
                  }}
                  options={batchMoveOptions}
                />

                {onExportProjectSpotcue && (
                  <button
                    type="button"
                    onClick={handleBatchExportSpotcue}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-100"
                  >
                    <Download className="w-3 h-3" />
                    <span>{t('projects.exportSpotcueShort')}</span>
                  </button>
                )}

                {confirmBatchDelete ? (
                  <div className="inline-flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 rounded-md px-2 py-1">
                    <button
                      type="button"
                      onClick={handleBatchDeleteConfirm}
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold"
                    >
                      {t('cueSheet.confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBatchDelete(false)}
                      className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10.5px]"
                    >
                      {t('cueSheet.cancel')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canBatchDelete}
                    title={
                      canBatchDelete ? t('projects.delete') : t('projects.deleteSelectedMinOneHint')
                    }
                    onClick={() => setConfirmBatchDelete(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-500/35 bg-rose-950/40 hover:bg-rose-900/60 text-[11px] font-semibold text-rose-200 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{t('projects.delete')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Projects Grid or List */}
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start'
                : 'space-y-2'
            }
          >
            {filteredProjects.map((proj) => {
              const isActive = proj.id === activeProjectId;
              const isSelected = selectedIds.includes(proj.id);
              const isDragging = draggingIds.includes(proj.id);
              const versions = Array.isArray(proj.versions) ? proj.versions : [];
              const currentVer = versions.find((v) => v.id === proj.currentVersionId) || versions[0];
              const dirty = computeIsDirty(proj);
              const sizeKB = projectSizes.get(proj.id) || 1;
              const venueText = proj.venue ? String(proj.venue).trim() : '';
              const folderText = proj.folder ? String(proj.folder).trim() : '';
              const historyExpanded = Boolean(expandedHistoryIds[proj.id]);
              const latestDate = formatDisplayDate(currentVer?.date || proj.updatedAt, lang);

              if (viewMode === 'list') {
                return (
                  <div
                    key={proj.id}
                    draggable
                    onDragStart={(e) => handleCardDragStart(e, proj.id)}
                    onDragEnd={handleCardDragEnd}
                    onClick={() => onOpenProject(proj.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(proj.id);
                      }
                    }}
                    className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isDragging
                        ? 'opacity-60 border-dashed border-[#0A84FF]'
                        : isActive
                          ? 'bg-zinc-900 border-[#0A84FF]/60'
                          : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        aria-label={t('projects.selectProjectAria', { title: proj.title })}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectId(proj.id);
                        }}
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                            : 'bg-zinc-950 border-zinc-600 hover:border-zinc-400'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </button>

                      {onUpdateProjectMeta && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateProjectMeta(proj.id, { pinned: !proj.pinned });
                          }}
                          title={
                            proj.pinned ? t('projects.unpinFavorite') : t('projects.pinFavorite')
                          }
                          className={`p-1 rounded transition-colors shrink-0 ${
                            proj.pinned ? 'text-amber-400' : 'text-zinc-600 hover:text-amber-300'
                          }`}
                        >
                          <Star
                            className="w-3.5 h-3.5"
                            fill={proj.pinned ? 'currentColor' : 'none'}
                          />
                        </button>
                      )}

                      <ProjectAvatar
                        logoImage={proj.logoImage}
                        logoText={proj.logoText}
                        logoColor={proj.logoColor}
                        sizeClass="w-8 h-8"
                        roundedClass="rounded-md"
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-zinc-100 truncate">
                            {proj.title}
                          </span>
                          {versions.length === 0 ? (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300">
                              {t('projects.draftStatus')}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                              {proj.currentVersion || currentVer?.label || 'v1.0'}
                            </span>
                          )}
                          {currentVer?.isSealed && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                              {t('versions.sealedBadge')}
                            </span>
                          )}
                          {dirty && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
                              {t('app.edited')}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          {venueText && <span>{venueText}</span>}
                          {venueText && folderText && <span>·</span>}
                          {folderText && <span>{folderText}</span>}
                          {(venueText || folderText) && <span>·</span>}
                          <span>{formatCueCount((proj.cues || []).length)}</span>
                          <span>·</span>
                          <span>{formatSpotCount((proj.spots || []).length)}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums text-zinc-500">~{sizeKB} KB</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {onDuplicateProject && (
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(proj.id)}
                          title={t('projects.duplicateProject')}
                          className="p-1.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onExportProjectSpotcue && (
                        <button
                          type="button"
                          onClick={() => onExportProjectSpotcue(proj.id)}
                          title={t('projects.exportSpotcueShort')}
                          className="p-1.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-sky-300"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {projects.length > 1 && (
                        <InlineConfirmDelete
                          confirmLabel={t('cueSheet.confirm')}
                          onConfirm={() => onDeleteProject(proj.id)}
                        />
                      )}
                    </div>
                  </div>
                );
              }

              // Grid Card
              return (
                <article
                  key={proj.id}
                  draggable
                  onDragStart={(e) => handleCardDragStart(e, proj.id)}
                  onDragEnd={handleCardDragEnd}
                  className={`rounded-xl border overflow-hidden flex flex-col transition-colors ${
                    isDragging
                      ? 'opacity-60 border-dashed border-[#0A84FF] bg-zinc-900'
                      : isActive
                        ? 'bg-zinc-900 border-[#0A84FF]/60 shadow-lg shadow-[#0A84FF]/5'
                        : 'bg-zinc-900/75 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div
                    onClick={() => onOpenProject(proj.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(proj.id);
                      }
                    }}
                    className="p-3.5 flex flex-col gap-3 cursor-pointer flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A84FF]/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          aria-label={t('projects.selectProjectAria', { title: proj.title })}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectId(proj.id);
                          }}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                              : 'bg-zinc-950 border-zinc-600 hover:border-zinc-400'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </button>

                        <ProjectAvatar
                          logoImage={proj.logoImage}
                          logoText={proj.logoText}
                          logoColor={proj.logoColor}
                          sizeClass="w-9 h-9"
                          roundedClass="rounded-lg"
                        />

                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-zinc-100 truncate">
                            {proj.title}
                          </h3>
                          {venueText && (
                            <p className="text-xs text-zinc-400 truncate">{venueText}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onUpdateProjectMeta && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateProjectMeta(proj.id, { pinned: !proj.pinned });
                            }}
                            title={
                              proj.pinned ? t('projects.unpinFavorite') : t('projects.pinFavorite')
                            }
                            className={`p-1 rounded transition-colors ${
                              proj.pinned ? 'text-amber-400' : 'text-zinc-600 hover:text-amber-300'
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

                    {/* Folder informational chip + editable #tags (NO folder dropdown inside card) */}
                    <div
                      className="flex flex-wrap items-center gap-1.5 text-[10.5px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {folderText && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/80 text-zinc-200 font-medium">
                          <Folder className="w-3 h-3 text-zinc-400 shrink-0" />
                          <span>{folderText}</span>
                        </span>
                      )}

                      {(proj.tags || []).map((tg) => (
                        <span
                          key={tg}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300"
                        >
                          #{tg}
                          {onUpdateProjectMeta && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTagFromProject(proj, tg)}
                              className="text-zinc-500 hover:text-rose-400 leading-none"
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
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-dashed border-zinc-700 text-[10px] text-zinc-400 hover:text-zinc-200 hover:border-zinc-500"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            <span>{t('projects.editTags')}</span>
                          </button>
                        ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-zinc-400">
                      <div className="flex items-center gap-3">
                        <span>
                          <strong className="text-zinc-100 font-mono tabular-nums">
                            {(proj.cues || []).length}
                          </strong>{' '}
                          {(proj.cues || []).length === 1
                            ? t('projects.cueSingular')
                            : t('projects.cues')}
                        </span>
                        <span>
                          <strong className="text-zinc-100 font-mono tabular-nums">
                            {(proj.spots || []).length}
                          </strong>{' '}
                          {(proj.spots || []).length === 1
                            ? t('projects.spotSingular')
                            : t('projects.spots')}
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] tabular-nums text-zinc-500">
                        ~{sizeKB} KB
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#60A5FA]">
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{t('projects.open')}</span>
                      </span>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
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
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {projects.length > 1 && (
                          <InlineConfirmDelete
                            confirmLabel={t('cueSheet.confirm')}
                            onConfirm={() => onDeleteProject(proj.id)}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Version History Footer Strip */}
                  <div className="bg-zinc-950/80 border-t border-zinc-800 px-3 py-2 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[10.5px] whitespace-nowrap">
                          {versions.length === 0 ? (
                            <span className="font-semibold text-amber-300">
                              {t('projects.draftStatus')}
                            </span>
                          ) : (
                            <>
                              <span className="font-mono font-bold tabular-nums text-zinc-200 shrink-0">
                                {proj.currentVersion || currentVer?.label || 'v1.0'}
                              </span>
                              {currentVer?.isSealed && (
                                <>
                                  <span className="text-zinc-600 shrink-0">·</span>
                                  <span className="font-semibold text-emerald-300 shrink-0">
                                    {t('versions.sealedBadge')}
                                  </span>
                                </>
                              )}
                              {dirty && (
                                <>
                                  <span className="text-zinc-600 shrink-0">·</span>
                                  <span className="font-semibold text-amber-300 shrink-0">
                                    {t('app.edited')}
                                  </span>
                                </>
                              )}
                            </>
                          )}
                        </div>
                        {latestDate && (
                          <div
                            data-testid="card-latest-date"
                            className="font-mono text-[10px] tabular-nums text-zinc-500 whitespace-nowrap"
                          >
                            {latestDate}
                          </div>
                        )}
                      </div>

                      {versions.length > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleHistoryExpanded(proj.id);
                          }}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-semibold text-zinc-300 shrink-0 whitespace-nowrap"
                        >
                          <span>{t('projects.historyLabel', { count: versions.length })}</span>
                          {historyExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>

                    {historyExpanded && versions.length > 0 && (
                      <div className="pt-2 border-t border-zinc-800/80 space-y-1">
                        {versions.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800/90 text-[10.5px]"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono font-bold tabular-nums text-zinc-100 shrink-0">
                                {v.label}
                              </span>
                              {v.tag && (
                                <span className="text-zinc-300 truncate">{v.tag}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {v.isSealed && (
                                <span className="px-1 py-0.2 rounded bg-emerald-500/10 border border-emerald-500/25 text-[9px] font-semibold text-emerald-300 shrink-0">
                                  {t('versions.sealedBadge')}
                                </span>
                              )}
                              <span className="font-mono text-[9.5px] tabular-nums text-zinc-500 shrink-0">
                                {formatDisplayDate(v.date, lang)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
