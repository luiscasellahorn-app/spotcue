import React from 'react';
import {
  Table2,
  Users,
  Crosshair,
  History,
  Printer,
  SlidersHorizontal,
  FolderKanban,
  Settings2,
  HardDriveDownload,
  UserCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  Lock
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function Sidebar({
  activeProject,
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  onChangeCast,
  isReadOnly,
  isSealed,
  showTooltips = true
}) {
  const { lang, setLang, t } = useLang();

  const projectNav = [
    { id: 'cuesheet', label: t('nav.cueSheet'), icon: Table2 },
    { id: 'cast', label: t('nav.cast'), icon: Users },
    { id: 'followspots', label: t('nav.followspots'), icon: Crosshair },
    {
      id: 'versions',
      label: t('nav.versions'),
      icon: History,
      badge: activeProject?.currentVersion || t('app.draft'),
      locked: isSealed
    },
    { id: 'print', label: t('nav.printExport'), icon: Printer },
    { id: 'showSettings', label: t('nav.showSettings'), icon: SlidersHorizontal }
  ];

  const appNav = [
    { id: 'preferences', label: t('nav.preferences'), icon: Settings2 },
    { id: 'backups', label: t('nav.backups'), icon: HardDriveDownload },
    { id: 'account', label: t('nav.account'), icon: UserCircle2 }
  ];

  const navBtnClass = (isActive, disabled = false) =>
    `w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
      disabled
        ? 'text-zinc-600 cursor-not-allowed'
        : isActive
          ? 'bg-[#0A84FF]/15 text-[#409CFF] border border-[#0A84FF]/30'
          : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 border border-transparent'
    } ${collapsed ? 'justify-center px-0' : ''}`;

  return (
    <aside
      className={`no-print shrink-0 bg-zinc-900 border-r border-zinc-800 flex flex-col justify-between select-none transition-all duration-150 ${
        collapsed ? 'w-12' : 'w-[188px]'
      }`}
    >
      <div className="flex flex-col min-h-0 overflow-y-auto py-2 px-2 space-y-3">
        {/* Active Project Card / Header */}
        <div>
          <div
            className={`flex items-center mb-1.5 px-1 ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <span className="text-[10px] font-bold tracking-wider uppercase text-zinc-500">
                {t('app.activeProject')}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              title={
                showTooltips
                  ? collapsed
                    ? t('nav.expandSidebar')
                    : t('nav.collapseSidebar')
                  : undefined
              }
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-3.5 h-3.5" />
              ) : (
                <PanelLeftClose className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {activeProject && !collapsed && (
            <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-2 space-y-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-white shrink-0"
                  style={{ backgroundColor: activeProject.logoColor || '#0A84FF' }}
                >
                  {(activeProject.logoText || 'SC').slice(0, 2).toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-zinc-100 truncate">
                  {activeProject.title}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-zinc-500 shrink-0">{t('app.castLabel')}:</span>
                <select
                  value={activeProject.activeCast}
                  disabled={isReadOnly}
                  onChange={(e) => onChangeCast(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-[11px] text-zinc-200 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                >
                  {(activeProject.castGroups || []).map((cg) => (
                    <option key={cg} value={cg}>
                      {cg}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeProject && collapsed && (
            <div
              className="mx-auto w-7 h-7 rounded flex items-center justify-center text-[11px] font-black text-white"
              style={{ backgroundColor: activeProject.logoColor || '#0A84FF' }}
              title={`${activeProject.title} (${activeProject.activeCast})`}
            >
              {(activeProject.logoText || 'SC').slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Project Modules Navigation */}
        <nav className="space-y-0.5" aria-label="Show navigation">
          {projectNav.map((item) => {
            const Icon = item.icon;
            const disabled = !activeProject;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && onSelectView(item.id)}
                title={collapsed || showTooltips ? item.label : undefined}
                className={navBtnClass(isActive, disabled)}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <>
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {item.badge && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono tabular-nums text-zinc-300">
                        {item.badge}
                        {item.locked && <Lock className="w-2.5 h-2.5 text-emerald-400" />}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 pt-2">
          <button
            type="button"
            onClick={() => onSelectView('projects')}
            title={collapsed || showTooltips ? t('nav.projects') : undefined}
            className={navBtnClass(activeView === 'projects')}
          >
            <FolderKanban className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate flex-1 text-left">{t('nav.projects')}</span>}
          </button>
        </div>

        <div className="border-t border-zinc-800 pt-2 space-y-0.5">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-bold tracking-wider uppercase text-zinc-500">
              {t('app.accountApp')}
            </div>
          )}
          {appNav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                title={collapsed || showTooltips ? item.label : undefined}
                className={navBtnClass(activeView === item.id)}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Language Switcher (Never marks project as Edited) */}
      <div className="border-t border-zinc-800 p-2">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
            title={`Language: ${lang.toUpperCase()} (Switch EN/ES)`}
            className="w-8 h-8 mx-auto rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center justify-center text-[10px] font-mono font-bold text-zinc-100 transition-colors"
          >
            {lang.toUpperCase()}
          </button>
        ) : (
          <div className="flex items-center justify-between gap-1.5 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Globe className="w-3.5 h-3.5 text-zinc-500" />
              <span>EN/ES</span>
            </span>
            <div className="inline-flex rounded bg-zinc-900 border border-zinc-800 p-0.5">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  lang === 'en' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  lang === 'es' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                ES
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
