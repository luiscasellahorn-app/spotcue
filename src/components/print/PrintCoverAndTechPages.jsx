import React from 'react';
import { translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  sanitizeOperatorForPublic,
  sanitizeOperatorForInternalPrint,
  sanitizeCreativeTeamForExport
} from '../../utils/privacy.js';
import { isFrostItem } from '../../utils/tracking.js';
import { formatDisplayDate } from '../../utils/dates.js';
import {
  formatPrintVersionBadge,
  groupBoomerangs,
  getWidgetSpec,
  resolveWidgetSpan,
  buildFixtureColsSpec
} from '../../utils/printLayout.js';
import {
  DEFAULT_PRINT_COVER_BLOCKS,
  DEFAULT_PRINT_TECH_BLOCKS
} from '../../utils/defaultPresets.js';
import FrameSwatch from '../followspots/FrameSwatch.jsx';
import PrintModularWidget from './PrintModularWidget.jsx';
import {
  PrintBindingMarks,
  PrintEditorialHeading,
  PrintRunningHeader,
  PrintPageFooter
} from './PrintPageChrome.jsx';

function renderBrandMark(project, { size = 'visual' } = {}) {
  const accentHex = project.logoColor || '#0A84FF';
  if (project.productionLogo) {
    const cls =
      size === 'visual'
        ? 'max-h-[175px] max-w-[430px]'
        : size === 'dossier'
          ? 'max-h-[96px] max-w-[300px]'
          : 'max-h-[44px] max-w-[190px]';
    return (
      <img
        src={project.productionLogo}
        alt={project.title}
        className={`${cls} object-contain shrink-0`}
      />
    );
  }
  if (project.logoImage) {
    const dim = size === 'visual' ? 'w-24 h-24 rounded-2xl' : 'w-16 h-16 rounded-xl';
    return (
      <img
        src={project.logoImage}
        alt={project.title}
        className={`${dim} object-cover border border-zinc-200 shadow-sm shrink-0`}
      />
    );
  }
  const dim = size === 'visual' ? 'w-20 h-20 text-3xl rounded-2xl' : 'w-14 h-14 text-xl rounded-xl';
  return (
    <div
      className={`${dim} flex items-center justify-center font-black tracking-tight text-white shadow-sm shrink-0`}
      style={{ backgroundColor: accentHex }}
    >
      {(project.logoText || 'SC').slice(0, 4)}
    </div>
  );
}

function getCastPeriodLabel(castObj, lang) {
  if (!castObj) return '';
  const start = castObj.startDate ? formatDisplayDate(castObj.startDate, lang) : '';
  const end = castObj.endDate ? formatDisplayDate(castObj.endDate, lang) : '';
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} →`;
  return castObj.period || '';
}

function buildWidgetLabels(te) {
  return {
    fixtures: te('print.blockFixtures'),
    boomerang: te('print.blockBoomerang'),
    houseNotes: te('print.blockHouseNotes'),
    glossary: te('print.blockGlossary'),
    team: te('print.blockTeam'),
    operators: te('print.blockOperators'),
    cast: te('print.blockCast'),
    customText: te('print.customNoteTitle'),
    lockFixtures: te('print.lockFixtures'),
    lockBoom2V: te('print.lockBoom2V'),
    lockBoomSets: te('print.lockBoomSets'),
    lockVertical: te('print.lockVertical'),
    lockOps6: te('print.lockOps6'),
    dragTip: te('print.widgetDragTip'),
    resizeEdgeTip: te('print.widgetResizeEdgeTip'),
    resizeCornerTip: te('print.widgetResizeCornerTip'),
    resetSizeTip: te('print.widgetResetSizeTip'),
    resetColsTip: te('print.widgetResetColsTip'),
    resetColsShort: te('print.widgetResetColsShort')
  };
}

function sortIdsByOrder(ids, order = []) {
  const rank = new Map();
  (order || []).forEach((id, i) => rank.set(id, i));
  return [...ids].sort((a, b) => {
    const ra = rank.has(a) ? rank.get(a) : 999;
    const rb = rank.has(b) ? rank.get(b) : 999;
    return ra - rb;
  });
}

export function PrintCoverPage({
  project,
  operators = [],
  activeSpots = [],
  designerName = '',
  lang = 'es',
  paperDims,
  pad,
  isWide = true,
  bindingEdge = 'none',
  coverPreset = 'visual',
  coverCustomEdit = false,
  coverBlocks = DEFAULT_PRINT_COVER_BLOCKS,
  coverOrder = ['team', 'operators', 'cast', 'notes', 'customText'],
  coverSpans = {},
  coverCustomText = '',
  castSeparate = false,
  versionLabel = 'v1.0',
  todayStr = '',
  includeInternalContacts = false,
  activeScale = 1,
  dropTargetKey = '',
  widgetHandlers = {},
  dataPreviewPage = 'cover',
  hiddenClass = ''
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const blocks = { ...DEFAULT_PRINT_COVER_BLOCKS, ...(coverBlocks || {}) };
  const accentHex = project.logoColor || '#0A84FF';
  const vBadge = formatPrintVersionBadge(versionLabel);
  const spots = activeSpots.length > 0 ? activeSpots : project.spots || [];
  const characters = project.characters || [];
  const activeCastName = project.activeCast || '';
  const activeCastObj = (project.casts || []).find((c) => c.name === activeCastName) || null;
  const castPeriodLabel = getCastPeriodLabel(activeCastObj, lang);
  const hasWideLogo = Boolean(project.productionLogo);

  const safeCreativeTeam = sanitizeCreativeTeamForExport(
    project.creativeTeam || [],
    includeInternalContacts
  );
  const creditRows =
    safeCreativeTeam.length > 0
      ? safeCreativeTeam
      : designerName
        ? [{ id: 'ld-fallback', role: te('print.metaDesigner'), name: designerName }]
        : [];

  const getSafeOp = (spot) => {
    const op = operators.find((o) => o.id === spot?.operatorId);
    return sanitizeOperatorForInternalPrint(op, includeInternalContacts);
  };

  const sheetStyle = {
    width: `${paperDims.widthPx}px`,
    height: `${paperDims.heightPx}px`,
    minHeight: `${paperDims.heightPx}px`,
    position: 'relative'
  };
  const padStyle = {
    padding: `${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`
  };
  const bindCls =
    bindingEdge === 'left'
      ? 'print-bind-left'
      : bindingEdge === 'top'
        ? 'print-bind-top'
        : '';

  // Pure 100% visual cover when preset === 'visual' and NOT in custom edit mode
  if (coverPreset === 'visual' && !coverCustomEdit) {
    return (
      <div
        data-preview-kind={dataPreviewPage}
        style={sheetStyle}
        className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-2xl border border-zinc-300 overflow-hidden flex flex-col box-border${
          hiddenClass ? ` ${hiddenClass}` : ''
        }`}
      >
        <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: accentHex }} />
        <PrintBindingMarks
          paperDims={paperDims}
          bindingEdge={bindingEdge}
          title={te('print.bindingHint')}
        />
        <div
          style={padStyle}
          className={`print-sheet-pad ${bindCls} flex-1 flex flex-col items-center justify-center text-center box-border`}
        >
          <div className="flex flex-col items-center gap-4 max-w-[82%]">
            <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-zinc-400">
              {te('print.coverEyebrow')}
            </div>

            {blocks.logo !== false && (
              <div className="my-1">{renderBrandMark(project, { size: 'visual' })}</div>
            )}

            {/* If productionLogo is present, do NOT duplicate giant show title underneath */}
            {(!hasWideLogo || blocks.logo === false) && (
              <h1 className="font-serif-editorial text-[42px] font-bold tracking-tight text-zinc-950 leading-[1.06]">
                {project.title}
              </h1>
            )}

            <div className="h-[2px] w-14 rounded-full my-1" style={{ backgroundColor: accentHex }} />

            <div className="space-y-1.5">
              {project.venue && (
                <div className="text-[12.5px] font-bold uppercase tracking-[0.2em] text-zinc-700">
                  {project.venue}
                </div>
              )}
              {activeCastName && (
                <div className="text-[15px] font-semibold text-zinc-900 flex items-center justify-center gap-2">
                  <span>{activeCastName}</span>
                  {activeCastObj?.category && (
                    <span className="text-[11px] font-normal text-zinc-500">
                      · {activeCastObj.category}
                    </span>
                  )}
                </div>
              )}
              {castPeriodLabel && (
                <div className="text-[11px] text-zinc-500">{castPeriodLabel}</div>
              )}
              <div className="font-mono text-[10.5px] text-zinc-500 pt-1">
                {vBadge}
                {todayStr ? ` · ${todayStr}` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Modular Dossier / Custom Cover (no running header/footer — true cover aesthetic)
  const widgetLabels = buildWidgetLabels(te);
  const specCtx = {
    project,
    activeSpots: spots,
    isWide,
    coverBlocks: blocks,
    castSeparate,
    labels: widgetLabels
  };

  const castNotesText = String(activeCastObj?.notes || '').trim();
  const houseNotesText = String(project.houseNotes || '').trim();
  const showCastInline = blocks.cast !== false && characters.length > 0 && !castSeparate;

  const activeWidgetIds = sortIdsByOrder(
    [
      blocks.team !== false && creditRows.length > 0 ? 'team' : null,
      blocks.operators !== false && spots.length > 0 ? 'operators' : null,
      showCastInline ? 'cast' : null,
      blocks.notes && (castNotesText || houseNotesText || coverCustomEdit) ? 'notes' : null,
      blocks.customText ? 'customText' : null
    ].filter(Boolean),
    coverOrder
  );

  const renderCoverWidgetBody = (id, span) => {
    if (id === 'team') {
      const colsCls =
        span <= 4
          ? 'grid-cols-1'
          : span <= 6
            ? 'grid-cols-2'
            : isWide
              ? 'grid-cols-3'
              : 'grid-cols-2';
      return (
        <div>
          <PrintEditorialHeading accent={accentHex} borderBottom>
            {te('print.coverCreativeTeam')}
          </PrintEditorialHeading>
          <div className={`grid ${colsCls} gap-x-4 gap-y-2`}>
            {creditRows.map((m) => (
              <div
                key={m.id}
                className="border-l-2 pl-2.5 py-0.5 min-w-0"
                style={{ borderLeftColor: accentHex }}
              >
                <div className="text-[7.8px] font-bold uppercase tracking-[0.12em] text-zinc-500 truncate">
                  {m.role}
                </div>
                <div className="text-[10.5px] font-bold text-zinc-950 truncate leading-snug">
                  {m.name || '—'}
                </div>
                {includeInternalContacts && (
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {[
                      m.phone,
                      m.whatsapp && m.whatsapp !== m.phone ? `WA ${m.whatsapp}` : '',
                      m.venueExt ? (/^ext\b/i.test(m.venueExt) ? m.venueExt : `Ext. ${m.venueExt}`) : '',
                      m.email
                    ]
                      .filter(Boolean)
                      .map((tok, i) => (
                        <span
                          key={i}
                          className="px-1 rounded bg-zinc-100 border border-zinc-200 font-mono text-[7.8px] text-zinc-600"
                        >
                          {tok}
                        </span>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (id === 'operators') {
      const colsCls =
        span <= 4
          ? 'grid-cols-1'
          : span <= 6
            ? 'grid-cols-2'
            : isWide
              ? spots.length >= 6
                ? 'grid-cols-4'
                : 'grid-cols-3'
              : 'grid-cols-2';
      return (
        <div>
          <PrintEditorialHeading accent={accentHex} borderBottom>
            {te('print.coverOperatorsCrew', { count: spots.length })}
          </PrintEditorialHeading>
          <div className={`grid ${colsCls} gap-1.5`}>
            {spots.map((spot) => {
              const op = getSafeOp(spot);
              const dotColor = spot.accent || accentHex;
              return (
                <div
                  key={spot.id}
                  className="rounded border border-zinc-200 bg-zinc-50/75 px-2 py-1 border-l-[3px] min-w-0"
                  style={{ borderLeftColor: dotColor }}
                >
                  <div className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider text-zinc-600 truncate">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span className="text-zinc-900">{spot.name}</span>
                    {spot.location && (
                      <span className="font-normal normal-case text-zinc-500 truncate">
                        · {spot.location}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[9.5px] leading-snug truncate mt-0.5 ${
                      op ? 'font-bold text-zinc-950' : 'italic text-zinc-400'
                    }`}
                  >
                    {op
                      ? `${op.name}${op.callsign ? ` "${op.callsign}"` : ''}`
                      : te('print.unassignedOp')}
                  </div>
                  {includeInternalContacts && op && (
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {[
                        op.phone,
                        op.whatsapp && op.whatsapp !== op.phone ? `WA ${op.whatsapp}` : '',
                        op.venueExt ? (/^ext\b/i.test(op.venueExt) ? op.venueExt : `Ext. ${op.venueExt}`) : '',
                        op.breakRoom,
                        op.email
                      ]
                        .filter(Boolean)
                        .map((tok, i) => (
                          <span
                            key={i}
                            className="px-1 rounded bg-white border border-zinc-200 font-mono text-[7.5px] text-zinc-600"
                          >
                            {tok}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (id === 'cast') {
      const colsCls = span <= 4 ? 'grid-cols-1' : span <= 6 ? 'grid-cols-2' : 'grid-cols-3';
      return (
        <div>
          <PrintEditorialHeading accent={accentHex} borderBottom>
            {te('print.coverActiveCast', { count: characters.length })}
            {activeCastName ? ` · ${activeCastName}` : ''}
          </PrintEditorialHeading>
          <div className={`grid ${colsCls} gap-1.5`}>
            {characters.map((ch) => {
              const actor = String(ch.casts?.[activeCastName] || '').trim();
              return (
                <div
                  key={ch.id}
                  className="rounded border border-zinc-200 bg-white px-2 py-1 min-w-0"
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[9.5px] font-bold text-zinc-950 truncate">
                      {ch.name}
                    </span>
                    {ch.category && (
                      <span className="px-1 rounded bg-zinc-100 border border-zinc-200 text-[6.8px] font-bold uppercase tracking-wider text-zinc-500 shrink-0">
                        {ch.category}
                      </span>
                    )}
                  </div>
                  <div className="text-[8.5px] truncate mt-0.5">
                    <span className={actor ? 'font-medium text-zinc-800' : 'text-zinc-400 italic'}>
                      {actor || te('cast.unassignedActor')}
                    </span>
                    {ch.visualId && <span className="text-zinc-500"> · {ch.visualId}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (id === 'notes') {
      return (
        <div className="space-y-2">
          {castNotesText && (
            <div className="rounded border border-zinc-300 bg-zinc-50/75 px-3 py-2">
              <PrintEditorialHeading accent={accentHex}>
                {te('print.coverCastNotesTitle', { cast: activeCastName || 'Cast' })}
              </PrintEditorialHeading>
              <div className="text-[9px] text-zinc-800 whitespace-pre-wrap leading-snug">
                {castNotesText}
              </div>
            </div>
          )}
          {houseNotesText && (
            <div className="rounded border border-zinc-300 bg-zinc-50/75 px-3 py-2">
              <PrintEditorialHeading accent={accentHex}>
                {te('print.techHouseNotesTitle')}
              </PrintEditorialHeading>
              <div className="text-[9px] text-zinc-800 whitespace-pre-wrap leading-snug">
                {houseNotesText}
              </div>
            </div>
          )}
          {!castNotesText && !houseNotesText && coverCustomEdit && (
            <div className="rounded border border-dashed border-zinc-300 bg-zinc-50/50 px-3 py-2 text-[8.5px] italic text-zinc-400">
              {te('print.techHouseNotesTitle')} — —
            </div>
          )}
        </div>
      );
    }

    // customText
    return (
      <div className="rounded border border-zinc-300 bg-white px-3 py-2">
        <PrintEditorialHeading accent={accentHex}>
          {te('print.customNoteTitle')}
        </PrintEditorialHeading>
        <div
          data-live-text="cover-custom"
          className="text-[9.5px] text-zinc-800 whitespace-pre-wrap leading-snug"
        >
          {String(coverCustomText || '').trim() || (
            <span className="italic text-zinc-400">{te('print.customNoteEmpty')}</span>
          )}
        </div>
      </div>
    );
  };

  const heroMinH = Math.round(paperDims.heightPx * (isWide ? 0.34 : 0.36));

  return (
    <div
      data-preview-kind={dataPreviewPage}
      style={sheetStyle}
      className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-2xl border border-zinc-300 overflow-hidden flex flex-col box-border${
        hiddenClass ? ` ${hiddenClass}` : ''
      }`}
    >
      <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: accentHex }} />
      <PrintBindingMarks
        paperDims={paperDims}
        bindingEdge={bindingEdge}
        title={te('print.bindingHint')}
      />
      <div
        style={padStyle}
        className={`print-sheet-pad ${bindCls} flex-1 flex flex-col gap-5 box-border overflow-hidden`}
      >
        {/* Top half visual anchor (50% cap) */}
        <div
          style={{ minHeight: `${Math.min(heroMinH, 260)}px` }}
          className="flex flex-col items-center justify-center text-center border-b-2 border-zinc-900 pb-4 shrink-0"
        >
          <div className="text-[8.8px] font-bold uppercase tracking-[0.26em] text-zinc-400 mb-2">
            {te('print.coverEyebrow')}
          </div>
          {blocks.logo !== false && (
            <div className="mb-2">{renderBrandMark(project, { size: 'dossier' })}</div>
          )}
          {(!hasWideLogo || blocks.logo === false) && (
            <h1 className="font-serif-editorial text-[32px] font-bold tracking-tight text-zinc-950 leading-[1.06]">
              {project.title}
            </h1>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 mt-2 text-[10.5px] text-zinc-600">
            {project.venue && (
              <span className="font-bold uppercase tracking-[0.14em] text-zinc-800">
                {project.venue}
              </span>
            )}
            {activeCastName && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="font-semibold text-zinc-900">{activeCastName}</span>
              </>
            )}
            {castPeriodLabel && (
              <>
                <span className="text-zinc-300">·</span>
                <span>{castPeriodLabel}</span>
              </>
            )}
          </div>
          <div className="font-mono text-[9.5px] text-zinc-500 mt-1">
            {vBadge}
            {todayStr ? ` · ${todayStr}` : ''}
            {` · ${
              spots.length === 1
                ? te('print.spotCountSingular', { count: 1 })
                : te('print.spotCountPlural', { count: spots.length })
            }`}
          </div>
        </div>

        {/* Bottom half modular 12-col grid */}
        <div
          className={`grid grid-cols-12 items-start ${
            coverCustomEdit ? 'gap-x-7 gap-y-10 pt-5' : 'gap-x-5 gap-y-4'
          }`}
        >
          {activeWidgetIds.map((id) => {
            const spec = getWidgetSpec('cover', id, specCtx);
            const span = resolveWidgetSpan('cover', id, spec, { coverSpans });
            const hasCustomSpan = coverSpans?.[id] !== undefined;
            return (
              <PrintModularWidget
                key={`cover-w-${id}`}
                scope="cover"
                id={id}
                span={span}
                spec={spec}
                editable={coverCustomEdit}
                activeScale={activeScale}
                hasCustomSpan={hasCustomSpan}
                isDropTarget={dropTargetKey === `cover:${id}`}
                labels={widgetLabels}
                {...widgetHandlers}
              >
                {renderCoverWidgetBody(id, span)}
              </PrintModularWidget>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PrintCastSheetPage({
  project,
  lang = 'es',
  paperDims,
  pad,
  isWide = true,
  bindingEdge = 'none',
  versionLabel = 'v1.0',
  todayStr = '',
  pageNum = 2,
  totalPages = 1,
  hiddenClass = ''
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const characters = project.characters || [];
  const activeCastName = project.activeCast || '';
  const useTwoCols = isWide && characters.length > 6;

  const sheetStyle = {
    width: `${paperDims.widthPx}px`,
    minHeight: `${paperDims.heightPx}px`,
    position: 'relative'
  };
  const padStyle = {
    padding: `${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`
  };
  const bindCls =
    bindingEdge === 'left'
      ? 'print-bind-left'
      : bindingEdge === 'top'
        ? 'print-bind-top'
        : '';

  const midpoint = useTwoCols ? Math.ceil(characters.length / 2) : characters.length;
  const groups = useTwoCols
    ? [characters.slice(0, midpoint), characters.slice(midpoint)]
    : [characters];

  return (
    <div
      data-preview-kind="cover"
      style={sheetStyle}
      className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-2xl border border-zinc-300 flex flex-col box-border${
        hiddenClass ? ` ${hiddenClass}` : ''
      }`}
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
        style={padStyle}
        className={`print-sheet-pad ${bindCls} flex-1 flex flex-col justify-between box-border`}
      >
        <div className="space-y-4 shrink-0">
          <PrintRunningHeader
            project={project}
            subtitle={te('print.castSheetSubtitle', { count: characters.length })}
            versionLabel={versionLabel}
            todayStr={todayStr}
            pageNum={pageNum}
            totalPages={totalPages}
          />

          <div className={`grid ${useTwoCols ? 'grid-cols-2 gap-6' : 'grid-cols-1'}`}>
            {groups.map((list, gIdx) => (
              <table
                key={`cast-g-${gIdx}`}
                className="w-full border-collapse text-[9.5px] leading-snug"
              >
                <thead>
                  <tr className="bg-[#eef2f6] border-b-[1.5px] border-zinc-800 text-zinc-800 text-[7.8px] uppercase tracking-[0.12em]">
                    <th className="px-2.5 py-1.5 text-left font-extrabold">
                      {te('print.castColCharacter')}
                    </th>
                    <th className="px-2.5 py-1.5 text-left font-extrabold">
                      {te('print.castColPerformer')}
                    </th>
                    <th className="px-2.5 py-1.5 text-left font-extrabold">
                      {te('print.castColVisual')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((ch) => {
                    const actor = String(ch.casts?.[activeCastName] || '').trim();
                    return (
                      <tr key={ch.id} className="even:bg-zinc-50/55 border-b border-zinc-200">
                        <td className="px-2.5 py-1.5 align-top">
                          <div className="font-bold text-zinc-950">{ch.name}</div>
                          {ch.category && (
                            <div className="text-[7.2px] uppercase tracking-wider text-zinc-500">
                              {ch.category}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 align-top">
                          {actor ? (
                            <span className="font-medium text-zinc-900">{actor}</span>
                          ) : (
                            <span className="italic text-zinc-400">
                              {te('cast.unassignedActor')}
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 align-top text-zinc-600">
                          {ch.visualId || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ))}
          </div>
        </div>

        <PrintPageFooter
          project={project}
          versionLabel={versionLabel}
          pageNum={pageNum}
          totalPages={totalPages}
          extra={activeCastName}
          pageOfLabel={te('print.pageOf', { current: pageNum, total: totalPages })}
        />
      </div>
    </div>
  );
}

export function PrintTechSheetPage({
  project,
  operators = [],
  activeSpots = [],
  lang = 'es',
  paperDims,
  pad,
  isWide = true,
  bindingEdge = 'none',
  pageIndex = 0,
  twoPages = false,
  isEnrichedFirst = false,
  coverBlocks = DEFAULT_PRINT_COVER_BLOCKS,
  coverCustomText = '',
  techBlocks = DEFAULT_PRINT_TECH_BLOCKS,
  techOrder = ['fixtures', 'boomerang', 'houseNotes', 'glossary', 'customText'],
  techSpans = {},
  techLayoutMode = 'optimal',
  boomerangMode = 'grouped',
  techCustomText = '',
  fixtureColWidths = null,
  onChangeFixtureColWidths,
  versionLabel = 'v1.0',
  todayStr = '',
  activeScale = 1,
  dropTargetKey = '',
  widgetHandlers = {},
  pageNum = 1,
  totalPages = 1,
  hiddenClass = ''
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);
  const blocks = { ...DEFAULT_PRINT_TECH_BLOCKS, ...(techBlocks || {}) };
  const accentHex = project.logoColor || '#0A84FF';
  const spots = activeSpots.length > 0 ? activeSpots : project.spots || [];
  const safeOpById = new Map(
    (operators || []).map((o) => [o.id, sanitizeOperatorForPublic(o)])
  );
  const opNameById = (opId) => {
    const op = opId ? safeOpById.get(opId) : null;
    return op ? `${op.name}${op.callsign ? ` "${op.callsign}"` : ''}` : '';
  };

  const anyMods = spots.some(
    (s) => Array.isArray(s.modifiers) && s.modifiers.some((m) => m.enabled)
  );
  const anyDmx = spots.some((s) => s.dmxAddress && s.dmxAddress !== '—');
  const anyComms = spots.some((s) => String(s.intercomChannel || '').trim());
  const anyNotes = spots.some((s) => String(s.boothNotes || '').trim());

  const colLabels = {
    spot: te('print.colSpot'),
    location: te('print.colLocation'),
    operator: te('print.colOperator'),
    fixture: te('print.colFixture'),
    lens: te('print.colLens'),
    mods: te('print.colMods'),
    throw: te('print.colThrow'),
    trim: te('print.colTrim'),
    angle: te('print.colAngle'),
    power: te('print.colPower'),
    dmx: te('print.colDmx'),
    comms: te('print.colComms'),
    notes: te('print.colBoothNotes'),
    unassigned: te('print.unassignedOp')
  };

  const tableWidthPx = Math.max(240, paperDims.widthPx - pad.left - pad.right);
  const fixtureCols = buildFixtureColsSpec(
    spots,
    isWide,
    { anyMods, anyDmx, anyComms, anyNotes, customWidths: fixtureColWidths, tableWidthPx },
    opNameById,
    colLabels
  );

  const handleColResizeMouseDown = (e, colIdx) => {
    e.preventDefault();
    e.stopPropagation();
    const table = e.currentTarget.closest('table');
    if (!table) return;
    const scale = activeScale > 0 ? activeScale : 1;
    const tableW = Math.max(200, table.getBoundingClientRect().width / scale);
    const startX = e.clientX;
    const baseWidths = fixtureCols.map((c) => c.width);
    const minL = Math.max(3.5, fixtureCols[colIdx]?.min || 3.5);
    const minR = Math.max(3.5, fixtureCols[colIdx + 1]?.min || 3.5);
    const handleEl = e.currentTarget;
    handleEl.classList.add('is-resizing');

    const onMove = (ev) => {
      const dxPct = (((ev.clientX - startX) / scale) / tableW) * 100;
      const next = [...baseWidths];
      const maxDelta = baseWidths[colIdx + 1] - minR;
      const minDelta = minL - baseWidths[colIdx];
      const clamped = Math.max(minDelta, Math.min(maxDelta, dxPct));
      next[colIdx] = Math.round((baseWidths[colIdx] + clamped) * 10) / 10;
      next[colIdx + 1] = Math.round((baseWidths[colIdx + 1] - clamped) * 10) / 10;
      onChangeFixtureColWidths?.(next);
    };

    const onUp = () => {
      handleEl.classList.remove('is-resizing');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const boomGroups = groupBoomerangs(spots);
  const allSlots = [];
  spots.forEach((sp) => {
    (sp.frames || []).forEach((f) => {
      if (f.slot && !allSlots.includes(f.slot)) allSlots.push(f.slot);
    });
  });

  const positionsList = (project.stagePositions || [])
    .map((p) => (p.code && p.label && p.code !== p.label ? `${p.code} (${p.label})` : p.label || p.code))
    .filter(Boolean);
  const sizesList = (project.beamSizes || [])
    .map((b) => translateBeamSize(b.code || b.label, lang))
    .filter(Boolean);

  const visibleOnThisPage = (id) => {
    if (id === 'fixtures' && blocks.fixtures === false) return false;
    if (id === 'boomerang' && (blocks.boomerang === false || boomGroups.length === 0)) return false;
    if (id === 'houseNotes' && (blocks.houseNotes === false || (!project.houseNotes && techLayoutMode !== 'custom'))) {
      return false;
    }
    if (id === 'glossary' && !blocks.glossary) return false;
    if (id === 'customText' && !blocks.customText) return false;
    if (twoPages) {
      return pageIndex === 0
        ? id === 'fixtures' || id === 'boomerang'
        : id === 'houseNotes' || id === 'glossary' || id === 'customText';
    }
    return true;
  };

  const activeWidgetIds = sortIdsByOrder(
    ['fixtures', 'boomerang', 'houseNotes', 'glossary', 'customText'].filter(visibleOnThisPage),
    techOrder
  );

  const widgetLabels = buildWidgetLabels(te);
  const specCtx = {
    project,
    activeSpots: spots,
    isWide,
    boomerangMode,
    techBlocks: blocks,
    labels: widgetLabels
  };

  const subtitle = twoPages
    ? pageIndex === 0
      ? te('print.techHeaderPage1')
      : te('print.techHeaderPage2')
    : te('print.techHeaderSubtitle');

  const sheetStyle = {
    width: `${paperDims.widthPx}px`,
    minHeight: `${paperDims.heightPx}px`,
    position: 'relative'
  };
  const padStyle = {
    padding: `${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`
  };
  const bindCls =
    bindingEdge === 'left'
      ? 'print-bind-left'
      : bindingEdge === 'top'
        ? 'print-bind-top'
        : '';

  const renderTechWidgetBody = (id) => {
    if (id === 'fixtures') {
      return (
        <div>
          <PrintEditorialHeading accent={accentHex}>
            {te('print.techSpotsMatrix')}
          </PrintEditorialHeading>
          <table className="w-full table-fixed border-collapse text-[8.4px] leading-tight">
            <colgroup>
              {fixtureCols.map((c) => (
                <col key={`col-${c.key}`} style={{ width: `${c.width}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr
                className={`bg-[#eef2f6] border-b-[1.5px] border-zinc-800 text-zinc-800 text-[7px] uppercase ${
                  isWide ? 'tracking-[0.08em]' : 'tracking-[0.05em]'
                }`}
              >
                {fixtureCols.map((c, idx) => (
                  <th
                    key={`th-${c.key}`}
                    className={`relative py-1.5 font-extrabold border-r border-zinc-200/80 last:border-r-0 ${
                      isWide ? 'px-1.5' : 'px-1'
                    } ${c.align === 'center' ? 'text-center' : 'text-left'}`}
                  >
                    <span
                      className={`block ${
                        c.key === 'notes' ? 'leading-tight break-words' : 'whitespace-nowrap'
                      }`}
                    >
                      {c.label}
                    </span>
                    {idx < fixtureCols.length - 1 && onChangeFixtureColWidths && (
                      <div
                        className="col-resizer no-print"
                        data-col-resizer={c.key}
                        onMouseDown={(e) => handleColResizeMouseDown(e, idx)}
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {spots.map((spot) => {
                const op = spot.operatorId ? safeOpById.get(spot.operatorId) : null;
                const enabledMods = Array.isArray(spot.modifiers)
                  ? spot.modifiers.filter((m) => m.enabled)
                  : [];
                return (
                  <tr key={spot.id} className="even:bg-zinc-50/55 border-b border-zinc-200">
                    {fixtureCols.map((c) => {
                      const alignCls = c.align === 'center' ? 'text-center' : 'text-left';
                      if (c.key === 'spot') {
                        return (
                          <td
                            key={c.key}
                            className={`px-1.5 py-1.5 font-bold text-zinc-950 whitespace-nowrap align-top ${alignCls}`}
                          >
                            <span
                              className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                              style={{ backgroundColor: spot.accent || accentHex }}
                            />
                            {spot.name}
                          </td>
                        );
                      }
                      if (c.key === 'location') {
                        return (
                          <td
                            key={c.key}
                            className="px-1.5 py-1.5 text-zinc-900 font-medium align-top break-words"
                          >
                            {spot.location || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'operator') {
                        return (
                          <td key={c.key} className="px-1.5 py-1.5 align-top break-words">
                            {op ? (
                              <span className="font-semibold text-zinc-900">
                                {op.name}
                                {op.callsign ? (
                                  <span className="font-normal text-zinc-500">
                                    {' '}
                                    &ldquo;{op.callsign}&rdquo;
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="italic text-zinc-400">
                                {te('print.unassignedOp')}
                              </span>
                            )}
                          </td>
                        );
                      }
                      if (c.key === 'fixture') {
                        return (
                          <td
                            key={c.key}
                            className="px-1.5 py-1.5 font-semibold text-zinc-950 align-top break-words"
                          >
                            {spot.fixtureModel || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'lens') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center font-mono text-[7.8px] text-zinc-700 align-top whitespace-nowrap"
                          >
                            {spot.lensSetup || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'mods') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center align-top"
                          >
                            {enabledMods.length > 0 ? (
                              <div className="flex flex-wrap justify-center gap-0.5">
                                {enabledMods.map((m) => (
                                  <span
                                    key={m.id || m.code}
                                    className="px-1 py-[1px] rounded border border-zinc-300 bg-zinc-100 font-mono text-[6.8px] font-bold text-zinc-800 leading-none"
                                  >
                                    {m.code}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-zinc-300">—</span>
                            )}
                          </td>
                        );
                      }
                      if (c.key === 'throw') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center font-mono text-[7.8px] text-zinc-900 align-top whitespace-nowrap"
                          >
                            {spot.throwDistance || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'trim') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center font-mono text-[7.8px] text-zinc-700 align-top whitespace-nowrap"
                          >
                            {spot.trimHeight || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'angle') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center font-mono text-[7.8px] text-zinc-700 align-top whitespace-nowrap"
                          >
                            {spot.beamAngle || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'power') {
                        return (
                          <td
                            key={c.key}
                            className="px-1.5 py-1.5 font-mono text-[7.6px] text-zinc-800 align-top break-words"
                          >
                            {spot.powerCircuit || '—'}
                          </td>
                        );
                      }
                      if (c.key === 'dmx') {
                        return (
                          <td
                            key={c.key}
                            className="px-1 py-1.5 text-center font-mono text-[7.6px] text-zinc-700 align-top whitespace-nowrap"
                          >
                            {spot.dmxAddress && spot.dmxAddress !== '—' ? spot.dmxAddress : '—'}
                          </td>
                        );
                      }
                      if (c.key === 'comms') {
                        return (
                          <td
                            key={c.key}
                            className="px-1.5 py-1.5 font-mono text-[7.6px] text-zinc-800 align-top break-words"
                          >
                            {spot.intercomChannel || '—'}
                          </td>
                        );
                      }
                      return (
                        <td
                          key={c.key}
                          className="px-1.5 py-1.5 text-[7.8px] italic text-zinc-600 align-top break-words"
                        >
                          {spot.boothNotes || '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (id === 'boomerang') {
      if (boomerangMode === 'individual') {
        return (
          <div>
            <PrintEditorialHeading accent={accentHex}>
              {te('print.techBoomerangMatrix', {
                spots: spots.length,
                slots: allSlots.length
              })}
            </PrintEditorialHeading>
            <table className="w-full table-fixed border-collapse text-[8px] leading-tight">
              <thead>
                <tr className="bg-[#eef2f6] border-b-[1.5px] border-zinc-800 text-zinc-800 text-[7px] uppercase tracking-[0.08em]">
                  <th className="px-2 py-1 text-left w-[74px] font-extrabold">
                    {te('print.colSpot')}
                  </th>
                  {allSlots.map((slot) => (
                    <th key={`bs-${slot}`} className="px-1.5 py-1 text-left font-extrabold">
                      {slot}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {spots.map((spot) => (
                  <tr key={`bm-r-${spot.id}`} className="even:bg-zinc-50/55 border-b border-zinc-200">
                    <td className="px-2 py-1 font-bold text-zinc-950 whitespace-nowrap">
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle"
                        style={{ backgroundColor: spot.accent || accentHex }}
                      />
                      {spot.name}
                    </td>
                    {allSlots.map((slot) => {
                      const f = (spot.frames || []).find((x) => x.slot === slot);
                      if (!f) {
                        return (
                          <td key={`bc-${spot.id}-${slot}`} className="px-1.5 py-1 text-zinc-300">
                            —
                          </td>
                        );
                      }
                      return (
                        <td key={`bc-${spot.id}-${slot}`} className="px-1.5 py-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <FrameSwatch
                              hex={f.hex}
                              hex2={f.hex2}
                              refImage={f.refImage}
                              diffused={isFrostItem(f)}
                              sizeClass="w-2.5 h-2.5"
                              className="!border-zinc-400 shrink-0"
                            />
                            <span className="font-mono font-semibold text-zinc-800 truncate">
                              {slot === 'Open' ? 'Open' : f.code}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      const cardGridCls =
        boomGroups.length === 1
          ? 'grid-cols-1'
          : boomGroups.length === 2
            ? isWide
              ? 'grid-cols-2'
              : 'grid-cols-1'
            : isWide
              ? 'grid-cols-3'
              : 'grid-cols-2';

      return (
        <div>
          <PrintEditorialHeading accent={accentHex}>
            {te('print.techBoomerangPrefix')} ({boomGroups.length}{' '}
            {boomGroups.length === 1 ? 'set' : 'sets'})
          </PrintEditorialHeading>
          <div className={`grid ${cardGridCls} gap-2.5`}>
            {boomGroups.map((grp, gIdx) => (
              <div
                key={`bg-${gIdx}`}
                className="rounded border border-zinc-300 bg-white overflow-hidden"
              >
                <div className="px-2 py-1 bg-[#eef2f6] border-b border-zinc-300 flex items-center justify-between gap-1.5 text-[7.8px]">
                  <span className="font-extrabold text-zinc-900 truncate">
                    {grp.spots.map((s) => s.name).join(' · ')}
                  </span>
                  <span className="font-mono text-[7px] text-zinc-500 shrink-0">
                    {grp.spots.length}{' '}
                    {grp.spots.length === 1 ? 'spot' : 'spots'}
                  </span>
                </div>
                <table className="w-full border-collapse text-[7.8px] leading-tight">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 text-[6.8px] uppercase tracking-wider">
                      <th className="px-2 py-0.5 text-left w-[48px] font-bold">
                        {te('print.boomColFrame')}
                      </th>
                      <th className="px-1.5 py-0.5 text-left w-[52px] font-bold">
                        {te('print.boomColCode')}
                      </th>
                      <th className="px-1.5 py-0.5 text-left font-bold">
                        {te('print.boomColFilter')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {grp.frames.map((f) => (
                      <tr key={f.id || f.slot} className="border-b border-zinc-100 last:border-b-0">
                        <td className="px-2 py-1 font-mono font-bold text-zinc-950 whitespace-nowrap">
                          {f.slot}
                        </td>
                        <td className="px-1.5 py-1 font-mono text-zinc-700 whitespace-nowrap">
                          {f.slot === 'Open' ? '—' : f.code}
                        </td>
                        <td className="px-1.5 py-1">
                          <span className="inline-flex items-center gap-1.5 text-zinc-700">
                            <FrameSwatch
                              hex={f.hex}
                              hex2={f.hex2}
                              refImage={f.refImage}
                              diffused={isFrostItem(f)}
                              sizeClass="w-2.5 h-2.5"
                              className="!border-zinc-400 shrink-0"
                            />
                            <span className="truncate">{f.name}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (id === 'houseNotes') {
      return (
        <div className="rounded border border-zinc-300 bg-zinc-50/75 px-3 py-2.5">
          <PrintEditorialHeading accent={accentHex}>
            {te('print.techHouseNotesTitle')}
          </PrintEditorialHeading>
          <div className="text-[8.8px] text-zinc-800 whitespace-pre-wrap leading-relaxed">
            {String(project.houseNotes || '').trim() || (
              <span className="italic text-zinc-400">—</span>
            )}
          </div>
        </div>
      );
    }

    if (id === 'glossary') {
      return (
        <div className="rounded border border-zinc-300 bg-zinc-50/60 px-3 py-2 space-y-1.5">
          <PrintEditorialHeading accent={accentHex}>
            {te('print.techGlossaryTitle')}
          </PrintEditorialHeading>
          {positionsList.length > 0 && (
            <div className="text-[8.2px] text-zinc-700 leading-snug">
              <strong className="text-zinc-900 mr-1.5">
                {te('print.techLegendPositions')}
              </strong>
              <span>{positionsList.join(' · ')}</span>
            </div>
          )}
          {sizesList.length > 0 && (
            <div className="text-[8.2px] text-zinc-700 leading-snug">
              <strong className="text-zinc-900 mr-1.5">{te('print.techLegendSizes')}</strong>
              <span>{sizesList.join(' · ')}</span>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="rounded border border-zinc-300 bg-white px-3 py-2.5">
        <PrintEditorialHeading accent={accentHex}>
          {te('print.customNoteTitle')}
        </PrintEditorialHeading>
        <div
          data-live-text="tech-custom"
          className="text-[8.8px] text-zinc-800 whitespace-pre-wrap leading-relaxed"
        >
          {String(techCustomText || '').trim() || (
            <span className="italic text-zinc-400">{te('print.customNoteEmpty')}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-preview-kind="tech"
      style={sheetStyle}
      className={`print-page print-sheet-root mx-auto bg-white text-zinc-900 rounded-md shadow-2xl border border-zinc-300 flex flex-col box-border${
        hiddenClass ? ` ${hiddenClass}` : ''
      }`}
    >
      <div className="h-[4px] w-full shrink-0" style={{ backgroundColor: accentHex }} />
      <PrintBindingMarks
        paperDims={paperDims}
        bindingEdge={bindingEdge}
        title={te('print.bindingHint')}
      />
      <div
        style={padStyle}
        className={`print-sheet-pad ${bindCls} flex-1 flex flex-col justify-between gap-3 box-border`}
      >
        <div className="space-y-3.5 shrink-0">
          <PrintRunningHeader
            project={project}
            subtitle={subtitle}
            versionLabel={versionLabel}
            todayStr={todayStr}
            pageNum={pageNum}
            totalPages={totalPages}
            isEnrichedFirst={isEnrichedFirst}
            showLogo={coverBlocks.logo !== false}
            showTeam={coverBlocks.team !== false}
            customNote={coverCustomText}
            showCustomNote={Boolean(coverBlocks.customText)}
            customNoteEmptyLabel={te('print.customNoteEmpty')}
          />

          <div
            className={`grid grid-cols-12 items-start ${
              techLayoutMode === 'custom' ? 'gap-x-7 gap-y-10 pt-5' : 'gap-x-4 gap-y-3.5'
            }`}
          >
            {activeWidgetIds.map((id) => {
              const spec = getWidgetSpec('tech', id, specCtx);
              const span = resolveWidgetSpan('tech', id, spec, {
                techLayoutMode,
                techSpans
              });
              const hasCustomSpan =
                techLayoutMode === 'custom' && techSpans?.[id] !== undefined;
              const hasCustomCols = id === 'fixtures' && Array.isArray(fixtureColWidths);
              return (
                <PrintModularWidget
                  key={`tech-w-${id}`}
                  scope="tech"
                  id={id}
                  span={span}
                  spec={spec}
                  editable={techLayoutMode === 'custom'}
                  activeScale={activeScale}
                  hasCustomSpan={hasCustomSpan}
                  hasCustomCols={hasCustomCols}
                  onResetCols={
                    id === 'fixtures' && onChangeFixtureColWidths
                      ? () => onChangeFixtureColWidths(null)
                      : null
                  }
                  isDropTarget={dropTargetKey === `tech:${id}`}
                  labels={widgetLabels}
                  {...widgetHandlers}
                >
                  {renderTechWidgetBody(id)}
                </PrintModularWidget>
              );
            })}
          </div>
        </div>

        <PrintPageFooter
          project={project}
          versionLabel={versionLabel}
          pageNum={pageNum}
          totalPages={totalPages}
          extra={project.activeCast || ''}
          pageOfLabel={te('print.pageOf', { current: pageNum, total: totalPages })}
        />
      </div>
    </div>
  );
}
