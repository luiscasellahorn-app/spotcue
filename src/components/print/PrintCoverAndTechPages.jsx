import React from 'react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  sanitizeOperatorForPublic,
  sanitizeOperatorForInternalPrint,
  sanitizeCreativeTeamForExport
} from '../../utils/privacy.js';
import { normalizeCommsConfig, formatCommsChannel } from '../../utils/comms.js';
import { isFrostItem } from '../../utils/tracking.js';
import { formatIntensityValue } from '../../utils/intensity.js';
import { formatDisplayDate } from '../../utils/dates.js';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

function renderHeroLogo(project, orientation = 'landscape') {
  if (project.productionLogo) {
    const sizeCls =
      orientation === 'portrait'
        ? 'max-h-[124px] max-w-[440px]'
        : 'max-h-[92px] max-w-[380px]';
    return (
      <img
        src={project.productionLogo}
        alt={project.title}
        className={`${sizeCls} object-contain shrink-0`}
      />
    );
  }
  if (project.logoImage) {
    return (
      <img
        src={project.logoImage}
        alt={project.title}
        className="w-20 h-20 rounded-2xl object-cover border border-zinc-200 shadow-sm shrink-0"
      />
    );
  }
  return (
    <div
      className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black tracking-tight text-white shadow-sm shrink-0"
      style={{ backgroundColor: project.logoColor || '#18181b' }}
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
  coverStyle = 'complete',
  versionLabel = 'Draft',
  isSealed = false,
  todayStr = '',
  includeInternalContacts = false,
  pageNum = 1,
  totalPages = 1
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const allSpots = project.spots || [];
  const sections = project.sections || [];
  const characters = project.characters || [];
  const activeCastName = project.activeCast || 'Cast A';
  const activeCastObj = (project.casts || []).find((c) => c.name === activeCastName) || null;
  const safeCreativeTeam = sanitizeCreativeTeamForExport(
    project.creativeTeam || [],
    includeInternalContacts
  );
  const isMinimal = coverStyle === 'minimal';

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

  return (
    <div
      style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
      className="print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 px-9 py-8 flex flex-col justify-between box-border"
    >
      {/* Top Editorial Bar */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200">
        <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">
          {te('print.coverEyebrow')}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-300 text-[10px] font-mono font-bold text-zinc-900">
            <span>
              {te('print.metaVersion')} {versionLabel}
            </span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[8.5px] font-bold uppercase tracking-wider ${
                isSealed
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-zinc-200 text-zinc-700'
              }`}
            >
              {isSealed ? te('print.statusSealed') : te('print.statusDraft')}
            </span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-zinc-50 border border-zinc-200 text-[10px] font-medium text-zinc-600">
            {todayStr}
          </span>
        </div>
      </div>

      {/* Main Cover Body */}
      <div
        className={`flex-1 flex flex-col ${
          isMinimal ? 'justify-between py-6 gap-8' : 'justify-start py-5 gap-6'
        }`}
      >
        {/* Hero Brand Identity Block */}
        <div
          className={`flex flex-col ${
            isMinimal ? 'flex-1 justify-center items-start gap-4 py-4' : 'items-start gap-3.5'
          } border-b-2 border-zinc-900 pb-6`}
        >
          <div className="flex items-center gap-5 w-full">
            {renderHeroLogo(project, orientation)}
            {!project.productionLogo && (
              <div className="min-w-0">
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950 leading-[1.06]">
                  {project.title}
                </h1>
                {project.venue && (
                  <p className="text-base font-medium text-zinc-600 mt-1">{project.venue}</p>
                )}
              </div>
            )}
          </div>

          {project.productionLogo && (
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-950 leading-[1.06]">
                {project.title}
              </h1>
              {project.venue && (
                <p className="text-base font-medium text-zinc-600 mt-1">{project.venue}</p>
              )}
            </div>
          )}

          {/* Active Cast Capsule Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 text-white text-[11px] font-bold">
              <span className="text-[9.5px] uppercase tracking-wider text-zinc-400 font-semibold">
                {te('print.metaCast')}
              </span>
              <span>{activeCastName}</span>
            </span>
            {activeCastObj?.category && (
              <span className="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-300 text-[10px] font-bold uppercase tracking-wider text-zinc-700">
                {activeCastObj.category}
              </span>
            )}
            {castPeriodLabel && (
              <span className="px-2.5 py-1 rounded-full bg-zinc-50 border border-zinc-200 text-[10.5px] font-medium text-zinc-600">
                {castPeriodLabel}
              </span>
            )}
          </div>
        </div>

        {/* Editorial Credits Zone (2-Column Lists & Capsules — ZERO Excel Tables) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          {/* Left: Creative & Production Team */}
          <div>
            <h2 className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-zinc-500 pb-2 border-b border-zinc-300 mb-2">
              {te('print.coverCreativeTeam')}
            </h2>
            {creditRows.length === 0 ? (
              <p className="text-xs text-zinc-400 italic">—</p>
            ) : (
              <ul className="divide-y divide-zinc-200/80">
                {creditRows.map((m) => (
                  <li key={m.id} className="py-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
                        {m.role}
                      </span>
                      <span className="text-xs font-bold text-zinc-950 text-right">
                        {m.name || '—'}
                      </span>
                    </div>
                    {includeInternalContacts && (
                      <div className="mt-1 flex flex-wrap justify-end gap-1">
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
                              className="px-1.5 py-0.2 rounded bg-zinc-100 border border-zinc-200 font-mono text-[9.5px] text-zinc-600"
                            >
                              {token}
                            </span>
                          ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: Followspot Operators (Pure Crew Roster — No Booth/Comms duplication) */}
          <div>
            <h2 className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-zinc-500 pb-2 border-b border-zinc-300 mb-2">
              {te('print.coverOperatorsCrew')}
            </h2>
            {allSpots.length === 0 ? (
              <p className="text-xs text-zinc-400 italic">—</p>
            ) : (
              <ul className="divide-y divide-zinc-200/80">
                {allSpots.map((spot) => {
                  const op = getSafeOp(spot);
                  return (
                    <li key={spot.id} className="py-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-300 text-[10px] font-bold text-zinc-900 shrink-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: spot.accent }}
                          />
                          <span>{spot.name}</span>
                        </span>
                        <span
                          className={`text-xs text-right ${
                            op ? 'font-bold text-zinc-950' : 'italic text-zinc-400'
                          }`}
                        >
                          {op
                            ? `${op.name}${op.callsign ? ` ("${op.callsign}")` : ''}`
                            : te('print.unassignedOp')}
                        </span>
                      </div>
                      {includeInternalContacts && op && (
                        <div className="mt-1 flex flex-wrap justify-end gap-1">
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
                                className="px-1.5 py-0.2 rounded bg-zinc-100 border border-zinc-200 font-mono text-[9.5px] text-zinc-600"
                              >
                                {token}
                              </span>
                            ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Active Cast Lineup (Complete Cover only — clean editorial 2-col list) */}
        {!isMinimal && characters.length > 0 && (
          <div>
            <h2 className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-zinc-500 pb-2 border-b border-zinc-300 mb-2">
              {te('print.coverActiveCast')} · {activeCastName}
            </h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-0.5 text-[11px]">
              {characters.map((ch) => {
                const actor = String(ch.casts?.[activeCastName] || '').trim();
                return (
                  <div
                    key={ch.id}
                    className="flex items-baseline justify-between gap-2 py-1.5 border-b border-zinc-200/75"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-zinc-950 truncate">{ch.name}</span>
                        {ch.category && (
                          <span className="px-1.5 py-0.2 rounded-full bg-zinc-100 border border-zinc-200 text-[8px] font-bold uppercase tracking-wider text-zinc-600 shrink-0">
                            {ch.category}
                          </span>
                        )}
                      </div>
                      {ch.visualId && (
                        <div className="text-[9.5px] text-zinc-500 truncate mt-0.5">
                          {ch.visualId}
                        </div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 text-right ${
                        actor ? 'font-semibold text-zinc-900' : 'text-zinc-400 italic'
                      }`}
                    >
                      {actor || te('cast.unassignedActor')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quiet Editorial Footer with Document Scope Capsules */}
      <div className="pt-3 border-t border-zinc-300 flex flex-wrap items-center justify-between gap-2 text-[9px] text-zinc-500">
        <span>
          SpotCue · {project.title} · {te('print.metaVersion')} {versionLabel}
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
  );
}

export function PrintTechSheetPage({
  project,
  operators = [],
  lang = 'en',
  paperDims,
  versionLabel = 'Draft',
  pageNum = 1,
  totalPages = 1
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const allSpots = project.spots || [];
  const intensityFormat = project.intensityFormat || 'off_full';
  const comms = normalizeCommsConfig(project.commsConfig);
  const showIntercom = comms.mode !== 'radio';
  const showRadio = comms.mode !== 'intercom';

  const safeOpById = new Map(
    (operators || []).map((o) => [o.id, sanitizeOperatorForPublic(o)])
  );

  return (
    <div
      style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
      className="print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-6 flex flex-col justify-between box-border"
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2.5">
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500">
              {te('print.techHeaderSubtitle')}
            </div>
            <h1 className="text-lg font-black text-zinc-950 leading-tight">{project.title}</h1>
          </div>
          <div className="text-right text-[10.5px] text-zinc-600 font-mono">
            {te('print.metaVersion')} {versionLabel} ·{' '}
            {te('print.pageOf', { current: pageNum, total: totalPages })}
          </div>
        </div>

        {/* 1. Followspot Rigging, Optics, Power & Boomerang Matrix */}
        <div>
          <div className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-600 mb-1.5">
            {te('print.techSpotsMatrix')}
          </div>
          <table className="w-full border-collapse border border-zinc-300 text-[9.5px]">
            <thead>
              <tr className="bg-zinc-900 text-white text-[8px] uppercase tracking-wider">
                <th className="border border-zinc-700 px-2 py-1 text-left">Spot</th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.metaBooth')}
                </th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.metaFixture')} / {te('print.metaOptics')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colThrow')} / {te('print.colTrim')} / {te('print.colAngle')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colPowerDmx')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colDefaults')}
                </th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.boomerangLegend')}
                </th>
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => {
                const defInt = spot.defaultIntensity
                  ? formatIntensityValue(spot.defaultIntensity, intensityFormat)
                  : '';
                const defSize = spot.defaultSize
                  ? translateBeamSize(spot.defaultSize, lang)
                  : '';
                const defColor = spot.defaultColor || 'Open';
                return (
                  <tr key={spot.id}>
                    <td className="border border-zinc-300 px-2 py-1.5 font-bold text-zinc-950 whitespace-nowrap align-top">
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-1"
                        style={{ backgroundColor: spot.accent }}
                      />
                      {spot.name}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1.5 text-zinc-800 align-top">
                      <div className="font-medium">{spot.location || '—'}</div>
                      {spot.boothNotes ? (
                        <div className="text-[8.5px] text-zinc-500 italic mt-0.5 leading-snug">
                          {spot.boothNotes}
                        </div>
                      ) : null}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1.5 text-zinc-800 align-top">
                      <div className="font-semibold text-zinc-950">
                        {spot.fixtureModel || '—'}
                      </div>
                      {spot.lensSetup ? (
                        <div className="text-[8.5px] font-mono text-zinc-600">
                          {spot.lensSetup}
                        </div>
                      ) : null}
                      {Array.isArray(spot.modifiers) && spot.modifiers.some((m) => m.enabled) && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {spot.modifiers
                            .filter((m) => m.enabled)
                            .map((m) => (
                              <span
                                key={m.id}
                                className="px-1.5 py-0.2 rounded-full border border-zinc-300 bg-zinc-100 text-[8px] font-mono font-bold text-zinc-800"
                              >
                                {m.code}
                                {m.mode === 'fixed_on' ? ' (ON)' : ''}
                              </span>
                            ))}
                        </div>
                      )}
                    </td>
                    <td className="border border-zinc-300 px-1.5 py-1.5 font-mono text-[9px] align-top whitespace-nowrap">
                      <div>{spot.throwDistance || '—'}</div>
                      <div className="text-zinc-600">
                        {[spot.trimHeight, spot.beamAngle].filter(Boolean).join(' · ') || '—'}
                      </div>
                    </td>
                    <td className="border border-zinc-300 px-1.5 py-1.5 font-mono text-[8.5px] text-zinc-700 align-top">
                      <div>{spot.powerCircuit || '—'}</div>
                      {spot.dmxAddress && spot.dmxAddress !== '—' && (
                        <div className="text-zinc-500 mt-0.5">DMX {spot.dmxAddress}</div>
                      )}
                    </td>
                    <td className="border border-zinc-300 px-1.5 py-1.5 align-top">
                      <div className="flex flex-wrap gap-1">
                        {[defInt, defSize, defColor].filter(Boolean).map((tok, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.2 rounded bg-zinc-100 border border-zinc-200 font-mono text-[8px] text-zinc-700"
                          >
                            {tok}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="border border-zinc-300 px-2 py-1.5 align-top">
                      <div className="flex flex-wrap gap-1">
                        {(spot.frames || []).map((f) => (
                          <span
                            key={f.id || f.slot}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-zinc-300 bg-zinc-50 text-[8.5px]"
                          >
                            <FrameSwatch
                              hex={f.hex}
                              hex2={f.hex2}
                              refImage={f.refImage}
                              diffused={isFrostItem(f)}
                              sizeClass="w-2 h-2"
                              className="!border-zinc-400"
                            />
                            <span className="font-mono font-bold text-zinc-900">{f.slot}</span>
                            {f.slot !== 'Open' && (
                              <span className="font-mono text-zinc-700">{f.code}</span>
                            )}
                            {f.name && f.slot !== 'Open' && (
                              <span className="text-zinc-500 text-[8px]">{f.name}</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 2. Unified Comms Inventory & Stations Matrix (Followspots + Production) */}
        <div className="border border-zinc-300 rounded p-3 bg-zinc-50/50 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-700">
              {te('print.techCommsMatrix')}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-[8.5px]">
              {showIntercom &&
                comms.intercomChannels.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-2 py-0.5 rounded-full border border-zinc-300 bg-white font-mono text-zinc-800"
                  >
                    <strong>IC {formatCommsChannel(ch)}</strong>
                    {ch.units ? ` · ${ch.units}u` : ''}
                  </span>
                ))}
              {showRadio &&
                comms.radioChannels.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-2 py-0.5 rounded-full border border-zinc-300 bg-zinc-100 font-mono text-zinc-800"
                  >
                    <strong>RF {formatCommsChannel(ch)}</strong>
                    {ch.units ? ` · ${ch.units}u` : ''}
                  </span>
                ))}
            </div>
          </div>

          <table className="w-full border-collapse border border-zinc-300 bg-white text-[9.5px]">
            <thead>
              <tr className="bg-zinc-100 text-[8px] uppercase tracking-wider text-zinc-600">
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('settings.commsStationCol')}
                </th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.colAssigned')}
                </th>
                {showIntercom && (
                  <th className="border border-zinc-300 px-2 py-1 text-left">
                    {te('print.colIntercom')}
                  </th>
                )}
                {showRadio && (
                  <th className="border border-zinc-300 px-2 py-1 text-left">
                    {te('print.colRadio')}
                  </th>
                )}
                <th className="border border-zinc-300 px-1.5 py-1 text-center w-10">
                  {te('print.colQty')}
                </th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.colNotes')}
                </th>
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => {
                const op = spot.operatorId ? safeOpById.get(spot.operatorId) : null;
                return (
                  <tr key={`comms-fs-${spot.id}`} className="bg-zinc-50/40">
                    <td className="border border-zinc-300 px-2 py-1 font-semibold text-zinc-950">
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle"
                        style={{ backgroundColor: spot.accent }}
                      />
                      {spot.name}
                      {spot.location ? (
                        <span className="font-normal text-zinc-500"> · {spot.location}</span>
                      ) : null}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 text-zinc-800">
                      {op ? op.callsign || op.name : '—'}
                    </td>
                    {showIntercom && (
                      <td className="border border-zinc-300 px-2 py-1 font-mono text-zinc-800">
                        {spot.intercomChannel || '—'}
                      </td>
                    )}
                    {showRadio && (
                      <td className="border border-zinc-300 px-2 py-1 font-mono text-zinc-800">
                        {spot.radioChannel || '—'}
                      </td>
                    )}
                    <td className="border border-zinc-300 px-1.5 py-1 text-center font-mono text-zinc-700">
                      1
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 text-zinc-500 text-[9px]">
                      Followspot
                    </td>
                  </tr>
                );
              })}

              {comms.channels.map((st) => (
                <tr key={st.id}>
                  <td className="border border-zinc-300 px-2 py-1 font-semibold text-zinc-900">
                    {st.role || '—'}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1 text-zinc-800">
                    {st.person || '—'}
                  </td>
                  {showIntercom && (
                    <td className="border border-zinc-300 px-2 py-1 font-mono text-zinc-800">
                      {st.intercom || '—'}
                    </td>
                  )}
                  {showRadio && (
                    <td className="border border-zinc-300 px-2 py-1 font-mono text-zinc-800">
                      {st.radio || '—'}
                    </td>
                  )}
                  <td className="border border-zinc-300 px-1.5 py-1 text-center font-mono text-zinc-700">
                    {st.qty || '1'}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1 text-zinc-600">
                    {st.notes || ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {project.intercomInfo && (
            <div className="text-[9.5px] pt-0.5">
              <span className="font-bold uppercase tracking-wider text-zinc-500 text-[8px] mr-1.5">
                {te('settings.commsSummaryLabel')}:
              </span>
              <span className="text-zinc-900">{project.intercomInfo}</span>
            </div>
          )}
        </div>

        {/* 3. House / Rigging Notes & Capsule Reference Glossary */}
        <div className="space-y-2.5">
          {project.houseNotes && (
            <div className="border border-zinc-300 rounded px-3 py-2 bg-zinc-50/40 text-[9.5px]">
              <span className="font-bold uppercase tracking-wider text-zinc-500 text-[8px] block mb-0.5">
                House / Rigging &amp; Booth Access
              </span>
              <div className="text-zinc-900 whitespace-pre-wrap">{project.houseNotes}</div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[9px]">
            <div className="border border-zinc-300 rounded p-2">
              <div className="font-bold uppercase tracking-wider text-zinc-600 text-[8px] mb-1.5">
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
              <div className="font-bold uppercase tracking-wider text-zinc-600 text-[8px] mb-1.5">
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
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-2 border-t border-zinc-300 flex items-center justify-between text-[9px] text-zinc-500">
        <span>
          SpotCue · {project.title} · {te('print.metaVersion')} {versionLabel}
        </span>
        <span className="font-mono font-semibold text-zinc-700">
          {te('print.pageOf', { current: pageNum, total: totalPages })}
        </span>
      </div>
    </div>
  );
}
