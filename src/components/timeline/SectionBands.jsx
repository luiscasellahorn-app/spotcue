import React from 'react';
import { Eye } from 'lucide-react';

export function buildSectionSpans(sections = [], orderedCues = [], cueXById = {}, trackWidth = 800) {
  const spans = [];
  if (!sections.length) return spans;

  sections.forEach((sec, idx) => {
    const secCues = orderedCues.filter((c) => c.sectionId === sec.id);
    let startX = 0;
    if (secCues.length > 0 && cueXById[secCues[0].id] !== undefined) {
      startX = Math.max(0, cueXById[secCues[0].id]);
    } else if (idx === 0) {
      startX = 0;
    } else if (spans.length > 0) {
      startX = spans[spans.length - 1].endX;
    }
    spans.push({
      section: sec,
      cues: secCues,
      startX,
      endX: trackWidth,
      alt: idx % 2 === 1
    });
  });

  // Resolve endX to next non-empty section start
  for (let i = 0; i < spans.length - 1; i += 1) {
    spans[i].endX = Math.max(spans[i].startX + 40, spans[i + 1].startX);
  }
  if (spans.length > 0) {
    spans[spans.length - 1].endX = Math.max(
      spans[spans.length - 1].startX + 120,
      trackWidth
    );
  }

  return spans;
}

export function SectionHeaderRuler({
  spans,
  orderedCues,
  cueXById,
  selectedCueId,
  selectedCueIds = [],
  playheadX = null,
  playheadLabel = '',
  onSelectCue,
  onOpenCueInspector
}) {
  const selectedSet = new Set(
    selectedCueIds.length > 0 ? selectedCueIds : selectedCueId ? [selectedCueId] : []
  );

  return (
    <div className="relative h-14 border-b border-zinc-700 bg-zinc-900 select-none">
      {/* Top row: Section headers */}
      <div className="relative h-7 border-b border-zinc-800/80">
        {spans.map((sp) => (
          <div
            key={sp.section.id}
            style={{ left: sp.startX, width: Math.max(40, sp.endX - sp.startX) }}
            className={`absolute inset-y-0 px-2.5 flex items-center border-l-[3px] border-l-[#0A84FF] overflow-hidden ${
              sp.alt ? 'bg-sky-950/25' : 'bg-zinc-800/65'
            }`}
          >
            <span className="text-[11px] font-extrabold tracking-tight text-zinc-100 truncate">
              {sp.section.title}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom row: Single divided [ Q# | TC ] pill anchored so Q# compartment center aligns with x */}
      <div className="relative h-7 bg-zinc-950/80">
        {orderedCues.map((cue) => {
          const x = cueXById[cue.id] ?? 0;
          const isSelected = selectedSet.has(cue.id);
          const isTC = (cue.timeMode || 'tc') === 'tc';
          const qCellW = Math.max(28, Math.round((String(cue.num || '').length + 1) * 7.2 + 10));
          const tickColor = isSelected
            ? 'bg-[#0A84FF]'
            : cue.flag === 'critical'
              ? 'bg-rose-500/80'
              : cue.flag === 'attention'
                ? 'bg-amber-400/80'
                : 'bg-zinc-600';

          return (
            <React.Fragment key={cue.id}>
              <span
                aria-hidden="true"
                style={{ left: x }}
                className={`absolute top-[23px] bottom-0 w-px pointer-events-none ${tickColor}`}
              />
              <button
                type="button"
                onClick={(e) => onSelectCue(cue.id, e)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onOpenCueInspector?.(cue.id, e);
                }}
                style={{ left: x - Math.round(qCellW / 2) }}
                className={`absolute top-[3px] h-[20px] inline-flex items-center rounded-[5px] border font-mono text-[10px] tabular-nums whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'border-[#409CFF] bg-zinc-900 text-white z-20 shadow-sm'
                    : 'border-zinc-700/95 bg-zinc-950/95 text-zinc-200 hover:border-zinc-500 z-10'
                }`}
              >
                {cue.flag === 'critical' && (
                  <span className="pointer-events-none absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-rose-500 ring-[1.5px] ring-zinc-950" />
                )}
                {cue.flag === 'attention' && (
                  <span className="pointer-events-none absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-amber-400 ring-[1.5px] ring-zinc-950" />
                )}

                <span
                  style={{ width: qCellW }}
                  className={`h-full inline-flex items-center justify-center font-bold shrink-0 ${
                    cue.timecode || cue.isVisual ? 'rounded-l-[4px]' : 'rounded-[4px]'
                  } ${isSelected ? 'bg-[#0A84FF] text-white' : 'bg-zinc-800/90 text-zinc-100'}`}
                >
                  Q{cue.num}
                </span>

                {(cue.timecode || cue.isVisual) && (
                  <span
                    className={`h-full inline-flex items-center gap-1 px-1.5 border-l ${
                      isSelected ? 'border-[#409CFF]/60 bg-[#0A84FF]/15' : 'border-zinc-700/90'
                    }`}
                  >
                    {cue.timecode && (
                      <span
                        className={`text-[9.5px] ${
                          isSelected ? 'text-white' : isTC ? 'text-[#4ADE80]' : 'text-zinc-400'
                        }`}
                      >
                        {cue.timecode}
                      </span>
                    )}
                    {cue.isVisual && <Eye className="w-2.5 h-2.5 text-sky-300 shrink-0" />}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}

        {playheadX !== null && (
          <div
            style={{ left: playheadX }}
            className="absolute top-0.5 -translate-x-1/2 z-30 pointer-events-none px-1.5 py-0.5 rounded bg-cyan-400 text-zinc-950 font-mono text-[9.5px] font-black shadow-md whitespace-nowrap"
          >
            {playheadLabel || 'TC'}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SectionBands({
  spans,
  orderedCues = [],
  cueXById = {},
  selectedCueId = null,
  selectedCueIds = []
}) {
  const selectedSet = new Set(
    selectedCueIds.length > 0 ? selectedCueIds : selectedCueId ? [selectedCueId] : []
  );

  return (
    <div className="absolute inset-0 pointer-events-none z-0">
      {spans.map((sp) => (
        <div
          key={sp.section.id}
          style={{ left: sp.startX, width: Math.max(40, sp.endX - sp.startX) }}
          className={`absolute inset-y-0 border-l border-zinc-800/90 ${
            sp.alt ? 'bg-sky-950/[0.12]' : 'bg-zinc-900/[0.22]'
          }`}
        />
      ))}

      {orderedCues.map((cue) => {
        const x = cueXById[cue.id] ?? 0;
        const isSelected = selectedSet.has(cue.id);
        const lineColor = isSelected
          ? 'border-[#0A84FF]/70'
          : cue.flag === 'critical'
            ? 'border-rose-500/50'
            : cue.flag === 'attention'
              ? 'border-amber-400/50'
              : 'border-zinc-700/50';
        return (
          <div
            key={`guide-${cue.id}`}
            style={{ left: x }}
            className={`absolute inset-y-0 w-0 border-l border-dashed ${lineColor}`}
          />
        );
      })}
    </div>
  );
}
