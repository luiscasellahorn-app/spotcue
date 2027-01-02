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
  PanelLeftOpen
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function Sidebar({
  activeProject,
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  showTooltips = true
}) {
  const { t } = useLang();

  const projectNav = [
    { id: 'cuesheet', label: t('nav.cueSheet'), icon: Table2 },
    { id: 'followspots', label: t('nav.followspots'), icon: Crosshair },
    { id: 'cast', label: t('nav.cast'), icon: Users },
    { id: 'showSettings', label: t('nav.showSettings'), icon: SlidersHorizontal },
    { id: 'print', label: t('nav.printExport'), icon: Printer },
    {
      id: 'versions',
      label: t('nav.versions'),
      icon: History,
      badge: activeProject?.currentVersion || t('app.draft')
    }
  ];

  const appNav = [
    { id: 'preferences', label: t('nav.preferences'), icon: Settings2 },
    { id: 'backups', label: t('nav.backups'), icon: HardDriveDownload },
    { id: 'account', label: t('nav.account'), icon: UserCircle2 }
  ];

  const navBtnClass = (isActive, disabled = false) =>
    `w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60 ${
      disabled
        ? 'text-zinc-600 cursor-not-allowed'
        : isActive
          ? 'bg-[#0A84FF]/15 text-[#409CFF] border border-[#0A84FF]/30'
          : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 border border-transparent'
    } ${collapsed ? 'justify-center px-0' : ''}`;

  return (
    <aside
      className={`no-print shrink-0 bg-zinc-900 border-r border-zinc-800 flex flex-col select-none transition-all duration-150 ${
        collapsed ? 'w-12' : 'w-[176px]'
      }`}
    >
      <div className="flex flex-col min-h-0 overflow-y-auto py-2 px-2 space-y-2.5">
        {/* Compact Show Section Header + Collapse Toggle */}
        <div
          className={`flex items-center px-1 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!collapsed && (
            <span className="text-[10px] font-bold tracking-wider uppercase text-zinc-500">
              {t('app.showSection')}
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
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Project Modules Navigation */}
        <nav className="space-y-0.5" aria-label={t('nav.showNavAria')}>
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
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono tabular-nums text-zinc-300">
                        {item.badge}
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
            const isActive =
              activeView === item.id ||
              (item.id === 'preferences' && activeView === 'userDefaults');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                title={collapsed || showTooltips ? item.label : undefined}
                className={navBtnClass(isActive)}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
