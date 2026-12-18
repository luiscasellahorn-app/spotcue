import React from 'react';
import { Lock, Eye } from 'lucide-react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  formatFrameLabel,
  formatTargetDisplay,
  findFrameForCode
} from '../../utils/tracking.js';
import { sanitizeOperatorForPublic, formatPublicOperatorLabel } from '../../utils/privacy.js';

export default function PrintSheetPreview({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  docType = 'master',
  selectedSpotId = '',
  individualMode = 'compact',
  paperSize = 'a4',
  orientation = 'landscape',
  fontScale = 'normal',
  exportLang = 'en',
  designerName = ''
}) {
  if (!project) return null;

  const te = (key, vars) => translateWithDict(exportLang, key, vars);
  const unassignedLabel = te('cast.unassignedActor');

  const safeOpById = new Map(
    operators.map((op) => [op.id, sanitizeOperatorForPublic(op)])
  );

  const curVer = (project.versions || []).find((v) => v.id === project.currentVersionId);
  const isSealed = Boolean(curVer?.isSealed);

  const targetSpot =
    docType === 'individual'
      ? (project.spots || []).find((s) => s.id === selectedSpotId) || project.spots?.[0]
      : null;

  const textSizeClass =
    fontScale === 'compact'
      ? 'text-[9.5px] leading-tight'
      : fontScale === 'large'
        ? 'text-[12px] leading-snug'
        : 'text-[10.5px] leading-snug';

  const paperWidthClass =
    orientation === 'landscape'
      ? paperSize === 'letter'
        ? 'max-w-[1060px]'
        : 'max-w-[1100px]'
      : paperSize === 'letter'
        ? 'max-w-[780px]'
        : 'max-w-[760px]';

  const printedDate = new Date().toLocaleDateString(exportLang === 'es' ? 'es-ES' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const renderSpotCellSummary = (cue, spot) => {
    const cell = trackingByCue[cue.id]?.[spot.id] || {};
    const act = cue.spots?.[spot.id] || {};
    const eff = cell.effective || {};
    const cmd = act.cmd || '';

    if (!cmd && !cell.isTracked) {
      return <span className="text-zinc-400">—</span>;
    }

    const rawTarget = act.target || (cell.isTracked || cmd === 'adjust' ? eff.target : '');
    const targetDisplay = formatTargetDisplay(
      rawTarget,
      project.characters || [],
      project.activeCast,
      project.targetDisplayMode || 'character',
      unassignedLabel
    ).display;

    const pos = act.pos || (cell.isTracked || cmd === 'adjust' ? eff.pos : '');
    const intensity = act.intensity || (cell.isTracked || cmd === 'adjust' ? eff.intensity : '');
    const sizeRaw = act.size || (cell.isTracked || cmd === 'adjust' ? eff.size : '');
    const size = sizeRaw ? translateBeamSize(sizeRaw, exportLang) : '';
    const colorCode = act.color || (cell.isTracked || cmd === 'adjust' ? eff.color : '');
    const colorLabel = colorCode ? formatFrameLabel(spot, colorCode) : '';
    const frameObj = findFrameForCode(spot, colorCode);

    return (
      <div className="space-y-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="font-bold text-zinc-900">
            {cmd ? te(`commands.${cmd}`) : `↳ ${te('commands.track')}`}
          </span>
          {act.time && <span className="font-mono text-zinc-600">{act.time}</span>}
        </div>
        {targetDisplay && <div className="font-semibold text-zinc-900">{targetDisplay}</div>}
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[9px] text-zinc-700">
          {pos && <span>{pos}</span>}
          {intensity && <span className="font-bold">{intensity}</span>}
          {size && <span className="font-sans">{size}</span>}
          {colorLabel && (
            <span className="inline-flex items-center gap-0.5">
              {frameObj && (
                <span
                  className="inline-block w-2 h-2 border border-zinc-400"
                  style={{ backgroundColor: frameObj.hex }}
                />
              )}
              <span>{colorLabel}</span>
            </span>
          )}
        </div>
        {act.spotNotes && (
          <div className="text-[9px] italic text-zinc-600">{act.spotNotes}</div>
        )}
      </div>
    );
  };

  const individualRowsForSection = (sectionCues) => {
    if (!targetSpot) return [];
    if (individualMode === 'aligned') return sectionCues;
    return sectionCues.filter((cue) => {
      const act = cue.spots?.[targetSpot.id];
      return act && (act.cmd || act.target || act.pos || act.intensity || act.color || act.spotNotes);
    });
  };

  const targetOp = targetSpot?.operatorId ? safeOpById.get(targetSpot.operatorId) : null;

  return (
    <div
      className={`print-sheet-root mx-auto w-full ${paperWidthClass} bg-white text-zinc-950 rounded-lg shadow-2xl border border-zinc-300 p-6 ${textSizeClass}`}
    >
      {/* Sheet Header */}
      <div className="border-b-2 border-zinc-900 pb-3 mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded flex items-center justify-center text-sm font-black text-white shrink-0"
            style={{ backgroundColor: project.logoColor || '#0A84FF' }}
          >
            {(project.logoText || 'SC').slice(0, 2).toUpperCase()}
          </span>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
              SpotCue · {docType === 'master' ? te('print.sheetTitleMaster') : te('print.sheetTitleIndividual')}
            </div>
            <h2 className="text-lg font-black tracking-tight text-zinc-950">
              {project.title}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[10px] font-mono">
          <div>
            <span className="text-zinc-500 block">{te('print.metaVenue')}</span>
            <span className="font-bold text-zinc-900">{project.venue || '—'}</span>
          </div>
          <div>
            <span className="text-zinc-500 block">{te('print.metaCast')}</span>
            <span className="font-bold text-zinc-900">{project.activeCast}</span>
          </div>
          <div>
            <span className="text-zinc-500 block">{te('print.metaVersion')}</span>
            <span className="inline-flex items-center gap-1 font-bold text-zinc-900">
              <span>{project.currentVersion || 'Draft'}</span>
              {isSealed && <Lock className="w-2.5 h-2.5 text-emerald-700" />}
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block">{te('print.metaDate')}</span>
            <span className="font-bold text-zinc-900">{printedDate}</span>
          </div>
        </div>
      </div>

      {/* Individual Spot Technical Header & Boomerang */}
      {docType === 'individual' && targetSpot && (
        <div className="mb-4 rounded border border-zinc-300 bg-zinc-50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: targetSpot.accent }}
              />
              <span className="text-sm font-black text-zinc-950">
                {targetSpot.name} · {targetSpot.location || '—'}
              </span>
            </div>
            <div className="text-xs font-mono">
              <span className="text-zinc-500 mr-1">{te('print.metaOperator')}:</span>
              <span className="font-bold text-zinc-950">
                {formatPublicOperatorLabel(targetOp, te('print.unassignedOp'))}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            <div>
              <span className="text-zinc-500 font-semibold">{te('print.metaFixture')}: </span>
              <span className="text-zinc-900">{targetSpot.fixtureModel || '—'}</span>
            </div>
            <div>
              <span className="text-zinc-500 font-semibold">{te('print.metaOptics')}: </span>
              <span className="text-zinc-900">{targetSpot.lensSetup || '—'}</span>
            </div>
            <div>
              <span className="text-zinc-500 font-semibold">{te('print.metaBoothNotes')}: </span>
              <span className="text-zinc-900">{targetSpot.boothNotes || '—'}</span>
            </div>
          </div>

          <div className="pt-1">
            <div className="text-[9px] font-mono uppercase font-bold text-zinc-500 mb-1">
              {te('print.boomerangLegend')}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(targetSpot.frames || []).map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-zinc-300 bg-white font-mono text-[9.5px]"
                >
                  <span className="font-bold text-zinc-500">{f.slot}</span>
                  <span
                    className="w-2.5 h-2.5 border border-zinc-400"
                    style={{ backgroundColor: f.hex }}
                  />
                  <span className="font-bold text-zinc-900">{f.code}</span>
                  <span className="font-sans text-zinc-600">{f.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cue Sheet Table */}
      <table className="w-full border-collapse border border-zinc-300 text-left">
        <thead>
          <tr className="bg-zinc-100 border-b-2 border-zinc-400 font-mono text-[9.5px] uppercase text-zinc-700">
            <th className="border border-zinc-300 px-1.5 py-1.5 w-10 text-center">
              {te('print.colQ')}
            </th>
            <th className="border border-zinc-300 px-1.5 py-1.5 w-16">
              {te('print.colTime')}
            </th>
            <th className="border border-zinc-300 px-1.5 py-1.5 w-12">
              {te('print.colLx')}
            </th>
            <th className="border border-zinc-300 px-1.5 py-1.5 min-w-[140px]">
              {te('print.colTrigger')}
            </th>
            {docType === 'master' ? (
              (project.spots || []).map((sp) => {
                const op = sp.operatorId ? safeOpById.get(sp.operatorId) : null;
                return (
                  <th key={sp.id} className="border border-zinc-300 px-2 py-1.5">
                    <div className="font-sans font-bold text-zinc-950">{sp.name}</div>
                    <div className="text-[8.5px] font-normal normal-case text-zinc-600">
                      {sp.location}
                      {op ? ` · ${op.callsign || op.name}` : ''}
                    </div>
                  </th>
                );
              })
            ) : (
              <>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colCmd')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colTarget')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colPos')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colInt')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colDur')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colSize')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colColor')}</th>
                <th className="border border-zinc-300 px-1.5 py-1.5">{te('print.colFsNote')}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {(project.sections || []).map((sec) => {
            const rawSecCues = orderedCues.filter((c) => c.sectionId === sec.id);
            const secCues =
              docType === 'individual' ? individualRowsForSection(rawSecCues) : rawSecCues;
            if (secCues.length === 0) return null;

            const colSpan = docType === 'master' ? 4 + (project.spots?.length || 0) : 12;

            return (
              <React.Fragment key={sec.id}>
                <tr className="print-section-header bg-zinc-200/80 border-y border-zinc-400">
                  <td colSpan={colSpan} className="px-2 py-1 font-bold text-zinc-950">
                    {sec.title}
                  </td>
                </tr>
                {secCues.map((cue) => {
                  const flagMark =
                    cue.flag === 'critical' ? 'border-l-4 border-l-rose-600' : cue.flag === 'attention' ? 'border-l-4 border-l-amber-500' : '';

                  if (docType === 'master') {
                    return (
                      <tr key={cue.id} className="print-cue-row border-b border-zinc-300 align-top">
                        <td className={`border border-zinc-300 px-1.5 py-1.5 text-center font-mono font-black text-sm ${flagMark}`}>
                          {cue.num}
                        </td>
                        <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                          <div>{cue.timecode || '—'}</div>
                          {cue.timecode && (
                            <div className="text-[8.5px] text-zinc-500 uppercase">
                              {cue.timeMode || 'tc'}
                            </div>
                          )}
                        </td>
                        <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                          {cue.lxQ || '—'}
                        </td>
                        <td className="border border-zinc-300 px-1.5 py-1.5">
                          <div className="font-semibold text-zinc-900 flex items-center gap-1">
                            {cue.isVisual && <Eye className="w-3 h-3 text-sky-700 shrink-0" />}
                            <span>{cue.trigger || '—'}</span>
                          </div>
                          {cue.notes && (
                            <div className="text-[9px] text-zinc-600 mt-0.5">{cue.notes}</div>
                          )}
                        </td>
                        {(project.spots || []).map((sp) => (
                          <td key={sp.id} className="border border-zinc-300 px-2 py-1.5">
                            {renderSpotCellSummary(cue, sp)}
                          </td>
                        ))}
                      </tr>
                    );
                  }

                  // Individual Spot Sheet Row
                  const cell = trackingByCue[cue.id]?.[targetSpot.id] || {};
                  const act = cue.spots?.[targetSpot.id] || {};
                  const eff = cell.effective || {};
                  const cmd = act.cmd || '';
                  const inherit = !cmd && cell.isTracked ? true : cmd === 'adjust';
                  const rawTarget = act.target || (inherit ? eff.target : '');
                  const targetDisplay = formatTargetDisplay(
                    rawTarget,
                    project.characters || [],
                    project.activeCast,
                    project.targetDisplayMode || 'character',
                    unassignedLabel
                  ).display;
                  const pos = act.pos || (inherit ? eff.pos : '');
                  const intensity = act.intensity || (inherit ? eff.intensity : '');
                  const sizeRaw = act.size || (inherit ? eff.size : '');
                  const size = sizeRaw ? translateBeamSize(sizeRaw, exportLang) : '';
                  const colorCode = act.color || (inherit ? eff.color : '');
                  const colorLabel = colorCode ? formatFrameLabel(targetSpot, colorCode) : '';
                  const frameObj = findFrameForCode(targetSpot, colorCode);

                  return (
                    <tr key={cue.id} className="print-cue-row border-b border-zinc-300 align-top">
                      <td className={`border border-zinc-300 px-1.5 py-1.5 text-center font-mono font-black text-sm ${flagMark}`}>
                        {cue.num}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                        {cue.timecode || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                        {cue.lxQ || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5">
                        <div className="flex items-center gap-1">
                          {cue.isVisual && <Eye className="w-3 h-3 text-sky-700 shrink-0" />}
                          <span>{cue.trigger || '—'}</span>
                        </div>
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-bold">
                        {cmd ? te(`commands.${cmd}`) : cell.isTracked ? `↳ ${te('commands.track')}` : '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-semibold">
                        {targetDisplay || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                        {pos || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono font-bold">
                        {intensity || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                        {act.time || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5">
                        {size || '—'}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 font-mono">
                        {colorLabel ? (
                          <span className="inline-flex items-center gap-1">
                            {frameObj && (
                              <span
                                className="inline-block w-2.5 h-2.5 border border-zinc-400"
                                style={{ backgroundColor: frameObj.hex }}
                              />
                            )}
                            <span>{colorLabel}</span>
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="border border-zinc-300 px-1.5 py-1.5 italic text-zinc-700">
                        {act.spotNotes || ''}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {/* Footer */}
      <div className="mt-4 pt-2 border-t border-zinc-300 flex items-center justify-between text-[9.5px] font-mono text-zinc-500">
        <span>
          {te('print.metaDesigner')}: {designerName || '—'}
        </span>
        <span>
          SpotCue · {project.title} · {project.currentVersion || 'Draft'}
          {isSealed ? ' 🔒' : ''}
        </span>
      </div>
    </div>
  );
}
