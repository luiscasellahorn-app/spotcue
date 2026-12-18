import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  createDemoWorkspace,
  createFollowspotTemplate,
  DEFAULT_BEAM_SIZES,
  DEFAULT_GLOBAL_COLS,
  DEFAULT_SPOT_COLS
} from './data/defaults.js';
import {
  loadWorkspace,
  saveWorkspace,
  generateId,
  importSpotcueProject
} from './utils/storage.js';
import {
  extractContent,
  computeIsDirty,
  applySaveVersion,
  applyAutoSeal,
  restoreVersionSnapshot,
  deepClone
} from './utils/versioning.js';
import { getOrderedCues } from './utils/tracking.js';
import { LangProvider, useLang } from './i18n/LangContext.jsx';
import TopBar from './components/layout/TopBar.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import HistoryBanner from './components/layout/HistoryBanner.jsx';
import ProjectsLibraryView from './components/views/ProjectsLibraryView.jsx';
import VersionsView from './components/views/VersionsView.jsx';
import SaveVersionModal from './components/modals/SaveVersionModal.jsx';
import ExportSealModal from './components/modals/ExportSealModal.jsx';
import NewProjectModal from './components/modals/NewProjectModal.jsx';

const MAX_UNDO_STEPS = 30;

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

function SpotCueShell({
  workspace,
  setWorkspace,
  onChangeLang
}) {
  const { t } = useLang();

  const [activeView, setActiveView] = useState(() =>
    workspace.activeProjectId ? 'cuesheet' : 'projects'
  );
  const [mode, setMode] = useState('edit'); // 'edit' | 'show'
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selectedCueId, setSelectedCueId] = useState(null);
  const [showCueIndex, setShowCueIndex] = useState(0);
  const [previewVersionId, setPreviewVersionId] = useState(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [sealModalState, setSealModalState] = useState({
    open: false,
    exportLabel: '',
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

  // Persist helper
  const commitWorkspace = useCallback(
    (updaterFn) => {
      setWorkspace((prev) => {
        const next = typeof updaterFn === 'function' ? updaterFn(prev) : updaterFn;
        saveWorkspace(next);
        return next;
      });
    },
    [setWorkspace]
  );

  // Mutates active project with optional Undo recording (never runs when read-only)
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
    if (!realActiveProject && activeView !== 'projects' && !['preferences', 'backups', 'account'].includes(activeView)) {
      setActiveView('projects');
    }
  }, [realActiveProject, activeView]);

  const orderedCues = useMemo(
    () => (effectiveProject ? getOrderedCues(effectiveProject) : []),
    [effectiveProject]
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
          setSealModalState({ open: false, exportLabel: '', onConfirmed: null });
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

      if ((mod && e.key.toLowerCase() === 'z' && e.shiftKey) || (mod && e.key.toLowerCase() === 'y')) {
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
    orderedCues.length,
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
    commitWorkspace
  ]);

  // Handlers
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

  const handleCreateProject = ({ title, venue, folder, logoText, logoColor, spotCount }) => {
    const spots = Array.from({ length: spotCount }, (_, i) => createFollowspotTemplate(i, ''));
    const secId = generateId();
    const cueId = generateId();
    const now = new Date().toISOString();

    const baseProject = {
      id: generateId(),
      folder,
      title,
      venue,
      logoText,
      logoColor,
      activeCast: 'Cast A',
      castGroups: ['Cast A', 'Cast B'],
      targetDisplayMode: 'character',
      defaultTimeMode: 'tc',
      intensityFormat: 'off_full',
      beamSizes: [...DEFAULT_BEAM_SIZES],
      globalWidth: 245,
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
          timeMode: 'tc',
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

  const handleOpenProject = (projectId) => {
    commitWorkspace((prev) => ({
      ...prev,
      activeProjectId: projectId
    }));
    setPreviewVersionId(null);
    setSelectedCueId(null);
    setShowCueIndex(0);
    setActiveView('cuesheet');
  };

  const handleImportSpotcue = (jsonText) => {
    const imported = importSpotcueProject(jsonText, workspace.projects, workspace.operators);
    commitWorkspace((prev) => ({
      ...prev,
      projects: [imported, ...prev.projects],
      activeProjectId: imported.id
    }));
    return imported;
  };

  const requestSealAndExport = (exportLabel, actionCallback) => {
    setSealModalState({
      open: true,
      exportLabel,
      onConfirmed: actionCallback
    });
  };

  const handleConfirmSeal = ({ tag }) => {
    if (!realActiveProject) return;
    const { sealedProject, sealedVersion } = applyAutoSeal(realActiveProject, { tag });
    commitWorkspace((prev) => {
      const idx = prev.projects.findIndex((p) => p.id === realActiveProject.id);
      if (idx === -1) return prev;
      const nextProjects = [...prev.projects];
      nextProjects[idx] = sealedProject;
      return { ...prev, projects: nextProjects };
    });
    const cb = sealModalState.onConfirmed;
    setSealModalState({ open: false, exportLabel: '', onConfirmed: null });
    if (typeof cb === 'function') {
      cb(sealedProject, sealedVersion);
    }
  };

  const handleChangeCast = (nextCast) => {
    updateActiveProject((proj) => ({
      ...proj,
      activeCast: nextCast
    }));
  };

  const renderMainContent = () => {
    if (mode === 'show' && effectiveProject) {
      return (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="bg-zinc-900 border border-rose-500/40 rounded-xl p-6 max-w-md space-y-2">
            <div className="text-xs font-mono text-rose-400 uppercase font-bold">
              {t('app.showMode')}
            </div>
            <div className="text-sm font-semibold text-zinc-100">
              {effectiveProject.title} · {orderedCues.length} cues
            </div>
            <p className="text-xs text-zinc-400">Cue Sheet & SHOW View arrive in Milestone 3.</p>
          </div>
        </div>
      );
    }

    if (activeView === 'projects' || !effectiveProject) {
      return (
        <ProjectsLibraryView
          projects={workspace.projects}
          activeProjectId={workspace.activeProjectId}
          onOpenProject={handleOpenProject}
          onOpenNewModal={() => setNewProjectModalOpen(true)}
          onDeleteProject={handleDeleteProject}
          onImportSpotcue={handleImportSpotcue}
          onBackToActive={() => setActiveView('cuesheet')}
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

    // Milestone 3/4/5 views placeholder during Milestone 2 build
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-center">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 max-w-md space-y-2">
          <div className="text-xs font-mono uppercase text-[#0A84FF] font-bold">
            {activeView}
          </div>
          <div className="text-sm font-semibold text-zinc-100">
            {effectiveProject.title} ({effectiveProject.currentVersion})
          </div>
          <p className="text-xs text-zinc-400">
            Module view ready for Milestone 3–5 implementation. Undo steps: {projectHistory.past.length}.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <TopBar
        activeProject={effectiveProject}
        isDirty={isDirty}
        isSealed={isSealed}
        isPreviewingHistory={Boolean(previewVersion)}
        mode={mode}
        onChangeMode={(nextMode) => {
          if (nextMode === 'show' && previewVersion) return;
          setMode(nextMode);
        }}
        onOpenSaveModal={() => setSaveModalOpen(true)}
        onNavigateHome={() => setActiveView(effectiveProject ? 'cuesheet' : 'projects')}
      />

      {mode === 'edit' && previewVersion && (
        <HistoryBanner
          version={previewVersion}
          onRestore={handleRestoreVersion}
          onExitPreview={() => setPreviewVersionId(null)}
        />
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {mode === 'edit' && (
          <Sidebar
            activeProject={effectiveProject}
            activeView={activeView}
            onSelectView={(v) => setActiveView(v)}
            collapsed={Boolean(workspace.appPreferences?.sidebarCollapsed)}
            onToggleCollapse={handleToggleSidebar}
            onChangeCast={handleChangeCast}
            isReadOnly={isReadOnly}
            isSealed={isSealed}
            showTooltips={workspace.appPreferences?.showTooltips !== false}
          />
        )}

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-zinc-950">
          {renderMainContent()}
        </main>
      </div>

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
        onClose={() => setSealModalState({ open: false, exportLabel: '', onConfirmed: null })}
        onConfirmSeal={handleConfirmSeal}
      />

      <NewProjectModal
        isOpen={newProjectModalOpen}
        existingProjects={workspace.projects}
        defaultVenue={workspace.appPreferences?.defaultVenue || ''}
        onClose={() => setNewProjectModalOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState(() => loadWorkspace(createDemoWorkspace));

  const handleChangeLang = useCallback((nextLang) => {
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
        onChangeLang={handleChangeLang}
      />
    </LangProvider>
  );
}
