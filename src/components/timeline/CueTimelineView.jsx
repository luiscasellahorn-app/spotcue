import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { Clock, Hash, Crosshair, Users, ZoomIn, ZoomOut, Maximize2, Search, X } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  computeTimelineAxis,
  parseTimecodeToSeconds,
  formatSecondsToTimecode
} from '../../utils/timecode.js';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { hexToRgba } from '../cuesheet/CueRow.jsx';
import { COMMANDS_META, findFrameForCode, formatTargetDisplay } from '../../utils/tracking.js';
import { CommandIcon } from '../inputs/CommandIcons.jsx';
import SectionBands, { SectionHeaderRuler, buildSectionSpans } from './SectionBands.jsx';
import TimelineClip4Bands, { computeRampPx } from './TimelineClip4Bands.jsx';

const LEFT_HEADER_W = 114;

export default function CueTimelineView({
  project,
  operators = [],
  orderedCues,
  trackingByCue,
  visibleSpotIds,
  selectedCueId,
  selectedCueIds = [],
  onSelectCue,
  onOpenCueInspector
}) {
  const { t } = useLang();
  const scrollRef = useRef(null);
  const zoomAnchorRef = useRef(null);
  const axisSummary = useMemo(() => computeTimelineAxis(orderedCues), [orderedCues]);

  const [axisMode, setAxisMode] = useState(() =>
    axisSummary.hasAnyTimecode ? 'time' : 'sequence'
  );
  const [tracksMode, setTracksMode] = useState('spots'); // 'spots' | 'characters'
  const [zoom, setZoom] = useState(100); // 15..240
  const [tcQuery, setTcQuery] = useState('');
  const [playheadSec, setPlayheadSec] = useState(null);

  const opById = useMemo(
    () => new Map((operators || []).map((op) => [op.id, op])),
    [operators]
  );

  // Auto-detect axis fallback when no timecode exists
  useEffect(() => {
    if (!axisSummary.hasAnyTimecode && axisMode === 'time') {
      setAxisMode('sequence');
    }
  }, [axisSummary.hasAnyTimecode, axisMode]);

  const scale = zoom / 100;
  const pxPerSec = 5.2 * scale;
  const LEFT_PAD = Math.round(Math.max(36, 72 * Math.min(1, scale)));
  const RIGHT_PAD = Math.round(Math.max(130, 190 * Math.min(1, scale)));

  const { cueXById, trackWidth } = useMemo(() => {
    const map = {};
    if (!orderedCues.length) {
      return { cueXById: map, trackWidth: 820 };
    }

    if (axisMode === 'sequence' || !axisSummary.hasAnyTimecode) {
      const stepPx = Math.max(48, 220 * scale);
      orderedCues.forEach((c, idx) => {
        map[c.id] = Math.round(LEFT_PAD + idx * stepPx);
      });
      return {
        cueXById: map,
        trackWidth: Math.max(520, Math.round(LEFT_PAD + (orderedCues.length - 1) * stepPx + 240))
      };
    }

    const minSec = axisSummary.minSec || 0;
    let maxRight = 520;

    orderedCues.forEach((c, idx) => {
      const pt = axisSummary.pointsByCueId[c.id];
      const rawX = LEFT_PAD + ((pt?.seconds ?? idx * 30) - minSec) * pxPerSec;
      const prevX = idx > 0 ? map[orderedCues[idx - 1].id] + Math.max(28, 115 * scale) : LEFT_PAD;
      const finalX = Math.round(Math.max(rawX, prevX));
      map[c.id] = finalX;
      maxRight = Math.max(maxRight, finalX + RIGHT_PAD + 90);
    });

    return { cueXById: map, trackWidth: Math.round(maxRight) };
  }, [orderedCues, axisMode, axisSummary, scale, pxPerSec, LEFT_PAD, RIGHT_PAD]);

  const zoomStateRef = useRef({ zoom, selectedCueId, cueXById, trackWidth });
  zoomStateRef.current = { zoom, selectedCueId, cueXById, trackWidth };

  const applyAnchoredZoom = (nextZoomRaw, clientX = null) => {
    const clamped = Math.max(15, Math.min(240, Math.round(nextZoomRaw)));
    const { zoom: curZoom, selectedCueId: selId, cueXById: xMap, trackWidth: curTrackW } =
      zoomStateRef.current;
    if (clamped === curZoom) return;

    const el = scrollRef.current;
    const curScroll = el?.scrollLeft || 0;
    const viewTrackW = Math.max(200, (el?.clientWidth || 1000) - LEFT_HEADER_W);

    if (selId && xMap[selId] !== undefined) {
      const prevX = xMap[selId];
      const isVisible = prevX >= curScroll - 24 && prevX <= curScroll + viewTrackW + 24;
      const screenOffset = isVisible ? prevX - curScroll : Math.round(viewTrackW * 0.4);
      zoomAnchorRef.current = { type: 'cue', cueId: selId, screenOffset };
    } else if (clientX !== null && el) {
      const rect = el.getBoundingClientRect();
      const pointerOffset = Math.max(
        20,
        Math.min(viewTrackW - 20, clientX - rect.left - LEFT_HEADER_W)
      );
      zoomAnchorRef.current = {
        type: 'ratio',
        ratio: (curScroll + pointerOffset) / Math.max(1, curTrackW),
        screenOffset: pointerOffset
      };
    } else if (curScroll <= 4) {
      zoomAnchorRef.current = { type: 'start' };
    } else {
      const centerOffset = Math.round(viewTrackW / 2);
      zoomAnchorRef.current = {
        type: 'ratio',
        ratio: (curScroll + centerOffset) / Math.max(1, curTrackW),
        screenOffset: centerOffset
      };
    }
    setZoom(clamped);
  };

  useLayoutEffect(() => {
    const anchor = zoomAnchorRef.current;
    if (!anchor || !scrollRef.current) return;
    zoomAnchorRef.current = null;
    if (anchor.type === 'cue') {
      const newX = cueXById[anchor.cueId] ?? 0;
      scrollRef.current.scrollLeft = Math.max(0, Math.round(newX - anchor.screenOffset));
    } else if (anchor.type === 'ratio') {
      const newX = anchor.ratio * trackWidth;
      scrollRef.current.scrollLeft = Math.max(0, Math.round(newX - anchor.screenOffset));
    } else {
      scrollRef.current.scrollLeft = 0;
    }
  }, [zoom, cueXById, trackWidth]);

  // Trackpad pinch (ctrlKey) or Cmd/Shift + Wheel zoom anchored to selection/pointer
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) {
        e.preventDefault();
        const delta = -e.deltaY * (e.ctrlKey ? 0.45 : 0.18);
        applyAnchoredZoom(zoomStateRef.current.zoom + delta, e.clientX);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const computePlayheadXForSec = (targetSec) => {
    if (targetSec === null || !orderedCues.length) return null;
    const pts = orderedCues
      .map((c) => ({
        sec: axisSummary.pointsByCueId[c.id]?.seconds ?? 0,
        x: cueXById[c.id] ?? LEFT_PAD
      }))
      .sort((a, b) => a.sec - b.sec);
    if (!pts.length) return null;
    if (targetSec <= pts[0].sec) {
      return Math.max(12, Math.round(pts[0].x - (pts[0].sec - targetSec) * pxPerSec));
    }
    if (targetSec >= pts[pts.length - 1].sec) {
      return Math.min(
        trackWidth - 12,
        Math.round(pts[pts.length - 1].x + (targetSec - pts[pts.length - 1].sec) * pxPerSec)
      );
    }
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      if (targetSec >= a.sec && targetSec <= b.sec) {
        const span = Math.max(0.001, b.sec - a.sec);
        const ratio = (targetSec - a.sec) / span;
        return Math.round(a.x + ratio * (b.x - a.x));
      }
    }
    return pts[0].x;
  };

  const playheadX = useMemo(
    () => (axisMode === 'time' ? computePlayheadXForSec(playheadSec) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playheadSec, axisMode, orderedCues, axisSummary, cueXById, pxPerSec, trackWidth]
  );

  const handleFitZoom = () => {
    const availW = Math.max(320, (scrollRef.current?.clientWidth || 1200) - LEFT_HEADER_W - 60);
    if (!orderedCues.length) {
      setZoom(100);
      return;
    }
    let nextZoom = 100;
    if (axisMode === 'sequence' || !axisSummary.hasAnyTimecode) {
      const spanSteps = Math.max(1, orderedCues.length - 1);
      const idealStep = Math.max(48, (availW - 220) / spanSteps);
      nextZoom = Math.round((idealStep / 220) * 100);
    } else {
      const totalSec = Math.max(30, axisSummary.totalDurationSec || 60);
      const idealPxPerSec = (availW - 140) / totalSec;
      nextZoom = Math.round((idealPxPerSec / 5.2) * 100);
    }
    setZoom(Math.max(15, Math.min(240, nextZoom)));
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  };

  const handleGoToTc = (e) => {
    e.preventDefault();
    const sec = parseTimecodeToSeconds(tcQuery);
    if (sec === null) return;
    if (axisSummary.hasAnyTimecode && axisMode !== 'time') {
      setAxisMode('time');
    }
    setPlayheadSec(sec);
    setTcQuery(formatSecondsToTimecode(sec));
    const targetX = computePlayheadXForSec(sec);
    if (targetX !== null && scrollRef.current) {
      const viewW = scrollRef.current.clientWidth || 900;
      scrollRef.current.scrollTo({
        left: Math.max(0, LEFT_HEADER_W + targetX - viewW / 2),
        behavior: 'smooth'
      });
    }
  };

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
          if (currentClip) {
            currentClip.endX = cueXById[cue.id] ?? currentClip.endX;
            clips.push(currentClip);
            currentClip = null;
          }
          const nextSpotCue =
            orderedCues
              .slice(cueIdx + 1)
              .find((nc) => trackingByCue[nc.id]?.[spot.id]?.cmd) || orderedCues[cueIdx + 1];
          const x = cueXById[cue.id] ?? 0;
          const nextX = nextSpotCue ? cueXById[nextSpotCue.id] ?? x + 150 : x + 150;
          standbys.push({
            cueId: cue.id,
            target: cell.action.target || eff.target || '',
            pos: cell.action.pos || eff.pos || '',
            x,
            width: Math.max(48, Math.min(Math.max(82, 136 * scale), nextX - x - 14))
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
              exitCueX: null,
              outRampPx: 0,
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
                  modifiers: eff.modifiers || '',
                  hex,
                  time: cell.action.time
                }
              ]
            };
          } else {
            currentClip.segments.push({
              cueId: cue.id,
              cmd,
              target: eff.target,
              pos: eff.pos,
              intensity: eff.intensity,
              intensityNum: eff.intensityNum,
              size: eff.size,
              color: eff.color,
              modifiers: eff.modifiers || '',
              hex,
              time: cell.action.time
            });
          }
        } else if (meta?.turnsOff) {
          if (currentClip) {
            const exitCueX = cueXById[cue.id] ?? currentClip.endX;
            const rawOutRampPx = computeRampPx(cell.action.time, cmd, axisMode, scale);
            const nextActCue = orderedCues
              .slice(cueIdx + 1)
              .find((nc) => trackingByCue[nc.id]?.[spot.id]?.cmd);
            const nextActX = nextActCue ? cueXById[nextActCue.id] : undefined;
            const outRampPx =
              nextActX !== undefined
                ? Math.max(0, Math.min(rawOutRampPx, nextActX - exitCueX - 4))
                : rawOutRampPx;

            currentClip.exitCueX = exitCueX;
            currentClip.outRampPx = outRampPx;
            currentClip.endX = exitCueX + outRampPx;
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
  }, [project.spots, visibleSpotIds, orderedCues, trackingByCue, cueXById, trackWidth, scale, axisMode]);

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
      const charClips = [];
      spotTracksData.forEach(({ spot, clips }) => {
        clips.forEach((clip) => {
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
                exitCueX: null,
                outRampPx: 0,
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
              exitCueX: clip.exitCueX,
              outRampPx: clip.outRampPx,
              exitCue: clip.exitCue,
              segments: segRun.map((x) => x.seg)
            });
          }
        });
      });

      const laneEndXs = [];
      const placed = charClips
        .sort((a, b) => (cueXById[a.startCueId] ?? 0) - (cueXById[b.startCueId] ?? 0))
        .map((c) => {
          const sx = cueXById[c.startCueId] ?? 0;
          let lane = laneEndXs.findIndex((ex) => ex <= sx - 6);
          if (lane === -1) {
            lane = laneEndXs.length;
            laneEndXs.push(c.endX + 96);
          } else {
            laneEndXs[lane] = c.endX + 96;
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
      {/* Slim Label-Free Timeline Controls Bar (32px) */}
      <div className="no-print h-8 shrink-0 bg-zinc-900/80 border-b border-zinc-800 px-3 flex items-center justify-between gap-2 overflow-x-auto select-none text-xs">
        <div className="flex items-center gap-2 shrink-0">
          {/* Axis Switch */}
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

          {/* Tracks Mode Switch */}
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

          {/* Zoom 15% - 240% + Fit */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyAnchoredZoom(zoom - 15)}
              className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <input
              type="range"
              min={15}
              max={240}
              step={5}
              value={zoom}
              onChange={(e) => applyAnchoredZoom(Number(e.target.value))}
              className="w-20 accent-[#0A84FF]"
            />
            <button
              type="button"
              onClick={() => applyAnchoredZoom(zoom + 15)}
              className="p-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            <span className="font-mono text-[11px] tabular-nums text-zinc-300 w-9 text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={handleFitZoom}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 hover:border-zinc-600 text-[10.5px] font-semibold text-zinc-300 hover:text-white transition-colors"
            >
              <Maximize2 className="w-2.5 h-2.5" />
              <span>{t('timeline.fitView')}</span>
            </button>
          </div>

          {/* Go to Timecode Playhead Locator */}
          {axisSummary.hasAnyTimecode && (
            <form onSubmit={handleGoToTc} className="flex items-center gap-1 ml-1">
              <div className="h-6 inline-flex items-center rounded bg-zinc-950 border border-zinc-800 focus-within:border-cyan-400 px-1.5 gap-1">
                <Search className="w-3 h-3 text-zinc-500 shrink-0" />
                <input
                  type="text"
                  value={tcQuery}
                  onChange={(e) => setTcQuery(e.target.value)}
                  placeholder={t('timeline.goToTimePlaceholder')}
                  className="w-[74px] bg-transparent font-mono text-[11px] text-zinc-100 placeholder-zinc-600 focus:outline-none"
                />
                {playheadSec !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlayheadSec(null);
                      setTcQuery('');
                    }}
                    title={t('timeline.clearPlayhead')}
                    className="text-zinc-500 hover:text-zinc-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <span className="text-[11px] text-zinc-500 hidden xl:inline truncate">
          {t('timeline.hint')}
        </span>
      </div>

      {/* Scrollable Synchronized Timeline Canvas */}
      {!anyClips && orderedCues.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-8 text-xs text-zinc-500">
          {t('timeline.noClips')}
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 overflow-auto min-h-0">
          <div
            style={{ width: LEFT_HEADER_W + trackWidth }}
            className="min-w-full relative flex flex-col"
          >
            {/* Full-height cyan playhead line */}
            {playheadX !== null && (
              <div
                style={{ left: LEFT_HEADER_W + playheadX }}
                className="absolute inset-y-0 w-[1.5px] bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)] pointer-events-none z-25"
              />
            )}

            {/* Top Sticky Header: Left Corner + Section/Cue Ruler */}
            <div className="sticky top-0 z-30 flex items-stretch">
              <div
                style={{ width: LEFT_HEADER_W }}
                className="sticky left-0 z-40 shrink-0 h-14 bg-zinc-900 border-r border-b border-zinc-700 px-2 flex flex-col justify-center"
              >
                <span className="text-[9.5px] font-mono uppercase tracking-wider font-bold text-zinc-400 truncate">
                  {t('timeline.sectionsHeader')}
                </span>
                <span className="text-[9.5px] text-zinc-500 truncate">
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
                  selectedCueIds={selectedCueIds}
                  playheadX={playheadX}
                  playheadLabel={playheadSec !== null ? formatSecondsToTimecode(playheadSec) : ''}
                  onSelectCue={onSelectCue}
                  onOpenCueInspector={onOpenCueInspector}
                />
              </div>
            </div>

            {/* Track Rows with Full-Height Section Backdrop Bands & Cue Guides */}
            <div className="relative flex-1">
              <div
                style={{ left: LEFT_HEADER_W, width: trackWidth }}
                className="absolute inset-y-0 pointer-events-none"
              >
                <SectionBands
                  spans={sectionSpans}
                  orderedCues={orderedCues}
                  cueXById={cueXById}
                  selectedCueId={selectedCueId}
                  selectedCueIds={selectedCueIds}
                />
              </div>

              {tracksMode === 'spots'
                ? spotTracksData.map(({ spot, clips, standbys }) => {
                    const op = spot.operatorId ? opById.get(spot.operatorId) : null;
                    const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;
                    const selectedSet = new Set(
                      selectedCueIds.length > 0
                        ? selectedCueIds
                        : selectedCueId
                          ? [selectedCueId]
                          : []
                    );

                    return (
                      <div
                        key={spot.id}
                        className="relative flex items-stretch border-b border-zinc-800/90 h-[112px]"
                      >
                        {/* Band-aligned Sticky Left Track Header (114px, opaque bg + z-30 over scrolled clips) */}
                        <div
                          style={{ width: LEFT_HEADER_W }}
                          className="sticky left-0 z-30 shrink-0 h-[112px] bg-zinc-950 border-r border-zinc-800"
                        >
                          <div
                            style={{
                              borderLeft: `3px solid ${spot.accent}`,
                              backgroundColor: hexToRgba(spot.accent, 0.09)
                            }}
                            className="w-full h-full pt-2 pb-[12px] flex flex-col"
                          >
                            {/* Band 1 (22px): Spot name + Operator */}
                            <div className="h-[22px] px-1.5 flex items-center gap-1 min-w-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: spot.accent }}
                              />
                              <span className="text-[11px] font-bold text-zinc-100 shrink-0">
                                {spot.name}
                              </span>
                              {op && (
                                <span
                                  title={`${op.callsign || op.name}${bdaySoon ? ' 🎂' : ''}`}
                                  className="text-[10px] text-zinc-200 font-medium truncate min-w-0"
                                >
                                  · {op.callsign || op.name}
                                  {bdaySoon ? ' 🎂' : ''}
                                </span>
                              )}
                            </div>

                            {/* Band 2 (20px): Location only */}
                            <div className="h-[20px] px-1.5 flex items-center min-w-0">
                              <span
                                title={spot.location || '—'}
                                className="text-[10px] text-zinc-400 truncate pl-2.5"
                              >
                                {spot.location || '—'}
                              </span>
                            </div>

                            {/* Band 3 (42px): Clean 100/50/0 intensity reference scale */}
                            <div className="h-[42px] relative border-t border-zinc-800/75 px-1.5 flex items-center">
                              <div className="absolute right-0 inset-y-0 w-9 flex flex-col justify-between py-[2px] pr-1 text-right font-mono text-[8.5px] leading-none select-none pointer-events-none">
                                <span className="text-emerald-400/75">100 ─</span>
                                <span className="text-zinc-500">50 ─</span>
                                <span className="text-zinc-600">0 ─</span>
                              </div>
                            </div>

                            {/* Band 4 (6px) spacer */}
                            <div className="h-[6px] shrink-0" />
                          </div>
                        </div>

                        {/* Track Lane */}
                        <div style={{ width: trackWidth }} className="relative shrink-0 h-[112px]">
                          {/* Standby blocks (transition-colors only so zoom is instantaneous) */}
                          {standbys.map((sb) => (
                            <button
                              key={`sb-${spot.id}-${sb.cueId}`}
                              type="button"
                              onClick={(e) => onSelectCue(sb.cueId, e)}
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                onOpenCueInspector?.(sb.cueId, e);
                              }}
                              style={{ left: sb.x, width: sb.width }}
                              className={`absolute top-2 h-[92px] rounded-md border px-2 py-1.5 text-left flex flex-col justify-between standby-stripes z-10 transition-colors ${
                                selectedSet.has(sb.cueId)
                                  ? 'border-amber-300 ring-2 ring-amber-400/50'
                                  : 'border-amber-500/50 hover:border-amber-400'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-300 uppercase tracking-wider">
                                <CommandIcon cmd="standby" className="w-2.5 h-2.5 shrink-0" />
                                <span>{t('commands.standby')}</span>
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
                              selectedCueIds={selectedCueIds}
                              accentHex={spot.accent}
                              axisMode={axisMode}
                              scale={scale}
                              onSelectCue={onSelectCue}
                              onOpenCueInspector={onOpenCueInspector}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })
                : characterTracksData.map((charTrack) => {
                    const rowHeight = Math.max(112, charTrack.laneCount * 102 + 12);
                    return (
                      <div
                        key={charTrack.key}
                        style={{ minHeight: rowHeight }}
                        className="relative flex items-stretch border-b border-zinc-800/90"
                      >
                        <div
                          style={{ width: LEFT_HEADER_W }}
                          className="sticky left-0 z-30 shrink-0 bg-zinc-950 border-r border-zinc-800 px-2 py-3 flex flex-col justify-center"
                        >
                          <span className="text-[11px] font-bold text-zinc-100 truncate">
                            {charTrack.label}
                          </span>
                          <span className="text-[9.5px] text-zinc-500 font-mono mt-0.5 truncate">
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
                                selectedCueIds={selectedCueIds}
                                accentHex={clip.spot.accent}
                                axisMode={axisMode}
                                scale={scale}
                                showSpotBadge
                                onSelectCue={onSelectCue}
                                onOpenCueInspector={onOpenCueInspector}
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
