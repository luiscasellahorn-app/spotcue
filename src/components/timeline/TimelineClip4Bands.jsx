import React from 'react';
import { COMMANDS_META, formatFrameLabel, formatTargetDisplay } from '../../utils/tracking.js';
import { getIntensityPillClasses } from '../../utils/intensity.js';
import { useLang } from '../../i18n/LangContext.jsx';
import { CommandIcon } from '../inputs/CommandIcons.jsx';

/**
 * 4-Band Timeline Clip (92px height, strict zero-overlap horizontal bands + external exit pill)
 * Band 1 (22px): Command badge + formatted target + thermal INT pill
 * Band 2 (20px): POS, SIZE, F# ■ Code chips
 * Band 3 (42px): Pure SVG 0-100% intensity envelope with 50% dashed guide & blue Slide dividers (ZERO text)
 * Band 4 (6px): Solid hex strip from active LEE/Rosco gel(s)
 */
export default function TimelineClip4Bands({
  clip,
  spot,
  project,
  cueXById,
  selectedCueId,
  accentHex,
  showSpotBadge = false,
  onSelectCue
}) {
  const { t, translateBeamSize } = useLang();

  const startX = cueXById[clip.startCueId] ?? 0;
  const width = Math.max(96, clip.endX - startX);
  const firstSeg = clip.segments[0];
  const lastSeg = clip.segments[clip.segments.length - 1];
  const startMeta = COMMANDS_META[firstSeg.cmd] || COMMANDS_META.fade_in;

  const targetObj = formatTargetDisplay(
    firstSeg.target,
    project.characters || [],
    project.activeCast,
    project.targetDisplayMode || 'character',
    t('cast.unassignedActor')
  );

  const isSelected = clip.segments.some((s) => s.cueId === selectedCueId) ||
    clip.exitCue?.cueId === selectedCueId;

  const beamLabel = firstSeg.size ? translateBeamSize(firstSeg.size) : '';
  const frameLabel = firstSeg.color ? formatFrameLabel(spot, firstSeg.color) : '';

  // Build pure SVG points (0..1000 x, 0..42 y)
  const SVG_W = 1000;
  const SVG_H = 42;
  const yFromInt = (num) => {
    const pct = Math.max(0, Math.min(100, Number(num) || 0));
    return SVG_H - 4 - (pct / 100) * (SVG_H - 8);
  };

  const points = [];
  const nodeCircles = [];
  const slideLines = [];

  const isSnapStart = firstSeg.cmd === 'snap_in';
  const startY = yFromInt(firstSeg.intensityNum);
  const rampOffset = isSnapStart ? 8 : Math.min(110, Math.max(45, (SVG_W * 0.14)));

  if (isSnapStart) {
    points.push(`0,${SVG_H - 3}`, `4,${startY}`);
    nodeCircles.push({ x: 8, y: startY });
  } else {
    points.push(`0,${SVG_H - 3}`, `${rampOffset},${startY}`);
    nodeCircles.push({ x: rampOffset, y: startY });
  }

  for (let i = 1; i < clip.segments.length; i += 1) {
    const seg = clip.segments[i];
    const segX = cueXById[seg.cueId] ?? startX;
    const relRatio = Math.max(0.08, Math.min(0.95, (segX - startX) / width));
    const svgX = Math.round(relRatio * SVG_W);
    const prevY = yFromInt(clip.segments[i - 1].intensityNum);
    const nextY = yFromInt(seg.intensityNum);

    if (seg.cmd === 'slide') {
      slideLines.push(svgX);
    }

    if (seg.cmd === 'adjust' || seg.cmd === 'slide') {
      points.push(`${Math.max(0, svgX - 18)},${prevY}`, `${svgX},${nextY}`);
      nodeCircles.push({ x: svgX, y: nextY });
    }
  }

  const endY = yFromInt(lastSeg.intensityNum);
  points.push(`${SVG_W},${endY}`);
  if (clip.exitCue) {
    nodeCircles.push({ x: SVG_W - 8, y: endY });
  }

  const areaPoints = `0,${SVG_H} ${points.join(' ')} ${SVG_W},${SVG_H}`;

  // Band 4 color slices across segments
  const colorSlices = clip.segments.map((seg, i) => {
    const sx = cueXById[seg.cueId] ?? startX;
    const leftPct = i === 0 ? 0 : Math.max(0, Math.min(98, ((sx - startX) / width) * 100));
    const nextSx =
      i < clip.segments.length - 1
        ? cueXById[clip.segments[i + 1].cueId] ?? clip.endX
        : clip.endX;
    const rightPct =
      i === clip.segments.length - 1
        ? 100
        : Math.max(leftPct + 2, Math.min(100, ((nextSx - startX) / width) * 100));
    return {
      id: seg.cueId,
      leftPct,
      widthPct: Math.max(2, rightPct - leftPct),
      hex: seg.hex || '#E4E4E7'
    };
  });

  const exitMeta = clip.exitCue ? COMMANDS_META[clip.exitCue.cmd] : null;
  const shortExitLabel =
    clip.exitCue?.cmd === 'snap_out'
      ? 'S.Out'
      : clip.exitCue?.cmd === 'iris_out'
        ? 'I.Out'
        : 'F.Out';

  return (
    <div
      style={{ left: startX, width }}
      className="absolute top-2 h-[92px] select-none group/clip"
    >
      {/* Main 4-Band Container */}
      <div
        onClick={() => onSelectCue(firstSeg.cueId)}
        style={{
          borderColor: isSelected ? '#0A84FF' : accentHex || spot?.accent || '#3F3F46'
        }}
        className={`w-full h-[92px] rounded-md border bg-zinc-900/95 overflow-hidden flex flex-col cursor-pointer transition-shadow ${
          isSelected ? 'ring-2 ring-[#0A84FF]/50 shadow-lg' : 'hover:brightness-110'
        } ${!clip.exitCue ? 'rounded-r-none border-r-dashed' : ''}`}
      >
        {/* BAND 1 (22px): Command badge + Target + Thermal Intensity */}
        <div className="h-[22px] shrink-0 px-1.5 flex items-center justify-between gap-1.5 border-b border-zinc-800/90 bg-zinc-950/60">
          <div className="flex items-center gap-1 min-w-0">
            {showSpotBadge && (
              <span
                className="px-1 py-0.2 rounded text-[9px] font-black text-white shrink-0"
                style={{ backgroundColor: accentHex || spot?.accent }}
              >
                {spot?.name}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-0.5 px-1 py-0.2 rounded border text-[9px] font-bold shrink-0 ${startMeta.badgeClass}`}
            >
              <CommandIcon cmd={firstSeg.cmd} className="w-2.5 h-2.5" />
              <span>{t(`commands.${firstSeg.cmd}`)}</span>
              {firstSeg.time && <span className="font-mono opacity-85">{firstSeg.time}</span>}
            </span>
            <span className="text-[11px] font-semibold text-zinc-100 truncate">
              {targetObj.display || '—'}
            </span>
          </div>

          {lastSeg.intensity && (
            <span
              className={`px-1 py-0.2 rounded border font-mono text-[9px] font-bold tabular-nums shrink-0 ${getIntensityPillClasses(
                lastSeg.intensity
              )}`}
            >
              {lastSeg.intensity}
            </span>
          )}
        </div>

        {/* BAND 2 (20px): POS, SIZE, F# ■ Code chips */}
        <div className="h-[20px] shrink-0 px-1.5 flex items-center gap-1 border-b border-zinc-800/80 overflow-hidden bg-zinc-900/80">
          {firstSeg.pos && (
            <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 font-mono text-[9px] font-semibold text-zinc-200 shrink-0">
              {firstSeg.pos}
            </span>
          )}
          {beamLabel && (
            <span className="px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 text-[9px] font-semibold text-zinc-200 truncate max-w-[92px]">
              {beamLabel}
            </span>
          )}
          {frameLabel && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-zinc-900 border border-zinc-700 font-mono text-[9px] font-semibold text-zinc-200 shrink-0">
              {firstSeg.hex && (
                <span
                  className="w-2 h-2 rounded-[2px] border border-white/25"
                  style={{ backgroundColor: firstSeg.hex }}
                />
              )}
              <span>{frameLabel}</span>
            </span>
          )}
        </div>

        {/* BAND 3 (42px): Pure SVG Intensity Curve — ZERO text */}
        <div className="h-[42px] shrink-0 relative bg-zinc-950/85">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
            {/* 50% dashed reference guide */}
            <line
              x1="0"
              y1={SVG_H / 2}
              x2={SVG_W}
              y2={SVG_H / 2}
              stroke="#3F3F46"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            {/* Area under envelope */}
            <polygon
              points={areaPoints}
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
                strokeWidth="3"
              />
            ))}
            {/* Intensity curve */}
            <polyline
              points={points.join(' ')}
              fill="none"
              stroke={accentHex || spot?.accent || '#34D399'}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Keyframe nodes */}
            {nodeCircles.map((pt, idx) => (
              <circle
                key={`pt-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r="4.2"
                fill="#F4F4F5"
                stroke={accentHex || spot?.accent || '#09090B'}
                strokeWidth="1.8"
              />
            ))}
          </svg>

          {/* Clickable internal milestone dots along top of Band 3 to inspect Slide/Adjust cues */}
          {clip.segments.slice(1).map((seg) => {
            const segX = cueXById[seg.cueId] ?? startX;
            const leftPct = Math.max(4, Math.min(94, ((segX - startX) / width) * 100));
            return (
              <button
                key={seg.cueId}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCue(seg.cueId);
                }}
                title={`${t(`commands.${seg.cmd}`)} (${seg.intensity || ''})`}
                style={{ left: `${leftPct}%` }}
                className="absolute top-0.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-sky-400/80 hover:bg-white border border-zinc-950"
              />
            );
          })}
        </div>

        {/* BAND 4 (6px): Real LEE/Rosco Filter Hex Strip */}
        <div className="h-[6px] shrink-0 relative w-full bg-zinc-800">
          {colorSlices.map((sl) => (
            <div
              key={sl.id}
              style={{
                left: `${sl.leftPct}%`,
                width: `${sl.widthPct}%`,
                backgroundColor: sl.hex
              }}
              className="absolute inset-y-0"
            />
          ))}
        </div>
      </div>

      {/* External Exit Pill anchored OUTSIDE the right edge of the clip */}
      {clip.exitCue && exitMeta && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectCue(clip.exitCue.cueId);
          }}
          style={{ left: 'calc(100% + 4px)' }}
          className={`absolute top-1/2 -translate-y-1/2 z-10 px-1.5 py-1 rounded border font-mono text-[10px] font-bold whitespace-nowrap shadow-md transition-transform hover:scale-105 ${
            selectedCueId === clip.exitCue.cueId
              ? 'ring-2 ring-[#0A84FF] bg-rose-600 text-white border-rose-400'
              : exitMeta.badgeClass
          }`}
          title={`${t(`commands.${clip.exitCue.cmd}`)} ${clip.exitCue.time || ''}`}
        >
          <div className="flex items-center gap-0.5 leading-none">
            <CommandIcon cmd={clip.exitCue.cmd} className="w-2.5 h-2.5" />
            <span>{shortExitLabel}</span>
          </div>
          {clip.exitCue.time && (
            <div className="text-[9px] opacity-85 leading-none mt-0.5 text-center">
              {clip.exitCue.time}
            </div>
          )}
        </button>
      )}
    </div>
  );
}
