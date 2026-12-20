import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Save, Printer, ChevronDown, Users, ArrowRight } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { sanitizeOperatorForPublic, formatPublicOperatorLabel } from '../../utils/privacy.js';
import { getAvailableCastNames } from '../../utils/castModel.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';

export default function TopBar({
  activeProject,
  operators = [],
  activeView = '',
  isDirty,
  isSealed,
  isPreviewingHistory,
  isReadOnly = false,
  mode,
  onOpenSaveModal,
  onOpenExport,
  onNavigateHome,
  onUpdateProject,
  onOpenCast
}) {
  const { t } = useLang();
  const [preShowOpen, setPreShowOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 36, left: 16 });
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const isShowMode = mode === 'show';

  useEffect(() => {
    if (!preShowOpen) return;
    const updatePos = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - 336));
      setCoords({ top: rect.bottom + 6, left });
    };
    updatePos();

    const handleOutside = (e) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const inPopover = popoverRef.current && popoverRef.current.contains(e.target);
      const inSelectPortal =
        e.target instanceof Element && Boolean(e.target.closest('[data-spotcue-select-portal]'));
      if (!inTrigger && !inPopover && !inSelectPortal) {
        setPreShowOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setPreShowOpen(false);
    };
    window.addEventListener('resize', updatePos);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', updatePos);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [preShowOpen]);

  useEffect(() => {
    if (isShowMode || isPreviewingHistory) {
      setPreShowOpen(false);
    }
  }, [isShowMode, isPreviewingHistory]);

  let borderClasses =
    'border-b border-zinc-800/95 shadow-[0_1px_0_rgba(255,255,255,0.03),0_4px_12px_rgba(0,0,0,0.4)]';
  if (isShowMode) {
    borderClasses = 'border-b-2 border-rose-500 shadow-[0_1px_14px_rgba(244,63,94,0.32)]';
  } else if (isDirty && !isPreviewingHistory && activeProject) {
    borderClasses = 'border-b border-amber-400 shadow-[0_1px_12px_rgba(251,191,36,0.22)]';
  }

  const publicOperators = operators.map((o) => sanitizeOperatorForPublic(o));
  const operatorOptions = [
    { value: '', label: `— ${t('print.unassignedOp')} —` },
    ...publicOperators.map((op) => ({
      value: op.id,
      label: formatPublicOperatorLabel(op, '')
    }))
  ];

  const castGroups = getAvailableCastNames(activeProject);
  const canEditPreShow = Boolean(activeProject && onUpdateProject && !isReadOnly && !isShowMode && !isPreviewingHistory);

  return (
    <header
      className={`no-print h-11 shrink-0 bg-zinc-950 px-4 flex items-center justify-between select-none z-30 transition-colors ${borderClasses}`}
    >
      {/* Left: SpotCue wordmark + Active Project Identity + Grouped Status/Save/Export */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-black text-[15px] tracking-tight text-white hover:text-zinc-200 transition-colors shrink-0"
          title={t('app.tagline')}
        >
          {t('app.name')}
        </button>

        {activeProject ? (
          <>
            <span className="h-4 w-px bg-zinc-800 shrink-0" />
            <div className="flex items-center gap-2.5 min-w-0">
              <ProjectAvatar
                logoImage={activeProject.logoImage}
                logoText={activeProject.logoText}
                logoColor={activeProject.logoColor}
                sizeClass="w-5 h-5"
              />
              <span className="text-[13.5px] font-bold text-zinc-100 truncate max-w-[180px] sm:max-w-[260px]">
                {activeProject.title}
              </span>
              {activeProject.venue && (
                <span className="hidden md:inline text-xs font-normal text-zinc-400 truncate max-w-[200px]">
                  {activeProject.venue}
                </span>
              )}

              {/* Pre-Show Check Interactive Cast Pill */}
              {canEditPreShow ? (
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={() => setPreShowOpen((v) => !v)}
                  title={t('preShow.title')}
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold transition-colors shrink-0 ${
                    preShowOpen
                      ? 'bg-[#0A84FF]/20 border-[#0A84FF] text-white'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/90 text-zinc-200'
                  }`}
                >
                  <span>{activeProject.activeCast}</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>
              ) : (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700/90 text-[11px] font-semibold text-zinc-200 shrink-0">
                  {activeProject.activeCast}
                </span>
              )}

              {/* Version as clean plain monospace text */}
              <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-zinc-400 shrink-0">
                <span>{activeProject.currentVersion || t('app.draft')}</span>
                {isSealed && <Lock className="w-3 h-3 text-emerald-400" />}
              </span>

              {/* Saved/Edited + Save + Export grouped right next to version */}
              {!isShowMode && !isPreviewingHistory && (
                <>
                  <span className="h-4 w-px bg-zinc-800 shrink-0 mx-0.5" />
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${
                      isDirty ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isDirty ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    {isDirty ? t('app.edited') : t('app.saved')}
                  </span>

                  <button
                    type="button"
                    onClick={onOpenSaveModal}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors shrink-0 ${
                      isDirty
                        ? 'bg-[#0A84FF] hover:bg-[#409CFF] text-white shadow-sm'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800'
                    }`}
                    title="Save version (⌘S / Ctrl+S)"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t('app.save')}</span>
                  </button>

                  {onOpenExport && (
                    <button
                      type="button"
                      onClick={onOpenExport}
                      title={t('app.exportTooltip')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors shrink-0 ${
                        activeView === 'print'
                          ? 'bg-zinc-800 text-white border-zinc-600'
                          : 'bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800/90'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t('app.exportBtn')}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-500 ml-1">{t('app.noActiveProject')}</span>
        )}
      </div>

      {/* Right spacer */}
      <div className="shrink-0" />

      {/* Portaled Pre-Show Check Popover */}
      {preShowOpen &&
        activeProject &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9990
            }}
            className="w-80 rounded-xl bg-zinc-900 border border-zinc-700 shadow-2xl p-3.5 space-y-3 text-xs"
          >
            <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-2">
              <div>
                <div className="font-bold text-zinc-100 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#0A84FF]" />
                  <span>{t('preShow.title')}</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">{t('preShow.subtitle')}</p>
              </div>
            </div>

            {/* Active Cast */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('preShow.tonightCast')}
              </label>
              {castGroups.length <= 3 ? (
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={activeProject.activeCast}
                  onChange={(val) =>
                    onUpdateProject((proj) => ({ ...proj, activeCast: val }))
                  }
                  options={castGroups.map((cg) => ({ value: cg, label: cg }))}
                />
              ) : (
                <SelectPopover
                  size="sm"
                  value={activeProject.activeCast}
                  onChange={(val) =>
                    onUpdateProject((proj) => ({ ...proj, activeCast: val }))
                  }
                  options={castGroups.map((cg) => ({ value: cg, label: cg }))}
                />
              )}
            </div>

            {/* Target Display Mode */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('cast.targetDisplayMode')}
              </label>
              <SegmentedControl
                fullWidth
                size="sm"
                value={activeProject.targetDisplayMode || 'character'}
                onChange={(val) =>
                  onUpdateProject((proj) => ({ ...proj, targetDisplayMode: val }))
                }
                options={[
                  { value: 'character', label: t('cast.modeCharacter') },
                  { value: 'actor', label: t('cast.modeActor') },
                  { value: 'both', label: t('cast.modeBoth') }
                ]}
              />
            </div>

            {/* Booth Operators */}
            <div className="space-y-1.5 border-t border-zinc-800 pt-2.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('preShow.tonightOperators')}
              </label>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                {(activeProject.spots || []).map((spot) => (
                  <div key={spot.id} className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: spot.accent }}
                    />
                    <span className="font-bold text-zinc-200 w-12 shrink-0 truncate">
                      {spot.name}
                    </span>
                    <SelectPopover
                      size="sm"
                      className="flex-1 min-w-0"
                      value={spot.operatorId || ''}
                      onChange={(val) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          spots: (proj.spots || []).map((s) =>
                            s.id === spot.id ? { ...s, operatorId: val } : s
                          )
                        }))
                      }
                      options={operatorOptions}
                    />
                  </div>
                ))}
              </div>
            </div>

            {onOpenCast && (
              <div className="border-t border-zinc-800 pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setPreShowOpen(false);
                    onOpenCast();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#60A5FA] hover:text-white transition-colors"
                >
                  <span>{t('preShow.openCastModule').replace(/\s*→$/, '')}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </header>
  );
}
