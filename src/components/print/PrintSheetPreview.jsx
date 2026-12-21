import React, { useMemo } from 'react';
import { Scissors } from 'lucide-react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import { formatIntensityValue } from '../../utils/intensity.js';
import { formatFrameLabel, formatTargetDisplay } from '../../utils/tracking.js';
import {
  sanitizeOperatorForInternalPrint,
  sanitizeCreativeTeamForExport,
} from '../../utils/privacy.js';
import { formatDisplayDate } from '../../utils/dates.js';

const DEFAULT_VISIBLE_COLS = {
  time: true,
  lx: true,
  trigger: true,
  notes: true,
  pos: true,
  int: true,
  size: true,
  color: true,
  fsNote: true,
};

export default function PrintSheetPreview({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  designerName = '',
  docType = 'master',
  selectedSpotId,
  selectedMasterSpotIds = [],
  individualMode = 'compact',
  paperSize = 'a4',
  orientation = 'landscape',
  fontScale = 'normal',
  exportLang = 'en',
  includeCoverPage = false,
  includeTechSheet = false,
  breakPerSection = false,
  includeInternalContacts = false,
  visiblePrintCols = DEFAULT_VISIBLE_COLS,
  onToggleSectionPageBreak,
  onToggleCuePageBreak,
  isReadOnly = false,
}) {
  const te = (key, vars) => translateWithDict(exportLang, key, vars);
  const cols = { ...DEFAULT_VISIBLE_COLS, ...(visiblePrintCols || {}) };
  const allSpots = project.spots || [];
  const characters = project.characters || [];
  const activeCastName = project.activeCast || 'Cast A';
  const targetDisplayMode = project.targetDisplayMode || 'character';
  const intensityFormat = project.intensityFormat || 'off_full';
  const unassignedLabel = te('cast.unassignedActor');

  const versionObj = (project.versions || []).find(
    (v) => v.id === project.currentVersionId
  );
  const versionLabel = versionObj ? versionObj.label : project.currentVersion || 'Draft';

  const getOperatorForSpot = (spot) => {
    const op = operators.find((o) => o.id === spot?.operatorId);
    return sanitizeOperatorForInternalPrint(op, includeInternalContacts);
  };

  const resolveTargetLabel = (rawTarget) => {
    if (!rawTarget) return '—';
    return formatTargetDisplay(
      rawTarget,
      characters,
      activeCastName,
      targetDisplayMode,
      unassignedLabel
    ).display;
  };

  const resolveColorHex = (spot, colorCode) => {
    if (!colorCode || colorCode === 'Open' || colorCode === 'open') return null;
    const frame = (spot?.frames || []).find(
      (f) => f.code === colorCode || f.slot === colorCode
    );
    return frame?.hex || null;
  };

  const masterSpots = useMemo(() => {
    if (Array.isArray(selectedMasterSpotIds) && selectedMasterSpotIds.length > 0) {
      const filtered = allSpots.filter((s) => selectedMasterSpotIds.includes(s.id));
      if (filtered.length > 0) return filtered;
    }
    return allSpots;
  }, [allSpots, selectedMasterSpotIds]);

  const activeSpot = useMemo(
    () => allSpots.find((s) => s.id === selectedSpotId) || allSpots[0],
    [allSpots, selectedSpotId]
  );

  // Filter cues for individual compact mode
  const cuesToRender = useMemo(() => {
    if (docType === 'individual' && individualMode === 'compact' && activeSpot) {
      return orderedCues.filter((cue) => {
        const act = cue.spots?.[activeSpot.id];
        return (
          act &&
          (act.cmd || act.target || act.pos || act.intensity || act.color)
        );
      });
    }
    return orderedCues;
  }, [orderedCues, docType, individualMode, activeSpot]);

  const sections = project.sections || [];
  const safeCreativeTeam = useMemo(
    () =>
      sanitizeCreativeTeamForExport(
        project.creativeTeam || [],
        includeInternalContacts
      ),
    [project.creativeTeam, includeInternalContacts]
  );

  const fontClass =
    fontScale === 'compact'
      ? 'text-[10px] leading-tight'
      : fontScale === 'large'
      ? 'text-[13px] leading-snug'
      : 'text-[11px] leading-snug';

  const cellPad =
    fontScale === 'compact'
      ? 'px-1.5 py-1'
      : fontScale === 'large'
      ? 'px-2.5 py-2'
      : 'px-2 py-1.5';

  const isPortraitMaster = docType === 'master' && orientation === 'portrait';

  const pageWidthClass =
    orientation === 'landscape'
      ? paperSize === 'letter'
        ? 'max-w-[1050px]'
        : 'max-w-[1120px]'
      : paperSize === 'letter'
      ? 'max-w-[790px]'
      : 'max-w-[770px]';

  const minPageHeightClass =
    orientation === 'landscape' ? 'min-h-[680px]' : 'min-h-[980px]';

  const todayStr = formatDisplayDate(new Date(), exportLang);

  // Paginate cues into discrete pages
  const cuePages = useMemo(() => {
    const baseUnits = orientation === 'landscape' ? 24 : 36;
    const scaleMult = fontScale === 'compact' ? 1.2 : fontScale === 'large' ? 0.8 : 1.0;
    const maxUnits = baseUnits * scaleMult;
    const firstHeaderCost = docType === 'individual' ? 7 : 5;
    const runningHeaderCost = 1.5;

    const pages = [];
    let currentItems = [];
    let usedUnits = firstHeaderCost;
    let lastSectionId = null;
    let isFirstCuePage = true;

    const pushPage = () => {
      if (currentItems.length === 0) return;
      pages.push({
        kind: 'cues',
        isFirstCuePage,
        items: currentItems,
      });
      currentItems = [];
      isFirstCuePage = false;
      usedUnits = runningHeaderCost;
    };

    const sectionById = Object.fromEntries(sections.map((s) => [s.id, s]));

    cuesToRender.forEach((cue, idx) => {
      const sec = sectionById[cue.sectionId];
      const isNewSection = cue.sectionId !== lastSectionId;

      if (
        idx > 0 &&
        isNewSection &&
        (breakPerSection || sec?.pageBreakBefore) &&
        currentItems.length > 0
      ) {
        pushPage();
      } else if (idx > 0 && cue.pageBreakBefore && currentItems.length > 0) {
        pushPage();
      }

      const secHeaderCost = isNewSection ? 1.3 : 0;
      const hasNotes = cols.notes && Boolean(cue.notes);
      const hasSpotNote =
        cols.fsNote &&
        (docType === 'individual'
          ? Boolean(activeSpot && cue.spots?.[activeSpot.id]?.spotNotes)
          : masterSpots.some((s) => Boolean(cue.spots?.[s.id]?.spotNotes)));
      const rowCost = 1.2 + (hasNotes ? 0.5 : 0) + (hasSpotNote ? 0.5 : 0);

      if (currentItems.length > 0 && usedUnits + secHeaderCost + rowCost > maxUnits) {
        pushPage();
        if (sec) {
          currentItems.push({
            type: 'section',
            section: sec,
            continued: true,
          });
          usedUnits += 1.3;
        }
      } else if (isNewSection && sec) {
        currentItems.push({
          type: 'section',
          section: sec,
          continued: false,
        });
        usedUnits += 1.3;
      }

      lastSectionId = cue.sectionId;
      currentItems.push({
        type: 'cue',
        cue,
      });
      usedUnits += rowCost;
    });

    if (currentItems.length > 0 || pages.length === 0) {
      pages.push({
        kind: 'cues',
        isFirstCuePage,
        items: currentItems,
      });
    }

    return pages;
  }, [
    cuesToRender,
    sections,
    orientation,
    fontScale,
    docType,
    breakPerSection,
    cols.notes,
    cols.fsNote,
    activeSpot,
    masterSpots,
  ]);

  const allPages = useMemo(() => {
    const list = [];
    if (includeCoverPage) list.push({ kind: 'cover' });
    if (includeTechSheet) list.push({ kind: 'tech' });
    cuePages.forEach((p) => list.push(p));
    return list;
  }, [includeCoverPage, includeTechSheet, cuePages]);

  const totalPages = allPages.length;

  const renderBadgeOrLogo = (size = 'md') => {
    const dim = size === 'lg' ? 'w-14 h-14 text-lg' : 'w-10 h-10 text-sm';
    const printLogoSrc = project.productionLogo || project.logoImage;
    if (printLogoSrc) {
      const logoDim = project.productionLogo
        ? size === 'lg'
          ? 'h-16 max-w-[220px] px-2'
          : 'h-10 max-w-[140px] px-1.5'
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
  };

  const renderPageFooter = (pageNum) => (
    <div className="mt-4 pt-2 border-t border-zinc-300 flex items-center justify-between text-[9px] text-zinc-500">
      <span>
        SpotCue · {project.title} ({versionLabel})
      </span>
      <span className="font-mono font-semibold text-zinc-700">
        {te('print.pageOf', { current: pageNum, total: totalPages })}
      </span>
    </div>
  );

  const renderCoverPage = (pageNum) => (
    <div
      key={`page-cover-${pageNum}`}
      className={`print-page print-sheet-root mx-auto ${pageWidthClass} ${minPageHeightClass} bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-8 flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-5 mb-6">
          <div className="flex items-center gap-4">
            {renderBadgeOrLogo('lg')}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                SPOTCUE PRODUCTION BOOK
              </div>
              <h1 className="text-3xl font-black tracking-tight text-zinc-950 mt-0.5">
                {project.title}
              </h1>
              <div className="text-sm text-zinc-600 mt-1">
                {project.venue || '—'} · {te('print.metaCast')}:{' '}
                <span className="font-semibold text-zinc-900">{activeCastName}</span>
              </div>
            </div>
          </div>
          <div className="text-right text-xs text-zinc-600 space-y-0.5">
            <div className="font-mono font-bold text-zinc-900 text-sm">{versionLabel}</div>
            <div>{todayStr}</div>
            <div>
              {paperSize.toUpperCase()} ·{' '}
              {orientation === 'landscape' ? te('print.landscape') : te('print.portrait')}
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">
            {te('print.coverShowOverview')}
          </h2>
          <div className="grid grid-cols-4 gap-3">
            <div className="border border-zinc-300 rounded px-3 py-2 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Cues</div>
              <div className="text-lg font-black font-mono text-zinc-900">
                {orderedCues.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-2 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Sections</div>
              <div className="text-lg font-black font-mono text-zinc-900">
                {sections.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-2 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">Followspots</div>
              <div className="text-lg font-black font-mono text-zinc-900">
                {allSpots.length}
              </div>
            </div>
            <div className="border border-zinc-300 rounded px-3 py-2 bg-zinc-50">
              <div className="text-[9px] uppercase text-zinc-500 font-semibold">
                {te('print.metaDesigner')}
              </div>
              <div className="text-xs font-bold text-zinc-900 truncate mt-1">
                {designerName || '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">
            {te('print.coverCreativeTeam')}
          </h2>
          {safeCreativeTeam.length === 0 ? (
            <div className="text-xs text-zinc-500 italic border border-zinc-200 rounded px-3 py-2">
              —
            </div>
          ) : (
            <table className="w-full border-collapse border border-zinc-300 text-xs">
              <thead>
                <tr className="bg-zinc-100 text-[10px] uppercase tracking-wider text-zinc-600">
                  <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                    {te('print.colRole')}
                  </th>
                  <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                    {te('print.colName')}
                  </th>
                  {includeInternalContacts && (
                    <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                      {te('print.colContact')}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {safeCreativeTeam.map((m) => (
                  <tr key={m.id}>
                    <td className="border border-zinc-300 px-2.5 py-1.5 font-semibold text-zinc-800">
                      {m.role}
                    </td>
                    <td className="border border-zinc-300 px-2.5 py-1.5 text-zinc-900">
                      {m.name || '—'}
                    </td>
                    {includeInternalContacts && (
                      <td className="border border-zinc-300 px-2.5 py-1.5 font-mono text-[11px] text-zinc-700">
                        {[m.phone, m.email].filter(Boolean).join(' · ') || '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">
            {te('print.coverSpotsSummary')}
          </h2>
          <table className="w-full border-collapse border border-zinc-300 text-xs">
            <thead>
              <tr className="bg-zinc-100 text-[10px] uppercase tracking-wider text-zinc-600">
                <th className="border border-zinc-300 px-2.5 py-1.5 text-left">Spot</th>
                <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                  {te('print.metaBooth')}
                </th>
                <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                  {te('print.metaOperator')}
                </th>
                <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                  {te('print.colIntercom')}
                </th>
                {includeInternalContacts && (
                  <th className="border border-zinc-300 px-2.5 py-1.5 text-left">
                    {te('print.colContact')}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => {
                const op = getOperatorForSpot(spot);
                return (
                  <tr key={spot.id}>
                    <td className="border border-zinc-300 px-2.5 py-1.5 font-bold text-zinc-900">
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-1.5"
                        style={{ backgroundColor: spot.accent }}
                      />
                      {spot.name}
                    </td>
                    <td className="border border-zinc-300 px-2.5 py-1.5 text-zinc-700">
                      {spot.location || '—'}
                    </td>
                    <td className="border border-zinc-300 px-2.5 py-1.5 font-semibold text-zinc-900">
                      {op
                        ? `${op.name}${op.callsign ? ` (${op.callsign})` : ''}`
                        : te('print.unassignedOp')}
                    </td>
                    <td className="border border-zinc-300 px-2.5 py-1.5 font-mono text-zinc-700">
                      {spot.intercomChannel || '—'}
                    </td>
                    {includeInternalContacts && (
                      <td className="border border-zinc-300 px-2.5 py-1.5 font-mono text-[11px] text-zinc-700">
                        {op
                          ? [
                              op.phone,
                              op.whatsapp && op.whatsapp !== op.phone ? `WA: ${op.whatsapp}` : '',
                              op.venueExt ? `Ext: ${op.venueExt}` : '',
                              op.breakRoom,
                              op.intercomChannel ? `IC: ${op.intercomChannel}` : '',
                              op.handyChannel ? `Radio: ${op.handyChannel}` : '',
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
      </div>

      {renderPageFooter(pageNum)}
    </div>
  );

  const renderTechPage = (pageNum) => (
    <div
      key={`page-tech-${pageNum}`}
      className={`print-page print-sheet-root mx-auto ${pageWidthClass} ${minPageHeightClass} bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-7 flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-3 mb-5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {te('print.techSpotsMatrix')}
            </div>
            <h1 className="text-xl font-black text-zinc-950">{project.title}</h1>
          </div>
          <div className="text-right text-xs text-zinc-600 font-mono">
            {versionLabel} · {te('print.pageOf', { current: pageNum, total: totalPages })}
          </div>
        </div>

        <div className="mb-5 border border-zinc-300 rounded p-3 bg-zinc-50">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 mb-1.5">
            {te('print.techIntercomRigging')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                {te('print.colIntercom')}
              </div>
              <div className="text-zinc-900 whitespace-pre-wrap mt-0.5">
                {project.intercomInfo || '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-zinc-500 uppercase">
                House / Rigging
              </div>
              <div className="text-zinc-900 whitespace-pre-wrap mt-0.5">
                {project.houseNotes || '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-5">
          <table className="w-full border-collapse border border-zinc-300 text-[11px]">
            <thead>
              <tr className="bg-zinc-900 text-white text-[9px] uppercase tracking-wider">
                <th className="border border-zinc-700 px-2 py-1.5 text-left">Spot</th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.metaBooth')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.metaFixture')} / {te('print.metaOptics')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.colThrow')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.colTrim')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.colAngle')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.colIntercom')}
                </th>
                <th className="border border-zinc-700 px-2 py-1.5 text-left">
                  {te('print.boomerangLegend')}
                </th>
              </tr>
            </thead>
            <tbody>
              {allSpots.map((spot) => (
                <tr key={spot.id}>
                  <td className="border border-zinc-300 px-2 py-1.5 font-bold text-zinc-900">
                    {spot.name}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 text-zinc-700">
                    {spot.location || '—'}
                    {spot.boothNotes ? (
                      <div className="text-[9px] text-zinc-500 mt-0.5">{spot.boothNotes}</div>
                    ) : null}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 text-zinc-800">
                    {spot.fixtureModel || '—'}
                    {spot.lensSetup ? (
                      <div className="text-[10px] font-mono text-zinc-600">{spot.lensSetup}</div>
                    ) : null}
                    {(spot.powerCircuit || spot.dmxAddress) && (
                      <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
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
                              className="px-1 rounded border border-zinc-300 bg-zinc-100 text-[8.5px] font-mono font-bold text-zinc-700"
                            >
                              {m.code}
                              {m.mode === 'fixed_on' ? ' (ON)' : ''}
                            </span>
                          ))}
                      </div>
                    )}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 font-mono">
                    {spot.throwDistance || '—'}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 font-mono">
                    {spot.trimHeight || '—'}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 font-mono">
                    {spot.beamAngle || '—'}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5 font-mono">
                    {spot.intercomChannel || '—'}
                    {spot.radioChannel ? (
                      <div className="text-[9px] text-zinc-500 mt-0.5">
                        Radio: {spot.radioChannel}
                      </div>
                    ) : null}
                  </td>
                  <td className="border border-zinc-300 px-2 py-1.5">
                    <div className="flex flex-wrap gap-1">
                      {(spot.frames || [])
                        .filter((f) => f.slot !== 'Open')
                        .map((f) => (
                          <span
                            key={f.id || f.slot}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-zinc-300 bg-zinc-50 text-[9px] font-mono"
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-zinc-400"
                              style={{ backgroundColor: f.hex }}
                            />
                            {f.slot}:{f.code}
                          </span>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px]">
          <div className="border border-zinc-300 rounded p-2.5">
            <div className="font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
              {te('print.techLegendPositions')}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {(project.stagePositions || []).map((p) => (
                <span key={p.code} className="text-zinc-800">
                  <strong className="font-mono">{p.code}</strong>: {p.label || ''}
                </span>
              ))}
            </div>
          </div>
          <div className="border border-zinc-300 rounded p-2.5">
            <div className="font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
              {te('print.techLegendSizes')}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {(project.beamSizes || []).map((b) => (
                <span key={b.code} className="text-zinc-800">
                  <strong className="font-mono">{b.code}</strong>:{' '}
                  {translateBeamSize(b.label, exportLang)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {renderPageFooter(pageNum)}
    </div>
  );

  const renderCuePage = (page, pageNum) => {
    const spotsToShow = docType === 'master' ? masterSpots : activeSpot ? [activeSpot] : [];
    const totalColSpan =
      1 +
      (cols.time ? 1 : 0) +
      (cols.lx ? 1 : 0) +
      (cols.trigger ? 1 : 0) +
      (cols.notes && docType === 'master' ? 1 : 0) +
      (docType === 'master'
        ? spotsToShow.length
        : 2 +
          (cols.pos ? 1 : 0) +
          (cols.int ? 1 : 0) +
          (cols.size ? 1 : 0) +
          (cols.color ? 1 : 0) +
          (cols.notes ? 1 : 0));

    const activeSpotOp = activeSpot ? getOperatorForSpot(activeSpot) : null;

    return (
      <div
        key={`page-cues-${pageNum}`}
        className={`print-page print-sheet-root mx-auto ${pageWidthClass} ${minPageHeightClass} bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-6 flex flex-col justify-between ${fontClass}`}
      >
        <div>
          {page.isFirstCuePage ? (
            <>
              <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-3 mb-3 gap-4">
                <div className="flex items-center gap-3">
                  {renderBadgeOrLogo('md')}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      {docType === 'master'
                        ? te('print.sheetTitleMaster')
                        : `${te('print.sheetTitleIndividual')} — ${activeSpot?.name || ''}`}
                    </div>
                    <h1 className="text-xl font-black tracking-tight text-zinc-950 leading-tight">
                      {project.title}
                    </h1>
                    <div className="text-[11px] text-zinc-600 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                      <span>
                        <strong>{te('print.metaVenue')}:</strong> {project.venue || '—'}
                      </span>
                      <span>
                        <strong>{te('print.metaCast')}:</strong> {activeCastName}
                      </span>
                      <span>
                        <strong>{te('print.metaVersion')}:</strong> {versionLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right text-[10px] text-zinc-600 shrink-0">
                  <div>
                    <strong>{te('print.metaDesigner')}:</strong> {designerName || '—'}
                  </div>
                  <div>
                    <strong>{te('print.metaDate')}:</strong> {todayStr}
                  </div>
                  <div className="font-mono font-bold text-zinc-900 mt-0.5">
                    {te('print.pageOf', { current: pageNum, total: totalPages })}
                  </div>
                </div>
              </div>

              {docType === 'individual' && activeSpot && (
                <div className="mb-3 p-2.5 bg-zinc-100 border border-zinc-300 rounded flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                    <span>
                      <strong>{te('print.metaOperator')}:</strong>{' '}
                      <span className="font-bold text-zinc-950">
                        {activeSpotOp
                          ? `${activeSpotOp.name}${
                              activeSpotOp.callsign ? ` (${activeSpotOp.callsign})` : ''
                            }`
                          : te('print.unassignedOp')}
                      </span>
                      {includeInternalContacts && activeSpotOp?.phone && (
                        <span className="ml-1.5 font-mono text-[10px] text-zinc-600">
                          [{activeSpotOp.phone}]
                        </span>
                      )}
                    </span>
                    <span>
                      <strong>{te('print.metaBooth')}:</strong> {activeSpot.location || '—'}
                    </span>
                    <span>
                      <strong>{te('print.metaFixture')}:</strong> {activeSpot.fixtureModel || '—'}{' '}
                      {activeSpot.lensSetup ? `(${activeSpot.lensSetup})` : ''}
                    </span>
                    {activeSpot.intercomChannel && (
                      <span>
                        <strong>{te('print.colIntercom')}:</strong>{' '}
                        {activeSpot.intercomChannel}
                      </span>
                    )}
                    {activeSpot.boothNotes && (
                      <span className="text-zinc-600 italic">
                        <strong>{te('print.metaBoothNotes')}:</strong>{' '}
                        {activeSpot.boothNotes}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
                      {te('print.boomerangLegend')}:
                    </span>
                    {(activeSpot.frames || [])
                      .filter((f) => f.slot !== 'Open')
                      .map((f) => (
                        <span
                          key={f.id || f.slot}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-zinc-300 rounded text-[10px] font-mono"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-zinc-400"
                            style={{ backgroundColor: f.hex }}
                          />
                          <strong>{f.slot}</strong> {f.code}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between border-b border-zinc-400 pb-1.5 mb-2 text-[10px] text-zinc-600">
              <div className="font-bold text-zinc-900">
                {project.title}{' '}
                <span className="font-normal text-zinc-500">
                  ·{' '}
                  {docType === 'master'
                    ? te('print.sheetTitleMaster')
                    : activeSpot?.name}
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span>{versionLabel}</span>
                <span>{activeCastName}</span>
                <span className="font-bold text-zinc-900">
                  {te('print.pageOf', { current: pageNum, total: totalPages })}
                </span>
              </div>
            </div>
          )}

          <table className="w-full border-collapse border border-zinc-400">
            <thead>
              <tr className="bg-zinc-900 text-white text-[9px] uppercase tracking-wider">
                <th
                  className={`border border-zinc-700 ${cellPad} text-left ${
                    isPortraitMaster ? 'w-8' : 'w-10'
                  }`}
                >
                  {te('print.colQ')}
                </th>
                {cols.time && (
                  <th
                    className={`border border-zinc-700 ${cellPad} text-left ${
                      isPortraitMaster ? 'w-11' : 'w-16'
                    }`}
                  >
                    {te('print.colTime')}
                  </th>
                )}
                {cols.lx && (
                  <th
                    className={`border border-zinc-700 ${cellPad} text-left ${
                      isPortraitMaster ? 'w-8' : 'w-12'
                    }`}
                  >
                    {te('print.colLx')}
                  </th>
                )}
                {cols.trigger && (
                  <th
                    className={`border border-zinc-700 ${cellPad} text-left ${
                      isPortraitMaster ? 'min-w-[95px]' : 'min-w-[140px]'
                    }`}
                  >
                    {te('print.colTrigger')}
                  </th>
                )}
                {cols.notes && docType === 'master' && (
                  <th className={`border border-zinc-700 ${cellPad} text-left min-w-[90px]`}>
                    {te('print.colNotes')}
                  </th>
                )}

                {docType === 'master' ? (
                  spotsToShow.map((spot) => {
                    const op = getOperatorForSpot(spot);
                    return (
                      <th
                        key={spot.id}
                        className={`border border-zinc-700 ${cellPad} text-left ${
                          isPortraitMaster ? 'min-w-[150px]' : 'min-w-[175px]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold">{spot.name}</span>
                          <span className="text-[8px] font-normal text-zinc-300 truncate max-w-[95px]">
                            {op ? op.callsign || op.name : te('print.unassignedOp')}
                          </span>
                        </div>
                      </th>
                    );
                  })
                ) : (
                  <>
                    <th className={`border border-zinc-700 ${cellPad} text-left`}>
                      {te('print.colCmd')}
                    </th>
                    <th className={`border border-zinc-700 ${cellPad} text-left`}>
                      {te('print.colTarget')}
                    </th>
                    {cols.pos && (
                      <th className={`border border-zinc-700 ${cellPad} text-left`}>
                        {te('print.colPos')}
                      </th>
                    )}
                    {cols.int && (
                      <th className={`border border-zinc-700 ${cellPad} text-left`}>
                        {te('print.colInt')}
                      </th>
                    )}
                    {cols.size && (
                      <th className={`border border-zinc-700 ${cellPad} text-left`}>
                        {te('print.colSize')}
                      </th>
                    )}
                    {cols.color && (
                      <th className={`border border-zinc-700 ${cellPad} text-left`}>
                        {te('print.colColor')}
                      </th>
                    )}
                    {cols.notes && (
                      <th className={`border border-zinc-700 ${cellPad} text-left`}>
                        {te('print.colNotes')}
                      </th>
                    )}
                  </>
                )}
              </tr>
            </thead>

            <tbody>
              {page.items.map((item, itemIdx) => {
                if (item.type === 'section') {
                  const sec = item.section;
                  return (
                    <tr
                      key={`sec-${sec.id}-${itemIdx}`}
                      className="print-section-header bg-zinc-200 border-y border-zinc-400"
                    >
                      <td
                        colSpan={totalColSpan}
                        className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-800"
                      >
                        <div className="flex items-center justify-between">
                          <span>
                            {sec.title}
                            {item.continued ? ' (cont.)' : ''}
                          </span>
                          {!isReadOnly && onToggleSectionPageBreak && !item.continued && (
                            <button
                              type="button"
                              onClick={() => onToggleSectionPageBreak(sec.id)}
                              title={te('print.togglePageBreak')}
                              className={`print:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors ${
                                sec.pageBreakBefore
                                  ? 'bg-zinc-900 text-white'
                                  : 'bg-white/80 text-zinc-600 hover:bg-white border border-zinc-300'
                              }`}
                            >
                              <Scissors className="w-2.5 h-2.5" />
                              {sec.pageBreakBefore ? te('print.pageBreakActive') : ''}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }

                const cue = item.cue;
                const tr = trackingByCue[cue.id] || {};
                const isStandbyRow = Object.values(cue.spots || {}).some(
                  (a) => a?.cmd === 'standby'
                );
                return (
                  <tr
                    key={cue.id}
                    className={`print-cue-row border-b border-zinc-300 ${
                      isStandbyRow ? 'bg-amber-50' : 'even:bg-zinc-50/70'
                    }`}
                  >
                    <td
                      className={`border border-zinc-300 ${cellPad} font-mono font-bold text-zinc-950 align-top`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span>{cue.num}</span>
                        {!isReadOnly && onToggleCuePageBreak && (
                          <button
                            type="button"
                            onClick={() => onToggleCuePageBreak(cue.id)}
                            title={te('print.togglePageBreak')}
                            className={`print:hidden p-0.5 rounded transition-colors ${
                              cue.pageBreakBefore
                                ? 'bg-zinc-900 text-white'
                                : 'text-zinc-400 hover:text-zinc-700'
                            }`}
                          >
                            <Scissors className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      {cue.flag === 'attention' && (
                        <span className="inline-block w-2 h-2 rounded-full bg-amber-500 ml-1" />
                      )}
                      {cue.flag === 'critical' && (
                        <span className="inline-block w-2 h-2 rounded-full bg-red-600 ml-1" />
                      )}
                    </td>

                    {cols.time && (
                      <td
                        className={`border border-zinc-300 ${cellPad} font-mono text-zinc-700 align-top`}
                      >
                        {cue.timecode || '—'}
                      </td>
                    )}

                    {cols.lx && (
                      <td
                        className={`border border-zinc-300 ${cellPad} font-mono text-zinc-700 align-top`}
                      >
                        {cue.lxQ || '—'}
                      </td>
                    )}

                    {cols.trigger && (
                      <td
                        className={`border border-zinc-300 ${cellPad} text-zinc-900 align-top`}
                      >
                        {cue.isVisual && (
                          <span className="inline-block mr-1 px-1 py-0.2 bg-sky-100 text-sky-900 text-[8px] font-bold uppercase rounded">
                            VIS
                          </span>
                        )}
                        <span className="font-medium">{cue.trigger || '—'}</span>
                      </td>
                    )}

                    {cols.notes && docType === 'master' && (
                      <td
                        className={`border border-zinc-300 ${cellPad} text-zinc-600 italic align-top`}
                      >
                        {cue.notes || ''}
                      </td>
                    )}

                    {docType === 'master' ? (
                      spotsToShow.map((spot) => {
                        const act = cue.spots?.[spot.id] || {};
                        const cell = tr[spot.id] || {};
                        const eff = cell.effective || {};
                        const cmd = act.cmd || '';
                        const inherit = !cmd && cell.isTracked ? true : cmd === 'adjust';
                        const rawTarget = act.target || (inherit ? eff.target : '');
                        const activePos = act.pos || (inherit ? eff.pos : '');
                        const activeInt = act.intensity || (inherit ? eff.intensity : '');
                        const activeSizeRaw = act.size || (inherit ? eff.size : '');
                        const activeColorCode = act.color || (inherit ? eff.color : '');
                        const activeModStr =
                          String(act.modifiers || '').toUpperCase() === 'NONE'
                            ? ''
                            : act.modifiers || (inherit ? eff.modifiers : '');
                        const hex = resolveColorHex(spot, activeColorCode);

                        const detailTokens = [];
                        if (cols.pos && activePos) detailTokens.push(activePos);
                        if (cols.int && activeInt) {
                          detailTokens.push(formatIntensityValue(activeInt, intensityFormat));
                        }
                        if (cols.size && activeSizeRaw) {
                          detailTokens.push(translateBeamSize(activeSizeRaw, exportLang));
                        }

                        return (
                          <td
                            key={spot.id}
                            className={`border border-zinc-300 ${cellPad} align-top`}
                          >
                            {cmd ? (
                              <div>
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span className="font-bold uppercase text-[9px] px-1 rounded bg-zinc-200 text-zinc-900">
                                    {te(`commands.${cmd}`)}
                                  </span>
                                  {rawTarget && (
                                    <span className="font-bold text-zinc-950">
                                      {resolveTargetLabel(rawTarget)}
                                    </span>
                                  )}
                                  {act.time && act.time !== '0s' && (
                                    <span className="text-[9px] font-mono text-zinc-500">
                                      ({act.time})
                                    </span>
                                  )}
                                </div>
                                {(detailTokens.length > 0 || (cols.color && (activeColorCode || activeModStr))) && (
                                  <div className="text-[9px] text-zinc-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                                    {detailTokens.length > 0 && (
                                      <span>{detailTokens.join(' · ')}</span>
                                    )}
                                    {cols.color && (activeColorCode || activeModStr) && (
                                      <span className="inline-flex items-center gap-0.5">
                                        {hex && (
                                          <span
                                            className="inline-block w-2 h-2 rounded-full border border-zinc-400"
                                            style={{ backgroundColor: hex }}
                                          />
                                        )}
                                        {formatFrameLabel(spot, activeColorCode, activeModStr)}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {cols.fsNote && act.spotNotes && (
                                  <div className="text-[9px] italic text-zinc-500 mt-0.5">
                                    {act.spotNotes}
                                  </div>
                                )}
                              </div>
                            ) : cell.isTracked ? (
                              <div className="text-[9px] text-zinc-400">
                                ↓ {resolveTargetLabel(rawTarget)}
                                {cols.int && activeInt
                                  ? ` · ${formatIntensityValue(activeInt, intensityFormat)}`
                                  : ''}
                              </div>
                            ) : (
                              <span className="text-zinc-300">—</span>
                            )}
                          </td>
                        );
                      })
                    ) : (
                      (() => {
                        const act = (activeSpot && cue.spots?.[activeSpot.id]) || {};
                        const cell = (activeSpot && tr[activeSpot.id]) || {};
                        const eff = cell.effective || {};
                        const cmd = act.cmd || '';
                        const isTracking = !cmd && cell.isTracked;
                        const inherit = isTracking || cmd === 'adjust';
                        const rawTarget = act.target || (inherit ? eff.target : '');
                        const activePos = act.pos || (inherit ? eff.pos : '');
                        const activeInt = act.intensity || (inherit ? eff.intensity : '');
                        const activeSizeRaw = act.size || (inherit ? eff.size : '');
                        const activeColorCode = act.color || (inherit ? eff.color : '');
                        const activeModStr =
                          String(act.modifiers || '').toUpperCase() === 'NONE'
                            ? ''
                            : act.modifiers || (inherit ? eff.modifiers : '');
                        const hex = activeSpot
                          ? resolveColorHex(activeSpot, activeColorCode)
                          : null;

                        return (
                          <>
                            <td className={`border border-zinc-300 ${cellPad} align-top`}>
                              {cmd ? (
                                <span className="font-bold uppercase text-[9px] px-1 rounded bg-zinc-200 text-zinc-900">
                                  {te(`commands.${cmd}`)}{' '}
                                  {act.time && act.time !== '0s' ? act.time : ''}
                                </span>
                              ) : isTracking ? (
                                <span className="text-zinc-400 font-mono">↓</span>
                              ) : (
                                <span className="text-zinc-300">—</span>
                              )}
                            </td>
                            <td
                              className={`border border-zinc-300 ${cellPad} align-top ${
                                isTracking
                                  ? 'text-zinc-400'
                                  : 'font-bold text-zinc-950'
                              }`}
                            >
                              {cmd || isTracking ? resolveTargetLabel(rawTarget) : '—'}
                            </td>
                            {cols.pos && (
                              <td
                                className={`border border-zinc-300 ${cellPad} align-top font-mono ${
                                  isTracking ? 'text-zinc-400' : 'text-zinc-800'
                                }`}
                              >
                                {cmd || isTracking ? activePos || '—' : '—'}
                              </td>
                            )}
                            {cols.int && (
                              <td
                                className={`border border-zinc-300 ${cellPad} align-top font-mono ${
                                  isTracking ? 'text-zinc-400' : 'text-zinc-800'
                                }`}
                              >
                                {cmd || isTracking
                                  ? activeInt
                                    ? formatIntensityValue(activeInt, intensityFormat)
                                    : '—'
                                  : '—'}
                              </td>
                            )}
                            {cols.size && (
                              <td
                                className={`border border-zinc-300 ${cellPad} align-top ${
                                  isTracking ? 'text-zinc-400' : 'text-zinc-800'
                                }`}
                              >
                                {cmd || isTracking
                                  ? activeSizeRaw
                                    ? translateBeamSize(activeSizeRaw, exportLang)
                                    : '—'
                                  : '—'}
                              </td>
                            )}
                            {cols.color && (
                              <td
                                className={`border border-zinc-300 ${cellPad} align-top ${
                                  isTracking ? 'text-zinc-400' : 'text-zinc-800'
                                }`}
                              >
                                {cmd || isTracking ? (
                                  <span className="inline-flex items-center gap-1">
                                    {hex && (
                                      <span
                                        className="w-2 h-2 rounded-full border border-zinc-400"
                                        style={{ backgroundColor: hex }}
                                      />
                                    )}
                                    {activeColorCode || activeModStr
                                      ? formatFrameLabel(activeSpot, activeColorCode || 'Open', activeModStr)
                                      : 'Open'}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                            )}
                            {cols.notes && (
                              <td
                                className={`border border-zinc-300 ${cellPad} align-top text-zinc-600 italic`}
                              >
                                {[cue.notes, cols.fsNote ? act.spotNotes : '']
                                  .filter(Boolean)
                                  .join(' · ')}
                              </td>
                            )}
                          </>
                        );
                      })()
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {renderPageFooter(pageNum)}
      </div>
    );
  };

  return (
    <div className="print-pages-stack space-y-6">
      {allPages.map((page, index) => {
        const pageNum = index + 1;
        if (page.kind === 'cover') return renderCoverPage(pageNum);
        if (page.kind === 'tech') return renderTechPage(pageNum);
        return renderCuePage(page, pageNum);
      })}
    </div>
  );
}
