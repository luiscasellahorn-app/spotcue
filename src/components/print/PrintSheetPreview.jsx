import React, { useMemo, useEffect } from 'react';
import { Scissors, AlertTriangle } from 'lucide-react';
import { useLang, translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import { formatIntensityValue } from '../../utils/intensity.js';
import { formatTargetDisplay, isFrostItem } from '../../utils/tracking.js';
import { sanitizeOperatorForInternalPrint } from '../../utils/privacy.js';
import { formatDisplayDate } from '../../utils/dates.js';
import {
  computeLayoutMetrics,
  formatPrintColor,
  buildMasterSpotGroups,
  computePrintSpotCellState,
  paginateCuesForPrint,
  resolveCastSeparate,
  resolveTechTwoPages
} from '../../utils/printLayout.js';
import {
  DEFAULT_PRINT_VISIBLE_COLS,
  DEFAULT_PRINT_COVER_BLOCKS,
  DEFAULT_PRINT_TECH_BLOCKS
} from '../../utils/defaultPresets.js';
import {
  buildCallingScript,
  paginateCallingScriptEvents,
  DEFAULT_CALLING_OPTIONS
} from '../../utils/callingScript.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';
import {
  PrintCoverPage,
  PrintCastSheetPage,
  PrintTechSheetPage
} from './PrintCoverAndTechPages.jsx';
import PrintCallingScriptPage from './PrintCallingScriptPages.jsx';
import {
  PrintBindingMarks,
  PrintRunningHeader,
  PrintPageFooter
} from './PrintPageChrome.jsx';

function getCommandBadgeTone(kind) {
  switch (kind) {
    case 'entry':
      return 'bg-emerald-50 text-emerald-900 border-emerald-400';
    case 'exit':
      return 'bg-rose-50 text-rose-900 border-rose-400';
    case 'standby':
      return 'bg-amber-50 text-amber-950 border-amber-400';
    case 'change':
      return 'bg-sky-50 text-sky-900 border-sky-400';
    default:
      return 'bg-zinc-100 text-zinc-900 border-zinc-300';
  }
}

function getScaleTokens(fontScale = 'normal', isDenseAutoFit = false) {
  if (isDenseAutoFit) {
    if (fontScale === 'compact') {
      return {
        body: 'text-[8px] leading-tight',
        thead: 'text-[7px]',
        section: 'text-[9.5px]',
        sectionPad: 'py-1',
        qNum: 'text-[11px]',
        time: 'text-[8px]',
        target: 'text-[8.5px]',
        badge: 'text-[7px] px-1 py-[1.5px]',
        badgeIcon: 'w-2.5 h-2.5',
        detail: 'text-[7.5px]',
        note: 'text-[7.5px]',
        cellPad: 'px-1 py-0.5',
        qColW: 'w-[36px]',
        timeColW: 'w-[46px]',
        lxColW: 'w-[32px]',
        triggerColW: 'w-[108px]'
      };
    }
    if (fontScale === 'large') {
      return {
        body: 'text-[9.8px] leading-snug',
        thead: 'text-[8px]',
        section: 'text-[11.5px]',
        sectionPad: 'py-1.5',
        qNum: 'text-[13.5px]',
        time: 'text-[9.5px]',
        target: 'text-[10.2px]',
        badge: 'text-[8.2px] px-1.5 py-[2px]',
        badgeIcon: 'w-3 h-3',
        detail: 'text-[8.8px]',
        note: 'text-[8.4px]',
        cellPad: 'px-1.5 py-1',
        qColW: 'w-[44px]',
        timeColW: 'w-[54px]',
        lxColW: 'w-[36px]',
        triggerColW: 'w-[126px]'
      };
    }
    return {
      body: 'text-[8.8px] leading-tight',
      thead: 'text-[7.4px]',
      section: 'text-[10.5px]',
      sectionPad: 'py-1.5',
      qNum: 'text-[12px]',
      time: 'text-[8.5px]',
      target: 'text-[9.2px]',
      badge: 'text-[7.8px] px-1 py-[1.5px]',
      badgeIcon: 'w-2.5 h-2.5',
      detail: 'text-[8px]',
      note: 'text-[8px]',
      cellPad: 'px-1 py-0.5',
      qColW: 'w-[40px]',
      timeColW: 'w-[50px]',
      lxColW: 'w-[34px]',
      triggerColW: 'w-[118px]'
    };
  }

  if (fontScale === 'compact') {
    return {
      body: 'text-[8.8px] leading-tight',
      thead: 'text-[7.4px]',
      section: 'text-[10px]',
      sectionPad: 'py-1',
      qNum: 'text-[12.5px]',
      time: 'text-[8.8px]',
      target: 'text-[9.5px]',
      badge: 'text-[7.8px] px-1.5 py-[2px]',
      badgeIcon: 'w-2.5 h-2.5',
      detail: 'text-[8px]',
      note: 'text-[8px]',
      cellPad: 'px-1.5 py-1',
      qColW: 'w-[42px]',
      timeColW: 'w-[52px]',
      lxColW: 'w-[36px]',
      triggerColW: 'w-[144px]'
    };
  }

  if (fontScale === 'large') {
    return {
      body: 'text-[11.5px] leading-snug',
      thead: 'text-[8.8px]',
      section: 'text-[13px]',
      sectionPad: 'py-2',
      qNum: 'text-[17px]',
      time: 'text-[11px]',
      target: 'text-[12px]',
      badge: 'text-[9.8px] px-2 py-[3px]',
      badgeIcon: 'w-3.5 h-3.5',
      detail: 'text-[10px]',
      note: 'text-[9.6px]',
      cellPad: 'px-2 py-1.5',
      qColW: 'w-[54px]',
      timeColW: 'w-[66px]',
      lxColW: 'w-[46px]',
      triggerColW: 'w-[180px]'
    };
  }

  return {
    body: 'text-[9.8px] leading-snug',
    thead: 'text-[7.8px]',
    section: 'text-[11.5px]',
    sectionPad: 'py-1.5',
    qNum: 'text-[14.5px]',
    time: 'text-[9.8px]',
    target: 'text-[10.6px]',
    badge: 'text-[8.6px] px-1.5 py-[2.5px]',
    badgeIcon: 'w-3 h-3',
    detail: 'text-[8.8px]',
    note: 'text-[8.6px]',
    cellPad: 'px-1.5 py-1.5',
    qColW: 'w-[48px]',
    timeColW: 'w-[58px]',
    lxColW: 'w-[40px]',
    triggerColW: 'w-[158px]'
  };
}

function PrintColumnScissorsBar({
  masterSpots,
  masterSpotGroups,
  masterLayoutMode,
  splitStrategy,
  manualColBreaks,
  onToggleColBreak,
  te
}) {
  if (masterSpots.length < 2) return null;

  // Compute active split boundaries (index after which a split occurs)
  const activeBoundaries = new Set();
  if (masterLayoutMode === 'split') {
    if (splitStrategy === 'manual') {
      (manualColBreaks || []).forEach((i) => activeBoundaries.add(i));
    } else {
      let running = 0;
      masterSpotGroups.forEach((grp, idx) => {
        running += grp.length;
        if (idx < masterSpotGroups.length - 1) activeBoundaries.add(running - 1);
      });
    }
  }

  const pattern = masterSpotGroups.map((g) => g.length).join(' + ');

  return (
    <div className="no-print mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-[10.5px] text-zinc-300 shadow-lg">
      <div className="flex items-center gap-2 min-w-0">
        <Scissors className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <span className="font-semibold text-zinc-400">{te('print.colScissorsLabel')}</span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {masterSpots.map((spot, idx) => {
          const isCut = activeBoundaries.has(idx);
          const nextSpot = masterSpots[idx + 1];
          return (
            <React.Fragment key={`colcut-${spot.id}`}>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-bold text-zinc-200">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: spot.accent || '#0A84FF' }}
                />
                {spot.name}
              </span>
              {nextSpot && (
                <button
                  type="button"
                  data-col-cut={idx}
                  onClick={() => onToggleColBreak?.(idx)}
                  title={
                    isCut
                      ? te('print.colScissorsJoin', { a: spot.name, b: nextSpot.name })
                      : te('print.colScissorsSplit', { a: spot.name, b: nextSpot.name })
                  }
                  className={`inline-flex items-center justify-center w-6 h-5 rounded border transition-colors ${
                    isCut
                      ? 'bg-rose-600 border-rose-500 text-white hover:bg-rose-700'
                      : 'bg-zinc-950 border-zinc-700 text-zinc-500 hover:bg-[#0A84FF] hover:border-[#0A84FF] hover:text-white'
                  }`}
                >
                  <Scissors className="w-3 h-3" />
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <span className="font-mono text-[10px] font-semibold text-zinc-400">
        {masterSpotGroups.length === 1
          ? te('print.colScissorsSingle')
          : te('print.colScissorsMulti', { count: masterSpotGroups.length, pattern })}
      </span>
    </div>
  );
}

export default function PrintSheetPreview({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  designerName = '',
  docType = 'master',
  previewFilter = 'all',
  selectedSpotId = '',
  selectedMasterSpotIds = [],
  masterLayoutMode = 'autofit',
  splitStrategy = 'balanced',
  manualColBreaks = [],
  onToggleColBreak,
  individualMode = 'compact',
  paperSize = 'a4',
  orientation = 'landscape',
  marginPreset = 'normal',
  bindingEdge = 'none',
  fontScale = 'normal',
  colorFormat = 'swatch_frame_code',
  includeCoverPage = true,
  coverPreset = 'visual',
  coverCustomEdit = false,
  coverBlocks = DEFAULT_PRINT_COVER_BLOCKS,
  coverOrder = ['team', 'operators', 'cast', 'notes', 'customText'],
  coverSpans = {},
  coverCustomText = '',
  castPlacement = 'auto',
  includeTechSheet = true,
  techPages = 'auto',
  boomerangMode = 'grouped',
  techLayoutMode = 'optimal',
  techBlocks = DEFAULT_PRINT_TECH_BLOCKS,
  techOrder = ['fixtures', 'boomerang', 'houseNotes', 'glossary', 'customText'],
  techSpans = {},
  techCustomText = '',
  fixtureColWidths = null,
  onChangeFixtureColWidths,
  sectionFlow = 'keep_together',
  includeInternalContacts = false,
  visiblePrintCols = DEFAULT_PRINT_VISIBLE_COLS,
  onToggleSectionPageBreak,
  onToggleCuePageBreak,
  activeScale = 1,
  dropTargetKey = '',
  widgetHandlers = {},
  isReadOnly = false,
  onManifestChange,
  callingOptions = DEFAULT_CALLING_OPTIONS,
  onCallingStatsChange
}) {
  const { lang } = useLang();
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const cols = { ...DEFAULT_PRINT_VISIBLE_COLS, ...(visiblePrintCols || {}) };

  const allSpots = project.spots || [];
  const characters = project.characters || [];
  const sections = project.sections || [];
  const activeCastName = project.activeCast || '';
  const targetDisplayMode = project.targetDisplayMode || 'character';
  const intensityFormat = project.intensityFormat || 'off_full';
  const unassignedLabel = te('cast.unassignedActor');

  const versionObj = (project.versions || []).find((v) => v.id === project.currentVersionId);
  const versionLabel = versionObj ? versionObj.label : project.currentVersion || 'Draft';
  const todayStr = formatDisplayDate(new Date(), lang);

  const metrics = useMemo(
    () => computeLayoutMetrics(paperSize, orientation, marginPreset, bindingEdge),
    [paperSize, orientation, marginPreset, bindingEdge]
  );
  const { paperDims, pad, isWide } = metrics;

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
    () =>
      buildMasterSpotGroups(
        masterSpots,
        paperSize,
        orientation,
        masterLayoutMode,
        splitStrategy,
        manualColBreaks
      ),
    [masterSpots, paperSize, orientation, masterLayoutMode, splitStrategy, manualColBreaks]
  );

  const individualSpotsToRender = useMemo(() => {
    if (docType !== 'individual') return [];
    if (selectedSpotId === '__all__') return allSpots;
    const match = allSpots.find((s) => s.id === selectedSpotId) || allSpots[0];
    return match ? [match] : [];
  }, [docType, selectedSpotId, allSpots]);

  const castSeparate = useMemo(
    () =>
      resolveCastSeparate({
        project,
        includeCoverPage,
        coverPreset,
        coverCustomEdit,
        coverBlocks,
        castPlacement,
        orientation
      }),
    [project, includeCoverPage, coverPreset, coverCustomEdit, coverBlocks, castPlacement, orientation]
  );

  const hasSeparateCover = includeCoverPage && coverPreset !== 'header';
  const useEnrichedHeader = includeCoverPage && coverPreset === 'header';

  const techTwoPages = useMemo(() => {
    if (!includeTechSheet) return false;
    return resolveTechTwoPages({
      techPages,
      activeSpots: masterSpots,
      metrics,
      techBlocks,
      boomerangMode,
      techLayoutMode,
      isEnrichedFirst: useEnrichedHeader
    });
  }, [
    includeTechSheet,
    techPages,
    masterSpots,
    metrics,
    techBlocks,
    boomerangMode,
    techLayoutMode,
    useEnrichedHeader
  ]);

  const callingResult = useMemo(() => {
    if (docType !== 'calling') return null;
    return buildCallingScript({
      project,
      operators,
      orderedCues,
      trackingByCue,
      selectedSpotIds: masterSpots.map((s) => s.id),
      options: callingOptions,
      colorFormat,
      lang
    });
  }, [docType, project, operators, orderedCues, trackingByCue, masterSpots, callingOptions, colorFormat, lang]);

  const manifest = useMemo(() => {
    const list = [];
    if (hasSeparateCover) list.push({ kind: 'cover', previewKey: 'cover' });
    if (castSeparate) list.push({ kind: 'cast', previewKey: 'cover' });
    if (includeTechSheet) {
      list.push({
        kind: 'tech',
        previewKey: 'tech',
        pageIndex: 0,
        twoPages: techTwoPages,
        isEnrichedFirst: useEnrichedHeader
      });
      if (techTwoPages) {
        list.push({
          kind: 'tech',
          previewKey: 'tech',
          pageIndex: 1,
          twoPages: true,
          isEnrichedFirst: false
        });
      }
    }

    if (docType === 'calling') {
      const enrichedCallingFirst = useEnrichedHeader && !includeTechSheet;
      const scriptPages = paginateCallingScriptEvents({
        events: callingResult?.events || [],
        options: callingOptions,
        paperSize,
        orientation,
        marginPreset,
        bindingEdge,
        fontScale,
        sectionFlow,
        isEnrichedFirst: enrichedCallingFirst
      });
      scriptPages.forEach((sp, spIdx) => {
        list.push({
          kind: 'calling',
          previewKey: 'cues',
          isFirstScriptSheet: spIdx === 0,
          isEnrichedFirst: enrichedCallingFirst && spIdx === 0,
          items: sp.items,
          hasAnyTc: Boolean(callingResult?.hasAnyTc)
        });
      });
    } else if (docType === 'master') {
      const baseCuePages = paginateCuesForPrint({
        cues: orderedCues,
        sections,
        spots: masterSpots,
        paperSize,
        orientation,
        marginPreset,
        fontScale,
        docType: 'master',
        sectionFlow,
        cols
      });
      const isSplit = masterSpotGroups.length > 1;
      baseCuePages.forEach((cuePage, sheetIdx) => {
        masterSpotGroups.forEach((groupSpots, groupIdx) => {
          const letter = String.fromCharCode(65 + groupIdx);
          const firstName = groupSpots[0]?.name || '';
          const lastName = groupSpots[groupSpots.length - 1]?.name || '';
          const rangeLabel = groupSpots.length > 1 ? `${firstName}–${lastName}` : firstName;
          list.push({
            kind: 'cues',
            previewKey: 'cues',
            docType: 'master',
            isFirstCuePage: cuePage.isFirstCuePage,
            isEnrichedFirst: useEnrichedHeader && !includeTechSheet && sheetIdx === 0 && groupIdx === 0,
            items: cuePage.items,
            spots: groupSpots,
            spreadLabel: isSplit ? `${sheetIdx + 1}${letter}` : '',
            spreadRange: isSplit ? rangeLabel : ''
          });
        });
      });
    } else {
      individualSpotsToRender.forEach((spot, spIdx) => {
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
          marginPreset,
          fontScale,
          docType: 'individual',
          sectionFlow,
          cols
        });

        spotPages.forEach((cuePage, cpIdx) => {
          list.push({
            kind: 'cues',
            previewKey: 'cues',
            docType: 'individual',
            isFirstCuePage: cuePage.isFirstCuePage,
            isEnrichedFirst:
              useEnrichedHeader && !includeTechSheet && spIdx === 0 && cpIdx === 0,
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
    hasSeparateCover,
    castSeparate,
    includeTechSheet,
    techTwoPages,
    useEnrichedHeader,
    docType,
    callingResult,
    callingOptions,
    orderedCues,
    sections,
    masterSpots,
    masterSpotGroups,
    individualSpotsToRender,
    individualMode,
    paperSize,
    orientation,
    marginPreset,
    bindingEdge,
    fontScale,
    sectionFlow,
    cols.notes,
    cols.fsNote
  ]);

  const totalPages = manifest.length;
  const coverCount = manifest.filter((p) => p.previewKey === 'cover').length;
  const techCount = manifest.filter((p) => p.previewKey === 'tech').length;
  const cueCount = manifest.filter((p) => p.previewKey === 'cues').length;
  const finalCueSheetIndex = manifest.reduce(
    (lastIdx, p, idx) => (p.kind === 'cues' || p.kind === 'calling' ? idx : lastIdx),
    -1
  );

  const narrowOverflow =
    docType === 'master' &&
    masterLayoutMode === 'autofit' &&
    masterSpots.length > paperDims.maxSpotsPerSheet;

  useEffect(() => {
    onManifestChange?.({ totalPages, coverCount, techCount, cueCount });
  }, [totalPages, coverCount, techCount, cueCount, onManifestChange]);

  useEffect(() => {
    if (docType === 'calling' && callingResult?.stats) {
      onCallingStatsChange?.(callingResult.stats);
    }
  }, [docType, callingResult, onCallingStatsChange]);

  const isSheetHidden = (previewKey) => previewFilter !== 'all' && previewFilter !== previewKey;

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
            className="!border-zinc-400 shrink-0"
          />
        )}
        <span>{info.text}</span>
      </span>
    );
  };

  const renderExternalCutHandle = ({ isActive, isCue = false, tip, onClick }) => {
    const btnW = isCue ? 20 : 26;
    const stubW = Math.max(8, pad.left - 8);
    const leftOffset = -(btnW + stubW);
    const lineW = paperDims.widthPx - pad.right + 8;

    return (
      <div
        className={`ext-cut-wrap no-print${isCue ? ' ext-cut-cue' : ''}${
          isActive ? ' is-active' : ''
        }`}
        style={{ left: `${leftOffset}px` }}
      >
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={onClick}
            aria-label={tip}
            className={`ext-cut-btn${isActive ? ' is-active' : ''}`}
          >
            <Scissors className={isCue ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          </button>
          <span className="ext-cut-stub" style={{ width: `${stubW}px` }} />
          <span
            className="ext-cut-line"
            style={{ left: `${btnW}px`, width: `${lineW}px` }}
          />
          <span className="ext-cut-tip">{tip}</span>
        </div>
      </div>
    );
  };

  const renderCuePage = (page, pageIdx) => {
    const pageNum = pageIdx + 1;
    const isFinalCueSheet = pageIdx === finalCueSheetIndex;
    const isMaster = page.docType === 'master';
    const spotsToShow = page.spots || [];
    const singleSpotTabular = !isMaster || spotsToShow.length === 1;
    const activeSpot = singleSpotTabular ? spotsToShow[0] || page.spot : null;
    const activeSpotOp = activeSpot ? getOperatorForSpot(activeSpot) : null;

    const isDenseAutoFit =
      isMaster &&
      masterLayoutMode === 'autofit' &&
      spotsToShow.length > paperDims.maxSpotsPerSheet;

    const st = getScaleTokens(fontScale, isDenseAutoFit);
    const anyCueNotesInPage =
      cols.notes && page.items.some((it) => it.type === 'cue' && Boolean(it.cue.notes));
    const showSeparateNotesCol = singleSpotTabular && anyCueNotesInPage;
    const showTriggerOrNotesCol = singleSpotTabular
      ? cols.trigger
      : cols.trigger || cols.notes;

    const totalColSpan =
      1 +
      (cols.time ? 1 : 0) +
      (cols.lx ? 1 : 0) +
      (showTriggerOrNotesCol ? 1 : 0) +
      (showSeparateNotesCol ? 1 : 0) +
      (singleSpotTabular
        ? 2 +
          (cols.pos ? 1 : 0) +
          (cols.int ? 1 : 0) +
          (cols.dur ? 1 : 0) +
          (cols.size ? 1 : 0) +
          (cols.color ? 1 : 0) +
          (cols.fsNote ? 1 : 0)
        : spotsToShow.length);

    const firstCueItemIdx = !page.isFirstCuePage
      ? page.items.findIndex((it) => it.type === 'cue')
      : -1;

    const subtitle = isMaster
      ? `${te('print.sheetTitleMaster')}${
          page.spreadLabel ? ` · ${te('print.sheetSpreadBadge', { code: page.spreadLabel })} (${page.spreadRange})` : ''
        }`
      : `${te('print.sheetTitleIndividual')} — ${activeSpot?.name || ''}`;

    const bindCls =
      bindingEdge === 'left'
        ? 'print-bind-left'
        : bindingEdge === 'top'
          ? 'print-bind-top'
          : '';

    return (
      <div
        key={`page-cues-${pageNum}`}
        data-preview-kind="cues"
        style={{
          width: `${paperDims.widthPx}px`,
          minHeight: `${paperDims.heightPx}px`,
          position: 'relative'
        }}
        className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-2xl border border-zinc-300 flex flex-col justify-between box-border ${
          st.body
        }${isSheetHidden('cues') ? ' hidden print:block' : ''}`}
      >
        <div
          className="h-[4px] w-full shrink-0"
          style={{ backgroundColor: project.logoColor || '#0A84FF' }}
        />
        <PrintBindingMarks
          paperDims={paperDims}
          bindingEdge={bindingEdge}
          title={te('print.bindingHint')}
        />

        <div
          style={{
            padding: `${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`
          }}
          className={`print-sheet-pad ${bindCls} flex-1 flex flex-col justify-between gap-2.5 box-border`}
        >
          <div>
            <PrintRunningHeader
              project={project}
              subtitle={subtitle}
              versionLabel={versionLabel}
              todayStr={todayStr}
              pageNum={pageNum}
              totalPages={totalPages}
              isEnrichedFirst={Boolean(page.isEnrichedFirst)}
              showLogo={coverBlocks.logo !== false}
              showTeam={coverBlocks.team !== false}
              customNote={coverCustomText}
              showCustomNote={Boolean(coverBlocks.customText)}
              customNoteEmptyLabel={te('print.customNoteEmpty')}
            />

            {singleSpotTabular && page.isFirstCuePage && activeSpot && (
              <div className="mt-2 mb-2 px-2.5 py-1.5 rounded bg-zinc-50 border border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-[8.8px]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>
                    <strong className="text-zinc-600">{te('print.metaOperator')}:</strong>{' '}
                    <strong className="text-zinc-950">
                      {activeSpotOp
                        ? `${activeSpotOp.name}${
                            activeSpotOp.callsign ? ` "${activeSpotOp.callsign}"` : ''
                          }`
                        : te('print.unassignedOp')}
                    </strong>
                    {includeInternalContacts && activeSpotOp?.phone && (
                      <span className="ml-1 font-mono text-[8px] text-zinc-500">
                        [{activeSpotOp.phone}]
                      </span>
                    )}
                  </span>
                  <span>
                    <strong className="text-zinc-600">{te('print.colLocation')}:</strong>{' '}
                    {activeSpot.location || '—'}
                  </span>
                  {activeSpot.fixtureModel && (
                    <span>
                      <strong className="text-zinc-600">{te('print.metaFixture')}:</strong>{' '}
                      {activeSpot.fixtureModel}
                      {activeSpot.lensSetup ? ` (${activeSpot.lensSetup})` : ''}
                    </span>
                  )}
                  {activeSpot.intercomChannel && (
                    <span>
                      <strong className="text-zinc-600">{te('print.colComms')}:</strong>{' '}
                      <span className="font-mono">{activeSpot.intercomChannel}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {(activeSpot.frames || [])
                    .filter((f) => f.slot !== 'Open')
                    .map((f) => (
                      <span
                        key={f.id || f.slot}
                        className="inline-flex items-center gap-1 px-1.5 py-[1px] bg-white border border-zinc-200 rounded text-[8px] font-mono"
                      >
                        <FrameSwatch
                          hex={f.hex}
                          hex2={f.hex2}
                          refImage={f.refImage}
                          diffused={isFrostItem(f)}
                          sizeClass="w-2 h-2"
                          className="!border-zinc-400"
                        />
                        <strong>{f.slot}</strong>
                        <span className="text-zinc-600">{f.code}</span>
                      </span>
                    ))}
                </div>
              </div>
            )}

            <table className={`w-full mt-2 border-collapse ${singleSpotTabular ? '' : 'table-fixed'}`}>
              <thead>
                <tr
                  className={`bg-[#eef2f6] border-b-[1.5px] border-zinc-800 text-zinc-800 ${st.thead} uppercase tracking-[0.08em]`}
                >
                  <th className={`${st.cellPad} text-left font-extrabold ${st.qColW} border-r border-zinc-200/80`}>
                    {te('print.colQ')}
                  </th>
                  {cols.time && (
                    <th className={`${st.cellPad} text-left font-extrabold ${st.timeColW} border-r border-zinc-200/80`}>
                      {te('print.colTime')}
                    </th>
                  )}
                  {cols.lx && (
                    <th className={`${st.cellPad} text-left font-extrabold ${st.lxColW} border-r border-zinc-200/80`}>
                      {te('print.colLx')}
                    </th>
                  )}
                  {showTriggerOrNotesCol && (
                    <th
                      className={`${st.cellPad} text-left font-extrabold border-r border-zinc-200/80 ${
                        singleSpotTabular ? 'min-w-[120px]' : st.triggerColW
                      }`}
                    >
                      {cols.trigger ? te('print.colTrigger') : te('print.colNotes')}
                    </th>
                  )}
                  {showSeparateNotesCol && (
                    <th className={`${st.cellPad} text-left font-extrabold min-w-[96px] border-r border-zinc-200/80`}>
                      {te('print.colNotes')}
                    </th>
                  )}

                  {singleSpotTabular ? (
                    <>
                      <th className={`${st.cellPad} text-left font-extrabold w-[92px] border-r border-zinc-200/80`}>
                        {te('print.colCmd')}
                      </th>
                      <th className={`${st.cellPad} text-left font-extrabold border-r border-zinc-200/80`}>
                        {te('print.colTarget')}
                      </th>
                      {cols.pos && (
                        <th className={`${st.cellPad} text-left font-extrabold w-[46px] border-r border-zinc-200/80`}>
                          {te('print.colPosShort')}
                        </th>
                      )}
                      {cols.int && (
                        <th className={`${st.cellPad} text-left font-extrabold w-[42px] border-r border-zinc-200/80`}>
                          {te('print.colIntShort')}
                        </th>
                      )}
                      {cols.dur && (
                        <th className={`${st.cellPad} text-left font-extrabold w-[38px] border-r border-zinc-200/80`}>
                          {te('print.colDurShort')}
                        </th>
                      )}
                      {cols.size && (
                        <th className={`${st.cellPad} text-left font-extrabold w-[68px] border-r border-zinc-200/80`}>
                          {te('print.colSize')}
                        </th>
                      )}
                      {cols.color && (
                        <th className={`${st.cellPad} text-left font-extrabold w-[88px] border-r border-zinc-200/80`}>
                          {te('print.colColor')}
                        </th>
                      )}
                      {cols.fsNote && (
                        <th className={`${st.cellPad} text-left font-extrabold`}>
                          {te('print.colFsNote')}
                        </th>
                      )}
                    </>
                  ) : (
                    spotsToShow.map((spot) => {
                      const op = getOperatorForSpot(spot);
                      const opLabel = op ? op.callsign || op.name : te('print.unassignedOp');
                      return (
                        <th
                          key={spot.id}
                          className={`${st.cellPad} text-left border-r border-zinc-200/80 last:border-r-0`}
                        >
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: spot.accent || '#0A84FF' }}
                            />
                            <span className="font-extrabold text-zinc-950 shrink-0">
                              {spot.name}
                            </span>
                            <span className="text-zinc-400 shrink-0">·</span>
                            <span className="normal-case font-medium text-zinc-600 truncate">
                              {opLabel}
                            </span>
                          </div>
                        </th>
                      );
                    })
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
                    return (
                      <tr
                        key={`sec-${sec.id}-${itemIdx}`}
                        className="print-section-header bg-zinc-900 text-white border-y border-zinc-900"
                      >
                        <td
                          colSpan={totalColSpan}
                          className={`cut-anchor px-2.5 ${st.sectionPad} ${st.section} font-extrabold uppercase tracking-[0.11em] text-white`}
                        >
                          {canCutSection &&
                            renderExternalCutHandle({
                              isActive: Boolean(sec.pageBreakBefore),
                              tip: sec.pageBreakBefore
                                ? te('print.manualBreakActiveHint')
                                : te('print.cutHereHint'),
                              onClick: () => onToggleSectionPageBreak(sec.id)
                            })}
                          <span>
                            {sec.title}
                            {item.continued ? (
                              <span className="text-zinc-300 font-semibold"> (cont.)</span>
                            ) : null}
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

                  const flagBorderClass =
                    cue.flag === 'critical'
                      ? 'border-l-[3.5px] border-l-rose-600'
                      : cue.flag === 'attention'
                        ? 'border-l-[3.5px] border-l-amber-500'
                        : 'border-l-[3.5px] border-l-transparent';

                  return (
                    <tr
                      key={cue.id}
                      className={`print-cue-row border-b border-zinc-200 ${
                        isStandbyRow ? 'bg-amber-50/55' : 'even:bg-zinc-50/55'
                      }`}
                    >
                      <td
                        className={`cut-anchor ${flagBorderClass} ${st.cellPad} font-mono font-black text-zinc-950 align-top whitespace-nowrap border-r border-zinc-200/70`}
                      >
                        {canCutCue &&
                          renderExternalCutHandle({
                            isCue: true,
                            isActive: Boolean(cue.pageBreakBefore),
                            tip: cue.pageBreakBefore
                              ? te('print.manualBreakActiveHint')
                              : te('print.cutCueHereHint', { num: cue.num }),
                            onClick: () => onToggleCuePageBreak(cue.id)
                          })}
                        <span className={`${st.qNum} leading-none block`}>{cue.num}</span>
                      </td>

                      {cols.time && (
                        <td
                          className={`${st.cellPad} ${st.time} font-mono tabular-nums font-semibold text-zinc-900 align-top whitespace-nowrap border-r border-zinc-200/70`}
                        >
                          <div>{cue.timecode || '—'}</div>
                          {cue.timeMode === 'rel' && cue.timecode && (
                            <div className="text-[6.8px] font-bold uppercase tracking-wider text-zinc-500 leading-none mt-0.5">
                              REL
                            </div>
                          )}
                        </td>
                      )}

                      {cols.lx && (
                        <td
                          className={`${st.cellPad} font-mono text-zinc-700 align-top whitespace-nowrap border-r border-zinc-200/70`}
                        >
                          {cue.lxQ || '—'}
                        </td>
                      )}

                      {showTriggerOrNotesCol && (
                        <td
                          className={`${st.cellPad} text-zinc-900 align-top break-words border-r border-zinc-200/70`}
                        >
                          {cols.trigger && (
                            <div>
                              {cue.isVisual && (
                                <span className="inline-block mr-1 px-1 py-[0.5px] bg-sky-100 border border-sky-300 text-sky-900 text-[6.8px] font-bold uppercase rounded align-middle">
                                  VIS
                                </span>
                              )}
                              <span className="font-medium">{cue.trigger || '—'}</span>
                            </div>
                          )}
                          {!singleSpotTabular && cols.notes && cue.notes && (
                            <div
                              className={`${st.note} italic text-zinc-600 border-l-2 border-zinc-300 pl-1.5 mt-0.5 leading-snug`}
                            >
                              {cue.notes}
                            </div>
                          )}
                        </td>
                      )}

                      {showSeparateNotesCol && (
                        <td
                          className={`${st.cellPad} ${st.note} italic text-zinc-600 align-top break-words border-r border-zinc-200/70`}
                        >
                          {cue.notes || ''}
                        </td>
                      )}

                      {singleSpotTabular ? (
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
                              <td className={`${st.cellPad} align-top whitespace-nowrap border-r border-zinc-200/70`}>
                                {state.cmd ? (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded border font-extrabold uppercase tracking-wide leading-none whitespace-nowrap ${st.badge} ${getCommandBadgeTone(
                                      state.kind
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
                                ) : isTracking ? (
                                  <span className="text-zinc-400 font-mono">↓</span>
                                ) : (
                                  <span className="text-zinc-300">—</span>
                                )}
                              </td>

                              <td
                                className={`${st.cellPad} align-top border-r border-zinc-200/70 ${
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
                                  className={`${st.cellPad} align-top font-mono border-r border-zinc-200/70 ${
                                    isTracking
                                      ? 'text-zinc-400'
                                      : state.changed.pos
                                        ? 'font-semibold text-zinc-900'
                                        : 'text-zinc-400'
                                  }`}
                                >
                                  {isExit
                                    ? '—'
                                    : state.pos || (showContDetails ? state.effective?.pos : '') || '—'}
                                </td>
                              )}

                              {cols.int && (
                                <td
                                  className={`${st.cellPad} align-top font-mono border-r border-zinc-200/70 ${
                                    isTracking
                                      ? 'text-zinc-400'
                                      : state.changed.intensity
                                        ? 'font-semibold text-zinc-900'
                                        : 'text-zinc-400'
                                  }`}
                                >
                                  {isExit
                                    ? '—'
                                    : state.intensity ||
                                      (showContDetails && state.effective?.intensity
                                        ? formatIntensityValue(
                                            state.effective.intensity,
                                            intensityFormat
                                          )
                                        : '') ||
                                      '—'}
                                </td>
                              )}

                              {cols.dur && (
                                <td className={`${st.cellPad} align-top font-mono text-zinc-700 whitespace-nowrap border-r border-zinc-200/70`}>
                                  {state.time || '—'}
                                </td>
                              )}

                              {cols.size && (
                                <td
                                  className={`${st.cellPad} align-top border-r border-zinc-200/70 ${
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
                                  className={`${st.cellPad} align-top border-r border-zinc-200/70 ${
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

                              {cols.fsNote && (
                                <td className={`${st.cellPad} align-top text-zinc-600 italic ${st.note}`}>
                                  {state.spotNotes || ''}
                                </td>
                              )}
                            </>
                          );
                        })()
                      ) : (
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
                                className={`${st.cellPad} align-top border-r border-zinc-200/70 last:border-r-0`}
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
                                  className={`${st.cellPad} align-top border-r border-zinc-200/70 last:border-r-0`}
                                >
                                  <div className={`${st.detail} text-zinc-500`}>
                                    <span className="font-mono font-semibold">↓</span>{' '}
                                    <span className="font-semibold text-zinc-700">
                                      {resolveTargetLabel(state.target)}
                                    </span>
                                    {contTokens.length > 0 && <span> · {contTokens.join(' · ')}</span>}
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
                                className={`${st.cellPad} align-top border-r border-zinc-200/70 last:border-r-0`}
                              >
                                <div className={`${st.detail} text-zinc-400 truncate`}>
                                  ↓ {resolveTargetLabel(state.target)}
                                </div>
                              </td>
                            );
                          }

                          const detailTokens = [];
                          if (cols.pos && state.pos) detailTokens.push(state.pos);
                          if (cols.int && state.intensity) detailTokens.push(state.intensity);
                          if (cols.size && state.size) {
                            detailTokens.push(translateBeamSize(state.size, lang));
                          }
                          const showColor = cols.color && Boolean(state.color || state.modifiers);

                          return (
                            <td
                              key={spot.id}
                              className={`${st.cellPad} align-top break-words border-r border-zinc-200/70 last:border-r-0`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1 flex-wrap">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded border font-extrabold uppercase tracking-wide leading-none whitespace-nowrap ${st.badge} ${getCommandBadgeTone(
                                      state.kind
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
                                  {cols.dur && state.time && (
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
                                      <span className="font-medium">{detailTokens.join(' · ')}</span>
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
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {isFinalCueSheet && (
              <div
                data-end-of-script="1"
                className="mt-4 pt-2 border-t border-dashed border-zinc-400 text-center text-[8.5px] font-bold uppercase tracking-[0.2em] text-zinc-500"
              >
                {te('print.endOfScript', {
                  count:
                    docType === 'individual' && selectedSpotId !== '__all__' && individualMode === 'compact'
                      ? orderedCues.filter((cue) => {
                          const act = cue.spots?.[activeSpot?.id];
                          return (
                            act &&
                            (act.cmd || act.target || act.pos || act.intensity || act.color || act.spotNotes)
                          );
                        }).length
                      : orderedCues.length
                })}
              </div>
            )}
          </div>

          <PrintPageFooter
            project={project}
            versionLabel={versionLabel}
            pageNum={pageNum}
            totalPages={totalPages}
            extra={[
              activeCastName,
              page.spreadLabel ? te('print.spreadFooter', { code: page.spreadLabel }) : ''
            ]
              .filter(Boolean)
              .join(' · ')}
            pageOfLabel={te('print.pageOf', { current: pageNum, total: totalPages })}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="print-pages-stack space-y-6">
      {narrowOverflow && previewFilter !== 'cover' && previewFilter !== 'tech' && (
        <div
          style={{ maxWidth: `${paperDims.widthPx}px` }}
          className="no-print mx-auto flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] font-medium text-amber-200"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            {te('print.narrowOverflowWarn', {
              count: masterSpots.length,
              paper: paperDims.spec.label,
              orient: orientation === 'portrait' ? te('print.portrait') : te('print.landscape')
            })}
          </span>
        </div>
      )}

      {docType === 'master' &&
        masterSpots.length >= 2 &&
        previewFilter !== 'cover' &&
        previewFilter !== 'tech' && (
          <div style={{ maxWidth: `${paperDims.widthPx}px` }} className="mx-auto">
            <PrintColumnScissorsBar
              masterSpots={masterSpots}
              masterSpotGroups={masterSpotGroups}
              masterLayoutMode={masterLayoutMode}
              splitStrategy={splitStrategy}
              manualColBreaks={manualColBreaks}
              onToggleColBreak={onToggleColBreak}
              te={te}
            />
          </div>
        )}

      {manifest.map((page, index) => {
        const pageNum = index + 1;
        if (page.kind === 'cover') {
          return (
            <div
              key={`wrap-cover-${pageNum}`}
              className={isSheetHidden('cover') ? 'hidden print:block' : ''}
            >
              <PrintCoverPage
                project={project}
                operators={operators}
                activeSpots={masterSpots}
                designerName={designerName}
                lang={lang}
                paperDims={paperDims}
                pad={pad}
                isWide={isWide}
                bindingEdge={bindingEdge}
                coverPreset={coverPreset}
                coverCustomEdit={coverCustomEdit}
                coverBlocks={coverBlocks}
                coverOrder={coverOrder}
                coverSpans={coverSpans}
                coverCustomText={coverCustomText}
                castSeparate={castSeparate}
                versionLabel={versionLabel}
                todayStr={todayStr}
                includeInternalContacts={includeInternalContacts}
                activeScale={activeScale}
                dropTargetKey={dropTargetKey}
                widgetHandlers={widgetHandlers}
              />
            </div>
          );
        }
        if (page.kind === 'cast') {
          return (
            <div
              key={`wrap-cast-${pageNum}`}
              className={isSheetHidden('cover') ? 'hidden print:block' : ''}
            >
              <PrintCastSheetPage
                project={project}
                lang={lang}
                paperDims={paperDims}
                pad={pad}
                isWide={isWide}
                bindingEdge={bindingEdge}
                versionLabel={versionLabel}
                todayStr={todayStr}
                pageNum={pageNum}
                totalPages={totalPages}
              />
            </div>
          );
        }
        if (page.kind === 'tech') {
          return (
            <div
              key={`wrap-tech-${pageNum}`}
              className={isSheetHidden('tech') ? 'hidden print:block' : ''}
            >
              <PrintTechSheetPage
                project={project}
                operators={operators}
                activeSpots={masterSpots}
                lang={lang}
                paperDims={paperDims}
                pad={pad}
                isWide={isWide}
                bindingEdge={bindingEdge}
                pageIndex={page.pageIndex}
                twoPages={page.twoPages}
                isEnrichedFirst={page.isEnrichedFirst}
                coverBlocks={coverBlocks}
                coverCustomText={coverCustomText}
                techBlocks={techBlocks}
                techOrder={techOrder}
                techSpans={techSpans}
                techLayoutMode={techLayoutMode}
                boomerangMode={boomerangMode}
                techCustomText={techCustomText}
                fixtureColWidths={fixtureColWidths}
                onChangeFixtureColWidths={onChangeFixtureColWidths}
                versionLabel={versionLabel}
                todayStr={todayStr}
                activeScale={activeScale}
                dropTargetKey={dropTargetKey}
                widgetHandlers={widgetHandlers}
                pageNum={pageNum}
                totalPages={totalPages}
              />
            </div>
          );
        }
        if (page.kind === 'calling') {
          return (
            <PrintCallingScriptPage
              key={`wrap-calling-${pageNum}`}
              project={project}
              items={page.items}
              hasAnyTc={page.hasAnyTc}
              callingOptions={callingOptions}
              lang={lang}
              paperDims={paperDims}
              pad={pad}
              orientation={orientation}
              bindingEdge={bindingEdge}
              fontScale={fontScale}
              versionLabel={versionLabel}
              todayStr={todayStr}
              pageNum={pageNum}
              totalPages={totalPages}
              isFirstScriptSheet={Boolean(page.isFirstScriptSheet)}
              isFinalScriptSheet={index === finalCueSheetIndex}
              isEnrichedFirst={Boolean(page.isEnrichedFirst)}
              coverBlocks={coverBlocks}
              coverCustomText={coverCustomText}
              hiddenClass={isSheetHidden('cues') ? 'hidden print:block' : ''}
            />
          );
        }
        return renderCuePage(page, index);
      })}
    </div>
  );
}
