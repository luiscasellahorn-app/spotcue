import React, { useState, useMemo } from 'react';
import { createDemoWorkspace, ALL_GEL_CATALOG } from './data/defaults.js';
import { loadWorkspace, saveWorkspace } from './utils/storage.js';
import { computeProjectTracking } from './utils/tracking.js';
import { computeIsDirty } from './utils/versioning.js';
import { isBirthdayUpcoming } from './utils/privacy.js';
import { LangProvider, useLang } from './i18n/LangContext.jsx';

function BootstrapShell({ workspace, onToggleLang }) {
  const { lang, t } = useLang();
  const activeProject = useMemo(
    () => workspace.projects.find((p) => p.id === workspace.activeProjectId) || workspace.projects[0],
    [workspace]
  );
  const tracking = useMemo(() => computeProjectTracking(activeProject), [activeProject]);
  const isDirty = useMemo(() => computeIsDirty(activeProject), [activeProject]);
  const birthdayCount = useMemo(
    () => workspace.operators.filter((op) => isBirthdayUpcoming(op.birthday)).length,
    [workspace.operators]
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight">{t('app.name')}</h1>
            <p className="text-xs text-zinc-400">{t('app.tagline')}</p>
          </div>
          <button
            type="button"
            onClick={() => onToggleLang(lang === 'en' ? 'es' : 'en')}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-mono"
          >
            {lang.toUpperCase()}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
          <div className="bg-zinc-950 border border-zinc-800 rounded p-3">
            <div className="text-zinc-500">Active Project</div>
            <div className="text-zinc-100 font-semibold mt-1">{activeProject?.title}</div>
            <div className="text-emerald-400 mt-0.5">
              {activeProject?.currentVersion} · {isDirty ? t('app.edited') : t('app.saved')}
            </div>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded p-3">
            <div className="text-zinc-500">Offline Catalogs & Crew</div>
            <div className="text-zinc-100 font-semibold mt-1">
              {ALL_GEL_CATALOG.length} filters · {Object.keys(tracking).length} cues
            </div>
            <div className="text-amber-300 mt-0.5">
              {workspace.operators.length} crew · {birthdayCount} upcoming 🎂
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [workspace, setWorkspace] = useState(() => loadWorkspace(createDemoWorkspace));

  const handleChangeLang = (nextLang) => {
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
  };

  return (
    <LangProvider lang={workspace.appPreferences?.lang || 'en'} onChangeLang={handleChangeLang}>
      <BootstrapShell workspace={workspace} onToggleLang={handleChangeLang} />
    </LangProvider>
  );
}
