import React, { useId } from 'react';
import {
  COMMANDS_META,
  formatFrameLabel,
  formatTargetDisplay,
  hasActiveFrost
} from '../../utils/tracking.js';
import { getIntensityPillClasses } from '../../utils/intensity.js';
import { parseDurationSeconds } from '../../utils/timecode.js';
import { useLang } from '../../i18n/LangContext.jsx';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import FrameSwatch from '../followspots/FrameSwatch.jsx';

/**
 * Computes consistent pixel ramp width from duration (seconds), independent of total clip width.
 * Two clips with identical 2s fade durations always produce identical pixel ramp widths.
 */
export function computeRampPx(rawTimeStr, cmd, axisMode = 'time', scale = 1) {
  if (cmd === 'snap_in' || cmd === 'snap_out') return 0;
  const parsed = parseDurationSeconds(rawTimeStr);
  if (parsed === 0) return 0;
  const d = parsed ?? 2;
  if (axisMode === 'sequence') {
    return Math.round(Math.max(10, Math.min(64 * scale, (10 + d * 6) * scale)));
  }
  return Math.round(Math.max(10, (8 + d * 8) * scale));
}

/**
 * 4-Band Timeline Clip (92px height, strict zero-overlap horizontal bands + external exit pill)
 * Band 1 (22px): Per-segment UPPERCASE Command badge + Target + Thermal INT pill
 * Band 2 (20px): Per-segment POS, SIZE, F# ● Code chips (mid-clip shows only changed properties)
 * Band 3 (42px): 1:1 pixel-accurate SVG 0-100% intensity envelope with color-coded entry/exit ramps
 * Band 4 (6px): Solid hex strip from active LEE/Rosco gel(s)
 */
export default function TimelineClip4Bands({
  clip,
  spot,
  project,
  cueXById,
  selectedCueId,
  selectedCueIds = [],
  accentHex,
  axisMode = 'time',
  scale = 1,
  showSpotBadge = false,
  onSelectCue,
  onOpenCueInspector
}) {
  const { t, resolveBeamSize } = useLang();
  const uid = useId().replace(/:/g, '');

  const startX = cueXById[clip.startCueId] ?? 0;
  const holdEndRelX = clip.exitCue
    ? Math.max(12, (clip.exitCueX ?? clip.endX) - startX)
    : Math.max(72, clip.endX - startX);
  const boxWidth = holdEndRelX;
  const outRampPx = clip.exitCue ? (clip.outRampPx ?? 0) : 0;

  const firstSeg = clip.segments[0];
  const lastSeg = clip.segments[clip.segments.length - 1];
  const startMeta = COMMANDS_META[firstSeg.cmd] || COMMANDS_META.fade_in;

  const selectedSet = new Set(
    selectedCueIds.length > 0 ? selectedCueIds : selectedCueId ? [selectedCueId] : []
  );
  const isExitCueSelected = Boolean(clip.exitCue && selectedSet.has(clip.exitCue.cueId));
  const isSelected =
    clip.segments.some((s) => selectedSet.has(s.cueId)) || isExitCueSelected;

  // Build 1:1 pixel SVG points (0..boxWidth x, 0..42 y)
  const SVG_H = 42;
  const bottomY = SVG_H - 4;
  const yFromInt = (num) => {
    const pct = Math.max(0, Math.min(100, Number(num) || 0));
    return SVG_H - 4 - (pct / 100) * (SVG_H - 8);
  };

  const nextSegRelX =
    clip.segments.length > 1
      ? Math.max(8, (cueXById[clip.segments[1].cueId] ?? startX) - startX)
      : boxWidth;
  const rawInRamp = computeRampPx(firstSeg.time, firstSeg.cmd, axisMode, scale);
  const rampInPx = Math.min(Math.max(0, nextSegRelX - 4), rawInRamp);
  const isSnapStart = firstSeg.cmd === 'snap_in' || rampInPx === 0;
  const startY = yFromInt(firstSeg.intensityNum);

  const areaPts = [];
  const holdPts = [];
  const nodeCircles = [];
  const slideLines = [];

  if (isSnapStart) {
    areaPts.push(`0,${bottomY}`, `0,${startY}`);
    holdPts.push(`0,${startY}`);
  } else {
    areaPts.push(`0,${bottomY}`, `${rampInPx},${startY}`);
    holdPts.push(`${rampInPx},${startY}`);
    nodeCircles.push({ x: rampInPx, y: startY });
  }

  for (let i = 1; i < clip.segments.length; i += 1) {
    const seg = clip.segments[i];
    const segRelX = Math.max(
      rampInPx,
      Math.min(boxWidth, (cueXById[seg.cueId] ?? startX) - startX)
    );
    const segNextLimit =
      i < clip.segments.length - 1
        ? Math.max(segRelX, (cueXById[clip.segments[i + 1].cueId] ?? startX) - startX)
        : boxWidth;
    const segRamp = seg.time
      ? Math.min(
          Math.max(0, segNextLimit - segRelX),
          computeRampPx(seg.time, seg.cmd, axisMode, scale)
        )
      : 0;
    const prevY = yFromInt(clip.segments[i - 1].intensityNum);
    const nextY = yFromInt(seg.intensityNum);

    if (seg.cmd === 'slide') {
      slideLines.push(segRelX);
    }

    if (seg.cmd === 'adjust' || seg.cmd === 'slide') {
      if (segRamp > 0 && prevY !== nextY) {
        areaPts.push(`${segRelX},${prevY}`, `${segRelX + segRamp},${nextY}`);
        holdPts.push(`${segRelX},${prevY}`, `${segRelX + segRamp},${nextY}`);
        nodeCircles.push({ x: segRelX, y: prevY });
        nodeCircles.push({ x: segRelX + segRamp, y: nextY });
      } else {
        areaPts.push(`${segRelX},${prevY}`, `${segRelX},${nextY}`);
        holdPts.push(`${segRelX},${prevY}`, `${segRelX},${nextY}`);
        nodeCircles.push({ x: segRelX, y: nextY });
      }
    }
  }

  const endY = yFromInt(lastSeg.intensityNum);
  const isSnapExit = Boolean(clip.exitCue) && outRampPx === 0;

  areaPts.push(`${boxWidth},${endY}`);
  holdPts.push(`${boxWidth},${endY}`);

  const areaPolygon = `0,${SVG_H} ${areaPts.join(' ')} ${boxWidth},${SVG_H}`;

  // Per-segment slices across Band 1, Band 2, Band 4 (strictly bounded within boxWidth)
  const segmentSlices = clip.segments.map((seg, i) => {
    const leftPx =
      i === 0
        ? 0
        : Math.max(0, Math.min(boxWidth - 12, (cueXById[seg.cueId] ?? startX) - startX));
    const rightPx =
      i < clip.segments.length - 1
        ? Math.max(
            leftPx + 14,
            Math.min(boxWidth, (cueXById[clip.segments[i + 1].cueId] ?? startX) - startX)
          )
        : boxWidth;
    const prev = i > 0 ? clip.segments[i - 1] : null;
    const norm = (v) => String(v || '').trim().toLowerCase();

    return {
      seg,
      idx: i,
      leftPx,
      widthPx: Math.max(14, rightPx - leftPx),
      targetChanged: !prev || norm(seg.target) !== norm(prev.target),
      intChanged: !prev || norm(seg.intensity) !== norm(prev.intensity),
      posChanged: !prev || norm(seg.pos) !== norm(prev.pos),
      sizeChanged: !prev || norm(seg.size) !== norm(prev.size),
      colorChanged:
        !prev ||
        norm(seg.color) !== norm(prev.color) ||
        norm(seg.modifiers) !== norm(prev.modifiers)
    };
  });

  const exitMeta = clip.exitCue ? COMMANDS_META[clip.exitCue.cmd] : null;
  const inArrowId = `in-arrow-${uid}`;
  const outArrowId = `out-arrow-${uid}`;
  const wakeHatchId = `wake-hatch-${uid}`;

  const snapInShelf = Math.min(12, boxWidth);
  const snapInPts = `-12,${bottomY} 0,${bottomY} 0,${startY} ${snapInShelf},${startY}`;
  const snapOutShelf = Math.min(12, boxWidth);
  const snapOutPts = `${boxWidth - snapOutShelf},${endY} ${boxWidth},${endY} ${boxWidth},${bottomY} ${boxWidth + 12},${bottomY}`;

  return (
    <div
      style={{ left: startX, width: boxWidth }}
      className="absolute top-2 h-[92px] select-none group/clip"
    >
      {/* Main 4-Band Container — terminates strictly at exitCueX (boxWidth) */}
      <div
        onClick={(e) => onSelectCue(firstSeg.cueId, e)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpenCueInspector?.(firstSeg.cueId, e);
        }}
        style={{
          borderColor: isSelected ? '#0A84FF' : accentHex || spot?.accent || '#3F3F46'
        }}
        className={`w-full h-[92px] rounded-md border bg-zinc-900/95 overflow-hidden flex flex-col cursor-pointer transition-shadow ${
          isSelected ? 'ring-2 ring-[#0A84FF]/50 shadow-lg' : 'hover:brightness-110'
        } ${!clip.exitCue ? 'rounded-r-none border-r-dashed' : ''} ${
          clip.exitCue && outRampPx > 0 ? 'rounded-r-none' : ''
        }`}
      >
        {/* BAND 1 (22px): Per-segment UPPERCASE Command badge + Target + Thermal Intensity */}
        <div className="h-[22px] shrink-0 relative border-b border-zinc-800/90 bg-zinc-950/65 overflow-hidden">
          {segmentSlices.map((sl) => {
            const { seg, idx, leftPx, widthPx, targetChanged, intChanged } = sl;
            const segMeta = COMMANDS_META[seg.cmd] || startMeta;
            const targetObj = formatTargetDisplay(
              seg.target,
              project.characters || [],
              project.activeCast,
              project.targetDisplayMode || 'character',
              t('cast.unassignedActor')
            );

            if (idx === 0) {
              return (
                <div
                  key={`b1-${seg.cueId}`}
                  style={{ left: 0, width: widthPx }}
                  className="absolute inset-y-0 px-1.5 flex items-center justify-start gap-1 overflow-hidden"
                >
                  {showSpotBadge && (
                    <span
                      className="px-1 py-0.2 rounded text-[9px] font-black text-white shrink-0"
                      style={{ backgroundColor: accentHex || spot?.accent }}
                    >
                      {spot?.name}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-0.5 px-1 py-0.2 rounded border text-[9px] font-bold uppercase tracking-tight shrink-0 ${segMeta.badgeClass}`}
                  >
                    <CommandIcon cmd={seg.cmd} className="w-2.5 h-2.5" />
                    <span>{t(`commands.${seg.cmd}`)}</span>
                    {seg.time && <span className="font-mono opacity-85 lowercase">{seg.time}</span>}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-100 truncate">
                    {targetObj.display || '—'}
                  </span>
                  {seg.intensity && (
                    <span
                      className={`px-1 py-0.2 rounded border font-mono text-[9px] font-bold tabular-nums shrink-0 ${getIntensityPillClasses(
                        seg.intensity
                      )}`}
                    >
                      {seg.intensity}
                    </span>
                  )}
                </div>
              );
            }

            return (
              <div
                key={`b1-${seg.cueId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCue(seg.cueId, e);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onOpenCueInspector?.(seg.cueId, e);
                }}
                style={{ left: leftPx, width: widthPx }}
                className="absolute inset-y-0 border-l border-sky-400/45 bg-zinc-950/85 px-1 flex items-center justify-start gap-1 overflow-hidden hover:bg-zinc-900/90"
              >
                <span
                  className={`inline-flex items-center gap-0.5 px-1 py-0.2 rounded border text-[8.5px] font-bold uppercase tracking-tight shrink-0 ${segMeta.badgeClass}`}
                >
                  <CommandIcon cmd={seg.cmd} className="w-2.5 h-2.5" />
                  <span>{t(`commands.${seg.cmd}`)}</span>
                  {seg.time && <span className="font-mono opacity-85 lowercase">{seg.time}</span>}
                </span>
                {targetChanged && targetObj.display && (
                  <span className="text-[10.5px] font-semibold text-zinc-100 truncate">
                    {targetObj.display}
                  </span>
                )}
                {intChanged && seg.intensity && (
                  <span
                    className={`px-1 py-0.2 rounded border font-mono text-[9px] font-bold tabular-nums shrink-0 ${getIntensityPillClasses(
                      seg.intensity
                    )}`}
                  >
                    {seg.intensity}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* BAND 2 (20px): Per-segment POS, SIZE, F# ● Code chips */}
        <div className="h-[20px] shrink-0 relative border-b border-zinc-800/80 overflow-hidden bg-zinc-900/80">
          {segmentSlices.map((sl) => {
            const { seg, idx, leftPx, widthPx, posChanged, sizeChanged, colorChanged } = sl;
            if (idx > 0 && !posChanged && !sizeChanged && !colorChanged) return null;

            const beamRes = seg.size ? resolveBeamSize(seg.size, project.beamSizes || []) : null;
            const beamShort = beamRes?.code || '';
            const frameLbl =
              seg.color || seg.modifiers
                ? formatFrameLabel(spot, seg.color, seg.modifiers || '')
                : '';

            return (
              <div
                key={`b2-${seg.cueId}`}
                onClick={
                  idx > 0
                    ? (e) => {
                        e.stopPropagation();
                        onSelectCue(seg.cueId, e);
                      }
                    : undefined
                }
                onDoubleClick={
                  idx > 0
                    ? (e) => {
                        e.stopPropagation();
                        onOpenCueInspector?.(seg.cueId, e);
                      }
                    : undefined
                }
                style={{ left: leftPx, width: widthPx }}
                className={`absolute inset-y-0 px-1.5 flex items-center justify-start gap-1 overflow-hidden ${
                  idx > 0
                    ? 'border-l border-zinc-700/80 bg-zinc-900/95 cursor-pointer hover:bg-zinc-800/90'
                    : ''
                }`}
              >
                {(idx === 0 || posChanged) && seg.pos && (
                  <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 font-mono text-[9px] font-semibold text-zinc-200 shrink-0">
                    {seg.pos}
                  </span>
                )}
                {(idx === 0 || sizeChanged) && beamShort && (
                  <span
                    title={beamRes?.label || beamShort}
                    className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 font-mono text-[9px] font-semibold text-zinc-200 shrink-0"
                  >
                    {beamShort}
                  </span>
                )}
                {(idx === 0 || colorChanged) && frameLbl && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 font-mono text-[9px] font-semibold text-zinc-200 shrink-0">
                    {seg.hex && (
                      <FrameSwatch
                        hex={seg.hex}
                        diffused={hasActiveFrost(spot, seg.color, seg.modifiers || '')}
                        sizeClass="w-2.5 h-2.5"
                      />
                    )}
                    <span>{frameLbl}</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* BAND 3 (42px): 1:1 Pixel-Accurate SVG Intensity Curve — ZERO text */}
        <div className="h-[42px] shrink-0 relative bg-zinc-950/85">
          <svg
            viewBox={`0 0 ${boxWidth} ${SVG_H}`}
            className="w-full h-full block"
          >
            <defs>
              <marker
                id={inArrowId}
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path d="M0,0.8 L5.5,3 L0,5.2 Z" fill="#34D399" />
              </marker>
            </defs>

            {/* 100% ceiling reference guide */}
            <line
              x1="0"
              y1={yFromInt(100)}
              x2={boxWidth}
              y2={yFromInt(100)}
              stroke="#27272A"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            {/* 50% dashed reference guide */}
            <line
              x1="0"
              y1={yFromInt(50)}
              x2={boxWidth}
              y2={yFromInt(50)}
              stroke="#3F3F46"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            {/* Area under envelope */}
            <polygon
              points={areaPolygon}
              fill={accentHex || spot?.accent || '#10B981'}
              fillOpacity="0.16"
            />
            {/* Slide blue vertical dividers */}
            {slideLines.map((sx, idx) => (
              <line
                key={`slide-${idx}`}
                x1={sx}
                y1="0"
                x2={sx}
                y2={SVG_H}
                stroke="#38BDF8"
                strokeWidth="1.5"
              />
            ))}

            {/* Entry ramp (emerald diagonal with arrowhead; Snap In handled by full-height overlay) */}
            {!isSnapStart && (
              <line
                x1="0"
                y1={bottomY}
                x2={rampInPx}
                y2={startY}
                stroke="#34D399"
                strokeWidth="2.3"
                markerEnd={`url(#${inArrowId})`}
              />
            )}

            {/* Sustained hold & mid-clip curve */}
            <polyline
              points={holdPts.join(' ')}
              fill="none"
              stroke={accentHex || spot?.accent || '#34D399'}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>

          {/* Circular HTML keyframe nodes (internal nodes) */}
          {nodeCircles.map((pt, idx) => (
            <span
              key={`pt-${idx}`}
              style={{
                left: `${pt.x}px`,
                top: `${(pt.y / SVG_H) * 100}%`,
                borderColor: accentHex || spot?.accent || '#09090B'
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-zinc-100 border-[1.5px]"
            />
          ))}
        </div>

        {/* BAND 4 (6px): Real LEE/Rosco Filter Hex Strip */}
        <div className="h-[6px] shrink-0 relative w-full bg-zinc-800">
          {segmentSlices.map((sl) => (
            <div
              key={`b4-${sl.seg.cueId}`}
              style={{
                left: `${sl.leftPx}px`,
                width: `${sl.widthPx}px`,
                backgroundColor: sl.seg.hex || '#E4E4E7'
              }}
              className="absolute inset-y-0"
            />
          ))}
        </div>
      </div>

      {/* External Post-Cue Fade-Out Wake ("Estela") — outside main clip box */}
      {clip.exitCue && outRampPx > 0 && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onSelectCue(clip.exitCue.cueId, e);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onOpenCueInspector?.(clip.exitCue.cueId, e);
          }}
          style={{ left: boxWidth, width: outRampPx }}
          title={`${t(`commands.${clip.exitCue.cmd}`)} ${clip.exitCue.time || ''}`}
          className={`absolute top-0 h-[92px] rounded-r-md border-y border-r border-dashed exit-wake-stripes cursor-pointer z-10 transition-colors ${
            isExitCueSelected
              ? 'border-[#0A84FF] ring-2 ring-[#0A84FF]/45'
              : 'border-rose-500/50 hover:border-rose-400/80'
          }`}
        >
          <div className="absolute inset-x-0 top-[42px] h-[42px]">
            <svg
              viewBox={`0 0 ${outRampPx} ${SVG_H}`}
              className="w-full h-full block overflow-visible"
            >
              <defs>
                <pattern
                  id={wakeHatchId}
                  width="6"
                  height="6"
                  patternTransform="rotate(45)"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke="#FB7185"
                    strokeWidth="1.5"
                    strokeOpacity="0.45"
                  />
                </pattern>
                <marker
                  id={outArrowId}
                  markerWidth="6"
                  markerHeight="6"
                  refX="5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0.8 L5.5,3 L0,5.2 Z" fill="#FB7185" />
                </marker>
              </defs>
              <polygon
                points={`0,${SVG_H} 0,${endY} ${outRampPx},${bottomY} ${outRampPx},${SVG_H}`}
                fill="rgba(244, 63, 94, 0.24)"
              />
              <polygon
                points={`0,${SVG_H} 0,${endY} ${outRampPx},${bottomY} ${outRampPx},${SVG_H}`}
                fill={`url(#${wakeHatchId})`}
              />
              <line
                x1="0"
                y1={endY}
                x2={outRampPx}
                y2={bottomY}
                stroke="#FB7185"
                strokeWidth="2.4"
                markerEnd={`url(#${outArrowId})`}
              />
            </svg>
            <span
              style={{ left: '0px', top: `${(endY / SVG_H) * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-zinc-100 border-[1.5px] border-rose-400"
            />
            <span
              style={{ left: `${outRampPx}px`, top: `${(bottomY / SVG_H) * 100}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-zinc-950 border-[1.5px] border-rose-400"
            />
          </div>
        </div>
      )}

      {/* Full-Height Overlaid SNAP IN / SNAP OUT Step Geometry on Cue Vertical Lines */}
      {(isSnapStart || isSnapExit) && (
        <svg
          viewBox={`0 0 ${boxWidth} ${SVG_H}`}
          style={{ width: boxWidth, height: SVG_H }}
          className="pointer-events-none absolute left-0 top-[43px] z-20 overflow-visible"
        >
          {isSnapStart && (
            <>
              <polyline
                points={snapInPts}
                fill="none"
                stroke="#09090B"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={snapInPts}
                fill="none"
                stroke="#34D399"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="-12"
                cy={bottomY}
                r="2.6"
                fill="#09090B"
                stroke="#34D399"
                strokeWidth="1.6"
              />
              <circle
                cx="0"
                cy={startY}
                r="3.5"
                fill="#F4F4F5"
                stroke="#10B981"
                strokeWidth="1.6"
              />
            </>
          )}
          {isSnapExit && (
            <>
              <polyline
                points={snapOutPts}
                fill="none"
                stroke="#09090B"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={snapOutPts}
                fill="none"
                stroke="#FB7185"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={boxWidth}
                cy={endY}
                r="3.5"
                fill="#F4F4F5"
                stroke="#F43F5E"
                strokeWidth="1.6"
              />
              <circle
                cx={boxWidth + 12}
                cy={bottomY}
                r="2.6"
                fill="#09090B"
                stroke="#FB7185"
                strokeWidth="1.6"
              />
            </>
          )}
        </svg>
      )}

      {/* External Exit Pill anchored OUTSIDE the wake / snap step */}
      {clip.exitCue && exitMeta && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectCue(clip.exitCue.cueId, e);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onOpenCueInspector?.(clip.exitCue.cueId, e);
          }}
          style={{ left: isSnapExit ? boxWidth + 18 : boxWidth + outRampPx + 6 }}
          className={`absolute top-1/2 -translate-y-1/2 z-10 px-1.5 py-1 rounded border text-[9.5px] font-bold uppercase tracking-tight whitespace-nowrap shadow-md transition-transform hover:scale-105 ${
            isExitCueSelected
              ? 'ring-2 ring-[#0A84FF] bg-rose-600 text-white border-rose-400'
              : exitMeta.badgeClass
          }`}
          title={`${t(`commands.${clip.exitCue.cmd}`)} ${clip.exitCue.time || ''}`}
        >
          <div className="flex items-center gap-1 leading-none">
            <CommandIcon cmd={clip.exitCue.cmd} className="w-2.5 h-2.5 shrink-0" />
            <span>{t(`commands.${clip.exitCue.cmd}`)}</span>
            {clip.exitCue.time && (
              <span className="font-mono opacity-85 lowercase">{clip.exitCue.time}</span>
            )}
          </div>
        </button>
      )}
    </div>
  );
}
