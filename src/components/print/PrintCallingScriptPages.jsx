import React from 'react';
import { Eye } from 'lucide-react';
import { translateWithDict } from '../../i18n/LangContext.jsx';
import {
  getCommandKind,
  getEnabledFieldKeys,
  formatCallingSeconds
} from '../../utils/callingScript.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';
import {
  PrintBindingMarks,
  PrintRunningHeader,
  PrintPageFooter
} from './PrintPageChrome.jsx';

function getCommandBadgeClasses(cmd) {
  const kind = getCommandKind(cmd);
  if (kind === 'entry') return 'bg-emerald-50 text-emerald-900 border-emerald-500';
  if (kind === 'exit') return 'bg-rose-50 text-rose-900 border-rose-500';
  if (kind === 'standby') return 'bg-amber-50 text-amber-950 border-amber-500';
  if (kind === 'change') return 'bg-sky-50 text-sky-900 border-sky-500';
  return 'bg-zinc-100 text-black border-black';
}

function SplitLxBadge({ lxVal }) {
  if (!lxVal) return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-[2px] border border-black overflow-hidden font-mono text-[0.76em] leading-none">
      <span className="px-1 py-[2px] bg-zinc-200 border-r border-black font-bold text-black">
        LX
      </span>
      <span
        className="px-1.5 py-[2px] bg-white tabular-nums text-black"
        style={{ fontWeight: 800 }}
      >
        {lxVal}
      </span>
    </span>
  );
}

function renderFieldToken(key, fields, te, isLine2) {
  if (key === 'target') {
    if (fields.target) {
      return (
        <span key={key} className="text-black text-[1.06em]" style={{ fontWeight: 800 }}>
          {fields.target}
        </span>
      );
    }
    if (fields.targetRef) {
      return (
        <span key={key} className="text-black italic font-normal">
          ({fields.targetRef})
        </span>
      );
    }
    return null;
  }
  if (key === 'pos' && fields.pos) {
    return isLine2 ? (
      <span key={key} className="font-mono font-normal text-black">
        {fields.pos}
      </span>
    ) : (
      <span
        key={key}
        className="font-mono font-bold text-black bg-white border border-black px-1 rounded-[2px]"
      >
        {fields.pos}
      </span>
    );
  }
  if (key === 'size' && fields.size) {
    return (
      <span
        key={key}
        className={`text-black ${isLine2 ? 'font-normal' : 'font-semibold'}`}
      >
        {fields.size}
      </span>
    );
  }
  if (key === 'color' && fields.colorObj) {
    const c = fields.colorObj;
    return (
      <span
        key={key}
        className={`inline-flex items-center gap-1 font-mono ${
          isLine2 ? 'font-normal' : 'font-semibold'
        } text-black whitespace-nowrap`}
      >
        {c.showSwatch && (
          <FrameSwatch
            hex={c.hex}
            hex2={c.hex2}
            refImage={c.refImage}
            diffused={c.diffused}
            sizeClass={isLine2 ? 'w-2 h-2' : 'w-2.5 h-2.5'}
            className={c.diffused ? '' : '!border-black'}
          />
        )}
        <span>{c.text}</span>
      </span>
    );
  }
  if (key === 'intensity' && fields.intensity) {
    return (
      <span key={key} className="font-mono font-bold text-black">
        {fields.intensity}
      </span>
    );
  }
  if (key === 'time' && fields.time) {
    return (
      <span key={key} className="font-mono font-normal text-black">
        {te('print.calling.inDur', { t: fields.time })}
      </span>
    );
  }
  if (key === 'spotNotes' && fields.spotNotes) {
    return (
      <span key={key} className="italic font-normal text-black">
        {fields.spotNotes}
      </span>
    );
  }
  return null;
}

function joinTokens(tokens, sepNode) {
  const out = [];
  tokens.forEach((tok, idx) => {
    if (idx > 0) out.push(React.cloneElement(sepNode, { key: `sep-${idx}` }));
    out.push(tok);
  });
  return out;
}

function CallingGroupBlock({
  group,
  callingOptions,
  te,
  countdownSec = 0,
  showSecondaryLine = true
}) {
  const badgeCls = getCommandBadgeClasses(group.cmd);
  const cmdWord = te(`commands.${group.cmd}`).toUpperCase();
  const line1Keys = getEnabledFieldKeys(callingOptions, 1);
  const line2Keys = getEnabledFieldKeys(callingOptions, 2);

  const l1Tokens = line1Keys
    .map((k) => renderFieldToken(k, group.common, te, false))
    .filter(Boolean);
  const l2Tokens = showSecondaryLine
    ? line2Keys
        .map((k) => renderFieldToken(k, group.common, te, true))
        .filter(Boolean)
    : [];

  const dotSep = <span className="text-black mx-1 font-normal">·</span>;
  const pipeSep = <span className="text-black mx-1.5 font-normal">|</span>;

  return (
    <div className="leading-snug">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="inline-flex items-center gap-0.5">
          {group.spots.slice(0, 8).map((sp) => (
            <span
              key={sp.id}
              className="inline-block w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: sp.accent || '#0A84FF' }}
            />
          ))}
        </span>
        <span className="text-[1.1em] text-black" style={{ fontWeight: 800 }}>
          {group.label}
        </span>
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-[1.5px] rounded border font-extrabold uppercase tracking-wide leading-none whitespace-nowrap text-[0.78em] ${badgeCls}`}
        >
          <CommandIcon cmd={group.cmd} className="w-2.5 h-2.5 shrink-0 block" />
          <span>{cmdWord}</span>
        </span>
        {l1Tokens.length > 0 && (
          <span className="inline-flex flex-wrap items-center">
            {joinTokens(l1Tokens, dotSep)}
          </span>
        )}
        {callingOptions.speakCountdown && countdownSec > 0 && (
          <>
            <span className="text-black">·</span>
            <span className="font-bold text-black underline decoration-amber-600/80 underline-offset-2 whitespace-nowrap">
              {te('print.calling.inSeconds', { s: countdownSec })}
            </span>
          </>
        )}
      </div>

      {(() => {
        const visibleDiffs = (group.diffs || [])
          .map((d) => {
            const dTokens = [
              ...line1Keys,
              ...(showSecondaryLine ? line2Keys : [])
            ]
              .map((k) => renderFieldToken(k, d.fields, te, false))
              .filter(Boolean);
            return { d, dTokens };
          })
          .filter((item) => item.dTokens.length > 0);
        if (visibleDiffs.length === 0) return null;
        return (
          <div className="mt-0.5 pl-2.5 border-l-2 border-black text-black text-[0.92em] flex flex-wrap items-center gap-y-0.5">
            {visibleDiffs.map(({ d, dTokens }, dIdx) => (
              <React.Fragment key={`diff-${dIdx}`}>
                {dIdx > 0 && React.cloneElement(pipeSep, { key: `psep-${dIdx}` })}
                <span className="inline-flex items-center gap-1 flex-wrap">
                  <span className="inline-flex items-center gap-0.5">
                    {d.spots.slice(0, 4).map((sp) => (
                      <span
                        key={sp.id}
                        className="inline-block w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: sp.accent || '#0A84FF' }}
                      />
                    ))}
                  </span>
                  <span className="text-[1.02em] text-black" style={{ fontWeight: 800 }}>
                    {d.label}:
                  </span>{' '}
                  {joinTokens(dTokens, dotSep)}
                </span>
              </React.Fragment>
            ))}
          </div>
        );
      })()}

      {l2Tokens.length > 0 && (
        <div className="mt-0.5 pl-3 border-l border-black/45 text-[0.86em] font-normal text-black flex flex-wrap items-center gap-y-0.5">
          {joinTokens(l2Tokens, dotSep)}
        </div>
      )}
    </div>
  );
}

export default function PrintCallingScriptPage({
  project,
  items = [],
  hasAnyTc = true,
  callingOptions,
  lang = 'es',
  paperDims,
  pad,
  orientation = 'portrait',
  bindingEdge = 'none',
  fontScale = 'normal',
  versionLabel = 'v1.0',
  todayStr = '',
  pageNum = 1,
  totalPages = 1,
  isFirstScriptSheet = false,
  isFinalScriptSheet = false,
  isEnrichedFirst = false,
  coverBlocks = {},
  coverCustomText = '',
  hiddenClass = ''
}) {
  const te = (key, vars) => translateWithDict(lang, key, vars);

  const textCls =
    fontScale === 'compact'
      ? 'text-[8.8px]'
      : fontScale === 'large'
        ? 'text-[11.5px]'
        : 'text-[9.8px]';
  const padCls =
    fontScale === 'compact'
      ? 'px-1.5 py-1'
      : fontScale === 'large'
        ? 'px-2.5 py-2'
        : 'px-2 py-1.5';
  const qNumCls =
    fontScale === 'compact'
      ? 'text-[12px]'
      : fontScale === 'large'
        ? 'text-[16.5px]'
        : 'text-[14px]';
  const secCls =
    fontScale === 'compact'
      ? 'text-[10px] py-1'
      : fontScale === 'large'
        ? 'text-[13px] py-2'
        : 'text-[11.5px] py-1.5';
  const timeColW = orientation === 'landscape' ? 'w-[224px]' : 'w-[192px]';
  const totalCols = (callingOptions.showCheckboxes ? 1 : 0) + 4;

  const bindCls =
    bindingEdge === 'left'
      ? 'print-bind-left'
      : bindingEdge === 'top'
        ? 'print-bind-top'
        : '';

  const hasEvents = items.some((it) => it.type === 'event');

  return (
    <article
      data-page={pageNum}
      data-preview-kind="calling"
      style={{
        width: `${paperDims.widthPx}px`,
        minHeight: `${paperDims.heightPx}px`,
        position: 'relative'
      }}
      className={`print-page print-sheet-root mx-auto bg-white text-black rounded-md shadow-2xl border border-zinc-300 flex flex-col justify-between box-border${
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
        style={{
          padding: `${pad.top}px ${pad.right}px ${pad.bottom}px ${pad.left}px`
        }}
        className={`print-sheet-pad ${bindCls} flex-1 flex flex-col justify-between gap-2.5 box-border`}
      >
        <div className="shrink-0">
          <PrintRunningHeader
            project={project}
            subtitle={te('print.calling.docSubtitle')}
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
            highContrastBlack
          />

          {isFirstScriptSheet && !hasAnyTc && (
            <div className="mt-2 px-2.5 py-1.5 rounded bg-amber-50 border border-amber-500 text-black text-[9.5px] font-bold">
              ⚠ {te('print.calling.noTcHint')}
            </div>
          )}

          <div className="mt-2.5">
              {!hasEvents ? (
                <div className="p-8 text-center border border-dashed border-black text-black text-[11px] font-semibold">
                  {te('print.calling.emptyScript')}
                </div>
              ) : (
                <table
                  className={`calling-sheet-table w-full border-collapse border border-black ${textCls}`}
                >
                  <thead>
                    <tr className="bg-[#eef2f6] border-b-[1.5px] border-black text-black text-[7.8px] uppercase tracking-[0.08em]">
                      {callingOptions.showCheckboxes && (
                        <th className={`${padCls} w-[26px] border-r border-zinc-300`} />
                      )}
                      <th
                        className={`${padCls} text-left font-extrabold w-[42px] border-r border-zinc-300`}
                      >
                        {te('print.calling.colQ')}
                      </th>
                      <th
                        className={`${padCls} text-left font-extrabold ${timeColW} border-r border-zinc-300`}
                      >
                        {te('print.calling.colTime')}
                      </th>
                      <th
                        className={`${padCls} text-center font-extrabold w-[78px] border-r border-zinc-300`}
                      >
                        {te('print.calling.colCall')}
                      </th>
                      <th className={`${padCls} text-left font-extrabold`}>
                        {te('print.calling.colScript')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, itemIdx) => {
                      if (item.type === 'section') {
                        return (
                          <tr
                            key={`sec-${item.sectionId}-${itemIdx}`}
                            className="print-section-header bg-zinc-900 text-white border-y border-black"
                          >
                            <td
                              colSpan={totalCols}
                              className={`px-2.5 ${secCls} font-extrabold uppercase tracking-[0.11em] text-white`}
                            >
                              {item.title}
                              {item.continued && (
                                <span className="font-semibold text-white">
                                  {' '}
                                  {te('print.calling.continued')}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      }

                      const ev = item.ev;
                      const nextItem = items[itemIdx + 1] || null;
                      const nextEv = nextItem && nextItem.type === 'event' ? nextItem.ev : null;

                      const flagBorderClass =
                        ev.type === 'go' && ev.flag === 'critical'
                          ? 'border-l-[3.5px] border-l-rose-600'
                          : ev.type === 'go' && ev.flag === 'attention'
                            ? 'border-l-[3.5px] border-l-amber-500'
                            : ev.type === 'standby'
                              ? 'border-l-[3.5px] border-l-amber-400'
                              : 'border-l-[3.5px] border-l-transparent';

                      const hasTrailing =
                        ev.type === 'go' &&
                        Array.isArray(ev.trailingStandbyGroups) &&
                        ev.trailingStandbyGroups.length > 0;
                      const spanRows = hasTrailing ? 2 : undefined;

                      const rowBg =
                        ev.type === 'warning'
                          ? 'bg-zinc-50'
                          : ev.type === 'standby'
                            ? 'bg-amber-50/60'
                            : ev.flag === 'critical'
                              ? 'bg-rose-50/35'
                              : 'bg-white';
                      const cellBg =
                        ev.type === 'standby'
                          ? 'bg-amber-50/60'
                          : ev.type === 'warning'
                            ? 'bg-zinc-50'
                            : 'bg-white';

                      let timeTip = '';
                      if (
                        ev.timeSec !== null &&
                        ev.leadSec > 0 &&
                        callingOptions.leadTimeCalcMode === 'reading_compensated'
                      ) {
                        const paceLabel =
                          callingOptions.readingPace === 'slow'
                            ? te('print.calling.paceSlow')
                            : callingOptions.readingPace === 'fast'
                              ? te('print.calling.paceFast')
                              : te('print.calling.paceNormal');
                        timeTip = `${te('print.calling.readWordsTip', {
                          w: ev.wordCount,
                          r: ev.readSec,
                          p: paceLabel
                        })} · ${ev.spokenText}`;
                      }

                      const isStbFollowedByOwnGo =
                        ev.type === 'standby' && nextEv && nextEv.cueId === ev.cueId;
                      const trigText = callingOptions.showTrigger ? ev.trigger || '' : '';
                      const isConciseGo =
                        ev.type === 'go' &&
                        callingOptions.goStyle === 'concise' &&
                        callingOptions.standbyEnabled;

                      const targetCueNums = hasTrailing
                        ? Array.from(
                            new Set(
                              ev.trailingStandbyGroups
                                .map((g) => g.forCueNum)
                                .filter(Boolean)
                            )
                          )
                        : [];

                      return (
                        <React.Fragment key={ev.id}>
                          <tr
                            className={`print-cue-row ${
                              hasTrailing ? '' : 'border-b border-zinc-300'
                            } ${rowBg}`}
                          >
                            {callingOptions.showCheckboxes && (
                              <td
                                rowSpan={spanRows}
                                className={`${padCls} align-top text-center border-r border-zinc-300 ${cellBg}`}
                              >
                                <span className="w-3 h-3 rounded-[2px] border border-black inline-block mt-0.5" />
                              </td>
                            )}

                            <td
                              rowSpan={spanRows}
                              className={`${flagBorderClass} ${padCls} font-mono font-black text-black align-top whitespace-nowrap border-r border-zinc-300 ${cellBg}`}
                            >
                              <span className={`${qNumCls} leading-none block`}>
                                {ev.cueNum}
                              </span>
                            </td>

                            {/* Global block mirroring CueRow.jsx */}
                            <td
                              rowSpan={spanRows}
                              title={timeTip || undefined}
                              className={`${padCls} ${timeColW} align-top border-r border-zinc-300 ${cellBg}`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="flex items-start gap-1.5 min-w-0 flex-wrap">
                                  {ev.timeSec !== null ? (
                                    <div>
                                      <div className="font-mono tabular-nums font-bold text-black leading-tight">
                                        {formatCallingSeconds(ev.timeSec)}
                                      </div>
                                      {ev.leadSec > 0 ? (
                                        callingOptions.leadTimeCalcMode ===
                                        'reading_compensated' ? (
                                          <div className="font-mono font-normal text-[0.76em] text-black whitespace-nowrap">
                                            ~{ev.readSec}s →{' '}
                                            {formatCallingSeconds(ev.targetTimeSec)}
                                          </div>
                                        ) : (
                                          <div className="font-mono font-normal text-[0.76em] text-black">
                                            -{ev.leadSec}s
                                          </div>
                                        )
                                      ) : (
                                        ev.timeMode === 'rel' && (
                                          <div className="text-[0.72em] font-normal uppercase tracking-wider text-black leading-none mt-0.5">
                                            REL
                                          </div>
                                        )
                                      )}
                                    </div>
                                  ) : (
                                    <div className="font-mono text-[0.84em] font-normal text-black leading-tight">
                                      {ev.type === 'go'
                                        ? '—'
                                        : `${te('print.calling.beforeCue')} ${ev.cueNum}`}
                                    </div>
                                  )}

                                  {ev.type === 'go' && ev.isVisual && (
                                    <span className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded-[2px] bg-sky-100 border border-sky-400 text-black text-[0.72em] font-bold uppercase leading-none shrink-0">
                                      <Eye className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                      <span>{te('print.calling.visualBadge')}</span>
                                    </span>
                                  )}
                                </div>

                                {callingOptions.showLx && ev.type === 'go' && ev.lxQ && (
                                  <SplitLxBadge lxVal={ev.lxQ} />
                                )}
                              </div>

                              {ev.type === 'go' && trigText && (
                                <div className="mt-1 text-[0.88em] font-semibold leading-snug text-black break-words whitespace-normal">
                                  {trigText}
                                </div>
                              )}
                              {ev.type === 'standby' && !isStbFollowedByOwnGo && trigText && (
                                <div className="mt-0.5 text-[0.8em] font-normal leading-snug text-black whitespace-normal">
                                  {te('print.calling.inCuePrev')} {ev.cueNum} · {trigText}
                                </div>
                              )}
                              {ev.isCrossSectionLookahead && ev.sectionTitle && (
                                <div className="mt-0.5 text-[0.74em] font-bold uppercase tracking-[0.04em] text-black leading-tight whitespace-normal">
                                  → {ev.sectionTitle}
                                </div>
                              )}

                              {callingOptions.showCueNotes &&
                                ev.type === 'go' &&
                                ev.cueNotes && (
                                  <div className="mt-1 pt-0.5 italic text-[0.82em] font-normal text-black border-l-2 border-black pl-1.5 leading-snug whitespace-normal">
                                    {ev.cueNotes}
                                  </div>
                                )}
                            </td>

                            <td className={`${padCls} align-top border-r border-zinc-300`}>
                              {ev.type === 'warning' ? (
                                <span className="inline-block w-full text-center px-1 py-[2px] rounded bg-zinc-100 border border-black text-black font-mono font-bold text-[0.78em] tracking-wide whitespace-nowrap">
                                  {te('print.calling.badgeWarn')}
                                </span>
                              ) : ev.type === 'standby' ? (
                                <span className="inline-block w-full text-center px-1 py-[2px] rounded bg-amber-50 border border-amber-500 text-black font-mono font-extrabold text-[0.76em] tracking-tight whitespace-nowrap">
                                  {te('print.calling.badgeStandby')}
                                </span>
                              ) : (
                                <span className="inline-block w-full text-center px-1 py-[2px] rounded bg-black text-white font-mono font-black text-[0.84em] tracking-wider whitespace-nowrap">
                                  {te('print.calling.badgeGo')}
                                </span>
                              )}
                            </td>

                            {/* Pure Calling Script column (followspot instructions only) */}
                            <td className={`${padCls} align-top`}>
                              {ev.type === 'warning' ? (
                                <div className="flex flex-wrap items-center gap-1.5 text-black font-normal">
                                  <span className="inline-flex items-center gap-0.5">
                                    {(ev.spots || []).slice(0, 8).map((s) => (
                                      <span
                                        key={s.id}
                                        className="inline-block w-2 h-2 rounded-full"
                                        style={{ backgroundColor: s.accent || '#0A84FF' }}
                                      />
                                    ))}
                                  </span>
                                  <span>{ev.textHint}</span>
                                  {callingOptions.speakCountdown && ev.leadSec > 0 && (
                                    <>
                                      <span className="text-black mx-0.5">·</span>
                                      <strong className="text-black font-bold underline decoration-amber-600/80 underline-offset-2">
                                        {te('print.calling.inSeconds', { s: ev.leadSec })}
                                      </strong>
                                    </>
                                  )}
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  {(ev.groups || []).map((grp, gIdx) => (
                                    <CallingGroupBlock
                                      key={`${ev.id}-g-${gIdx}`}
                                      group={grp}
                                      callingOptions={callingOptions}
                                      te={te}
                                      countdownSec={ev.type === 'standby' ? ev.leadSec : 0}
                                      showSecondaryLine={!isConciseGo}
                                    />
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>

                          {hasTrailing && (
                            <tr className="print-cue-row border-b border-zinc-300 bg-amber-50/65">
                              <td
                                className={`${padCls} align-top border-t border-amber-400/70 border-r border-zinc-300`}
                              >
                                <span className="inline-block w-full text-center px-1 py-[2px] rounded bg-amber-50 border border-amber-500 text-black font-mono font-extrabold text-[0.76em] tracking-tight whitespace-nowrap">
                                  {te('print.calling.badgeStandby')}
                                </span>
                                {targetCueNums.length > 0 && (
                                  <div className="font-mono text-[0.78em] font-bold text-black text-center mt-0.5">
                                    → Cue {targetCueNums.join(', ')}
                                  </div>
                                )}
                              </td>
                              <td className={`${padCls} align-top border-t border-amber-400/70`}>
                                <div className="space-y-1">
                                  {ev.trailingStandbyGroups.map((grp, tIdx) => (
                                    <CallingGroupBlock
                                      key={`${ev.id}-ts-${tIdx}`}
                                      group={grp}
                                      callingOptions={callingOptions}
                                      te={te}
                                      countdownSec={0}
                                      showSecondaryLine
                                    />
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {isFinalScriptSheet && hasEvents && (
                <div className="mt-3 pt-2 border-t border-dashed border-black text-center font-mono text-[8.5px] font-bold uppercase tracking-[0.2em] text-black">
                  — {te('print.calling.endOfScript')} —
                </div>
              )}
            </div>
          </div>

          <PrintPageFooter
            project={project}
            versionLabel={versionLabel}
            pageNum={pageNum}
            totalPages={totalPages}
            extra={todayStr}
            pageOfLabel={te('print.pageOf', { current: pageNum, total: totalPages })}
            highContrastBlack
          />
        </div>
      </article>
  );
}
