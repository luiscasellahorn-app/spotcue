import React from 'react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  sanitizeOperatorForPublic,
  sanitizeOperatorForInternalPrint,
  sanitizeCreativeTeamForExport
} from '../../utils/privacy.js';
import { normalizeCommsConfig, formatCommsChannel } from '../../utils/comms.js';
import { isFrostItem } from '../../utils/tracking.js';
import { formatDisplayDate } from '../../utils/dates.js';
import { formatPrintVersionBadge } from '../../utils/printLayout.js';
import {
  DEFAULT_PRINT_COVER_BLOCKS,
  DEFAULT_PRINT_TECH_BLOCKS
} from '../../utils/defaultPresets.js';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

function renderCoverLogo(project, { orientation = 'landscape', coverLayout = 'poster', isMono = false }) {
  const isPoster = coverLayout === 'poster';
  if (project.productionLogo) {
    const sizeCls = isPoster
      ? orientation === 'portrait'
        ? 'max-h-[140px] max-w-[480px] mx-auto'
        : 'max-h-[112px] max-w-[460px] mx-auto'
      : 'max-h-[86px] max-w-[340px]';
    return (
      <img
        src={project.productionLogo}
        alt={project.title}
        className={`${sizeCls} object-contain shrink-0 ${isMono ? 'grayscale contrast-125' : ''}`}
      />
    );
  }
  if (project.logoImage) {
    return (
      <img
        src={project.logoImage}
        alt={project.title}
        className={`w-20 h-20 rounded-2xl object-cover border border-zinc-200 shadow-sm shrink-0 ${
          isPoster ? 'mx-auto' : ''
        } ${isMono ? 'grayscale contrast-125' : ''}`}
      />
    );
  }
  return (
    <div
      className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black tracking-tight text-white shadow-sm shrink-0 ${
        isPoster ? 'mx-auto' : ''
      }`}
      style={{ backgroundColor: isMono ? '#18181b' : project.logoColor || '#18181b' }}
    >
      {(project.logoText || 'SC').slice(0, 4)}
    </div>
  );
}

export function PrintCoverPage({
  project,
  operators = [],
  orderedCues = [],
  designerName = '',
  lang = 'en',
  paperDims,
  orientation = 'landscape',
  coverLayout = 'poster',
  coverBlocks = DEFAULT_PRINT_COVER_BLOCKS,
  printTheme = 'color',
  versionLabel = 'v1.0',
  todayStr = '',
  includeInternalContacts = false,
  pageNum = 1,
  totalPages = 1
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const blocks = { ...DEFAULT_PRINT_COVER_BLOCKS, ...(coverBlocks || {}) };
  const isMono = printTheme === 'mono';
  const isPoster = coverLayout !== 'editorial';
  const isLandscape = orientation === 'landscape';
  const accentHex = isMono ? '#18181b' : project.logoColor || '#0A84FF';
  const vBadge = formatPrintVersionBadge(versionLabel);

  const allSpots = project.spots || [];
  const sections = project.sections || [];
  const characters = project.characters || [];
  const activeCastName = project.activeCast || 'Cast A';
  const activeCastObj = (project.casts || []).find((c) => c.name === activeCastName) || null;
  const safeCreativeTeam = sanitizeCreativeTeamForExport(
    project.creativeTeam || [],
    includeInternalContacts
  );

  const castPeriodLabel = (() => {
    if (!activeCastObj) return '';
    const start = activeCastObj.startDate ? formatDisplayDate(activeCastObj.startDate, lang) : '';
    const end = activeCastObj.endDate ? formatDisplayDate(activeCastObj.endDate, lang) : '';
    if (start && end) return `${start} – ${end}`;
    if (start) return `${start} →`;
    return activeCastObj.period || '';
  })();

  const getSafeOp = (spot) => {
    const op = operators.find((o) => o.id === spot?.operatorId);
    return sanitizeOperatorForInternalPrint(op, includeInternalContacts);
  };

  const creditRows =
    safeCreativeTeam.length > 0
      ? safeCreativeTeam
      : designerName
        ? [{ id: 'ld-fallback', role: te('print.metaDesigner'), name: designerName }]
        : [];

  const productionNotesText = [activeCastObj?.notes, project.houseNotes]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('\n');

  return (
    <div
      style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
      className="print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 overflow-hidden flex flex-col justify-between box-border"
    >
      {/* Top Brand Accent Bar */}
      <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: accentHex }} />

      <div className="flex-1 flex flex-col justify-between px-8 pt-5 pb-6">
        {/* Top Masthead Strip (Clean Revision & Date only — Cast showcased in Hero below) */}
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-zinc-200">
          <span className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-zinc-500">
            {te('print.coverEyebrow')}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-300 font-mono text-[10px] font-bold text-zinc-900">
              {vBadge}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-zinc-50 border border-zinc-200 text-[9.5px] font-medium text-zinc-600">
              {todayStr}
            </span>
          </div>
        </div>

        {/* Main Cover Body */}
        <div className="flex-1 flex flex-col justify-start py-4 gap-4">
          {/* Hero Brand Identity Block */}
          {isPoster ? (
            <div className="rounded-xl border border-zinc-200/90 bg-zinc-50/60 px-6 py-4 text-center flex flex-col items-center gap-2">
              {blocks.logo !== false &&
                renderCoverLogo(project, { orientation, coverLayout: 'poster', isMono })}
              <div className="space-y-0.5">
                <h1 className="text-[28px] font-black tracking-tight text-zinc-950 leading-[1.08]">
                  {project.title}
                </h1>
                {project.venue && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-600">
                    {project.venue}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10.5px] font-bold text-white"
                  style={{ backgroundColor: accentHex }}
                >
                  <span>{activeCastName}</span>
                  {activeCastObj?.category && (
                    <span className="opacity-80 font-semibold text-[9px] uppercase tracking-wider">
                      · {activeCastObj.category}
                    </span>
                  )}
                </span>
                {castPeriodLabel && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-zinc-200 text-[10px] font-medium text-zinc-600">
                    {castPeriodLabel}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div
              className="flex items-center justify-between gap-6 border-b-2 pb-4"
              style={{ borderBottomColor: accentHex }}
            >
              <div className="flex items-center gap-5 min-w-0">
                {blocks.logo !== false &&
                  renderCoverLogo(project, { orientation, coverLayout: 'editorial', isMono })}
                <div className="min-w-0">
                  <h1 className="text-[28px] font-black tracking-tight text-zinc-950 leading-[1.06]">
                    {project.title}
                  </h1>
                  {project.venue && (
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-600 mt-1">
                      {project.venue}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-extrabold text-white"
                  style={{ backgroundColor: accentHex }}
                >
                  <span>{activeCastName}</span>
                  {activeCastObj?.category && (
                    <span className="opacity-80 text-[9.5px] uppercase tracking-wider font-semibold">
                      · {activeCastObj.category}
                    </span>
                  )}
                </div>
                {castPeriodLabel && (
                  <div className="text-[10px] text-zinc-600 font-medium">{castPeriodLabel}</div>
                )}
              </div>
            </div>
          )}

          {/* Block: Creative & Production Team (Playbill Credit Blocks — ZERO wide horizontal gaps) */}
          {blocks.team !== false && creditRows.length > 0 && (
            <div>
              <h2 className="text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-500 pb-1.5 border-b border-zinc-200 mb-2">
                {te('print.coverCreativeTeam')}
              </h2>
              <div
                className={`grid ${
                  isLandscape ? 'grid-cols-4' : 'grid-cols-2'
                } gap-x-4 gap-y-2.5`}
              >
                {creditRows.map((m) => (
                  <div
                    key={m.id}
                    className="border-l-[2.5px] pl-2.5 py-0.5 min-w-0"
                    style={{ borderLeftColor: accentHex }}
                  >
                    <div className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-zinc-500 leading-tight truncate">
                      {m.role}
                    </div>
                    <div className="text-[11.5px] font-extrabold text-zinc-950 leading-snug mt-0.5 truncate">
                      {m.name || '—'}
                    </div>
                    {includeInternalContacts && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[
                          m.phone,
                          m.whatsapp && m.whatsapp !== m.phone ? `WA ${m.whatsapp}` : '',
                          m.venueExt ? `Ext ${m.venueExt}` : '',
                          m.email
                        ]
                          .filter(Boolean)
                          .map((token, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.2 rounded bg-zinc-100 border border-zinc-200 font-mono text-[8.5px] text-zinc-600"
                            >
                              {token}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Block: Followspot Operators (Color-Coded Crew Cards) */}
          {blocks.operators !== false && allSpots.length > 0 && (
            <div>
              <h2 className="text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-500 pb-1.5 border-b border-zinc-200 mb-2">
                {te('print.coverOperatorsCrew')}
              </h2>
              <div
                className={`grid ${
                  isLandscape ? 'grid-cols-4' : 'grid-cols-2'
                } gap-2.5`}
              >
                {allSpots.map((spot) => {
                  const op = getSafeOp(spot);
                  const spotAccent = isMono ? '#18181b' : spot.accent || accentHex;
                  return (
                    <div
                      key={spot.id}
                      className="rounded-md border border-zinc-200 bg-zinc-50/75 px-2.5 py-1.5 border-l-[3.5px] min-w-0"
                      style={{ borderLeftColor: spotAccent }}
                    >
                      <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-zinc-600 truncate">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: spotAccent }}
                        />
                        <span className="text-zinc-900">{spot.name}</span>
                        {spot.location && (
                          <span className="font-medium normal-case text-zinc-500 truncate">
                            · {spot.location}
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] leading-snug mt-0.5 truncate ${
                          op ? 'font-extrabold text-zinc-950' : 'italic text-zinc-400'
                        }`}
                      >
                        {op
                          ? `${op.name}${op.callsign ? ` "${op.callsign}"` : ''}`
                          : te('print.unassignedOp')}
                      </div>
                      {includeInternalContacts && op && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {[
                            op.phone,
                            op.whatsapp && op.whatsapp !== op.phone ? `WA ${op.whatsapp}` : '',
                            op.venueExt ? `Ext ${op.venueExt}` : '',
                            op.breakRoom,
                            op.email
                          ]
                            .filter(Boolean)
                            .map((token, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.2 rounded bg-white border border-zinc-200 font-mono text-[8.5px] text-zinc-600"
                              >
                                {token}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Block: Cast Lineup (Compact Cards — Character + Performer + Costume paired tightly) */}
          {blocks.cast !== false && characters.length > 0 && (
            <div>
              <h2 className="text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-500 pb-1.5 border-b border-zinc-200 mb-2">
                {te('print.coverActiveCast')} · {activeCastName}
              </h2>
              <div
                className={`grid ${
                  isLandscape ? 'grid-cols-3' : 'grid-cols-2'
                } gap-2`}
              >
                {characters.map((ch) => {
                  const actor = String(ch.casts?.[activeCastName] || '').trim();
                  return (
                    <div
                      key={ch.id}
                      className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 min-w-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[11px] font-extrabold text-zinc-950 truncate">
                          {ch.name}
                        </span>
                        {ch.category && (
                          <span className="px-1.5 py-0.2 rounded bg-zinc-100 border border-zinc-200 text-[7.5px] font-bold uppercase tracking-wider text-zinc-600 shrink-0">
                            {ch.category}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] mt-0.5 truncate">
                        <span
                          className={
                            actor ? 'font-semibold text-zinc-800' : 'text-zinc-400 italic'
                          }
                        >
                          {actor || te('cast.unassignedActor')}
                        </span>
                        {ch.visualId && (
                          <span className="text-zinc-500"> · {ch.visualId}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Block: Production & Booth Notes (Optional 1-click toggle) */}
          {blocks.notes && productionNotesText && (
            <div className="rounded-md border border-zinc-300 bg-zinc-50/75 px-3 py-2">
              <div className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-0.5">
                {te('print.coverProductionNotes')}
              </div>
              <div className="text-[10px] text-zinc-800 whitespace-pre-wrap leading-snug">
                {productionNotesText}
              </div>
            </div>
          )}
        </div>

        {/* Clean Editorial Footer */}
        <div className="pt-2.5 border-t border-zinc-300 flex flex-wrap items-center justify-between gap-2 text-[9px] text-zinc-500">
          <span>
            SpotCue · {project.title} · {activeCastName} · {vBadge}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 font-mono text-[8.5px] text-zinc-700">
              {allSpots.length} Followspots
            </span>
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 font-mono text-[8.5px] text-zinc-700">
              {sections.length} Sections
            </span>
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 font-mono text-[8.5px] text-zinc-700">
              {orderedCues.length} Cues
            </span>
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 font-mono text-[8.5px] text-zinc-700">
              {paperDims.spec.label}
            </span>
          </div>

          <span className="font-mono font-semibold text-zinc-700">
            {te('print.pageOf', { current: pageNum, total: totalPages })}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PrintTechSheetPage({
  project,
  operators = [],
  lang = 'en',
  paperDims,
  orientation = 'landscape',
  techBlocks = DEFAULT_PRINT_TECH_BLOCKS,
  printTheme = 'color',
  versionLabel = 'v1.0',
  pageNum = 1,
  totalPages = 1
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const blocks = { ...DEFAULT_PRINT_TECH_BLOCKS, ...(techBlocks || {}) };
  const isMono = printTheme === 'mono';
  const isLandscape = orientation === 'landscape';
  const accentHex = isMono ? '#18181b' : project.logoColor || '#0A84FF';
  const vBadge = formatPrintVersionBadge(versionLabel);
  const activeCastName = project.activeCast || 'Cast A';

  const allSpots = project.spots || [];
  const comms = normalizeCommsConfig(project.commsConfig);
  const showIntercom = comms.mode !== 'radio';
  const showRadio = comms.mode !== 'intercom';

  const safeOpById = new Map(
    (operators || []).map((o) => [o.id, sanitizeOperatorForPublic(o)])
  );

  return (
    <div
      style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
      className="print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 overflow-hidden flex flex-col justify-between box-border"
    >
      {/* Top Accent Bar */}
      <div className="h-[4px] w-full shrink-0" style={{ backgroundColor: accentHex }} />

      <div className="flex-1 flex flex-col justify-between px-6 pt-3 pb-3.5">
        <div className="space-y-2.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b-2 border-zinc-900 pb-1.5">
            <div className="flex items-center gap-3 min-w-0">
              {project.productionLogo && (
                <img
                  src={project.productionLogo}
                  alt={project.title}
                  className={`h-7 max-w-[130px] object-contain shrink-0 ${
                    isMono ? 'grayscale contrast-125' : ''
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className="text-[8.5px] font-bold uppercase tracking-[0.18em] text-zinc-500 leading-tight">
                  {te('print.techHeaderSubtitle')}
                </div>
                <h1 className="text-[16px] font-black text-zinc-950 leading-tight truncate">
                  {project.title}
                </h1>
              </div>
            </div>
            <div className="text-right text-[9.5px] text-zinc-600 font-mono shrink-0">
              {[project.venue, activeCastName, vBadge].filter(Boolean).join(' · ')} ·{' '}
              <span className="font-bold text-zinc-900">
                {te('print.pageOf', { current: pageNum, total: totalPages })}
              </span>
            </div>
          </div>

          {/* 1. Followspot Hardware, Optics & Rigging Table (With Operator, NO Defaults, NO Boomerang) */}
          {blocks.fixtures !== false && (
            <div>
              <div className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-zinc-600 mb-1">
                {te('print.techSpotsMatrix')}
              </div>
              <table className="w-full table-fixed border-collapse border border-zinc-300 text-[9px]">
                <thead>
                  <tr className="bg-zinc-900 text-white text-[7.5px] uppercase tracking-wider">
                    <th className="border border-zinc-700 px-2 py-0.5 text-left w-[58px]">Spot</th>
                    <th className="border border-zinc-700 px-2 py-0.5 text-left w-[192px]">
                      {te('print.metaBooth')}
                    </th>
                    <th className="border border-zinc-700 px-2 py-0.5 text-left w-[132px]">
                      {te('print.metaOperator')}
                    </th>
                    <th className="border border-zinc-700 px-2 py-0.5 text-left">
                      {te('print.metaFixture')} / {te('print.metaOptics')}
                    </th>
                    <th className="border border-zinc-700 px-1 py-0.5 text-center w-[50px]">
                      {te('print.colThrow')}
                    </th>
                    <th className="border border-zinc-700 px-1 py-0.5 text-center w-[50px]">
                      {te('print.colTrim')}
                    </th>
                    <th className="border border-zinc-700 px-1 py-0.5 text-center w-[44px]">
                      {te('print.colAngle')}
                    </th>
                    <th className="border border-zinc-700 px-2 py-0.5 text-left w-[154px]">
                      {te('print.colPowerDmx')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {allSpots.map((spot) => {
                    const op = spot.operatorId ? safeOpById.get(spot.operatorId) : null;
                    const spotDot = isMono ? '#18181b' : spot.accent || '#18181b';
                    const enabledMods = Array.isArray(spot.modifiers)
                      ? spot.modifiers.filter((m) => m.enabled)
                      : [];
                    return (
                      <tr key={spot.id} className="even:bg-zinc-50/60">
                        <td className="border border-zinc-300 px-2 py-1 font-bold text-zinc-950 whitespace-nowrap align-top">
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                            style={{ backgroundColor: spotDot }}
                          />
                          {spot.name}
                        </td>
                        <td className="border border-zinc-300 px-2 py-1 text-zinc-800 align-top">
                          <div className="font-semibold text-zinc-900 leading-tight truncate">
                            {spot.location || '—'}
                          </div>
                          {spot.boothNotes ? (
                            <div className="text-[7.5px] text-zinc-500 italic leading-tight truncate">
                              {spot.boothNotes}
                            </div>
                          ) : null}
                        </td>
                        <td className="border border-zinc-300 px-2 py-1 text-zinc-800 align-top">
                          {op ? (
                            <div className="font-semibold text-zinc-950 leading-tight truncate">
                              {op.name}
                              {op.callsign ? (
                                <span className="text-zinc-500 font-normal">
                                  {' '}
                                  &ldquo;{op.callsign}&rdquo;
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="italic text-zinc-400">{te('print.unassignedOp')}</span>
                          )}
                        </td>
                        <td className="border border-zinc-300 px-2 py-1 text-zinc-800 align-top">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
                            <span className="font-semibold text-zinc-950">
                              {spot.fixtureModel || '—'}
                            </span>
                            {spot.lensSetup ? (
                              <span className="text-[8.5px] font-mono text-zinc-600">
                                {spot.lensSetup}
                              </span>
                            ) : null}
                            {enabledMods.map((m) => (
                              <span
                                key={m.id}
                                className="px-1.5 py-[1px] rounded-full border border-zinc-300 bg-zinc-100 text-[7px] font-mono font-bold text-zinc-800 leading-none"
                              >
                                {m.code}
                                {m.mode === 'fixed_on' ? ' (ON)' : ''}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="border border-zinc-300 px-1 py-1 text-center font-mono text-[8.5px] text-zinc-900 align-top whitespace-nowrap">
                          {spot.throwDistance || '—'}
                        </td>
                        <td className="border border-zinc-300 px-1 py-1 text-center font-mono text-[8.5px] text-zinc-800 align-top whitespace-nowrap">
                          {spot.trimHeight || '—'}
                        </td>
                        <td className="border border-zinc-300 px-1 py-1 text-center font-mono text-[8.5px] text-zinc-800 align-top whitespace-nowrap">
                          {spot.beamAngle || '—'}
                        </td>
                        <td className="border border-zinc-300 px-2 py-1 font-mono text-[8px] text-zinc-700 align-top leading-tight">
                          <div className="truncate">{spot.powerCircuit || '—'}</div>
                          {spot.dmxAddress && spot.dmxAddress !== '—' ? (
                            <div className="text-zinc-500">DMX {spot.dmxAddress}</div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 2. Dedicated Boomerang Color & Filter Cut Load Grid */}
          {blocks.boomerang !== false && allSpots.length > 0 && (
            <div>
              <div className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-zinc-600 mb-1">
                {te('print.techBoomerangSection')}
              </div>
              <div
                className={`grid ${
                  isLandscape && allSpots.length >= 3 ? 'grid-cols-4' : 'grid-cols-2'
                } gap-2`}
              >
                {allSpots.map((spot) => {
                  const spotAccent = isMono ? '#18181b' : spot.accent || '#18181b';
                  return (
                    <div
                      key={`boom-${spot.id}`}
                      className="rounded border border-zinc-300 bg-white overflow-hidden"
                      style={{ borderTopWidth: '3px', borderTopColor: spotAccent }}
                    >
                      <div className="px-2 py-0.5 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between gap-1 text-[8.5px]">
                        <span className="font-extrabold text-zinc-950 shrink-0">
                          {spot.name}
                        </span>
                        <span className="text-zinc-500 truncate">{spot.location || ''}</span>
                      </div>
                      <div className="divide-y divide-zinc-100 text-[8px] leading-tight">
                        {(spot.frames || []).map((f) => (
                          <div
                            key={f.id || f.slot}
                            className="px-2 py-[2.5px] flex items-center gap-1.5 min-w-0"
                          >
                            <FrameSwatch
                              hex={f.hex}
                              hex2={f.hex2}
                              refImage={f.refImage}
                              diffused={isFrostItem(f)}
                              sizeClass="w-2 h-2"
                              className={`!border-zinc-400 shrink-0 ${isMono ? 'grayscale' : ''}`}
                            />
                            <span className="w-6 font-mono font-bold text-zinc-950 shrink-0">
                              {f.slot}
                            </span>
                            <span className="w-9 font-mono font-semibold text-zinc-700 shrink-0">
                              {f.slot === 'Open' ? '—' : f.code}
                            </span>
                            <span className="flex-1 truncate text-zinc-600">{f.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Unified Comms Inventory & Stations Matrix (Sized-to-Content Columns) */}
          {blocks.comms !== false && (
            <div className="border border-zinc-300 rounded px-2.5 py-2 bg-zinc-50/50 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-zinc-700">
                  {te('print.techCommsMatrix')}
                </h2>
                <div className="flex flex-wrap items-center gap-1 text-[7.5px]">
                  {showIntercom &&
                    comms.intercomChannels.map((ch) => (
                      <span
                        key={ch.id}
                        className="px-1.5 py-[1px] rounded-full border border-zinc-300 bg-white font-mono text-zinc-800"
                      >
                        <strong>IC {formatCommsChannel(ch)}</strong>
                        {ch.units ? ` · ${ch.units}u` : ''}
                      </span>
                    ))}
                  {showRadio &&
                    comms.radioChannels.map((ch) => (
                      <span
                        key={ch.id}
                        className="px-1.5 py-[1px] rounded-full border border-zinc-300 bg-zinc-100 font-mono text-zinc-800"
                      >
                        <strong>RF {formatCommsChannel(ch)}</strong>
                        {ch.units ? ` · ${ch.units}u` : ''}
                      </span>
                    ))}
                </div>
              </div>

              <table className="w-full table-fixed border-collapse border border-zinc-300 bg-white text-[8.5px] leading-tight">
                <thead>
                  <tr className="bg-zinc-100 text-[7px] uppercase tracking-wider text-zinc-600">
                    <th className="border border-zinc-300 px-2 py-[3px] text-left w-[175px]">
                      {te('settings.commsStationCol')}
                    </th>
                    <th className="border border-zinc-300 px-2 py-[3px] text-left w-[132px]">
                      {te('print.colAssigned')}
                    </th>
                    {showIntercom && (
                      <th className="border border-zinc-300 px-2 py-[3px] text-left w-[92px] whitespace-nowrap">
                        {te('print.colIntercom')}
                      </th>
                    )}
                    {showRadio && (
                      <th className="border border-zinc-300 px-2 py-[3px] text-left w-[84px] whitespace-nowrap">
                        {te('print.colRadio')}
                      </th>
                    )}
                    <th className="border border-zinc-300 px-1 py-[3px] text-center w-[42px] whitespace-nowrap">
                      {te('print.colQty')}
                    </th>
                    <th className="border border-zinc-300 px-2 py-[3px] text-left">
                      {te('print.colNotes')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {allSpots.map((spot) => {
                    const op = spot.operatorId ? safeOpById.get(spot.operatorId) : null;
                    const spotDot = isMono ? '#18181b' : spot.accent || '#18181b';
                    return (
                      <tr key={`comms-fs-${spot.id}`} className="bg-zinc-50/40">
                        <td className="border border-zinc-300 px-2 py-[2.5px] font-semibold text-zinc-950 truncate">
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle"
                            style={{ backgroundColor: spotDot }}
                          />
                          {spot.name}
                          {spot.location ? (
                            <span className="font-normal text-zinc-500"> · {spot.location}</span>
                          ) : null}
                        </td>
                        <td className="border border-zinc-300 px-2 py-[2.5px] text-zinc-800 truncate">
                          {op ? op.callsign || op.name : '—'}
                        </td>
                        {showIntercom && (
                          <td className="border border-zinc-300 px-2 py-[2.5px] font-mono text-zinc-800 whitespace-nowrap truncate">
                            {spot.intercomChannel || '—'}
                          </td>
                        )}
                        {showRadio && (
                          <td className="border border-zinc-300 px-2 py-[2.5px] font-mono text-zinc-800 whitespace-nowrap truncate">
                            {spot.radioChannel || '—'}
                          </td>
                        )}
                        <td className="border border-zinc-300 px-1 py-[2.5px] text-center font-mono text-zinc-700 whitespace-nowrap">
                          1
                        </td>
                        <td className="border border-zinc-300 px-2 py-[2.5px] text-zinc-500 text-[8px] truncate">
                          Followspot
                        </td>
                      </tr>
                    );
                  })}

                  {comms.channels.map((st) => (
                    <tr key={st.id}>
                      <td className="border border-zinc-300 px-2 py-[2.5px] font-semibold text-zinc-900 truncate">
                        {st.role || '—'}
                      </td>
                      <td className="border border-zinc-300 px-2 py-[2.5px] text-zinc-800 truncate">
                        {st.person || '—'}
                      </td>
                      {showIntercom && (
                        <td className="border border-zinc-300 px-2 py-[2.5px] font-mono text-zinc-800 whitespace-nowrap truncate">
                          {st.intercom || '—'}
                        </td>
                      )}
                      {showRadio && (
                        <td className="border border-zinc-300 px-2 py-[2.5px] font-mono text-zinc-800 whitespace-nowrap truncate">
                          {st.radio || '—'}
                        </td>
                      )}
                      <td className="border border-zinc-300 px-1 py-[2.5px] text-center font-mono text-zinc-700 whitespace-nowrap">
                        {st.qty || '1'}
                      </td>
                      <td className="border border-zinc-300 px-2 py-[2.5px] text-zinc-600 truncate">
                        {st.notes || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {project.intercomInfo && (
                <div className="text-[8.5px]">
                  <span className="font-bold uppercase tracking-wider text-zinc-500 text-[7px] mr-1.5">
                    {te('settings.commsSummaryLabel')}:
                  </span>
                  <span className="text-zinc-900">{project.intercomInfo}</span>
                </div>
              )}
            </div>
          )}

          {/* 4. House / Rigging & Booth Access Notes */}
          {blocks.houseNotes !== false && project.houseNotes && (
            <div className="border border-zinc-300 rounded px-2.5 py-1.5 bg-zinc-50/40 text-[8.5px]">
              <span className="font-bold uppercase tracking-wider text-zinc-500 text-[7px] mr-2">
                {te('print.techHouseNotesTitle')}:
              </span>
              <span className="text-zinc-900 whitespace-pre-wrap leading-snug">
                {project.houseNotes}
              </span>
            </div>
          )}

          {/* 5. Optional Stage Positions & Beam Sizes Glossary (OFF by default) */}
          {Boolean(blocks.glossary) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[8.5px]">
              <div className="border border-zinc-300 rounded p-2">
                <div className="font-bold uppercase tracking-wider text-zinc-600 text-[7.5px] mb-1">
                  {te('print.techLegendPositions')}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(project.stagePositions || []).map((p) => (
                    <span
                      key={p.code}
                      className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-800"
                    >
                      <strong className="font-mono text-zinc-950">{p.code}</strong>
                      {p.label ? <span className="text-zinc-600">{p.label}</span> : null}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border border-zinc-300 rounded p-2">
                <div className="font-bold uppercase tracking-wider text-zinc-600 text-[7.5px] mb-1">
                  {te('print.techLegendSizes')}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(project.beamSizes || []).map((b) => (
                    <span
                      key={b.code}
                      className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-800"
                    >
                      <strong className="font-mono text-zinc-950">{b.code}</strong>
                      <span className="text-zinc-600">{translateBeamSize(b.label, lang)}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-2 pt-1.5 border-t border-zinc-300 flex items-center justify-between text-[8.5px] text-zinc-500">
          <span>
            SpotCue · {project.title} · {activeCastName} · {vBadge}
          </span>
          <span className="font-mono font-semibold text-zinc-700">
            {te('print.pageOf', { current: pageNum, total: totalPages })}
          </span>
        </div>
      </div>
    </div>
  );
}
