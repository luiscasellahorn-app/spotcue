import React, { useState, useMemo, useEffect } from 'react';
import { Clock, Hash, Crosshair, Users, ZoomIn, ZoomOut } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { computeTimelineAxis } from '../../utils/timecode.js';
import { COMMANDS_META, findFrameForCode, formatTargetDisplay } from '../../utils/tracking.js';
import SectionBands, { SectionHeaderRuler, buildSectionSpans } from './SectionBands.jsx';
import TimelineClip4Bands from './TimelineClip4Bands.jsx';

export default function CueTimelineView({
  project,
  orderedCues,
  trackingByCue,
  visibleSpotIds,
  selectedCueId,
  onSelectCue
}) {
  const { t } = useLang();
  const axisSummary = useMemo(() => computeTimelineAxis(orderedCues), [orderedCues]);

  const [axisMode, setAxisMode] = useState(() =>
    axisSummary.hasAnyTimecode ? 'time' : 'sequence'
  );
  const [tracksMode, setTracksMode] = useState('spots'); // 'spots' | 'characters'
  const [zoom, setZoom] = useState(100); // 60..240 step 20

  // Auto-detect axis fallback when no timecode exists
  useEffect(() => {
    if (!axisSummary.hasAnyTimecode && axisMode === 'time') {
      setAxisMode('sequence');
    }
  }, [axisSummary.hasAnyTimecode, axisMode]);

  const scale = zoom / 100;
  const LEFT_PAD = 72;
  const RIGHT_PAD = 140;

  const { cueXById, trackWidth } = useMemo(() => {
    const map = {};
    if (!orderedCues.length) {
      return { cueXById: map, trackWidth: 820 };
    }

    if (axisMode === 'sequence' || !axisSummary.hasAnyTimecode) {
      const stepPx = 220 * scale;
      orderedCues.forEach((c, idx) => {
        map[c.id] = Math.round(LEFT_PAD + idx * stepPx);
      });
      return {
        cueXById: map,
        trackWidth: Math.max(760, Math.round(LEFT_PAD + (orderedCues.length - 1) * stepPx + 260))
      };
    }

    const pxPerSec = 5.2 * scale;
    const minSec = axisSummary.minSec || 0;
    let maxRight = 760;

    orderedCues.forEach((c, idx) => {
      const pt = axisSummary.pointsByCueId[c.id];
      const rawX = LEFT_PAD + ((pt?.seconds ?? idx * 30) - minSec) * pxPerSec;
      const prevX = idx > 0 ? map[orderedCues[idx - 1].id] + 115 * scale : LEFT_PAD;
      const finalX = Math.round(Math.max(rawX, prevX));
      map[c.id] = finalX;
      maxRight = Math.max(maxRight, finalX + RIGHT_PAD + 110);
    });

    return { cueXById: map, trackWidth: Math.round(maxRight) };
  }, [orderedCues, axisMode, axisSummary, scale]);

  const sectionSpans = useMemo(
    () => buildSectionSpans(project.sections || [], orderedCues, cueXById, trackWidth),
    [project.sections, orderedCues, cueXById, trackWidth]
  );

  // Extract continuous clips + standby blocks per Followspot
  const spotTracksData = useMemo(() => {
    const spots = Array.isArray(visibleSpotIds)
      ? (project.spots || []).filter((s) => visibleSpotIds.includes(s.id))
      : project.spots || [];

    return spots.map((spot) => {
      const clips = [];
      const standbys = [];
      let currentClip = null;

      orderedCues.forEach((cue, cueIdx) => {
        const cell = trackingByCue[cue.id]?.[spot.id];
        if (!cell) return;
        const cmd = cell.cmd;
        const eff = cell.effective || {};
        const frame = findFrameForCode(spot, eff.color);
        const hex = frame?.hex || '#E4E4E7';

        if (cmd === 'standby') {
          const nextCue = orderedCues[cueIdx + 1];
          const x = cueXById[cue.id] ?? 0;
          const nextX = nextCue ? cueXById[nextCue.id] ?? x + 150 : x + 150;
          standbys.push({
            cueId: cue.id,
            target: cell.action.target || eff.target || '',
            pos: cell.action.pos || eff.pos || '',
            x,
            width: Math.max(76, Math.min(130 * scale, nextX - x - 6))
          });
          return;
        }

        const meta = cmd ? COMMANDS_META[cmd] : null;
        if (meta?.turnsOn) {
          if (!currentClip) {
            currentClip = {
              id: `${spot.id}_${cue.id}`,
              spotId: spot.id,
              startCueId: cue.id,
              endX: trackWidth - 20,
              exitCue: null,
              segments: [
                {
                  cueId: cue.id,
                  cmd,
                  target: eff.target,
                  pos: eff.pos,
                  intensity: eff.intensity,
                  intensityNum: eff.intensityNum,
                  size: eff.size,
                  color: eff.color,
                  hex,
                  time: cell.action.time
                }
              ]
            };
          } else {
            // If slide/adjust or re-trigger while already active
            currentClip.segments.push({
              cueId: cue.id,
              cmd,
              target: eff.target,
              pos: eff.pos,
              intensity: eff.intensity,
              intensityNum: eff.intensityNum,
              size: eff.size,
              color: eff.color,
              hex,
              time: cell.action.time
            });
          }
        } else if (meta?.turnsOff) {
          if (currentClip) {
            currentClip.endX = cueXById[cue.id] ?? currentClip.endX;
            currentClip.exitCue = {
              cueId: cue.id,
              cmd,
              time: cell.action.time
            };
            clips.push(currentClip);
            currentClip = null;
          }
        }
      });

      if (currentClip) {
        clips.push(currentClip);
      }

      return { spot, clips, standbys };
    });
  }, [project.spots, visibleSpotIds, orderedCues, trackingByCue, cueXById, trackWidth, scale]);

  // Inverse Tracks: Characters (1 track per character/target, sub-lanes if simultaneous spots)
  const characterTracksData = useMemo(() => {
    if (tracksMode !== 'characters') return [];
    const targetNamesMap = new Map();

    (project.characters || []).forEach((ch) => {
      targetNamesMap.set(ch.name.trim().toLowerCase(), ch.name);
    });
    orderedCues.forEach((cue) => {
      Object.values(cue.spots || {}).forEach((act) => {
        const clean = String(act?.target || '').trim();
        if (clean && !targetNamesMap.has(clean.toLowerCase())) {
          targetNamesMap.set(clean.toLowerCase(), clean);
        }
      });
    });

    const spotById = new Map((project.spots || []).map((s) => [s.id, s]));

    return Array.from(targetNamesMap.entries()).map(([normKey, label]) => {
      // Collect clips split whenever target changes inside a spot clip!
      const charClips = [];
      spotTracksData.forEach(({ spot, clips }) => {
        clips.forEach((clip) => {
          // Group contiguous segments matching this character
          let segRun = [];
          clip.segments.forEach((seg, idx) => {
            const matches = String(seg.target || '').trim().toLowerCase() === normKey;
            if (matches) {
              segRun.push({ seg, isLastInClip: idx === clip.segments.length - 1 });
            } else if (segRun.length > 0) {
              const endCueId = seg.cueId;
              charClips.push({
                id: `${normKey}_${spot.id}_${segRun[0].seg.cueId}`,
                spot,
                startCueId: segRun[0].seg.cueId,
                endX: cueXById[endCueId] ?? trackWidth - 20,
                exitCue: null,
                segments: segRun.map((x) => x.seg)
              });
              segRun = [];
            }
          });
          if (segRun.length > 0) {
            charClips.push({
              id: `${normKey}_${spot.id}_${segRun[0].seg.cueId}`,
              spot,
              startCueId: segRun[0].seg.cueId,
              endX: clip.endX,
              exitCue: clip.exitCue,
              segments: segRun.map((x) => x.seg)
            });
          }
        });
      });

      // Assign non-overlapping vertical sub-lanes
      const laneEndXs = [];
      const placed = charClips
        .sort((a, b) => (cueXById[a.startCueId] ?? 0) - (cueXById[b.startCueId] ?? 0))
        .map((c) => {
          const sx = cueXById[c.startCueId] ?? 0;
          let lane = laneEndXs.findIndex((ex) => ex <= sx - 6);
          if (lane === -1) {
            lane = laneEndXs.length;
            laneEndXs.push(c.endX + 46);
          } else {
            laneEndXs[lane] = c.endX + 46;
          }
          return { ...c, lane };
        });

      const formatted = formatTargetDisplay(
        label,
        project.characters || [],
        project.activeCast,
        project.targetDisplayMode || 'character',
        t('cast.unassignedActor')
      );

      return {
        key: normKey,
        label: formatted.display || label,
        laneCount: Math.max(1, laneEndXs.length),
        clips: placed,
        spotById
      };
    });
  }, [tracksMode, project.characters, project.spots, project.activeCast, project.targetDisplayMode, orderedCues, spotTracksData, cueXById, trackWidth, t]);

  const anyClips = spotTracksData.some((st) => st.clips.length > 0 || st.standbys.length > 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-zinc-950">
      {/* Timeline Controls Bar */}
      <div className="no-print h-10 shrink-0 bg-zinc-900/70 border-b border-zinc-800 px-3 flex items-center justify-between gap-3 overflow-x-auto select-none text-xs">
        <div className="flex items-center gap-3 shrink-0">
          {/* Axis Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-400 font-medium">{t('timeline.axis')}:</span>
            <div className="inline-flex rounded bg-zinc-950 border border-zinc-800 p-0.5">
              <button
                type="button"
                disabled={!axisSummary.hasAnyTimecode}
                onClick={() => setAxisMode('time')}
                title={!axisSummary.hasAnyTimecode ? t('timeline.axisTimeDisabledHint') : undefined}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                  axisMode === 'time' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{t('timeline.axisTime')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAxisMode('sequence')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  axisMode === 'sequence'
                    ? 'bg-[#0A84FF] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Hash className="w-3 h-3" />
                <span>{t('timeline.axisSequence')}</span>
              </button>
            </div>
          </div>

          {/* Tracks Mode */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-400 font-medium">{t('timeline.tracks')}:</span>
            <div className="inline-flex rounded bg-zinc-950 border border-zinc-800 p-0.5">
              <button
                type="button"
                onClick={() => setTracksMode('spots')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  tracksMode === 'spots' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Crosshair className="w-3 h-3" />
                <span>{t('timeline.tracksSpots')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTracksMode('characters')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  tracksMode === 'characters'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>{t('timeline.tracksCharacters')}</span>
              </button>
            </div>
          </div>

          {/* Zoom 60% - 240% step 20% */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-zinc-400 font-medium">{t('timeline.zoom')}:</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 20))}
              className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <input
              type="range"
              min={60}
              max={240}
              step={20}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-24 accent-[#0A84FF]"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(240, z + 20))}
              className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            <span className="font-mono text-[11px] tabular-nums text-zinc-300 w-10">
              {zoom}%
            </span>
          </div>
        </div>

        <span className="text-[11px] text-zinc-500 hidden lg:inline truncate">
          {t('timeline.hint')}
        </span>
      </div>

      {/* Scrollable Synchronized Timeline Canvas */}
      {!anyClips && orderedCues.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-8 text-xs text-zinc-500">
          {t('timeline.noClips')}
        </div>
      ) : (
        <div className="flex-1 overflow-auto min-h-0">
          <div style={{ width: 176 + trackWidth }} className="min-w-full relative flex flex-col">
            {/* Top Sticky Header: Left Corner + Section/Cue Ruler */}
            <div className="sticky top-0 z-30 flex items-stretch">
              <div className="sticky left-0 z-40 w-44 shrink-0 h-14 bg-zinc-900 border-r border-b border-zinc-700 px-3 flex flex-col justify-center">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-zinc-400">
                  {t('timeline.sectionsHeader')}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {tracksMode === 'spots'
                    ? `${spotTracksData.length} ${t('timeline.tracksSpots')}`
                    : `${characterTracksData.length} ${t('timeline.tracksCharacters')}`}
                </span>
              </div>
              <div style={{ width: trackWidth }} className="shrink-0">
                <SectionHeaderRuler
                  spans={sectionSpans}
                  orderedCues={orderedCues}
                  cueXById={cueXById}
                  selectedCueId={selectedCueId}
                  onSelectCue={onSelectCue}
                />
              </div>
            </div>

            {/* Track Rows with Full-Height Section Backdrop Bands */}
            <div className="relative flex-1">
              {/* Full-height section backdrop aligned to track area */}
              <div
                style={{ left: 176, width: trackWidth }}
                className="absolute inset-y-0 pointer-events-none"
              >
                <SectionBands spans={sectionSpans} />
              </div>

              {tracksMode === 'spots'
                ? spotTracksData.map(({ spot, clips, standbys }) => (
                    <div
                      key={spot.id}
                      className="relative flex items-stretch border-b border-zinc-800/90 min-h-[112px]"
                    >
                      {/* Sticky Left Track Header */}
                      <div className="sticky left-0 z-20 w-44 shrink-0 bg-zinc-900/95 border-r border-zinc-800 px-3 py-3 flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: spot.accent }}
                          />
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {spot.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-400 truncate mt-0.5 pl-4">
                          {spot.location || '—'}
                        </span>
                      </div>

                      {/* Track Lane */}
                      <div style={{ width: trackWidth }} className="relative shrink-0 h-[112px]">
                        {/* Standby blocks */}
                        {standbys.map((sb) => (
                          <button
                            key={`sb-${spot.id}-${sb.cueId}`}
                            type="button"
                            onClick={() => onSelectCue(sb.cueId)}
                            style={{ left: sb.x, width: sb.width }}
                            className={`absolute top-2 h-[92px] rounded-md border px-2 py-1.5 text-left flex flex-col justify-between standby-stripes z-10 transition-all ${
                              selectedCueId === sb.cueId
                                ? 'border-amber-300 ring-2 ring-amber-400/50'
                                : 'border-amber-500/50 hover:border-amber-400'
                            }`}
                          >
                            <span className="text-[9px] font-mono font-bold text-amber-300 uppercase">
                              {t('timeline.standbyPrefix')}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-amber-100 truncate">
                                {sb.target || '—'}
                              </div>
                              {sb.pos && (
                                <div className="text-[10px] font-mono text-amber-300/90 truncate">
                                  {sb.pos}
                                </div>
                              )}
                            </div>
                          </button>
                        ))}

                        {/* 4-Band Clips */}
                        {clips.map((clip) => (
                          <TimelineClip4Bands
                            key={clip.id}
                            clip={clip}
                            spot={spot}
                            project={project}
                            cueXById={cueXById}
                            selectedCueId={selectedCueId}
                            accentHex={spot.accent}
                            onSelectCue={onSelectCue}
                          />
                        ))}
                      </div>
                    </div>
                  ))
                : characterTracksData.map((charTrack) => {
                    const rowHeight = Math.max(112, charTrack.laneCount * 102 + 12);
                    return (
                      <div
                        key={charTrack.key}
                        style={{ minHeight: rowHeight }}
                        className="relative flex items-stretch border-b border-zinc-800/90"
                      >
                        <div className="sticky left-0 z-20 w-44 shrink-0 bg-zinc-900/95 border-r border-zinc-800 px-3 py-3 flex flex-col justify-center">
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {charTrack.label}
                          </span>
                          <span className="text-[10px] text-zinc-500 font-mono mt-0.5">
                            {charTrack.clips.length} clips
                          </span>
                        </div>
                        <div
                          style={{ width: trackWidth, height: rowHeight }}
                          className="relative shrink-0"
                        >
                          {charTrack.clips.map((clip) => (
                            <div
                              key={clip.id}
                              style={{ top: clip.lane * 100 }}
                              className="absolute inset-x-0"
                            >
                              <TimelineClip4Bands
                                clip={clip}
                                spot={clip.spot}
                                project={project}
                                cueXById={cueXById}
                                selectedCueId={selectedCueId}
                                accentHex={clip.spot.accent}
                                showSpotBadge
                                onSelectCue={onSelectCue}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
