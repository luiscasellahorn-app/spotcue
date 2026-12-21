import React from 'react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  sanitizeOperatorForInternalPrint,
  sanitizeCreativeTeamForExport
} from '../../utils/privacy.js';
import { normalizeCommsConfig, formatCommsChannel } from '../../utils/comms.js';
import { isFrostItem } from '../../utils/tracking.js';
import { formatDisplayDate } from '../../utils/dates.js';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

function renderBrandLogo(project, size = 'lg') {
  const dim = size === 'lg' ? 'w-14 h-14 text-lg' : 'w-10 h-10 text-sm';
  const printLogoSrc = project.productionLogo || project.logoImage;
  if (printLogoSrc) {
    const logoDim = project.productionLogo
      ? size === 'lg'
        ? 'h-16 max-w-[260px] px-2'
        : 'h-10 max-w-[150px] px-1.5'
      : dim;
    return (
      <img
        src={printLogoSrc}
        alt={project.title}
        className={`${logoDim} rounded-lg object-contain border border-zinc-300 bg-white shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-lg flex items-center justify-center font-black tracking-tight text-white shrink-0`}
      style={{ backgroundColor: project.logoColor || '#18181b' }}
    >
      {(project.logoText || 'SC').slice(0, 4)}
    </div>
  );
}

function PageFooter({ projectTitle, versionLabel, pageNum, totalPages, te }) {
  return (
    <div className="mt-4 pt-2 border-t border-zinc-300 flex items-center justify-between text-[9px] text-zinc-500">
      <span>
        SpotCue · {projectTitle} ({versionLabel})
      </span>
      <span className="font-mono font-semibold text-zinc-700">
        {te('print.pageOf', { current: pageNum, total: totalPages })}
      </span>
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

  return (
    <div
      style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
      className="print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-7 flex flex-col justify-between box-border"
    >
      <div className="space-y-4">
        {/* Masthead */}
        <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-4 gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {renderBrandLogo(project, 'lg')}
            <div className="min-w-0">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                SPOTCUE PRODUCTION BOOK
              </div>
              <h1 className="text-2xl font-black tracking-tight text-zinc-950 mt-0.5 leading-tight">
                {project.title}
              </h1>
              <div className="text-xs text-zinc-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-zinc-800">{project.venue || '—'}</span>
                <span>·</span>
                <span>
                  {te('print.metaCast')}:{' '}
                  <strong className="text-zinc-950">{activeCastName}</strong>
                  {castPeriodLabel ? (
                    <span className="text-zinc-500 ml-1">({castPeriodLabel})</span>
                  ) : null}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right text-[11px] text-zinc-600 space-y-1 shrink-0">
            <div className="inline-flex items-center gap-1.5">
              <span className="font-mono font-bold text-zinc-950 text-sm">{versionLabel}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider border ${
                  isSealed
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-zinc-100 text-zinc-600 border-zinc-300'
                }`}
              >
                {isSealed ? te('print.statusSealed') : te('print.statusDraft')}
              </span>
            </div>
            <div>{todayStr}</div>
            <div className="text-[10px] text-zinc-500">
              {paperDims.spec.label} ·{' '}
              {orientation === 'landscape' ? te('print.landscape') : te('print.portrait')}
            </div>
          </div>
        </div>

        {/* 4-Card Overview Strip */}
        <div>
          <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
            {te('print.coverShowOverview')}
          </h2>
          <div className="grid grid-cols-4 gap-2.5">
            <div className="border border-zinc-300 rounded px-3 py-1.5 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Cues</div>
              <div className="text-base font-black font-mono text-zinc-950">
                {orderedCues.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-1.5 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Sections</div>
              <div className="text-base font-black font-mono text-zinc-950">
                {sections.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-1.5 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Followspots</div>
              <div className="text-base font-black font-mono text-zinc-950">
                {allSpots.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-1.5 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">
                {te('print.metaDesigner')}
              </div>
              <div className="text-xs font-bold text-zinc-950 truncate mt-1">
                {designerName || '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Creative & Production Team */}
        <div>
          <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
            {te('print.coverCreativeTeam')}
          </h2>
          {safeCreativeTeam.length === 0 ? (
            <div className="text-xs text-zinc-500 italic border border-zinc-200 rounded px-3 py-1.5">
              —
            </div>
          ) : (
            <table className="w-full border-collapse border border-zinc-300 text-[11px]">
              <thead>
                <tr className="bg-zinc-100 text-[9px] uppercase tracking-wider text-zinc-600">
                  <th className="border border-zinc-300 px-2.5 py-1 text-left w-[28%]">
                    {te('print.colRole')}
                  </th>
                  <th className="border border-zinc-300 px-2.5 py-1 text-left">
                    {te('print.colName')}
                  </th>
                  {includeInternalContacts && (
                    <th className="border border-zinc-300 px-2.5 py-1 text-left">
                      {te('print.colContact')}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {safeCreativeTeam.map((m) => (
                  <tr key={m.id}>
                    <td className="border border-zinc-300 px-2.5 py-1 font-semibold text-zinc-800">
                      {m.role}
                    </td>
                    <td className="border border-zinc-300 px-2.5 py-1 text-zinc-950">
                      {m.name || '—'}
                    </td>
                    {includeInternalContacts && (
                      <td className="border border-zinc-300 px-2.5 py-1 font-mono text-[10px] text-zinc-700">
                        {[
                          m.phone,
                          m.whatsapp && m.whatsapp !== m.phone ? `WA: ${m.whatsapp}` : '',
                          m.venueExt ? `Ext: ${m.venueExt}` : '',
                          m.intercomChannel ? `IC: ${m.intercomChannel}` : '',
                          m.radioChannel ? `Radio: ${m.radioChannel}` : '',
                          m.email
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Followspots & Operators */}
        <div>
          <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
            {te('print.coverSpotsSummary')}
          </h2>
          <table className="w-full border-collapse border border-zinc-300 text-[11px]">
            <thead>
              <tr className="bg-zinc-100 text-[9px] uppercase tracking-wider text-zinc-600">
                <th className="border border-zinc-300 px-2 py-1 text-left">Spot</th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.metaBooth')}
                </th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.metaOperator')}
                </th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.colIntercom')}
                </th>
                <th className="border border-zinc-300 px-2 py-1 text-left">
                  {te('print.colRadio')}
                </th>
                {includeInternalContacts && (
                  <th className="border border-zinc-300 px-2 py-1 text-left">
                    {te('print.colContact')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => {
                const op = getSafeOp(spot);
                return (
                  <tr key={spot.id}>
                    <td className="border border-zinc-300 px-2 py-1 font-bold text-zinc-950 whitespace-nowrap">
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-1.5"
                        style={{ backgroundColor: spot.accent }}
                      />
                      {spot.name}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 text-zinc-700">
                      {spot.location || '—'}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 font-semibold text-zinc-950">
                      {op
                        ? `${op.name}${op.callsign ? ` (${op.callsign})` : ''}`
                        : te('print.unassignedOp')}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 font-mono text-[10.5px] text-zinc-800">
                      {spot.intercomChannel || '—'}
                    </td>
                    <td className="border border-zinc-300 px-2 py-1 font-mono text-[10.5px] text-zinc-800">
                      {spot.radioChannel || '—'}
                    </td>
                    {includeInternalContacts && (
                      <td className="border border-zinc-300 px-2 py-1 font-mono text-[10px] text-zinc-700">
                        {op
                          ? [
                              op.phone,
                              op.whatsapp && op.whatsapp !== op.phone ? `WA: ${op.whatsapp}` : '',
                              op.venueExt ? `Ext: ${op.venueExt}` : '',
                              op.breakRoom,
                              op.email
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'
                          : '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Active Cast Lineup (compact 2-column grid) */}
        {characters.length > 0 && (
          <div>
            <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
              {te('print.coverActiveCast')} — {activeCastName}
            </h2>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {characters.map((ch) => {
                const actor = String(ch.casts?.[activeCastName] || '').trim();
                return (
                  <div
                    key={ch.id}
                    className="flex items-start justify-between gap-2 border border-zinc-300 rounded px-2.5 py-1 bg-zinc-50/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-zinc-950 truncate">{ch.name}</span>
                        {ch.category && (
                          <span className="px-1 py-0.2 rounded bg-zinc-200/80 text-[8.5px] font-semibold text-zinc-700 uppercase">
                            {ch.category}
                          </span>
                        )}
                      </div>
                      {ch.visualId && (
                        <div className="text-[9.5px] text-zinc-500 truncate">{ch.visualId}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-medium ${
                        actor ? 'text-zinc-900' : 'text-zinc-400 italic'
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

      <PageFooter
        projectTitle={project.title}
        versionLabel={versionLabel}
        pageNum={pageNum}
        totalPages={totalPages}
        te={te}
      />
    </div>
  );
}

export function PrintTechSheetPage({
  project,
  lang = 'en',
  paperDims,
  versionLabel = 'Draft',
  pageNum = 1,
  totalPages = 1
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const allSpots = project.spots || [];
  const comms = normalizeCommsConfig(project.commsConfig);
  const showIntercom = comms.mode !== 'radio';
  const showRadio = comms.mode !== 'intercom';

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
              {te('print.techSpotsMatrix')}
            </div>
            <h1 className="text-lg font-black text-zinc-950 leading-tight">{project.title}</h1>
          </div>
          <div className="text-right text-[11px] text-zinc-600 font-mono">
            {versionLabel} · {te('print.pageOf', { current: pageNum, total: totalPages })}
          </div>
        </div>

        {/* 1. Followspot Technical Matrix */}
        <div>
          <table className="w-full border-collapse border border-zinc-300 text-[10px]">
            <thead>
              <tr className="bg-zinc-900 text-white text-[8.5px] uppercase tracking-wider">
                <th className="border border-zinc-700 px-2 py-1 text-left">Spot</th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.metaBooth')}
                </th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.metaFixture')} / {te('print.metaOptics')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colThrow')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colTrim')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colAngle')}
                </th>
                <th className="border border-zinc-700 px-1.5 py-1 text-left">
                  {te('print.colIntercom')}
                </th>
                <th className="border border-zinc-700 px-2 py-1 text-left">
                  {te('print.boomerangLegend')}
                </th>
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => (
                <tr key={spot.id}>
                  <td className="border border-zinc-300 px-2 py-1 font-bold text-zinc-950 whitespace-nowrap align-top">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1"
                      style={{ backgroundColor: spot.accent }}
                    />
                    {spot.name}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1 text-zinc-700 align-top">
                    <div>{spot.location || '—'}</div>
                    {spot.boothNotes ? (
                      <div className="text-[9px] text-zinc-500 italic mt-0.5">
                        {spot.boothNotes}
                      </div>
                    ) : null}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1 text-zinc-800 align-top">
                    <div className="font-semibold text-zinc-900">{spot.fixtureModel || '—'}</div>
                    {spot.lensSetup ? (
                      <div className="text-[9px] font-mono text-zinc-600">{spot.lensSetup}</div>
                    ) : null}
                    {(spot.powerCircuit || spot.dmxAddress) && (
                      <div className="text-[8.5px] font-mono text-zinc-500 mt-0.5">
                        {[
                          spot.powerCircuit ? `Pwr: ${spot.powerCircuit}` : '',
                          spot.dmxAddress ? `DMX: ${spot.dmxAddress}` : ''
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                    {Array.isArray(spot.modifiers) && spot.modifiers.some((m) => m.enabled) && (
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {spot.modifiers
                          .filter((m) => m.enabled)
                          .map((m) => (
                            <span
                              key={m.id}
                              className="px-1 rounded border border-zinc-300 bg-zinc-100 text-[8px] font-mono font-bold text-zinc-700"
                            >
                              {m.code}
                              {m.mode === 'fixed_on' ? ' (ON)' : ''}
                            </span>
                          ))}
                      </div>
                    )}
                  </td>
                  <td className="border border-zinc-300 px-1.5 py-1 font-mono align-top whitespace-nowrap">
                    {spot.throwDistance || '—'}
                  </td>
                  <td className="border border-zinc-300 px-1.5 py-1 font-mono align-top whitespace-nowrap">
                    {spot.trimHeight || '—'}
                  </td>
                  <td className="border border-zinc-300 px-1.5 py-1 font-mono align-top whitespace-nowrap">
                    {spot.beamAngle || '—'}
                  </td>
                  <td className="border border-zinc-300 px-1.5 py-1 font-mono align-top whitespace-nowrap">
                    <div>{spot.intercomChannel || '—'}</div>
                    {spot.radioChannel ? (
                      <div className="text-[8.5px] text-zinc-500 mt-0.5">
                        Radio: {spot.radioChannel}
                      </div>
                    ) : null}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1 align-top">
                    <div className="flex flex-wrap gap-1">
                      {(spot.frames || [])
                        .filter((f) => f.slot !== 'Open')
                        .map((f) => (
                          <span
                            key={f.id || f.slot}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-zinc-300 bg-zinc-50 text-[8.5px] font-mono"
                          >
                            <FrameSwatch
                              hex={f.hex}
                              hex2={f.hex2}
                              refImage={f.refImage}
                              diffused={isFrostItem(f)}
                              sizeClass="w-2 h-2"
                              className="!border-zinc-400"
                            />
                            <span>
                              <strong>{f.slot}</strong>:{f.code}
                            </span>
                          </span>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 2. Comms & Stations Matrix */}
        <div className="border border-zinc-300 rounded p-3 bg-zinc-50/60 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-700">
              {te('print.techCommsMatrix')}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-[9px]">
              {showIntercom &&
                comms.intercomChannels.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-1.5 py-0.5 rounded border border-zinc-300 bg-white font-mono text-zinc-800"
                  >
                    <strong>IC {formatCommsChannel(ch)}</strong>
                    {ch.units ? ` · ${ch.units}u` : ''}
                  </span>
                ))}
              {showRadio &&
                comms.radioChannels.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-1.5 py-0.5 rounded border border-zinc-300 bg-zinc-100 font-mono text-zinc-800"
                  >
                    <strong>RF {formatCommsChannel(ch)}</strong>
                    {ch.units ? ` · ${ch.units}u` : ''}
                  </span>
                ))}
            </div>
          </div>

          {comms.channels.length > 0 && (
            <table className="w-full border-collapse border border-zinc-300 bg-white text-[10px]">
              <thead>
                <tr className="bg-zinc-100 text-[8.5px] uppercase tracking-wider text-zinc-600">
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
          )}

          {/* Ring Summary + Venue / House Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px] pt-1">
            <div>
              <div className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                {te('settings.commsSummaryLabel')}
              </div>
              <div className="text-zinc-900 whitespace-pre-wrap mt-0.5">
                {project.intercomInfo || '—'}
              </div>
            </div>
            <div>
              <div className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500">
                House / Rigging
              </div>
              <div className="text-zinc-900 whitespace-pre-wrap mt-0.5">
                {project.houseNotes || '—'}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Stage Positions & Beam Sizes Legends */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[9.5px]">
          <div className="border border-zinc-300 rounded p-2">
            <div className="font-bold uppercase tracking-wider text-zinc-600 mb-1">
              {te('print.techLegendPositions')}
            </div>
            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
              {(project.stagePositions || []).map((p) => (
                <span key={p.code} className="text-zinc-800">
                  <strong className="font-mono">{p.code}</strong>: {p.label || ''}
                </span>
              ))}
            </div>
          </div>
          <div className="border border-zinc-300 rounded p-2">
            <div className="font-bold uppercase tracking-wider text-zinc-600 mb-1">
              {te('print.techLegendSizes')}
            </div>
            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
              {(project.beamSizes || []).map((b) => (
                <span key={b.code} className="text-zinc-800">
                  <strong className="font-mono">{b.code}</strong>:{' '}
                  {translateBeamSize(b.label, lang)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <PageFooter
        projectTitle={project.title}
        versionLabel={versionLabel}
        pageNum={pageNum}
        totalPages={totalPages}
        te={te}
      />
    </div>
  );
}
