import React, { useMemo, useState } from 'react';
import { Scissors } from 'lucide-react';
import { useLang, translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import { formatIntensityValue } from '../../utils/intensity.js';
import { formatTargetDisplay, isFrostItem } from '../../utils/tracking.js';
import { sanitizeOperatorForInternalPrint } from '../../utils/privacy.js';
import { formatDisplayDate } from '../../utils/dates.js';
import {
  getPaperDimensions,
  formatPrintColor,
  buildMasterSpotGroups,
  computePrintSpotCellState,
  paginateCuesForPrint,
  formatPrintVersionBadge,
  stripVersionPrefix
} from '../../utils/printLayout.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';
import { PrintCoverPage, PrintTechSheetPage } from './PrintCoverAndTechPages.jsx';

const DEFAULT_VISIBLE_COLS = {
  time: true,
  lx: true,
  trigger: true,
  notes: true,
  pos: true,
  int: true,
  size: true,
  color: true,
  fsNote: true
};

function getCommandBadgeTone(kind, isMono = false) {
  if (isMono) {
    switch (kind) {
      case 'entry':
        return 'bg-zinc-900 text-white border-zinc-900';
      case 'exit':
        return 'bg-white text-zinc-950 border-zinc-900';
      case 'standby':
        return 'bg-zinc-200 text-zinc-950 border-zinc-800';
      case 'change':
        return 'bg-zinc-100 text-zinc-950 border-zinc-600';
      default:
        return 'bg-zinc-100 text-zinc-900 border-zinc-400';
    }
  }
  switch (kind) {
    case 'entry':
      return 'bg-emerald-100 text-emerald-950 border-emerald-400';
    case 'exit':
      return 'bg-rose-100 text-rose-950 border-rose-400';
    case 'standby':
      return 'bg-amber-100 text-amber-950 border-amber-400';
    case 'change':
      return 'bg-sky-100 text-sky-950 border-sky-400';
    default:
      return 'bg-zinc-100 text-zinc-900 border-zinc-300';
  }
}

function getScaleTokens(fontScale = 'normal', isDenseAutoFit = false) {
  if (isDenseAutoFit) {
    if (fontScale === 'compact') {
      return {
        body: 'text-[8.5px] leading-tight',
        thead: 'text-[7.5px]',
        section: 'text-[8.5px]',
        qNum: 'text-[11.5px]',
        time: 'text-[8.5px]',
        target: 'text-[9px]',
        badge: 'text-[7.5px] px-1 py-[2px]',
        badgeIcon: 'w-2.5 h-2.5',
        detail: 'text-[8px]',
        note: 'text-[8px]',
        cellPad: 'px-1 py-0.5',
        qColW: 'w-[38px]',
        timeColW: 'w-[48px]',
        lxColW: 'w-[32px]',
        triggerColW: 'w-[120px]'
      };
    }
    if (fontScale === 'large') {
      return {
        body: 'text-[10.5px] leading-snug',
        thead: 'text-[8.5px]',
        section: 'text-[10px]',
        qNum: 'text-[14.5px]',
        time: 'text-[10.5px]',
        target: 'text-[11px]',
        badge: 'text-[9px] px-1.5 py-[2.5px]',
        badgeIcon: 'w-3 h-3',
        detail: 'text-[9.5px]',
        note: 'text-[9px]',
        cellPad: 'px-1.5 py-1.5',
        qColW: 'w-[44px]',
        timeColW: 'w-[56px]',
        lxColW: 'w-[36px]',
        triggerColW: 'w-[138px]'
      };
    }
    return {
      body: 'text-[9.5px] leading-tight',
      thead: 'text-[8px]',
      section: 'text-[9px]',
      qNum: 'text-[13px]',
      time: 'text-[9.5px]',
      target: 'text-[10px]',
      badge: 'text-[8.5px] px-1 py-[2px]',
      badgeIcon: 'w-2.5 h-2.5',
      detail: 'text-[8.5px]',
      note: 'text-[8.5px]',
      cellPad: 'px-1 py-1',
      qColW: 'w-[42px]',
      timeColW: 'w-[52px]',
      lxColW: 'w-[34px]',
      triggerColW: 'w-[128px]'
    };
  }

  if (fontScale === 'compact') {
    return {
      body: 'text-[9.5px] leading-tight',
      thead: 'text-[8px]',
      section: 'text-[9px]',
      qNum: 'text-[13px]',
      time: 'text-[9.5px]',
      target: 'text-[10px]',
      badge: 'text-[8.5px] px-1.5 py-[2.5px]',
      badgeIcon: 'w-2.5 h-2.5',
      detail: 'text-[8.5px]',
      note: 'text-[8.5px]',
      cellPad: 'px-1.5 py-1',
      qColW: 'w-[44px]',
      timeColW: 'w-[54px]',
      lxColW: 'w-[38px]',
      triggerColW: 'w-[160px]'
    };
  }

  if (fontScale === 'large') {
    return {
      body: 'text-[13px] leading-snug',
      thead: 'text-[10px]',
      section: 'text-[11.5px]',
      qNum: 'text-[18px]',
      time: 'text-[12.5px]',
      target: 'text-[13.5px]',
      badge: 'text-[11px] px-2 py-[3.5px]',
      badgeIcon: 'w-3.5 h-3.5',
      detail: 'text-[11px]',
      note: 'text-[10.5px]',
      cellPad: 'px-2.5 py-2',
      qColW: 'w-[56px]',
      timeColW: 'w-[70px]',
      lxColW: 'w-[48px]',
      triggerColW: 'w-[195px]'
    };
  }

  // Normal
  return {
    body: 'text-[11px] leading-snug',
    thead: 'text-[9px]',
    section: 'text-[10px]',
    qNum: 'text-[15px]',
    time: 'text-[11px]',
    target: 'text-[11.5px]',
    badge: 'text-[9.5px] px-1.5 py-[3px]',
    badgeIcon: 'w-3 h-3',
    detail: 'text-[9.5px]',
    note: 'text-[9.5px]',
    cellPad: 'px-2 py-1.5',
    qColW: 'w-[50px]',
    timeColW: 'w-[62px]',
    lxColW: 'w-[42px]',
    triggerColW: 'w-[175px]'
  };
}

export default function PrintSheetPreview({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  designerName = '',
  docType = 'master',
  selectedSpotId = '',
  selectedMasterSpotIds = [],
  masterLayoutMode = 'autofit',
  individualMode = 'compact',
  paperSize = 'a4',
  orientation = 'landscape',
  fontScale = 'normal',
  colorFormat = 'swatch_frame_code',
  printTheme = 'color',
  coverLayout = 'poster',
  coverBlocks,
  techBlocks,
  sectionFlow = 'keep_together',
  includeCoverPage = false,
  includeTechSheet = false,
  includeInternalContacts = false,
  visiblePrintCols = DEFAULT_VISIBLE_COLS,
  onToggleSectionPageBreak,
  onToggleCuePageBreak,
  isReadOnly = false
}) {
  const { lang } = useLang();
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const cols = { ...DEFAULT_VISIBLE_COLS, ...(visiblePrintCols || {}) };
  const [hoveredCutKey, setHoveredCutKey] = useState(null);
  const isMono = printTheme === 'mono';

  const allSpots = project.spots || [];
  const characters = project.characters || [];
  const sections = project.sections || [];
  const activeCastName = project.activeCast || 'Cast A';
  const targetDisplayMode = project.targetDisplayMode || 'character';
  const intensityFormat = project.intensityFormat || 'off_full';
  const unassignedLabel = te('cast.unassignedActor');

  const versionObj = (project.versions || []).find(
    (v) => v.id === project.currentVersionId
  );
  const versionLabel = versionObj ? versionObj.label : project.currentVersion || 'Draft';
  const vBadge = formatPrintVersionBadge(versionLabel);
  const vClean = stripVersionPrefix(versionLabel);

  const paperDims = useMemo(
    () => getPaperDimensions(paperSize, orientation),
    [paperSize, orientation]
  );

  const todayStr = formatDisplayDate(new Date(), lang);

  const getOperatorForSpot = (spot) => {
    const op = operators.find((o) => o.id === spot?.operatorId);
    return sanitizeOperatorForInternalPrint(op, includeInternalContacts);
  };

  const resolveTargetLabel = (rawTarget) => {
    if (!rawTarget) return '';
    return formatTargetDisplay(
      rawTarget,
      characters,
      activeCastName,
      targetDisplayMode,
      unassignedLabel
    ).display;
  };

  const masterSpots = useMemo(() => {
    if (Array.isArray(selectedMasterSpotIds) && selectedMasterSpotIds.length > 0) {
      const filtered = allSpots.filter((s) => selectedMasterSpotIds.includes(s.id));
      if (filtered.length > 0) return filtered;
    }
    return allSpots;
  }, [allSpots, selectedMasterSpotIds]);

  const masterSpotGroups = useMemo(
    () => buildMasterSpotGroups(masterSpots, paperSize, orientation, masterLayoutMode),
    [masterSpots, paperSize, orientation, masterLayoutMode]
  );

  const individualSpotsToRender = useMemo(() => {
    if (docType !== 'individual') return [];
    if (selectedSpotId === '__all__') return allSpots;
    const match = allSpots.find((s) => s.id === selectedSpotId) || allSpots[0];
    return match ? [match] : [];
  }, [docType, selectedSpotId, allSpots]);

  // Build ordered list of all discrete pages
  const allPages = useMemo(() => {
    const list = [];
    if (includeCoverPage) list.push({ kind: 'cover' });
    if (includeTechSheet) list.push({ kind: 'tech' });

    if (docType === 'master') {
      const baseCuePages = paginateCuesForPrint({
        cues: orderedCues,
        sections,
        spots: masterSpots,
        paperSize,
        orientation,
        fontScale,
        docType: 'master',
        sectionFlow,
        cols
      });

      const isSplit = masterSpotGroups.length > 1;
      baseCuePages.forEach((cuePage, sheetIdx) => {
        masterSpotGroups.forEach((groupSpots, groupIdx) => {
          const letter = String.fromCharCode(65 + groupIdx); // A, B, C...
          const firstName = groupSpots[0]?.name || '';
          const lastName = groupSpots[groupSpots.length - 1]?.name || '';
          const rangeLabel =
            groupSpots.length > 1 ? `${firstName}–${lastName}` : firstName;
          list.push({
            kind: 'cues',
            docType: 'master',
            isFirstCuePage: cuePage.isFirstCuePage,
            items: cuePage.items,
            spots: groupSpots,
            spreadLabel: isSplit ? `${sheetIdx + 1}${letter}` : '',
            spreadRange: isSplit ? rangeLabel : ''
          });
        });
      });
    } else {
      individualSpotsToRender.forEach((spot) => {
        const spotCues =
          individualMode === 'compact'
            ? orderedCues.filter((cue) => {
                const act = cue.spots?.[spot.id];
                return (
                  act &&
                  (act.cmd || act.target || act.pos || act.intensity || act.color || act.spotNotes)
                );
              })
            : orderedCues;

        const spotPages = paginateCuesForPrint({
          cues: spotCues,
          sections,
          spots: [spot],
          paperSize,
          orientation,
          fontScale,
          docType: 'individual',
          sectionFlow,
          cols
        });

        spotPages.forEach((cuePage) => {
          list.push({
            kind: 'cues',
            docType: 'individual',
            isFirstCuePage: cuePage.isFirstCuePage,
            items: cuePage.items,
            spot,
            spots: [spot],
            spreadLabel: '',
            spreadRange: ''
          });
        });
      });
    }

    return list;
  }, [
    includeCoverPage,
    includeTechSheet,
    docType,
    orderedCues,
    sections,
    masterSpots,
    masterSpotGroups,
    individualSpotsToRender,
    individualMode,
    paperSize,
    orientation,
    fontScale,
    sectionFlow,
    cols.notes,
    cols.fsNote
  ]);

  const totalPages = allPages.length;

  const renderBadgeOrLogo = () => {
    const printLogoSrc = project.productionLogo || project.logoImage;
    if (printLogoSrc) {
      const logoDim = project.productionLogo
        ? 'h-10 max-w-[150px] px-1.5'
        : 'w-10 h-10';
      return (
        <img
          src={printLogoSrc}
          alt={project.title}
          className={`${logoDim} rounded-lg object-contain border border-zinc-300 bg-white shrink-0 ${
            isMono ? 'grayscale contrast-125' : ''
          }`}
        />
      );
    }
    return (
      <div
        className="w-10 h-10 text-sm rounded-lg flex items-center justify-center font-black tracking-tight text-white shrink-0"
        style={{ backgroundColor: isMono ? '#18181b' : project.logoColor || '#18181b' }}
      >
        {(project.logoText || 'SC').slice(0, 4)}
      </div>
    );
  };

  const renderPageFooter = (pageNum, spreadLabel = '') => (
    <div className="mt-4 pt-2 border-t border-zinc-300 flex items-center justify-between text-[9px] text-zinc-500">
      <span>
        SpotCue · {project.title} · {activeCastName} · {vBadge}
        {spreadLabel ? ` · ${te('print.sheetSpreadBadge', { code: spreadLabel })}` : ''}
      </span>
      <span className="font-mono font-semibold text-zinc-700">
        {te('print.pageOf', { current: pageNum, total: totalPages })}
      </span>
    </div>
  );

  const renderColorPill = (spot, colorCode, modifiersStr = '', dense = false) => {
    const info = formatPrintColor(spot, colorCode, modifiersStr, colorFormat);
    if (!info.text && !info.showSwatch) return null;
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {info.showSwatch && (
          <FrameSwatch
            hex={info.hex}
            hex2={info.hex2}
            refImage={info.refImage}
            diffused={info.diffused}
            sizeClass={dense ? 'w-2 h-2' : 'w-2.5 h-2.5'}
            className={`!border-zinc-400 ${isMono ? 'grayscale' : ''}`}
          />
        )}
        <span>{info.text}</span>
      </span>
    );
  };

  const renderExternalCutHandle = ({ cutKey, isActive, onClick }) => {
    const isHovered = hoveredCutKey === cutKey;
    const tableSpanPx = Math.max(200, paperDims.widthPx - 40);
    return (
      <>
        <button
          type="button"
          onClick={onClick}
          onMouseEnter={() => setHoveredCutKey(cutKey)}
          onMouseLeave={() => setHoveredCutKey((prev) => (prev === cutKey ? null : prev))}
          onFocus={() => setHoveredCutKey(cutKey)}
          onBlur={() => setHoveredCutKey((prev) => (prev === cutKey ? null : prev))}
          title={isActive ? te('print.manualBreakActiveHint') : te('print.cutHereHint')}
          aria-label={isActive ? te('print.manualBreakActiveHint') : te('print.cutHereHint')}
          className={`no-print print:hidden absolute -left-[48px] -top-[10px] z-30 inline-flex items-center justify-center w-6 h-5 rounded border transition-all shadow-md ${
            isActive
              ? 'opacity-100 bg-[#0A84FF] border-[#0A84FF] text-white hover:bg-[#409CFF]'
              : 'opacity-0 group-hover/cutrow:opacity-100 focus:opacity-100 bg-zinc-900/95 border-zinc-700 text-zinc-400 hover:bg-[#0A84FF] hover:border-[#0A84FF] hover:text-white'
          }`}
        >
          <Scissors className="w-3 h-3" />
        </button>

        {(isHovered || isActive) && (
          <div
            aria-hidden="true"
            style={{ width: `${tableSpanPx}px` }}
            className={`no-print print:hidden pointer-events-none absolute top-0 left-0 -translate-y-1/2 z-20 flex items-center ${
              isHovered ? 'opacity-100' : 'opacity-85'
            }`}
          >
            <div className="w-full border-t-2 border-dashed border-[#0A84FF]" />
            <span className="absolute left-2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#0A84FF] text-white text-[8.5px] font-bold uppercase tracking-wider shadow-sm whitespace-nowrap">
              ✂ {isActive ? te('print.manualBreakActiveHint') : te('print.cutHereHint')}
            </span>
          </div>
        )}
      </>
    );
  };

  const renderCuePage = (page, pageNum) => {
    const isMaster = page.docType === 'master';
    const spotsToShow = page.spots || [];
    const activeSpot = !isMaster ? page.spot : null;
    const activeSpotOp = activeSpot ? getOperatorForSpot(activeSpot) : null;

    // Dense Auto-Fit activates when Master has more spots than the paper's comfortable limit
    const isDenseAutoFit =
      isMaster &&
      masterLayoutMode === 'autofit' &&
      spotsToShow.length > paperDims.maxSpotsPerSheet;

    const st = getScaleTokens(fontScale, isDenseAutoFit);
    const showTriggerOrNotesCol = isMaster ? cols.trigger || cols.notes : cols.trigger;

    const totalColSpan =
      1 +
      (cols.time ? 1 : 0) +
      (cols.lx ? 1 : 0) +
      (showTriggerOrNotesCol ? 1 : 0) +
      (isMaster
        ? spotsToShow.length
        : 2 +
          (cols.pos ? 1 : 0) +
          (cols.int ? 1 : 0) +
          (cols.size ? 1 : 0) +
          (cols.color ? 1 : 0) +
          (cols.notes ? 1 : 0));

    // Identify the first cue item index on non-first cue pages for continuation reminders
    const firstCueItemIdx = !page.isFirstCuePage
      ? page.items.findIndex((it) => it.type === 'cue')
      : -1;

    return (
      <div
        key={`page-cues-${pageNum}`}
        style={{ width: `${paperDims.widthPx}px`, minHeight: `${paperDims.heightPx}px` }}
        className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-xl border border-zinc-300 p-5 flex flex-col justify-between box-border ${st.body}`}
      >
        <div>
          {page.isFirstCuePage ? (
            <>
              <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-2.5 mb-2.5 gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {renderBadgeOrLogo()}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[9.5px] font-bold uppercase tracking-widest text-zinc-500">
                        {isMaster
                          ? te('print.sheetTitleMaster')
                          : `${te('print.sheetTitleIndividual')} — ${activeSpot?.name || ''}`}
                      </span>
                      {page.spreadLabel && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 text-white font-mono text-[9px] font-bold">
                          {te('print.sheetSpreadBadge', { code: page.spreadLabel })} ·{' '}
                          {page.spreadRange}
                        </span>
                      )}
                    </div>
                    <h1 className="text-lg font-black tracking-tight text-zinc-950 leading-tight">
                      {project.title}
                    </h1>
                    <div className="text-[10.5px] text-zinc-600 flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                      <span>
                        <strong>{te('print.metaVenue')}:</strong> {project.venue || '—'}
                      </span>
                      <span>
                        <strong>{te('print.metaCast')}:</strong> {activeCastName}
                      </span>
                      <span>
                        <strong>{te('print.metaVersion')}:</strong> {vClean}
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

              {!isMaster && activeSpot && (
                <div className="mb-2.5 p-2 bg-zinc-100 border border-zinc-300 rounded flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10.5px]">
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
                        <span className="ml-1.5 font-mono text-[9.5px] text-zinc-600">
                          [{activeSpotOp.phone}]
                        </span>
                      )}
                    </span>
                    <span>
                      <strong>{te('print.metaBooth')}:</strong> {activeSpot.location || '—'}
                    </span>
                    <span>
                      <strong>{te('print.metaFixture')}:</strong>{' '}
                      {activeSpot.fixtureModel || '—'}{' '}
                      {activeSpot.lensSetup ? `(${activeSpot.lensSetup})` : ''}
                    </span>
                    {activeSpot.intercomChannel && (
                      <span>
                        <strong>{te('print.colIntercom')}:</strong>{' '}
                        <span className="font-mono">{activeSpot.intercomChannel}</span>
                      </span>
                    )}
                    {activeSpot.radioChannel && (
                      <span>
                        <strong>{te('print.colRadio')}:</strong>{' '}
                        <span className="font-mono">{activeSpot.radioChannel}</span>
                      </span>
                    )}
                    {activeSpot.boothNotes && (
                      <span className="text-zinc-600 italic">
                        <strong>{te('print.metaBoothNotes')}:</strong> {activeSpot.boothNotes}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-zinc-500 mr-1">
                      {te('print.boomerangLegend')}:
                    </span>
                    {(activeSpot.frames || [])
                      .filter((f) => f.slot !== 'Open')
                      .map((f) => (
                        <span
                          key={f.id || f.slot}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-zinc-300 rounded text-[9.5px] font-mono"
                        >
                          <FrameSwatch
                            hex={f.hex}
                            hex2={f.hex2}
                            refImage={f.refImage}
                            diffused={isFrostItem(f)}
                            sizeClass="w-2 h-2"
                            className={`!border-zinc-400 ${isMono ? 'grayscale' : ''}`}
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
              <div className="flex items-center gap-2 font-bold text-zinc-900">
                <span>
                  {project.title}{' '}
                  <span className="font-normal text-zinc-500">
                    · {isMaster ? te('print.sheetTitleMaster') : activeSpot?.name}
                  </span>
                </span>
                {page.spreadLabel && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-900 text-white font-mono text-[8.5px] font-bold">
                    {te('print.sheetSpreadBadge', { code: page.spreadLabel })} ·{' '}
                    {page.spreadRange}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span>{vBadge}</span>
                <span>{activeCastName}</span>
                <span className="font-bold text-zinc-900">
                  {te('print.pageOf', { current: pageNum, total: totalPages })}
                </span>
              </div>
            </div>
          )}

          <table
            className={`w-full border-collapse border border-zinc-400 ${
              isMaster ? 'table-fixed' : ''
            }`}
          >
            <thead>
              <tr className={`bg-zinc-900 text-white ${st.thead} uppercase tracking-wider`}>
                <th className={`border border-zinc-700 ${st.cellPad} text-left ${st.qColW}`}>
                  {te('print.colQ')}
                </th>
                {cols.time && (
                  <th
                    className={`border border-zinc-700 ${st.cellPad} text-left ${st.timeColW}`}
                  >
                    {te('print.colTime')}
                  </th>
                )}
                {cols.lx && (
                  <th className={`border border-zinc-700 ${st.cellPad} text-left ${st.lxColW}`}>
                    {te('print.colLx')}
                  </th>
                )}
                {showTriggerOrNotesCol && (
                  <th
                    className={`border border-zinc-700 ${st.cellPad} text-left ${
                      isMaster ? st.triggerColW : 'min-w-[140px]'
                    }`}
                  >
                    {cols.trigger ? te('print.colTrigger') : te('print.colNotes')}
                  </th>
                )}

                {isMaster ? (
                  spotsToShow.map((spot) => {
                    const op = getOperatorForSpot(spot);
                    const opLabel = op ? op.callsign || op.name : te('print.unassignedOp');
                    return (
                      <th
                        key={spot.id}
                        className={`border border-zinc-700 ${st.cellPad} text-left`}
                      >
                        <div className="flex items-center justify-start gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: isMono ? '#e4e4e7' : spot.accent }}
                          />
                          <span className="font-extrabold text-white shrink-0">
                            {spot.name}
                          </span>
                          <span className="text-zinc-500 shrink-0">·</span>
                          <span className="normal-case font-medium text-zinc-300 truncate">
                            {opLabel}
                          </span>
                        </div>
                      </th>
                    );
                  })
                ) : (
                  <>
                    <th className={`border border-zinc-700 ${st.cellPad} text-left w-[104px]`}>
                      {te('print.colCmd')}
                    </th>
                    <th className={`border border-zinc-700 ${st.cellPad} text-left`}>
                      {te('print.colTarget')}
                    </th>
                    {cols.pos && (
                      <th className={`border border-zinc-700 ${st.cellPad} text-left w-[52px]`}>
                        {te('print.colPos')}
                      </th>
                    )}
                    {cols.int && (
                      <th className={`border border-zinc-700 ${st.cellPad} text-left w-[48px]`}>
                        {te('print.colInt')}
                      </th>
                    )}
                    {cols.size && (
                      <th className={`border border-zinc-700 ${st.cellPad} text-left w-[80px]`}>
                        {te('print.colSize')}
                      </th>
                    )}
                    {cols.color && (
                      <th className={`border border-zinc-700 ${st.cellPad} text-left w-[98px]`}>
                        {te('print.colColor')}
                      </th>
                    )}
                    {cols.notes && (
                      <th className={`border border-zinc-700 ${st.cellPad} text-left`}>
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
                  const canCutSection =
                    !isReadOnly &&
                    Boolean(onToggleSectionPageBreak) &&
                    !item.continued &&
                    !(page.isFirstCuePage && itemIdx === 0);
                  const secCutKey = `sec-${sec.id}-${pageNum}`;
                  return (
                    <tr
                      key={`sec-${sec.id}-${itemIdx}`}
                      className="group/cutrow print-section-header bg-zinc-200 border-y border-zinc-400"
                    >
                      <td
                        colSpan={totalColSpan}
                        className={`relative px-2 py-1 ${st.section} font-black uppercase tracking-wider text-zinc-800`}
                      >
                        {canCutSection &&
                          renderExternalCutHandle({
                            cutKey: secCutKey,
                            isActive: Boolean(sec.pageBreakBefore),
                            onClick: () => onToggleSectionPageBreak(sec.id)
                          })}
                        <span>
                          {sec.title}
                          {item.continued ? ' (cont.)' : ''}
                        </span>
                      </td>
                    </tr>
                  );
                }

                const cue = item.cue;
                const tr = trackingByCue[cue.id] || {};
                const isFirstCueOnContinuedPage = itemIdx === firstCueItemIdx;
                const isStandbyRow = spotsToShow.some(
                  (sp) => cue.spots?.[sp.id]?.cmd === 'standby'
                );
                const canCutCue =
                  !isReadOnly &&
                  Boolean(onToggleCuePageBreak) &&
                  !(page.isFirstCuePage && itemIdx <= 1 && page.items[0]?.type === 'section');
                const cueCutKey = `cue-${cue.id}-${pageNum}`;

                const flagBorderClass =
                  cue.flag === 'critical'
                    ? isMono
                      ? 'border-l-[4px] border-l-zinc-950'
                      : 'border-l-[4px] border-l-rose-600'
                    : cue.flag === 'attention'
                      ? isMono
                        ? 'border-l-[4px] border-l-zinc-500'
                        : 'border-l-[4px] border-l-amber-500'
                      : 'border-l-[4px] border-l-transparent';

                return (
                  <tr
                    key={cue.id}
                    className={`group/cutrow print-cue-row border-b border-zinc-300 ${
                      isStandbyRow
                        ? isMono
                          ? 'bg-zinc-100/90'
                          : 'bg-amber-50/70'
                        : 'even:bg-zinc-50/70'
                    }`}
                  >
                    {/* Q# with full-height left flag stripe & external cut handle outside paper */}
                    <td
                      className={`relative border border-zinc-300 ${flagBorderClass} ${st.cellPad} font-mono font-black text-zinc-950 align-top whitespace-nowrap`}
                    >
                      {canCutCue &&
                        renderExternalCutHandle({
                          cutKey: cueCutKey,
                          isActive: Boolean(cue.pageBreakBefore),
                          onClick: () => onToggleCuePageBreak(cue.id)
                        })}
                      <span className={`${st.qNum} leading-none block`}>{cue.num}</span>
                    </td>

                    {/* Timecode: neutral crisp dark + subtle REL badge only when relative */}
                    {cols.time && (
                      <td
                        className={`border border-zinc-300 ${st.cellPad} ${st.time} font-mono tabular-nums font-semibold text-zinc-900 align-top whitespace-nowrap`}
                      >
                        <div>{cue.timecode || '—'}</div>
                        {cue.timeMode === 'rel' && cue.timecode && (
                          <div className="text-[7.5px] font-bold uppercase tracking-wider text-zinc-500 leading-none mt-0.5">
                            REL
                          </div>
                        )}
                      </td>
                    )}

                    {/* LX Cue */}
                    {cols.lx && (
                      <td
                        className={`border border-zinc-300 ${st.cellPad} font-mono text-zinc-700 align-top whitespace-nowrap`}
                      >
                        {cue.lxQ || '—'}
                      </td>
                    )}

                    {/* Visual / Trigger (+ Inline Cue Notes in Master mode) */}
                    {showTriggerOrNotesCol && (
                      <td
                        className={`border border-zinc-300 ${st.cellPad} text-zinc-900 align-top break-words`}
                      >
                        {cols.trigger && (
                          <div>
                            {cue.isVisual && (
                              <span className="inline-block mr-1 px-1 py-[1px] bg-sky-100 border border-sky-300 text-sky-900 text-[7.5px] font-bold uppercase rounded align-middle">
                                VIS
                              </span>
                            )}
                            <span className="font-medium">{cue.trigger || '—'}</span>
                          </div>
                        )}
                        {isMaster && cols.notes && cue.notes && (
                          <div
                            className={`${st.note} italic text-zinc-600 border-l-2 border-zinc-300 pl-1.5 mt-1 leading-snug`}
                          >
                            {cue.notes}
                          </div>
                        )}
                      </td>
                    )}

                    {isMaster ? (
                      spotsToShow.map((spot) => {
                        const act = cue.spots?.[spot.id] || {};
                        const cell = tr[spot.id] || {};
                        const state = computePrintSpotCellState(
                          spot,
                          act,
                          cell,
                          intensityFormat
                        );

                        if (state.kind === 'empty') {
                          return (
                            <td
                              key={spot.id}
                              className={`border border-zinc-300 ${st.cellPad} align-top`}
                            >
                              {cols.fsNote && state.spotNotes ? (
                                <div className={`${st.note} italic text-zinc-500`}>
                                  {state.spotNotes}
                                </div>
                              ) : (
                                <span className="text-zinc-300">—</span>
                              )}
                            </td>
                          );
                        }

                        if (state.kind === 'tracked') {
                          if (isFirstCueOnContinuedPage) {
                            const contTokens = [];
                            if (cols.int && state.intensity) contTokens.push(state.intensity);
                            if (cols.size && state.size) {
                              contTokens.push(translateBeamSize(state.size, lang));
                            }
                            return (
                              <td
                                key={spot.id}
                                className={`border border-zinc-300 ${st.cellPad} align-top`}
                              >
                                <div className={`${st.detail} text-zinc-500`}>
                                  <span className="font-mono font-semibold">↓</span>{' '}
                                  <span className="font-semibold text-zinc-700">
                                    {resolveTargetLabel(state.target)}
                                  </span>
                                  {contTokens.length > 0 && (
                                    <span> · {contTokens.join(' · ')}</span>
                                  )}
                                  {cols.color && (state.color || state.modifiers) && (
                                    <span className="ml-1">
                                      {renderColorPill(
                                        spot,
                                        state.color,
                                        state.modifiers,
                                        isDenseAutoFit
                                      )}
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          }
                          return (
                            <td
                              key={spot.id}
                              className={`border border-zinc-300 ${st.cellPad} align-top`}
                            >
                              <div className={`${st.detail} text-zinc-400 truncate`}>
                                ↓ {resolveTargetLabel(state.target)}
                              </div>
                            </td>
                          );
                        }

                        // Active command cell (entry, standby, change, exit)
                        const detailTokens = [];
                        if (cols.pos && state.pos) detailTokens.push(state.pos);
                        if (cols.int && state.intensity) detailTokens.push(state.intensity);
                        if (cols.size && state.size) {
                          detailTokens.push(translateBeamSize(state.size, lang));
                        }
                        const showColor =
                          cols.color && Boolean(state.color || state.modifiers);

                        return (
                          <td
                            key={spot.id}
                            className={`border border-zinc-300 ${st.cellPad} align-top break-words`}
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`inline-flex items-center justify-center gap-1 rounded border font-extrabold uppercase tracking-wide leading-none whitespace-nowrap ${st.badge} ${getCommandBadgeTone(
                                    state.kind,
                                    isMono
                                  )}`}
                                >
                                  <CommandIcon
                                    cmd={state.cmd}
                                    className={`${st.badgeIcon} shrink-0 block`}
                                  />
                                  <span className="leading-none">
                                    {te(`commands.${state.cmd}`)}
                                  </span>
                                </span>
                                {state.target && (
                                  <span className={`font-bold text-zinc-950 ${st.target} leading-tight`}>
                                    {resolveTargetLabel(state.target)}
                                  </span>
                                )}
                                {state.time && (
                                  <span className={`${st.detail} font-mono text-zinc-600 leading-none`}>
                                    ({state.time})
                                  </span>
                                )}
                              </div>

                              {(detailTokens.length > 0 || showColor) && (
                                <div
                                  className={`${st.detail} text-zinc-700 flex items-center gap-x-1.5 gap-y-0.5 flex-wrap`}
                                >
                                  {detailTokens.length > 0 && (
                                    <span className="font-medium">
                                      {detailTokens.join(' · ')}
                                    </span>
                                  )}
                                  {showColor &&
                                    renderColorPill(
                                      spot,
                                      state.color,
                                      state.modifiers,
                                      isDenseAutoFit
                                    )}
                                </div>
                              )}

                              {cols.fsNote && state.spotNotes && (
                                <div className={`${st.note} italic text-zinc-600 leading-snug`}>
                                  {state.spotNotes}
                                </div>
                              )}
                            </div>
                          </td>
                        );
                      })
                    ) : (
                      (() => {
                        const act = (activeSpot && cue.spots?.[activeSpot.id]) || {};
                        const cell = (activeSpot && tr[activeSpot.id]) || {};
                        const state = computePrintSpotCellState(
                          activeSpot,
                          act,
                          cell,
                          intensityFormat
                        );
                        const isTracking = state.kind === 'tracked';
                        const isExit = state.kind === 'exit';
                        const showContDetails = isTracking && isFirstCueOnContinuedPage;

                        return (
                          <>
                            <td className={`border border-zinc-300 ${st.cellPad} align-top whitespace-nowrap`}>
                              {state.cmd ? (
                                <span
                                  className={`inline-flex items-center justify-center gap-1 rounded border font-extrabold uppercase tracking-wide leading-none whitespace-nowrap ${st.badge} ${getCommandBadgeTone(
                                    state.kind,
                                    isMono
                                  )}`}
                                >
                                  <CommandIcon
                                    cmd={state.cmd}
                                    className={`${st.badgeIcon} shrink-0 block`}
                                  />
                                  <span className="leading-none">
                                    {te(`commands.${state.cmd}`)}
                                  </span>
                                  {state.time ? (
                                    <span className="font-mono font-semibold ml-0.5 leading-none">
                                      {state.time}
                                    </span>
                                  ) : null}
                                </span>
                              ) : isTracking ? (
                                <span className="text-zinc-400 font-mono">↓</span>
                              ) : (
                                <span className="text-zinc-300">—</span>
                              )}
                            </td>

                            <td
                              className={`border border-zinc-300 ${st.cellPad} align-top ${
                                isTracking
                                  ? 'text-zinc-400'
                                  : state.changed.target
                                    ? `font-bold text-zinc-950 ${st.target}`
                                    : 'text-zinc-400'
                              }`}
                            >
                              {state.target
                                ? resolveTargetLabel(state.target)
                                : isTracking
                                  ? resolveTargetLabel(state.effective?.target)
                                  : '—'}
                            </td>

                            {cols.pos && (
                              <td
                                className={`border border-zinc-300 ${st.cellPad} align-top font-mono ${
                                  isTracking
                                    ? 'text-zinc-400'
                                    : state.changed.pos
                                      ? 'font-semibold text-zinc-900'
                                      : 'text-zinc-400'
                                }`}
                              >
                                {isExit
                                  ? '—'
                                  : state.pos
                                    ? state.pos
                                    : showContDetails
                                      ? state.effective?.pos || '—'
                                      : '—'}
                              </td>
                            )}

                            {cols.int && (
                              <td
                                className={`border border-zinc-300 ${st.cellPad} align-top font-mono ${
                                  isTracking
                                    ? 'text-zinc-400'
                                    : state.changed.intensity
                                      ? 'font-semibold text-zinc-900'
                                      : 'text-zinc-400'
                                }`}
                              >
                                {isExit
                                  ? '—'
                                  : state.intensity
                                    ? state.intensity
                                    : showContDetails && state.effective?.intensity
                                      ? formatIntensityValue(
                                          state.effective.intensity,
                                          intensityFormat
                                        )
                                      : '—'}
                              </td>
                            )}

                            {cols.size && (
                              <td
                                className={`border border-zinc-300 ${st.cellPad} align-top ${
                                  isTracking
                                    ? 'text-zinc-400'
                                    : state.changed.size
                                      ? 'font-semibold text-zinc-900'
                                      : 'text-zinc-400'
                                }`}
                              >
                                {isExit
                                  ? '—'
                                  : state.size
                                    ? translateBeamSize(state.size, lang)
                                    : showContDetails && state.effective?.size
                                      ? translateBeamSize(state.effective.size, lang)
                                      : '—'}
                              </td>
                            )}

                            {cols.color && (
                              <td
                                className={`border border-zinc-300 ${st.cellPad} align-top ${
                                  isTracking
                                    ? 'text-zinc-400'
                                    : state.changed.color || state.changed.modifiers
                                      ? 'font-semibold text-zinc-900'
                                      : 'text-zinc-400'
                                }`}
                              >
                                {isExit
                                  ? '—'
                                  : state.color || state.modifiers
                                    ? renderColorPill(activeSpot, state.color, state.modifiers)
                                    : showContDetails &&
                                        (state.effective?.color || state.effective?.modifiers)
                                      ? renderColorPill(
                                          activeSpot,
                                          state.effective?.color,
                                          state.effective?.modifiers
                                        )
                                      : '—'}
                              </td>
                            )}

                            {cols.notes && (
                              <td
                                className={`border border-zinc-300 ${st.cellPad} align-top text-zinc-600 italic ${st.note}`}
                              >
                                {[cue.notes, cols.fsNote ? state.spotNotes : '']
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

        {renderPageFooter(pageNum, page.spreadLabel)}
      </div>
    );
  };

  return (
    <div className="print-pages-stack space-y-6">
      {allPages.map((page, index) => {
        const pageNum = index + 1;
        if (page.kind === 'cover') {
          return (
            <PrintCoverPage
              key={`page-cover-${pageNum}`}
              project={project}
              operators={operators}
              orderedCues={orderedCues}
              designerName={designerName}
              lang={lang}
              paperDims={paperDims}
              orientation={orientation}
              coverLayout={coverLayout}
              coverBlocks={coverBlocks}
              printTheme={printTheme}
              versionLabel={versionLabel}
              todayStr={todayStr}
              includeInternalContacts={includeInternalContacts}
              pageNum={pageNum}
              totalPages={totalPages}
            />
          );
        }
        if (page.kind === 'tech') {
          return (
            <PrintTechSheetPage
              key={`page-tech-${pageNum}`}
              project={project}
              operators={operators}
              lang={lang}
              paperDims={paperDims}
              orientation={orientation}
              techBlocks={techBlocks}
              printTheme={printTheme}
              versionLabel={versionLabel}
              pageNum={pageNum}
              totalPages={totalPages}
            />
          );
        }
        return renderCuePage(page, pageNum);
      })}
    </div>
  );
}
