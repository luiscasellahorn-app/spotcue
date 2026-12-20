import React from 'react';
import { Eye, Flag, ChevronLeft, Play, Radio } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  COMMANDS_META,
  findFrameForCode,
  formatFrameLabel,
  formatTargetDisplay,
  hasActiveFrost
} from '../../utils/tracking.js';
import { getIntensityThermalClass } from '../../utils/intensity.js';
import { sanitizeOperatorForPublic, formatPublicOperatorLabel } from '../../utils/privacy.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

export default function ShowModeView({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  activeIndex = 0,
  onChangeIndex
}) {
  const { t, translateBeamSize } = useLang();

  if (!project || orderedCues.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-zinc-400 text-sm">
        {t('cueSheet.emptySheet')}
      </div>
    );
  }

  const safeIndex = Math.max(0, Math.min(orderedCues.length - 1, activeIndex));
  const activeCue = orderedCues[safeIndex];
  const nextCue = safeIndex + 1 < orderedCues.length ? orderedCues[safeIndex + 1] : null;
  const upcomingQueue = orderedCues.slice(safeIndex + 2, safeIndex + 6);

  const opById = new Map(operators.map((o) => [o.id, sanitizeOperatorForPublic(o)]));

  const sectionTitle =
    (project.sections || []).find((s) => s.id === activeCue.sectionId)?.title || '';

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 select-none overflow-hidden">
      {/* Subtle Live Operation Hint */}
      <div className="px-4 py-1 bg-rose-950/30 border-b border-rose-500/30 flex items-center justify-between text-[11px] font-mono text-rose-300 shrink-0">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>{t('showMode.readOnlyHint')}</span>
        </span>
        <span>
          {sectionTitle} ·{' '}
          {t('showMode.cueCounter', { current: safeIndex + 1, total: orderedCues.length })}
        </span>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* ACTIVE CUE PANEL */}
        <div
          className={`rounded-xl border-2 p-4 bg-zinc-900 space-y-4 ${
            activeCue.flag === 'critical'
              ? 'border-rose-500'
              : activeCue.flag === 'attention'
                ? 'border-amber-400'
                : 'border-zinc-700'
          }`}
        >
          {/* Active Cue Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                {t('showMode.activeCue')}:
              </span>
              <span className="font-mono font-black text-3xl tabular-nums text-white">
                Q {activeCue.num}
              </span>
              {activeCue.timecode && (
                <span
                  className={`px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 font-mono text-sm font-bold tabular-nums ${
                    activeCue.timeMode === 'tc' ? 'text-[#4ADE80]' : 'text-zinc-100'
                  }`}
                >
                  {activeCue.timecode} {(activeCue.timeMode || 'tc').toUpperCase()}
                </span>
              )}
              {activeCue.isVisual && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300 text-xs font-bold">
                  <Eye className="w-3.5 h-3.5" />
                  <span>VISUAL</span>
                </span>
              )}
              {activeCue.flag && activeCue.flag !== 'none' && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold uppercase ${
                    activeCue.flag === 'critical'
                      ? 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                      : 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{activeCue.flag}</span>
                </span>
              )}
            </div>

            {activeCue.lxQ && (
              <span className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-700 font-mono text-sm font-bold text-zinc-200">
                LX {activeCue.lxQ}
              </span>
            )}
          </div>

          {(activeCue.trigger || activeCue.notes) && (
            <div className="space-y-1">
              {activeCue.trigger && (
                <div className="text-base font-semibold text-zinc-100">{activeCue.trigger}</div>
              )}
              {activeCue.notes && (
                <div className="text-xs text-amber-200/90 bg-zinc-950/70 border border-zinc-800 rounded px-2.5 py-1.5">
                  {activeCue.notes}
                </div>
              )}
            </div>
          )}

          {/* Followspot Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(project.spots || []).map((spot) => {
              const cell = trackingByCue[activeCue.id]?.[spot.id] || {};
              const action = activeCue.spots?.[spot.id] || {};
              const eff = cell.effective || {};
              const cmd = action.cmd || '';
              const meta = cmd ? COMMANDS_META[cmd] : null;
              const isIdle = !cmd && !cell.isTracked;

              const targetFmt = formatTargetDisplay(
                action.target || eff.target || '',
                project.characters || [],
                project.activeCast,
                project.targetDisplayMode || 'character',
                t('cast.unassignedActor')
              );

              const colorCode = action.color || eff.color || '';
              const modStr =
                String(action.modifiers || '').toUpperCase() === 'NONE'
                  ? ''
                  : action.modifiers || eff.modifiers || '';
              const frameObj = findFrameForCode(spot, colorCode);
              const frameStr =
                colorCode || modStr ? formatFrameLabel(spot, colorCode, modStr) : '';
              const sizeStr = action.size || eff.size || '';
              const posStr = action.pos || eff.pos || '';
              const intStr = action.intensity || eff.intensity || '';
              const op = spot.operatorId ? opById.get(spot.operatorId) : null;

              return (
                <div
                  key={spot.id}
                  style={{ borderTopColor: spot.accent }}
                  className={`rounded-xl border border-zinc-800 border-t-[3px] p-3.5 flex flex-col justify-between gap-2.5 text-left ${
                    isIdle ? 'bg-zinc-950/60 opacity-65' : 'bg-zinc-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spot.accent }}
                      />
                      <span className="font-bold text-sm text-zinc-100 truncate">
                        {spot.name}
                      </span>
                    </div>
                    {op && (
                      <span className="text-[11px] text-zinc-400 truncate">
                        {formatPublicOperatorLabel(op, '')}
                      </span>
                    )}
                  </div>

                  {isIdle ? (
                    <div className="py-5 text-center font-mono text-xs text-zinc-600">
                      — {t('showMode.noAction')} —
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Command Badge */}
                      <div className="flex items-center justify-between gap-2">
                        {meta ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-bold ${meta.badgeClass}`}
                          >
                            <CommandIcon cmd={cmd} className="w-3.5 h-3.5" />
                            <span>{t(`commands.${cmd}`)}</span>
                            {action.time && (
                              <span className="font-mono opacity-85">{action.time}</span>
                            )}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-xs font-medium text-zinc-400 italic">
                            {t('showMode.tracked')}
                          </span>
                        )}

                        {intStr && (
                          <span
                            className={`font-mono text-lg font-black tabular-nums ${getIntensityThermalClass(
                              intStr
                            )}`}
                          >
                            {intStr}
                          </span>
                        )}
                      </div>

                      {/* Target + POS */}
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {targetFmt.display || '—'}
                        </span>
                        {posStr && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 font-mono text-xs font-bold text-zinc-200 shrink-0">
                            {posStr}
                          </span>
                        )}
                      </div>

                      {/* Size + Frame */}
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-300">
                        <span className="truncate">
                          {sizeStr ? translateBeamSize(sizeStr) : '—'}
                        </span>
                        {frameStr && (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold shrink-0">
                            {(frameObj || hasActiveFrost(spot, frameObj || colorCode, modStr)) && (
                              <FrameSwatch
                                hex={frameObj?.hex || '#E2E8F0'}
                                diffused={hasActiveFrost(spot, frameObj || colorCode, modStr)}
                                sizeClass="w-2.5 h-2.5"
                              />
                            )}
                            <span>{frameStr}</span>
                          </span>
                        )}
                      </div>

                      {action.spotNotes && (
                        <div className="text-[11px] text-amber-200/90 bg-zinc-900 border border-zinc-800 rounded px-2 py-1">
                          {action.spotNotes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* UP NEXT / STANDBY */}
        <div className="rounded-xl border border-amber-500/30 bg-zinc-900/90 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono font-bold uppercase text-amber-400">
                {t('showMode.upNext')}:
              </span>
              {nextCue ? (
                <>
                  <span className="font-mono font-black text-sm text-zinc-100">
                    Q {nextCue.num}
                  </span>
                  {nextCue.timecode && (
                    <span
                      className={`font-mono text-xs ${
                        nextCue.timeMode === 'tc' ? 'text-[#4ADE80]' : 'text-zinc-200'
                      }`}
                    >
                      [{nextCue.timecode} {(nextCue.timeMode || 'tc').toUpperCase()}]
                    </span>
                  )}
                  {nextCue.isVisual && <Eye className="w-3.5 h-3.5 text-sky-300" />}
                  <span className="text-zinc-200 font-medium">{nextCue.trigger}</span>
                </>
              ) : (
                <span className="text-zinc-500 italic">{t('showMode.endOfShow')}</span>
              )}
            </div>
          </div>

          {nextCue && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(project.spots || []).map((spot) => {
                const cell = trackingByCue[nextCue.id]?.[spot.id];
                const act = nextCue.spots?.[spot.id] || {};
                const eff = cell?.effective || {};
                const cmd = act.cmd || '';
                const summaryTarget = formatTargetDisplay(
                  act.target || eff.target || '',
                  project.characters || [],
                  project.activeCast,
                  project.targetDisplayMode || 'character',
                  t('cast.unassignedActor')
                ).display;

                return (
                  <div
                    key={spot.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: spot.accent }}
                    />
                    <span className="font-bold text-zinc-200">{spot.name}:</span>
                    {cmd ? (
                      <span className={`font-semibold ${COMMANDS_META[cmd]?.textClass || 'text-zinc-200'}`}>
                        [{t(`commands.${cmd}`)}] {summaryTarget} {act.pos || ''} {act.intensity || ''}
                      </span>
                    ) : cell?.isTracked ? (
                      <span className="text-zinc-400 italic">
                        ↳ track {summaryTarget} · {eff.pos} · {eff.intensity}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* UPCOMING QUEUE */}
        {upcomingQueue.length > 0 && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-3.5 py-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-mono font-bold uppercase text-zinc-500 mr-1">
              {t('showMode.upcomingQueue')}:
            </span>
            {upcomingQueue.map((q) => {
              const idx = orderedCues.findIndex((c) => c.id === q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  className="px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 font-mono text-zinc-300 transition-colors"
                >
                  Q {q.num} {q.timecode ? `(${q.timecode})` : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Calling Controls */}
      <div className="h-16 shrink-0 border-t border-zinc-800 bg-zinc-900 px-4 flex items-center justify-center gap-4">
        <button
          type="button"
          disabled={safeIndex <= 0}
          onClick={() => onChangeIndex(Math.max(0, safeIndex - 1))}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-sm font-bold text-zinc-100 disabled:opacity-35 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{t('showMode.prev')} (↑)</span>
        </button>

        <button
          type="button"
          disabled={safeIndex >= orderedCues.length - 1}
          onClick={() => onChangeIndex(Math.min(orderedCues.length - 1, safeIndex + 1))}
          className="inline-flex items-center gap-2 px-8 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-black tracking-wide text-white shadow-lg disabled:opacity-35 transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{t('showMode.goNext')} (Space)</span>
        </button>
      </div>
    </div>
  );
}
