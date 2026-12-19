import React from 'react';
import { Eye } from 'lucide-react';

export function buildSectionSpans(sections = [], orderedCues = [], cueXById = {}, trackWidth = 800) {
  const spans = [];
  if (!sections.length) return spans;

  sections.forEach((sec, idx) => {
    const secCues = orderedCues.filter((c) => c.sectionId === sec.id);
    let startX = 0;
    if (idx === 0) {
      startX = 0;
    } else if (secCues.length > 0 && cueXById[secCues[0].id] !== undefined) {
      startX = Math.max(0, cueXById[secCues[0].id] - 28);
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
  playheadX = null,
  playheadLabel = '',
  onSelectCue
}) {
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

      {/* Bottom row: Clickable Cue Markers anchored so Q# aligns directly with clip startX */}
      <div className="relative h-7 bg-zinc-950/80">
        {orderedCues.map((cue) => {
          const x = cueXById[cue.id] ?? 0;
          const isSelected = cue.id === selectedCueId;
          const isTC = (cue.timeMode || 'tc') === 'tc';
          return (
            <React.Fragment key={cue.id}>
              <span
                aria-hidden="true"
                style={{ left: x }}
                className="absolute bottom-0 w-px h-1.5 bg-zinc-600 pointer-events-none"
              />
              <button
                type="button"
                onClick={() => onSelectCue(cue.id)}
                style={{ left: x }}
                className={`absolute top-1 -translate-x-3 inline-flex items-center gap-1 pr-1.5 pl-0.5 py-0.5 rounded border text-[10px] font-mono tabular-nums whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-[#0A84FF]/25 border-[#409CFF] text-white z-10 shadow-sm'
                    : 'bg-zinc-950/90 border-zinc-800/90 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {cue.flag === 'critical' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 -ml-1.5 mr-0.5 shrink-0" />
                )}
                {cue.flag === 'attention' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 -ml-1.5 mr-0.5 shrink-0" />
                )}
                <span
                  className={`px-1.5 py-[1px] rounded font-bold leading-none ${
                    isSelected
                      ? 'bg-[#0A84FF] text-white'
                      : 'bg-zinc-800 border border-zinc-700 text-zinc-100'
                  }`}
                >
                  Q{cue.num}
                </span>
                {cue.timecode && (
                  <span
                    className={`text-[9.5px] ${
                      isSelected ? 'text-white/95' : isTC ? 'text-[#4ADE80]' : 'text-zinc-400'
                    }`}
                  >
                    {cue.timecode}
                  </span>
                )}
                {cue.isVisual && <Eye className="w-2.5 h-2.5 text-sky-300 shrink-0" />}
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

export default function SectionBands({ spans }) {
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
    </div>
  );
}
