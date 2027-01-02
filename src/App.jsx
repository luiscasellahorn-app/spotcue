import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  createDemoWorkspace,
  createFollowspotTemplate,
  SPOT_ACCENT_PALETTE,
  DEFAULT_BEAM_SIZES,
  DEFAULT_STAGE_POSITIONS,
  DEFAULT_GLOBAL_COLS,
  DEFAULT_SPOT_COLS
} from './data/defaults.js';
import {
  loadWorkspace,
  saveWorkspace,
  loadUiNavState,
  saveUiNavState,
  generateId,
  importSpotcueProject,
  hydrateWorkspaceFromIndexedDB
} from './utils/storage.js';
import { normalizeProjectCastModel } from './utils/castModel.js';
import { createDefaultCommsConfig } from './utils/comms.js';
import { sanitizeProjectForSpotcueExport } from './utils/privacy.js';
import {
  extractContent,
  computeIsDirty,
  applySaveVersion,
  applyAutoSeal,
  restoreVersionSnapshot,
  deepClone
} from './utils/versioning.js';
import {
  getOrderedCues,
  computeProjectTracking,
  applyCommandAutoRules,
  promoteTrackedEdit,
  normalizeSpotModifiers
} from './utils/tracking.js';
import {
  getNextDuplicateCueNum,
  findDuplicateInsertIndex,
  computeAddedCueList,
  getNextInsertedSectionTitle
} from './utils/cueNumbers.js';
import { LangProvider, useLang } from './i18n/LangContext.jsx';
import TopBar from './components/layout/TopBar.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import StatusBar from './components/layout/StatusBar.jsx';
import HistoryBanner from './components/layout/HistoryBanner.jsx';
import ProjectsLibraryView from './components/views/ProjectsLibraryView.jsx';
import VersionsView from './components/views/VersionsView.jsx';
import CueSheetTable from './components/cuesheet/CueSheetTable.jsx';
import CueInspector from './components/cuesheet/CueInspector.jsx';
import CueTimelineView from './components/timeline/CueTimelineView.jsx';
import ShowModeView from './components/show/ShowModeView.jsx';
import SpotsBoomerangTab from './components/followspots/SpotsBoomerangTab.jsx';
import OperatorsCrewTab from './components/followspots/OperatorsCrewTab.jsx';
import CastConfigView from './components/cast/CastConfigView.jsx';
import PrintExportView from './components/print/PrintExportView.jsx';
import ShowSettingsView from './components/views/ShowSettingsView.jsx';
import PreferencesView from './components/views/PreferencesView.jsx';
import {
  resolveDefaultPresets,
  buildFollowspotFromPresets
} from './utils/defaultPresets.js';
import { Plus } from 'lucide-react';
import ModuleHeader from './components/ui/ModuleHeader.jsx';
import SaveVersionModal from './components/modals/SaveVersionModal.jsx';
import ExportSealModal from './components/modals/ExportSealModal.jsx';
import NewProjectModal from './components/modals/NewProjectModal.jsx';
import ImportView from './components/import/ImportView.jsx';
import {
  buildImportedProjectFromNormalized,
  mergeNormalizedIntoActiveProject
} from './utils/importBuilder.js';

const MAX_UNDO_STEPS = 30;
const PROJECT_FREE_VIEWS = new Set(['projects', 'import', 'preferences']);

function isTypingElement(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function SpotCueShell({ workspace, setWorkspace, onMarkUserEdited }) {
  const { t } = useLang();

  const initialNav = useMemo(() => loadUiNavState(), []);
  const [activeView, setActiveView] = useState(() => {
    const saved = initialNav.activeView;
    if (saved) {
      if (workspace.activeProjectId || PROJECT_FREE_VIEWS.has(saved)) {
        return saved;
      }
      return 'projects';
    }
    return workspace.activeProjectId ? 'cuesheet' : 'projects';
  });
  const [mode, setMode] = useState('edit'); // 'edit' | 'show'
  const [sheetViewMode, setSheetViewMode] = useState(() => initialNav.sheetViewMode); // 'table' | 'timeline'
  const [followspotsTab, setFollowspotsTab] = useState(() => initialNav.followspotsTab); // 'spots' | 'crew'
  const [focusOperatorId, setFocusOperatorId] = useState(null);
  const [focusSpotId, setFocusSpotId] = useState(null);
  const [visibleSpotIds, setVisibleSpotIds] = useState(null); // null = All, array = subset
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selectedCueId, setSelectedCueId] = useState(null);
  const [selectedCueIds, setSelectedCueIds] = useState([]);
  const [showCueIndex, setShowCueIndex] = useState(0);
  const [previewVersionId, setPreviewVersionId] = useState(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [openProjectsBackups, setOpenProjectsBackups] = useState(false);
  const [sealModalState, setSealModalState] = useState({
    open: false,
    exportLabel: '',
    actionKind: 'print',
    onConfirmed: null
  });

  // 30-step Undo / Redo history per projectId
  const [historyByProject, setHistoryByProject] = useState({});

  const realActiveProject = useMemo(
    () => workspace.projects.find((p) => p.id === workspace.activeProjectId) || null,
    [workspace.projects, workspace.activeProjectId]
  );

  const previewVersion = useMemo(() => {
    if (!realActiveProject || !previewVersionId) return null;
    return (realActiveProject.versions || []).find((v) => v.id === previewVersionId) || null;
  }, [realActiveProject, previewVersionId]);

  const effectiveProject = useMemo(() => {
    if (!realActiveProject) return null;
    if (previewVersion?.snapshot) {
      return {
        ...realActiveProject,
        ...deepClone(previewVersion.snapshot),
        currentVersion: previewVersion.label,
        currentVersionId: previewVersion.id
      };
    }
    return realActiveProject;
  }, [realActiveProject, previewVersion]);

  const isReadOnly = Boolean(previewVersion) || mode === 'show';

  const isDirty = useMemo(
    () => (realActiveProject ? computeIsDirty(realActiveProject) : false),
    [realActiveProject]
  );

  const activeVersionRecord = useMemo(() => {
    if (!effectiveProject) return null;
    return (
      (effectiveProject.versions || []).find((v) => v.id === effectiveProject.currentVersionId) ||
      null
    );
  }, [effectiveProject]);

  const isSealed = Boolean(activeVersionRecord?.isSealed);

  const orderedCues = useMemo(
    () => (effectiveProject ? getOrderedCues(effectiveProject) : []),
    [effectiveProject]
  );

  const effectiveSelectedCueIds = useMemo(() => {
    if (!orderedCues.length) return [];
    const set = new Set(selectedCueIds);
    const valid = orderedCues.filter((c) => set.has(c.id)).map((c) => c.id);
    if (valid.length > 0) return valid;
    if (selectedCueId && orderedCues.some((c) => c.id === selectedCueId)) {
      return [selectedCueId];
    }
    return [];
  }, [orderedCues, selectedCueIds, selectedCueId]);

  const trackingByCue = useMemo(
    () => (effectiveProject ? computeProjectTracking(effectiveProject) : {}),
    [effectiveProject]
  );

  // Persist helper
  const commitWorkspace = useCallback(
    (updaterFn) => {
      onMarkUserEdited?.();
      setWorkspace((prev) => {
        const next = typeof updaterFn === 'function' ? updaterFn(prev) : updaterFn;
        saveWorkspace(next);
        return next;
      });
    },
    [setWorkspace, onMarkUserEdited]
  );

  // Mutates active project with optional Undo recording
  const updateActiveProject = useCallback(
    (mutatorFn, { recordUndo = true } = {}) => {
      if (!realActiveProject || previewVersionId) return;
      const projectId = realActiveProject.id;
      const prevContentSnapshot = recordUndo ? extractContent(realActiveProject) : null;

      commitWorkspace((prev) => {
        const idx = prev.projects.findIndex((p) => p.id === projectId);
        if (idx === -1) return prev;
        const currentProj = prev.projects[idx];
        const mutated = mutatorFn(currentProj);
        if (!mutated || mutated === currentProj) return prev;

        const nextProjects = [...prev.projects];
        nextProjects[idx] = {
          ...mutated,
          updatedAt: new Date().toISOString()
        };
        return {
          ...prev,
          projects: nextProjects
        };
      });

      if (recordUndo && prevContentSnapshot) {
        setHistoryByProject((prevHist) => {
          const entry = prevHist[projectId] || { past: [], future: [] };
          const nextPast = [...entry.past, prevContentSnapshot].slice(-MAX_UNDO_STEPS);
          return {
            ...prevHist,
            [projectId]: { past: nextPast, future: [] }
          };
        });
      }
    },
    [realActiveProject, previewVersionId, commitWorkspace]
  );

  const projectHistory = realActiveProject
    ? historyByProject[realActiveProject.id] || { past: [], future: [] }
    : { past: [], future: [] };

  const canUndo = Boolean(realActiveProject && !isReadOnly && projectHistory.past.length > 0);
  const canRedo = Boolean(realActiveProject && !isReadOnly && projectHistory.future.length > 0);

  const handleUndo = useCallback(() => {
    if (!canUndo || !realActiveProject) return;
    const projectId = realActiveProject.id;
    const currentSnapshot = extractContent(realActiveProject);
    const past = projectHistory.past;
    const targetSnapshot = past[past.length - 1];

    setHistoryByProject((prevHist) => {
      const entry = prevHist[projectId] || { past: [], future: [] };
      return {
        ...prevHist,
        [projectId]: {
          past: entry.past.slice(0, -1),
          future: [currentSnapshot, ...entry.future].slice(0, MAX_UNDO_STEPS)
        }
      };
    });

    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === projectId);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = {
        ...prev.projects[idx],
        ...deepClone(targetSnapshot),
        updatedAt: new Date().toISOString()
      };
      return { ...prev, projects: nextProjects };
    });
  }, [canUndo, realActiveProject, projectHistory.past, commitWorkspace]);

  const handleRedo = useCallback(() => {
    if (!canRedo || !realActiveProject) return;
    const projectId = realActiveProject.id;
    const currentSnapshot = extractContent(realActiveProject);
    const future = projectHistory.future;
    const targetSnapshot = future[0];

    setHistoryByProject((prevHist) => {
      const entry = prevHist[projectId] || { past: [], future: [] };
      return {
        ...prevHist,
        [projectId]: {
          past: [...entry.past, currentSnapshot].slice(-MAX_UNDO_STEPS),
          future: entry.future.slice(1)
        }
      };
    });

    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === projectId);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = {
        ...prev.projects[idx],
        ...deepClone(targetSnapshot),
        updatedAt: new Date().toISOString()
      };
      return { ...prev, projects: nextProjects };
    });
  }, [canRedo, realActiveProject, projectHistory.future, commitWorkspace]);

  // Redirect to Projects automatically if no active project
  useEffect(() => {
    if (!realActiveProject && !PROJECT_FREE_VIEWS.has(activeView)) {
      setActiveView('projects');
    }
  }, [realActiveProject, activeView]);

  // Persist active UI navigation state independently of workspace/isDirty/Undo
  useEffect(() => {
    saveUiNavState({ activeView, sheetViewMode, followspotsTab });
  }, [activeView, sheetViewMode, followspotsTab]);

  // Dynamic browser/PWA window title reflecting active show
  useEffect(() => {
    document.title = effectiveProject ? `${effectiveProject.title} — SpotCue` : 'SpotCue';
  }, [effectiveProject]);

  // Ensure valid visibleSpotIds when switching projects or deleting followspots
  useEffect(() => {
    if (!effectiveProject || !Array.isArray(visibleSpotIds)) return;
    const validIds = new Set((effectiveProject.spots || []).map((s) => s.id));
    const filtered = visibleSpotIds.filter((id) => validIds.has(id));
    if (filtered.length === 0) {
      setVisibleSpotIds(null);
    } else if (filtered.length !== visibleSpotIds.length) {
      setVisibleSpotIds(filtered);
    }
  }, [effectiveProject, visibleSpotIds]);

  const requestSealAndExport = useCallback(
    (exportLabel, actionCallback, actionKind = 'print') => {
      setSealModalState({
        open: true,
        exportLabel,
        actionKind,
        onConfirmed: actionCallback
      });
    },
    []
  );

  // Global Keyboard Shortcuts (Section 12)
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape') {
        if (saveModalOpen) {
          setSaveModalOpen(false);
          return;
        }
        if (newProjectModalOpen) {
          setNewProjectModalOpen(false);
          return;
        }
        if (sealModalState.open) {
          setSealModalState({
            open: false,
            exportLabel: '',
            actionKind: 'print',
            onConfirmed: null
          });
          return;
        }
        if (
          mode === 'edit' &&
          !isTypingElement(e.target) &&
          effectiveSelectedCueIds.length > 1
        ) {
          setSelectedCueIds(selectedCueId ? [selectedCueId] : []);
          return;
        }
      }

      if (mode === 'show') {
        if (isTypingElement(e.target)) return;
        if (e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          setShowCueIndex((idx) => Math.min(Math.max(0, orderedCues.length - 1), idx + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setShowCueIndex((idx) => Math.max(0, idx - 1));
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (effectiveProject) {
          if (activeView !== 'print') {
            setActiveView('print');
          } else if (!saveModalOpen && !newProjectModalOpen && !sealModalState.open) {
            requestSealAndExport(
              t('print.printPdf'),
              () => setTimeout(() => window.print(), 90),
              'print'
            );
          }
        }
        return;
      }

      if (mod && e.key === ',') {
        e.preventDefault();
        setActiveView('preferences');
        return;
      }

      if (mod && e.key.toLowerCase() === 'a') {
        if (!isTypingElement(e.target) && activeView === 'cuesheet' && orderedCues.length > 0) {
          e.preventDefault();
          setSelectedCueIds(orderedCues.map((c) => c.id));
          if (!selectedCueId) setSelectedCueId(orderedCues[0].id);
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 's') {
        if (realActiveProject && !previewVersionId) {
          e.preventDefault();
          setSaveModalOpen(true);
        }
        return;
      }

      if (mod && e.key === '\\') {
        e.preventDefault();
        commitWorkspace((prev) => ({
          ...prev,
          appPreferences: {
            ...prev.appPreferences,
            sidebarCollapsed: !prev.appPreferences.sidebarCollapsed
          }
        }));
        return;
      }

      if (mod && e.key.toLowerCase() === 'i') {
        if (activeView === 'cuesheet' && effectiveProject) {
          e.preventDefault();
          setInspectorOpen((v) => !v);
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isTypingElement(e.target) && canUndo) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (
        (mod && e.key.toLowerCase() === 'z' && e.shiftKey) ||
        (mod && e.key.toLowerCase() === 'y')
      ) {
        if (!isTypingElement(e.target) && canRedo) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    orderedCues,
    selectedCueId,
    effectiveSelectedCueIds.length,
    saveModalOpen,
    newProjectModalOpen,
    sealModalState.open,
    realActiveProject,
    previewVersionId,
    activeView,
    effectiveProject,
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    commitWorkspace,
    requestSealAndExport,
    t
  ]);

  // Shell & Versioning Handlers
  const handleToggleSidebar = () => {
    commitWorkspace((prev) => ({
      ...prev,
      appPreferences: {
        ...prev.appPreferences,
        sidebarCollapsed: !prev.appPreferences.sidebarCollapsed
      }
    }));
  };

  const handleSaveVersion = ({ mode: saveMode, tag, notes }) => {
    if (!realActiveProject) return;
    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === realActiveProject.id);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = applySaveVersion(prev.projects[idx], { mode: saveMode, tag, notes });
      return { ...prev, projects: nextProjects };
    });
  };

  const handleRestoreVersion = (versionId) => {
    if (!realActiveProject) return;
    const prevSnapshot = extractContent(realActiveProject);
    const projectId = realActiveProject.id;

    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === projectId);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = restoreVersionSnapshot(prev.projects[idx], versionId);
      return { ...prev, projects: nextProjects };
    });

    setHistoryByProject((prevHist) => {
      const entry = prevHist[projectId] || { past: [], future: [] };
      return {
        ...prevHist,
        [projectId]: {
          past: [...entry.past, prevSnapshot].slice(-MAX_UNDO_STEPS),
          future: []
        }
      };
    });
    setPreviewVersionId(null);
    setActiveView('cuesheet');
  };

  const handleCreateProject = ({
    title,
    venue,
    folder,
    logoText,
    logoColor,
    logoImage = '',
    productionLogo = '',
    spotCount
  }) => {
    const userDef = workspace.appPreferences?.userDefaults || null;
    const presets = resolveDefaultPresets(userDef);
    const safeSpotCount = Math.max(1, Math.min(12, Number(spotCount) || presets.newShow.spotCount || 4));
    const spots = Array.from({ length: safeSpotCount }, (_, i) =>
      buildFollowspotFromPresets(i, '', userDef)
    );
    const secId = generateId();
    const cueId = generateId();
    const now = new Date().toISOString();

    const baseProject = {
      id: generateId(),
      folder: folder || presets.newShow.defaultFolder,
      title,
      venue,
      logoText,
      logoColor,
      logoImage,
      productionLogo,
      creativeTeam: [],
      commsConfig: createDefaultCommsConfig(generateId),
      intercomInfo: '',
      houseNotes: '',
      spotDensity: 'compact',
      activeCast: 'Cast A',
      castGroups: ['Cast A', 'Cast B'],
      casts: [
        {
          id: generateId(),
          name: 'Cast A',
          category: 'Principal',
          period: '',
          notes: '',
          status: 'available',
          locked: false,
          parentCastName: ''
        },
        {
          id: generateId(),
          name: 'Cast B',
          category: 'Alternate',
          period: '',
          notes: '',
          status: 'available',
          locked: false,
          parentCastName: ''
        }
      ],
      performers: [],
      targetDisplayMode: presets.castTargetDisplayMode,
      defaultTimeMode: presets.showFormats.defaultTimeMode,
      intensityFormat: presets.showFormats.intensityFormat,
      beamNumericShortcuts: presets.spotBeamSizes.beamNumericShortcuts,
      frameNumericShortcuts: presets.colorFrames.frameNumericShortcuts,
      customGels: [],
      beamSizes: presets.beamLibrary.map((b) => ({ ...b })),
      stagePositions: presets.stagePositions.map((p) => ({ ...p })),
      globalWidth: 192,
      globalCols: DEFAULT_GLOBAL_COLS.map((c) => ({ ...c })),
      spotCols: DEFAULT_SPOT_COLS.map((c) => ({ ...c })),
      spots,
      characters: [],
      sections: [{ id: secId, title: '01 - Act I', collapsed: false }],
      cues: [
        {
          id: cueId,
          sectionId: secId,
          num: '1',
          flag: 'none',
          timeMode: presets.showFormats.defaultTimeMode,
          timecode: '00:00',
          isVisual: false,
          trigger: '',
          lxQ: '',
          notes: '',
          spots: {}
        }
      ],
      versions: [],
      currentVersion: 'v1.0',
      currentVersionId: null,
      updatedAt: now
    };

    const saved = applySaveVersion(baseProject, {
      mode: 'minor',
      tag: 'Initial Plot',
      notes: 'Project created.'
    });

    commitWorkspace((prev) => ({
      ...prev,
      projects: [saved, ...prev.projects],
      activeProjectId: saved.id
    }));
    setPreviewVersionId(null);
    setSelectedCueId(cueId);
    setSelectedCueIds([cueId]);
    setActiveView('cuesheet');
  };

  const handleDeleteProject = (projectId) => {
    commitWorkspace((prev) => {
      const remaining = prev.projects.filter((p) => p.id !== projectId);
      const nextActiveId =
        prev.activeProjectId === projectId ? remaining[0]?.id || null : prev.activeProjectId;
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActiveId
      };
    });
    if (workspace.activeProjectId === projectId) {
      setPreviewVersionId(null);
    }
  };

  const handleDeleteProjects = (projectIds) => {
    const idSet = new Set(projectIds || []);
    if (idSet.size === 0) return;
    commitWorkspace((prev) => {
      const remaining = prev.projects.filter((p) => !idSet.has(p.id));
      if (remaining.length === 0) return prev;
      const nextActiveId = idSet.has(prev.activeProjectId)
        ? remaining[0]?.id || null
        : prev.activeProjectId;
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActiveId
      };
    });
    if (idSet.has(workspace.activeProjectId)) {
      setPreviewVersionId(null);
    }
  };

  const handleMoveProjectsToFolder = (projectIds, folderPath) => {
    const idSet = new Set(projectIds || []);
    if (idSet.size === 0) return;
    const cleanFolder = String(folderPath || '').trim();
    commitWorkspace((prev) => {
      let nextFolders = Array.isArray(prev.folders) ? prev.folders : [];
      if (cleanFolder && !nextFolders.includes(cleanFolder)) {
        nextFolders = [...nextFolders, cleanFolder];
      }
      return {
        ...prev,
        folders: nextFolders,
        projects: (prev.projects || []).map((p) =>
          idSet.has(p.id)
            ? { ...p, folder: cleanFolder, updatedAt: new Date().toISOString() }
            : p
        )
      };
    });
  };

  const handleOpenProject = (projectId) => {
    commitWorkspace((prev) => ({
      ...prev,
      activeProjectId: projectId
    }));
    setPreviewVersionId(null);
    setSelectedCueId(null);
    setSelectedCueIds([]);
    setShowCueIndex(0);
    setActiveView('cuesheet');
  };

  const handleImportSpotcue = useCallback(
    (jsonText, options = {}) => {
      let created = null;
      commitWorkspace((prev) => {
        const imported = importSpotcueProject(jsonText, prev.projects, prev.operators, options);
        created = imported;
        let nextFolders = Array.isArray(prev.folders) ? prev.folders : [];
        if (imported.folder && !nextFolders.includes(imported.folder)) {
          nextFolders = [...nextFolders, imported.folder];
        }
        return {
          ...prev,
          folders: nextFolders,
          projects: [imported, ...prev.projects],
          activeProjectId: imported.id
        };
      });
      return created;
    },
    [commitWorkspace]
  );

  const handleCreateFolder = (folderPath) => {
    const clean = String(folderPath || '').trim();
    if (!clean) return;
    commitWorkspace((prev) => {
      const existing = Array.isArray(prev.folders) ? prev.folders : [];
      if (existing.includes(clean)) return prev;
      return { ...prev, folders: [...existing, clean] };
    });
  };

  const handleRenameFolder = (oldPath, newPath) => {
    if (!oldPath || !newPath || oldPath === newPath) return;
    commitWorkspace((prev) => {
      const remap = (val) => {
        if (val === oldPath) return newPath;
        if (val && val.startsWith(`${oldPath}/`)) {
          return `${newPath}${val.slice(oldPath.length)}`;
        }
        return val;
      };
      const nextFolders = Array.from(
        new Set((prev.folders || []).map(remap))
      );
      const nextProjects = (prev.projects || []).map((p) => ({
        ...p,
        folder: remap(p.folder)
      }));
      return { ...prev, folders: nextFolders, projects: nextProjects };
    });
  };

  const handleDeleteFolder = (folderPath) => {
    if (!folderPath) return;
    commitWorkspace((prev) => {
      const isMatch = (val) =>
        val === folderPath || (val && val.startsWith(`${folderPath}/`));
      const nextFolders = (prev.folders || []).filter((f) => !isMatch(f));
      const nextProjects = (prev.projects || []).map((p) =>
        isMatch(p.folder) ? { ...p, folder: '' } : p
      );
      return { ...prev, folders: nextFolders, projects: nextProjects };
    });
  };

  const handleUpdateProjectMeta = (projectId, patch) => {
    const onlyPinned =
      Object.keys(patch).length === 1 && Object.prototype.hasOwnProperty.call(patch, 'pinned');
    commitWorkspace((prev) => {
      let nextFolders = Array.isArray(prev.folders) ? prev.folders : [];
      if (patch.folder && !nextFolders.includes(patch.folder)) {
        nextFolders = [...nextFolders, patch.folder];
      }
      return {
        ...prev,
        folders: nextFolders,
        projects: (prev.projects || []).map((p) =>
          p.id === projectId
            ? {
                ...p,
                ...patch,
                updatedAt: onlyPinned ? p.updatedAt : new Date().toISOString()
              }
            : p
        )
      };
    });
  };

  const handleDuplicateProject = (projectId) => {
    const source = (workspace.projects || []).find((p) => p.id === projectId);
    if (!source) return;
    const now = new Date().toISOString();
    const cloned = deepClone(source);
    const spotIdMap = new Map();
    const newSpots = (cloned.spots || []).map((s) => {
      const nextId = generateId();
      spotIdMap.set(s.id, nextId);
      return { ...s, id: nextId };
    });
    const secIdMap = new Map();
    const newSections = (cloned.sections || []).map((sec) => {
      const nextId = generateId();
      secIdMap.set(sec.id, nextId);
      return { ...sec, id: nextId };
    });
    const newCues = (cloned.cues || []).map((cue) => {
      const remappedSpots = {};
      Object.entries(cue.spots || {}).forEach(([oldSpotId, val]) => {
        const mappedId = spotIdMap.get(oldSpotId);
        if (mappedId) remappedSpots[mappedId] = val;
      });
      return {
        ...cue,
        id: generateId(),
        sectionId: secIdMap.get(cue.sectionId) || newSections[0]?.id || cue.sectionId,
        spots: remappedSpots
      };
    });
    const baseCopy = {
      ...cloned,
      id: generateId(),
      title: `${cloned.title} (Copy)`,
      pinned: false,
      spots: newSpots,
      sections: newSections,
      cues: newCues,
      versions: [],
      currentVersion: 'v1.0',
      currentVersionId: null,
      updatedAt: now
    };
    const savedCopy = applySaveVersion(baseCopy, {
      mode: 'minor',
      tag: 'Duplicated Template',
      notes: `Duplicated from ${source.title}.`
    });
    commitWorkspace((prev) => ({
      ...prev,
      projects: [savedCopy, ...prev.projects]
    }));
  };

  const handleExportProjectSpotcue = (projectId) => {
    const proj = (workspace.projects || []).find((p) => p.id === projectId);
    if (!proj) return;
    const payload = sanitizeProjectForSpotcueExport(proj, workspace.operators);
    const slug = (proj.title || 'spotcue')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'spotcue'}_${proj.currentVersion || 'v1.0'}.spotcue`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleApplyStructuredImport = ({
    normalized,
    mode: importMode,
    title,
    venue,
    folder,
    appendNumbering,
    selectedCharacterNames,
    excludedCueIds,
    addMissingGels
  }) => {
    if (!normalized || !normalized.ok) return;
    const userDefaults = workspace.appPreferences?.userDefaults || null;

    if (importMode === 'new' || !realActiveProject) {
      const savedProj = buildImportedProjectFromNormalized({
        normalized,
        title,
        venue,
        folder,
        userDefaults,
        selectedCharacterNames,
        excludedCueIds,
        addMissingGels,
        existingProjects: workspace.projects
      });
      commitWorkspace((prev) => {
        let nextFolders = Array.isArray(prev.folders) ? prev.folders : [];
        if (savedProj.folder && !nextFolders.includes(savedProj.folder)) {
          nextFolders = [...nextFolders, savedProj.folder];
        }
        return {
          ...prev,
          folders: nextFolders,
          projects: [savedProj, ...prev.projects],
          activeProjectId: savedProj.id
        };
      });
      setPreviewVersionId(null);
      setSelectedCueId(savedProj.cues[0]?.id || null);
      setSelectedCueIds(savedProj.cues[0]?.id ? [savedProj.cues[0].id] : []);
      setActiveView('cuesheet');
      return;
    }

    updateActiveProject((proj) =>
      mergeNormalizedIntoActiveProject(proj, {
        normalized,
        mode: importMode,
        appendNumbering,
        selectedCharacterNames,
        excludedCueIds,
        addMissingGels,
        userDefaults
      })
    );
    setActiveView('cuesheet');
  };

  const handleApplySpotcuePackageNew = ({ rawText, title, folder }) => {
    const imported = handleImportSpotcue(rawText, { title, folder });
    if (imported) {
      setPreviewVersionId(null);
      setSelectedCueId(imported.cues?.[0]?.id || null);
      setSelectedCueIds(imported.cues?.[0]?.id ? [imported.cues[0].id] : []);
      setActiveView('cuesheet');
    }
  };

  const handleApplySpotcueMergeIntoActive = ({ rawProject, mode: mergeMode, spotMap }) => {
    if (!rawProject || !realActiveProject) return;
    const userDefaults = workspace.appPreferences?.userDefaults || null;

    updateActiveProject((proj) => {
      const nextSpots = [...(proj.spots || [])];
      const remappedSpotIdByPkgId = new Map();

      (rawProject.spots || []).forEach((sp, i) => {
        const chosen = spotMap?.[sp.id] || 'new';
        if (chosen === 'ignore') return;
        if (chosen !== 'new' && nextSpots.some((s) => s.id === chosen)) {
          remappedSpotIdByPkgId.set(sp.id, chosen);
          return;
        }
        const created = buildFollowspotFromPresets(nextSpots.length, '', userDefaults);
        nextSpots.push({
          ...created,
          name: sp.name || `FS ${nextSpots.length + 1}`,
          accent: sp.accent || SPOT_ACCENT_PALETTE[nextSpots.length % SPOT_ACCENT_PALETTE.length]
        });
        remappedSpotIdByPkgId.set(sp.id, created.id);
      });

      const secIdMap = new Map();
      const newSections = (rawProject.sections || []).map((sec) => {
        const nextId = generateId();
        secIdMap.set(sec.id, nextId);
        return {
          id: nextId,
          title: String(sec.title || 'Section'),
          collapsed: false
        };
      });

      const newCues = (rawProject.cues || []).map((cue) => {
        const remappedSpots = {};
        Object.entries(cue.spots || {}).forEach(([oldSpotId, val]) => {
          const targetId = remappedSpotIdByPkgId.get(oldSpotId);
          if (targetId && val) remappedSpots[targetId] = deepClone(val);
        });
        return {
          ...deepClone(cue),
          id: generateId(),
          sectionId: secIdMap.get(cue.sectionId) || newSections[0]?.id || '',
          spots: remappedSpots
        };
      });

      const existingCharLower = new Set(
        (proj.characters || []).map((c) => String(c.name || '').trim().toLowerCase())
      );
      const castGroups =
        Array.isArray(proj.castGroups) && proj.castGroups.length > 0 ? proj.castGroups : ['Cast A'];
      const extraChars = [];
      (rawProject.characters || []).forEach((ch) => {
        const name = String(ch?.name || '').trim();
        if (!name || existingCharLower.has(name.toLowerCase())) return;
        existingCharLower.add(name.toLowerCase());
        extraChars.push({
          id: generateId(),
          name,
          category: ch.category || 'Principal',
          visualId: ch.visualId || '',
          casts: Object.fromEntries(castGroups.map((cg) => [cg, '']))
        });
      });

      return {
        ...proj,
        spots: nextSpots,
        characters: [...(proj.characters || []), ...extraChars],
        sections: mergeMode === 'replace' ? newSections : [...(proj.sections || []), ...newSections],
        cues: mergeMode === 'replace' ? newCues : [...(proj.cues || []), ...newCues]
      };
    });
    setActiveView('cuesheet');
  };

  // PWA OS File Handler for .spotcue files (when installed as standalone desktop/iPad app)
  useEffect(() => {
    if (typeof window === 'undefined' || !('launchQueue' in window)) return;
    window.launchQueue.setConsumer(async (launchParams) => {
      if (!launchParams?.files?.length) return;
      for (const fileHandle of launchParams.files) {
        try {
          const file = await fileHandle.getFile();
          const text = await file.text();
          handleImportSpotcue(text);
          setPreviewVersionId(null);
          setSelectedCueId(null);
          setSelectedCueIds([]);
          setActiveView('cuesheet');
        } catch (err) {
          console.warn('SpotCue launchQueue .spotcue open error:', err);
        }
      }
    });
  }, [handleImportSpotcue]);

  const handleConfirmSeal = ({ tag }) => {
    if (!realActiveProject) return;
    if (previewVersion) {
      const cb = sealModalState.onConfirmed;
      setSealModalState({
        open: false,
        exportLabel: '',
        actionKind: 'print',
        onConfirmed: null
      });
      if (typeof cb === 'function') {
        cb(effectiveProject, previewVersion);
      }
      return;
    }
    const { sealedProject, sealedVersion } = applyAutoSeal(realActiveProject, { tag });
    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === realActiveProject.id);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = sealedProject;
      return { ...prev, projects: nextProjects };
    });
    const cb = sealModalState.onConfirmed;
    setSealModalState({
      open: false,
      exportLabel: '',
      actionKind: 'print',
      onConfirmed: null
    });
    if (typeof cb === 'function') {
      cb(sealedProject, sealedVersion);
    }
  };

  const handleConfirmDraftExport = () => {
    if (!effectiveProject) return;
    const cb = sealModalState.onConfirmed;
    setSealModalState({
      open: false,
      exportLabel: '',
      actionKind: 'print',
      onConfirmed: null
    });
    if (typeof cb === 'function') {
      cb(effectiveProject, {
        label: `${effectiveProject.currentVersion || 'v1.0'}-draft`,
        isSealed: false,
        isDraft: true
      });
    }
  };

  const handleUpdatePreferences = (patch) => {
    commitWorkspace((prev) => ({
      ...prev,
      appPreferences: {
        ...prev.appPreferences,
        ...patch
      }
    }));
  };

  const handleRestoreWorkspace = (nextWs) => {
    setHistoryByProject({});
    setPreviewVersionId(null);
    setSelectedCueId(null);
    setSelectedCueIds([]);
    setShowCueIndex(0);
    commitWorkspace(nextWs);
    setActiveView(nextWs.activeProjectId ? 'cuesheet' : 'projects');
  };

  // Cue Sheet & Cast Quick-Add Mutations
  const handleChangeCast = (nextCast) => {
    updateActiveProject((proj) => ({
      ...proj,
      activeCast: nextCast
    }));
  };

  const handleAddSection = (afterSectionId = null) => {
    const safeAfterId = typeof afterSectionId === 'string' ? afterSectionId : null;
    updateActiveProject((proj) => {
      const existing = [...(proj.sections || [])];
      const title = getNextInsertedSectionTitle(
        existing,
        safeAfterId,
        t('cueSheet.newSectionTitle')
      );
      const newSec = { id: generateId(), title, collapsed: false };
      if (safeAfterId) {
        const afterIdx = existing.findIndex((s) => s.id === safeAfterId);
        if (afterIdx !== -1) {
          existing.splice(afterIdx + 1, 0, newSec);
          return { ...proj, sections: existing };
        }
      }
      existing.push(newSec);
      return { ...proj, sections: existing };
    });
  };

  const handleRenameSection = (sectionId, nextTitle) => {
    updateActiveProject((proj) => ({
      ...proj,
      sections: (proj.sections || []).map((s) =>
        s.id === sectionId ? { ...s, title: nextTitle } : s
      )
    }));
  };

  const handleToggleSectionCollapse = (sectionId) => {
    updateActiveProject(
      (proj) => ({
        ...proj,
        sections: (proj.sections || []).map((s) =>
          s.id === sectionId ? { ...s, collapsed: !s.collapsed } : s
        )
      }),
      { recordUndo: false }
    );
  };

  const handleDeleteSection = (sectionId) => {
    updateActiveProject((proj) => ({
      ...proj,
      sections: (proj.sections || []).filter((s) => s.id !== sectionId),
      cues: (proj.cues || []).filter((c) => c.sectionId !== sectionId)
    }));
  };

  const handleAddCue = (sectionId) => {
    const newId = generateId();
    updateActiveProject((proj) => {
      const ordered = getOrderedCues(proj);
      const template = {
        id: newId,
        sectionId,
        num: '1',
        flag: 'none',
        timeMode: proj.defaultTimeMode || 'tc',
        timecode: '',
        isVisual: false,
        trigger: '',
        lxQ: '',
        notes: '',
        spots: {}
      };
      const { cues } = computeAddedCueList(ordered, sectionId, proj.sections || [], template);
      return { ...proj, cues };
    });
    setSelectedCueId(newId);
    setSelectedCueIds([newId]);
  };

  const handleUpdateCue = (cueId, patch) => {
    updateActiveProject((proj) => ({
      ...proj,
      cues: (proj.cues || []).map((c) => (c.id === cueId ? { ...c, ...patch } : c))
    }));
  };

  const handleUpdateSpotAction = (cueId, spotId, nextAction) => {
    updateActiveProject((proj) => ({
      ...proj,
      cues: (proj.cues || []).map((c) => {
        if (c.id !== cueId) return c;
        return {
          ...c,
          spots: {
            ...(c.spots || {}),
            [spotId]: nextAction
          }
        };
      })
    }));
  };

  const handleDeleteCue = (cueId) => {
    updateActiveProject((proj) => ({
      ...proj,
      cues: (proj.cues || []).filter((c) => c.id !== cueId)
    }));
    setSelectedCueIds((prev) => prev.filter((id) => id !== cueId));
    if (selectedCueId === cueId) setSelectedCueId(null);
  };

  const handleDuplicateCue = (cueId) => {
    const newId = generateId();
    updateActiveProject((proj) => {
      const cues = [...getOrderedCues(proj)];
      const idx = cues.findIndex((c) => c.id === cueId);
      if (idx === -1) return proj;
      const src = cues[idx];
      const nextNum = getNextDuplicateCueNum(src.num, cues);
      const copy = {
        ...deepClone(src),
        id: newId,
        num: nextNum
      };
      const insertIdx = findDuplicateInsertIndex(cues, idx, nextNum);
      cues.splice(insertIdx, 0, copy);
      return { ...proj, cues };
    });
    setSelectedCueId(newId);
    setSelectedCueIds([newId]);
  };

  const handleReorderCue = (draggedCueId, targetCueId, targetSectionId, position = 'before') => {
    if (!realActiveProject) return;
    const prevOrdered = getOrderedCues(realActiveProject);
    const draggedIdx = prevOrdered.findIndex((c) => c.id === draggedCueId);
    if (draggedIdx === -1) return;

    const nextOrdered = [...prevOrdered];
    const [dragged] = nextOrdered.splice(draggedIdx, 1);
    const updatedDragged = { ...dragged, sectionId: targetSectionId };

    if (targetCueId) {
      const targetIdx = nextOrdered.findIndex((c) => c.id === targetCueId);
      if (targetIdx !== -1) {
        const insertAt = position === 'after' ? targetIdx + 1 : targetIdx;
        nextOrdered.splice(insertAt, 0, updatedDragged);
      } else {
        nextOrdered.push(updatedDragged);
      }
    } else if (position === 'end') {
      let lastInSec = -1;
      for (let i = nextOrdered.length - 1; i >= 0; i -= 1) {
        if (nextOrdered[i].sectionId === targetSectionId) {
          lastInSec = i;
          break;
        }
      }
      if (lastInSec !== -1) {
        nextOrdered.splice(lastInSec + 1, 0, updatedDragged);
      } else {
        nextOrdered.push(updatedDragged);
      }
    } else {
      const firstInSec = nextOrdered.findIndex((c) => c.sectionId === targetSectionId);
      if (firstInSec !== -1) {
        nextOrdered.splice(firstInSec, 0, updatedDragged);
      } else {
        nextOrdered.push(updatedDragged);
      }
    }

    const isNoOp =
      prevOrdered.length === nextOrdered.length &&
      prevOrdered.every(
        (c, i) => c.id === nextOrdered[i].id && c.sectionId === nextOrdered[i].sectionId
      );
    if (isNoOp) return;

    updateActiveProject((proj) => ({ ...proj, cues: nextOrdered }));
  };

  const handleRenumberCues = () => {
    updateActiveProject((proj) => {
      const ordered = getOrderedCues(proj);
      const numById = new Map(ordered.map((c, idx) => [c.id, String(idx + 1)]));
      return {
        ...proj,
        cues: (proj.cues || []).map((c) => ({
          ...c,
          num: numById.get(c.id) || c.num
        }))
      };
    });
  };

  const handleAddCharacterToCast = (charName, performerName = '') => {
    const clean = String(charName || '').trim();
    const cleanPerf = String(performerName || '').trim();
    if (!clean) return;
    updateActiveProject((proj) => {
      const existingChar = (proj.characters || []).find(
        (c) => c.name.trim().toLowerCase() === clean.toLowerCase()
      );
      let nextPerformers = [...(proj.performers || [])];
      if (
        cleanPerf &&
        !nextPerformers.some((p) => p.name.trim().toLowerCase() === cleanPerf.toLowerCase())
      ) {
        nextPerformers.push({
          id: generateId(),
          name: cleanPerf,
          role: 'Principal',
          avatarImage: '',
          contractTag: '',
          visualNotes: ''
        });
      }

      if (existingChar) {
        if (!cleanPerf || !proj.activeCast) return proj;
        return {
          ...proj,
          performers: nextPerformers,
          characters: (proj.characters || []).map((c) =>
            c.id === existingChar.id
              ? { ...c, casts: { ...(c.casts || {}), [proj.activeCast]: cleanPerf } }
              : c
          )
        };
      }

      const casts = {};
      (proj.castGroups || []).forEach((g) => {
        casts[g] = g === proj.activeCast ? cleanPerf : '';
      });
      return {
        ...proj,
        performers: nextPerformers,
        characters: [
          ...(proj.characters || []),
          {
            id: generateId(),
            name: clean,
            category: 'Principal',
            visualId: '',
            photoImage: '',
            casts
          }
        ]
      };
    });
  };

  const handleAssignPerformerFromCue = (charName, performerName) => {
    const cleanChar = String(charName || '').trim();
    const cleanPerf = String(performerName || '').trim();
    if (!cleanChar) return;
    updateActiveProject((proj) => {
      const targetCast = proj.activeCast || proj.castGroups?.[0] || 'Cast A';
      let nextPerformers = [...(proj.performers || [])];
      if (
        cleanPerf &&
        !nextPerformers.some((p) => p.name.trim().toLowerCase() === cleanPerf.toLowerCase())
      ) {
        nextPerformers.push({
          id: generateId(),
          name: cleanPerf,
          role: 'Principal',
          avatarImage: '',
          contractTag: '',
          visualNotes: ''
        });
      }
      const nextCharacters = (proj.characters || []).map((c) =>
        c.name.trim().toLowerCase() === cleanChar.toLowerCase()
          ? { ...c, casts: { ...(c.casts || {}), [targetCast]: cleanPerf } }
          : c
      );
      return {
        ...proj,
        performers: nextPerformers,
        characters: nextCharacters
      };
    });
  };

  const handleAddStagePosition = (codeInput) => {
    const raw = String(codeInput || '').trim().toUpperCase().slice(0, 8);
    if (!raw) return;
    updateActiveProject((proj) => {
      const existing = Array.isArray(proj.stagePositions)
        ? proj.stagePositions
        : DEFAULT_STAGE_POSITIONS;
      if (existing.some((p) => (p.code || '').toUpperCase() === raw)) return proj;
      return {
        ...proj,
        stagePositions: [...existing, { code: raw, label: raw }]
      };
    });
  };

  const handleSelectCue = useCallback(
    (cueId, event = null) => {
      if (!cueId) {
        setSelectedCueId(null);
        setSelectedCueIds([]);
        return;
      }

      const isToggle = Boolean(event?.metaKey || event?.ctrlKey);
      const isRange = Boolean(event?.shiftKey);

      if (isRange && orderedCues.length > 0) {
        const anchorId =
          selectedCueId && orderedCues.some((c) => c.id === selectedCueId)
            ? selectedCueId
            : effectiveSelectedCueIds[0] || cueId;
        const aIdx = orderedCues.findIndex((c) => c.id === anchorId);
        const bIdx = orderedCues.findIndex((c) => c.id === cueId);
        if (aIdx !== -1 && bIdx !== -1) {
          const lo = Math.min(aIdx, bIdx);
          const hi = Math.max(aIdx, bIdx);
          const slice = orderedCues.slice(lo, hi + 1).map((c) => c.id);
          if (isToggle) {
            const union = new Set([...effectiveSelectedCueIds, ...slice]);
            setSelectedCueIds(orderedCues.filter((c) => union.has(c.id)).map((c) => c.id));
          } else {
            setSelectedCueIds(slice);
          }
          if (!selectedCueId) setSelectedCueId(anchorId);
          return;
        }
      }

      if (isToggle) {
        if (effectiveSelectedCueIds.includes(cueId)) {
          const next = effectiveSelectedCueIds.filter((id) => id !== cueId);
          setSelectedCueIds(next);
          if (selectedCueId === cueId) {
            setSelectedCueId(next[next.length - 1] || null);
          }
        } else {
          setSelectedCueIds([...effectiveSelectedCueIds, cueId]);
          setSelectedCueId(cueId);
        }
        return;
      }

      setSelectedCueId(cueId);
      setSelectedCueIds([cueId]);
    },
    [orderedCues, selectedCueId, effectiveSelectedCueIds]
  );

  const handleInspectCue = useCallback(
    (cueId, event = null) => {
      handleSelectCue(cueId, event);
      setInspectorOpen(true);
    },
    [handleSelectCue]
  );

  const handleCollapseMultiSelection = useCallback(() => {
    setSelectedCueIds(selectedCueId ? [selectedCueId] : []);
  }, [selectedCueId]);

  const handleBatchUpdateCues = useCallback(
    (cueIds, patch) => {
      const idSet = new Set(cueIds || []);
      if (idSet.size === 0) return;
      updateActiveProject((proj) => ({
        ...proj,
        cues: (proj.cues || []).map((c) => (idSet.has(c.id) ? { ...c, ...patch } : c))
      }));
    },
    [updateActiveProject]
  );

  const handleBatchSelectSpotCommand = useCallback(
    (cueIds, spotId, nextCmd) => {
      const idSet = new Set(cueIds || []);
      if (idSet.size === 0) return;
      updateActiveProject((proj) => {
        const spot = (proj.spots || []).find((s) => s.id === spotId) || null;
        let workingProj = {
          ...proj,
          cues: (proj.cues || []).map((c) => ({ ...c, spots: { ...(c.spots || {}) } }))
        };
        const ordered = getOrderedCues(workingProj);
        ordered.forEach((cue) => {
          if (!idSet.has(cue.id)) return;
          const liveTrack = computeProjectTracking(workingProj);
          const cellTrack = liveTrack[cue.id]?.[spotId] || null;
          const prevAction = cue.spots?.[spotId] || {};
          const nextAction = applyCommandAutoRules(
            prevAction,
            nextCmd,
            workingProj.intensityFormat || 'off_full',
            cellTrack,
            spot
          );
          cue.spots[spotId] = nextAction;
        });
        return workingProj;
      });
    },
    [updateActiveProject]
  );

  const handleBatchUpdateSpotField = useCallback(
    (cueIds, spotId, fieldKey, val) => {
      const idSet = new Set(cueIds || []);
      if (idSet.size === 0) return;
      updateActiveProject((proj) => {
        let workingProj = {
          ...proj,
          cues: (proj.cues || []).map((c) => ({ ...c, spots: { ...(c.spots || {}) } }))
        };
        const ordered = getOrderedCues(workingProj);
        const normVal = String(val ?? '').trim().toLowerCase();
        ordered.forEach((cue) => {
          if (!idSet.has(cue.id)) return;
          const prevAction = cue.spots?.[spotId] || {};
          if (val === '') {
            cue.spots[spotId] = { ...prevAction, [fieldKey]: '' };
            return;
          }
          const liveTrack = computeProjectTracking(workingProj);
          const cellTrack = liveTrack[cue.id]?.[spotId] || null;
          const cmpVal = fieldKey === 'modifiers' && normVal === 'none' ? '' : normVal;
          if (
            !prevAction.cmd &&
            cellTrack?.isTracked &&
            !['time', 'spotNotes'].includes(fieldKey) &&
            String(cellTrack.effective?.[fieldKey] || '').trim().toLowerCase() === cmpVal
          ) {
            return;
          }
          cue.spots[spotId] = promoteTrackedEdit(prevAction, { [fieldKey]: val }, cellTrack);
        });
        return workingProj;
      });
    },
    [updateActiveProject]
  );

  // Shared Global Crew Directory CRUD (never marks any project as Edited)
  const handleAddOperator = (initialName = '') => {
    const cleanName = typeof initialName === 'string' ? initialName.trim() : '';
    const newOp = {
      id: generateId(),
      name: cleanName || 'New Operator',
      callsign: '',
      avatarImage: '',
      preferredBooth: '',
      role: 'Principal',
      phone: '',
      whatsapp: '',
      email: '',
      venueExt: '',
      breakRoom: '',
      intercomChannel: '',
      handyChannel: '',
      birthday: '',
      teamSport: '',
      drink: '',
      vibesNotes: ''
    };
    commitWorkspace((prev) => ({
      ...prev,
      operators: [...(prev.operators || []), newOp]
    }));
    return newOp;
  };

  const handleUpdateOperator = (opId, patch) => {
    commitWorkspace((prev) => ({
      ...prev,
      operators: (prev.operators || []).map((op) =>
        op.id === opId ? { ...op, ...patch } : op
      )
    }));
  };

  const handleDeleteOperator = (opId) => {
    commitWorkspace((prev) => ({
      ...prev,
      operators: (prev.operators || []).filter((op) => op.id !== opId),
      projects: (prev.projects || []).map((proj) => ({
        ...proj,
        spots: (proj.spots || []).map((sp) =>
          sp.operatorId === opId ? { ...sp, operatorId: '' } : sp
        )
      }))
    }));
  };

  const renderMainContent = () => {
    if (mode === 'show' && effectiveProject) {
      return (
        <ShowModeView
          project={effectiveProject}
          operators={workspace.operators}
          orderedCues={orderedCues}
          trackingByCue={trackingByCue}
          activeIndex={showCueIndex}
          onChangeIndex={setShowCueIndex}
        />
      );
    }

    if (activeView === 'import') {
      return (
        <ImportView
          activeProject={realActiveProject}
          existingProjects={workspace.projects}
          existingFolders={workspace.folders || []}
          operators={workspace.operators}
          onBack={() => setActiveView('projects')}
          onGoToBackups={() => {
            setOpenProjectsBackups(true);
            setActiveView('projects');
          }}
          onApplyStructuredImport={handleApplyStructuredImport}
          onApplySpotcueNewProject={handleApplySpotcuePackageNew}
          onApplySpotcueMergeIntoActive={handleApplySpotcueMergeIntoActive}
        />
      );
    }

    if (activeView === 'projects' || !effectiveProject) {
      return (
        <ProjectsLibraryView
          workspace={workspace}
          projects={workspace.projects}
          folders={workspace.folders || []}
          activeProjectId={workspace.activeProjectId}
          initialBackupsOpen={openProjectsBackups}
          onConsumeBackupsOpen={() => setOpenProjectsBackups(false)}
          onRestoreWorkspace={handleRestoreWorkspace}
          onOpenProject={handleOpenProject}
          onOpenNewModal={() => setNewProjectModalOpen(true)}
          onDeleteProject={handleDeleteProject}
          onDeleteProjects={handleDeleteProjects}
          onMoveProjectsToFolder={handleMoveProjectsToFolder}
          onImportSpotcue={handleImportSpotcue}
          onOpenImportView={() => setActiveView('import')}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
          onUpdateProjectMeta={handleUpdateProjectMeta}
          onDuplicateProject={handleDuplicateProject}
          onExportProjectSpotcue={handleExportProjectSpotcue}
        />
      );
    }

    if (activeView === 'cuesheet') {
      return (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <CueSheetTable
            project={effectiveProject}
            operators={workspace.operators}
            orderedCues={orderedCues}
            trackingByCue={trackingByCue}
            isReadOnly={isReadOnly}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
            sheetViewMode={sheetViewMode}
            onChangeSheetViewMode={setSheetViewMode}
            visibleSpotIds={visibleSpotIds}
            onChangeVisibleSpotIds={setVisibleSpotIds}
            inspectorOpen={inspectorOpen}
            onToggleInspector={() => setInspectorOpen((v) => !v)}
            selectedCueId={selectedCueId}
            selectedCueIds={effectiveSelectedCueIds}
            onSelectCue={handleSelectCue}
            onCollapseSelection={handleCollapseMultiSelection}
            onUpdateProject={updateActiveProject}
            onOpenFullSpotSetup={(spotId) => {
              setFocusSpotId(spotId);
              setFollowspotsTab('spots');
              setActiveView('followspots');
            }}
            onRenumberCues={handleRenumberCues}
            onAddSection={handleAddSection}
            onRenameSection={handleRenameSection}
            onToggleSectionCollapse={handleToggleSectionCollapse}
            onDeleteSection={handleDeleteSection}
            onAddCue={handleAddCue}
            onUpdateCue={handleUpdateCue}
            onUpdateSpotAction={handleUpdateSpotAction}
            onAddCharacterToCast={handleAddCharacterToCast}
            onAssignPerformerFromCue={handleAssignPerformerFromCue}
            onAddStagePosition={handleAddStagePosition}
            onDeleteCue={handleDeleteCue}
            onDuplicateCue={handleDuplicateCue}
            onReorderCue={handleReorderCue}
            renderTimelineSlot={() => (
              <CueTimelineView
                project={effectiveProject}
                operators={workspace.operators}
                orderedCues={orderedCues}
                trackingByCue={trackingByCue}
                visibleSpotIds={visibleSpotIds}
                selectedCueId={selectedCueId}
                selectedCueIds={effectiveSelectedCueIds}
                onSelectCue={handleSelectCue}
                onOpenCueInspector={handleInspectCue}
              />
            )}
          />

          <CueInspector
            isOpen={inspectorOpen}
            project={effectiveProject}
            operators={workspace.operators}
            orderedCues={orderedCues}
            selectedCueId={selectedCueId}
            selectedCueIds={effectiveSelectedCueIds}
            trackingByCue={trackingByCue}
            isReadOnly={isReadOnly}
            onSelectCue={handleSelectCue}
            onCollapseSelection={handleCollapseMultiSelection}
            onClose={() => setInspectorOpen(false)}
            onUpdateCue={handleUpdateCue}
            onUpdateSpotAction={handleUpdateSpotAction}
            onBatchUpdateCues={handleBatchUpdateCues}
            onBatchSelectSpotCommand={handleBatchSelectSpotCommand}
            onBatchUpdateSpotField={handleBatchUpdateSpotField}
            onAddCharacterToCast={handleAddCharacterToCast}
            onAssignPerformerFromCue={handleAssignPerformerFromCue}
            onAddStagePosition={handleAddStagePosition}
          />
        </div>
      );
    }

    if (activeView === 'followspots') {
      const handleAddFollowspot = () => {
        const currentSpots = effectiveProject.spots || [];
        const template = buildFollowspotFromPresets(
          currentSpots.length,
          '',
          workspace.appPreferences?.userDefaults || null
        );
        const existingNames = new Set(
          currentSpots.map((s) => String(s.name || '').trim().toLowerCase())
        );
        let num = currentSpots.length + 1;
        while (existingNames.has(`fs ${num}`)) {
          num += 1;
        }
        const usedAccents = new Set(
          currentSpots.map((s) => String(s.accent || '').trim().toLowerCase())
        );
        const freshAccent =
          SPOT_ACCENT_PALETTE.find((hex) => !usedAccents.has(hex.toLowerCase())) ||
          SPOT_ACCENT_PALETTE[currentSpots.length % SPOT_ACCENT_PALETTE.length];

        const prevSpot = currentSpots.length > 0 ? currentSpots[currentSpots.length - 1] : null;
        const nextSpot = {
          ...template,
          name: `FS ${num}`,
          accent: freshAccent,
          location: '',
          operatorId: '',
          boothNotes: '',
          powerCircuit: '',
          dmxAddress: '',
          ...(prevSpot
            ? {
                fixtureModel: prevSpot.fixtureModel || '',
                lensSetup: prevSpot.lensSetup || '',
                throwDistance: prevSpot.throwDistance || '',
                trimHeight: prevSpot.trimHeight || '',
                beamAngle: prevSpot.beamAngle || '',
                intercomChannel: prevSpot.intercomChannel || '',
                radioChannel: prevSpot.radioChannel || '',
                modifiers: normalizeSpotModifiers(prevSpot.modifiers).map((m) => ({ ...m })),
                modifiersPlacement:
                  prevSpot.modifiersPlacement === 'separate' ? 'separate' : 'color',
                defaultIntensity: prevSpot.defaultIntensity ?? '100',
                defaultSize: prevSpot.defaultSize ?? 'Half Body',
                defaultColor: prevSpot.defaultColor ?? 'Open',
                defaultModifiers: String(prevSpot.defaultModifiers || ''),
                beamSizes: deepClone(prevSpot.beamSizes || template.beamSizes),
                frames: (prevSpot.frames || template.frames).map((f) => ({
                  ...f,
                  id: generateId()
                }))
              }
            : {})
        };

        updateActiveProject((proj) => ({
          ...proj,
          spots: [...(proj.spots || []), nextSpot]
        }));
        setFocusSpotId(nextSpot.id);
      };

      return (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <ModuleHeader
            layout="split"
            title={t('nav.followspots')}
            subtitle={t('followspots.moduleSubtitle')}
            subTabs={[
              {
                value: 'spots',
                label: t('followspots.tabSpots'),
                count: (effectiveProject.spots || []).length
              },
              {
                value: 'crew',
                label: t('followspots.tabCrew'),
                count: (workspace.operators || []).length
              }
            ]}
            activeSubTab={followspotsTab}
            onChangeSubTab={setFollowspotsTab}
            actions={
              followspotsTab === 'spots' && !isReadOnly ? (
                <button
                  type="button"
                  onClick={handleAddFollowspot}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('followspots.addSpot')}</span>
                </button>
              ) : followspotsTab === 'crew' ? (
                <button
                  type="button"
                  onClick={() => {
                    const created = handleAddOperator();
                    if (created?.id) setFocusOperatorId(created.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('followspots.addOperator')}</span>
                </button>
              ) : null
            }
          />

          <div className="flex-1 flex min-h-0 overflow-hidden">
            {followspotsTab === 'spots' ? (
              <SpotsBoomerangTab
                project={effectiveProject}
                operators={workspace.operators}
                focusSpotId={focusSpotId}
                isReadOnly={isReadOnly}
                userDefaults={workspace.appPreferences?.userDefaults || null}
                onUpdateProject={updateActiveProject}
                onAddSpot={handleAddFollowspot}
                onQuickCreateOperator={(name) => handleAddOperator(name)}
                onJumpToCrew={() => {
                  const created = handleAddOperator();
                  if (created?.id) setFocusOperatorId(created.id);
                  setFollowspotsTab('crew');
                }}
              />
            ) : (
              <OperatorsCrewTab
                operators={workspace.operators}
                activeProject={effectiveProject}
                focusOperatorId={focusOperatorId}
                onAddOperator={handleAddOperator}
                onUpdateOperator={handleUpdateOperator}
                onDeleteOperator={handleDeleteOperator}
                onUpdateProject={updateActiveProject}
              />
            )}
          </div>
        </div>
      );
    }

    if (activeView === 'cast') {
      return (
        <CastConfigView
          project={effectiveProject}
          operators={workspace.operators}
          isReadOnly={isReadOnly}
          userDefaults={workspace.appPreferences?.userDefaults || null}
          onUpdateProject={updateActiveProject}
        />
      );
    }

    if (activeView === 'versions') {
      return (
        <VersionsView
          project={realActiveProject}
          isDirty={isDirty}
          previewVersionId={previewVersionId}
          onOpenSaveModal={() => setSaveModalOpen(true)}
          onPreviewVersion={(verId) => {
            setPreviewVersionId(verId);
            setActiveView('cuesheet');
          }}
          onRestoreVersion={handleRestoreVersion}
        />
      );
    }

    if (activeView === 'print') {
      return (
        <PrintExportView
          project={effectiveProject}
          operators={workspace.operators}
          orderedCues={orderedCues}
          trackingByCue={trackingByCue}
          designerName={workspace.appPreferences?.designerName || ''}
          isReadOnly={isReadOnly}
          userDefaults={workspace.appPreferences?.userDefaults || null}
          onUpdateProject={updateActiveProject}
          onRequestSeal={requestSealAndExport}
        />
      );
    }

    if (activeView === 'showSettings') {
      return (
        <ShowSettingsView
          project={effectiveProject}
          allProjects={workspace.projects}
          operators={workspace.operators}
          isReadOnly={isReadOnly}
          userDefaults={workspace.appPreferences?.userDefaults || null}
          onUpdateProject={updateActiveProject}
        />
      );
    }

    if (activeView === 'preferences') {
      return (
        <PreferencesView
          appPreferences={workspace.appPreferences}
          activeProject={realActiveProject}
          onUpdatePreferences={handleUpdatePreferences}
        />
      );
    }

    return null;
  };

  return (
    <div className="app-shell-print-reset h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <TopBar
        activeProject={effectiveProject}
        activeView={activeView}
        isDirty={isDirty}
        isSealed={isSealed}
        isPreviewingHistory={Boolean(previewVersion)}
        isReadOnly={isReadOnly}
        mode={mode}
        onOpenSaveModal={() => setSaveModalOpen(true)}
        onOpenExport={() => setActiveView('print')}
        onNavigateHome={() => setActiveView(effectiveProject ? 'cuesheet' : 'projects')}
        onOpenCast={() => setActiveView('cast')}
      />

      {mode === 'edit' && previewVersion && (
        <HistoryBanner
          version={previewVersion}
          onRestore={handleRestoreVersion}
          onExitPreview={() => setPreviewVersionId(null)}
        />
      )}

      <div className="app-shell-print-reset flex-1 flex min-h-0 overflow-hidden">
        {mode === 'edit' && (
          <Sidebar
            activeProject={effectiveProject}
            activeView={activeView}
            onSelectView={(v) => setActiveView(v)}
            collapsed={Boolean(workspace.appPreferences?.sidebarCollapsed)}
            onToggleCollapse={handleToggleSidebar}
            showTooltips={workspace.appPreferences?.showTooltips !== false}
          />
        )}

        <main className="app-shell-print-reset flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-zinc-950">
          {renderMainContent()}
        </main>
      </div>

      <StatusBar
        activeProject={effectiveProject}
        isPreviewingHistory={Boolean(previewVersion)}
        mode={mode}
        onChangeMode={(nextMode) => {
          if (nextMode === 'show' && previewVersion) return;
          if (nextMode === 'show' && selectedCueId) {
            const idx = orderedCues.findIndex((c) => c.id === selectedCueId);
            if (idx !== -1) setShowCueIndex(idx);
          }
          setMode(nextMode);
        }}
      />

      <SaveVersionModal
        isOpen={saveModalOpen}
        project={realActiveProject}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSaveVersion}
      />

      <ExportSealModal
        isOpen={sealModalState.open}
        project={realActiveProject}
        isDirty={isDirty}
        exportLabel={sealModalState.exportLabel}
        actionKind={sealModalState.actionKind}
        onClose={() =>
          setSealModalState({
            open: false,
            exportLabel: '',
            actionKind: 'print',
            onConfirmed: null
          })
        }
        onConfirmSeal={handleConfirmSeal}
        onConfirmDraft={handleConfirmDraftExport}
      />

      <NewProjectModal
        isOpen={newProjectModalOpen}
        existingProjects={workspace.projects}
        defaultVenue=""
        defaultSpotCount={
          resolveDefaultPresets(workspace.appPreferences?.userDefaults).newShow.spotCount
        }
        defaultFolder={
          resolveDefaultPresets(workspace.appPreferences?.userDefaults).newShow.defaultFolder
        }
        onClose={() => setNewProjectModalOpen(false)}
        onCreate={handleCreateProject}
        onSwitchToImport={() => {
          setNewProjectModalOpen(false);
          setActiveView('import');
        }}
      />
    </div>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState(() => loadWorkspace(createDemoWorkspace));
  const hydratedRef = useRef(false);
  const userEditedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    hydrateWorkspaceFromIndexedDB(workspace).then((idbWs) => {
      if (idbWs && !userEditedRef.current) {
        setWorkspace(idbWs);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMarkUserEdited = useCallback(() => {
    userEditedRef.current = true;
  }, []);

  const handleChangeLang = useCallback((nextLang) => {
    userEditedRef.current = true;
    setWorkspace((prev) => {
      const next = {
        ...prev,
        appPreferences: {
          ...prev.appPreferences,
          lang: nextLang
        }
      };
      saveWorkspace(next);
      return next;
    });
  }, []);

  return (
    <LangProvider
      lang={workspace.appPreferences?.lang || 'en'}
      onChangeLang={handleChangeLang}
    >
      <SpotCueShell
        workspace={workspace}
        setWorkspace={setWorkspace}
        onMarkUserEdited={handleMarkUserEdited}
      />
    </LangProvider>
  );
}
