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

      {/* Bottom row: Clickable Cue Markers */}
      <div className="relative h-7 bg-zinc-950/80">
        {orderedCues.map((cue) => {
          const x = cueXById[cue.id] ?? 0;
          const isSelected = cue.id === selectedCueId;
          const isTC = (cue.timeMode || 'tc') === 'tc';
          return (
            <button
              key={cue.id}
              type="button"
              onClick={() => onSelectCue(cue.id)}
              style={{ left: x }}
              className={`absolute top-1 -translate-x-1/2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono tabular-nums whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-[#0A84FF] border-[#409CFF] text-white font-bold z-10'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-zinc-500'
              }`}
            >
              {cue.flag === 'critical' && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
              {cue.flag === 'attention' && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
              <span className="font-bold">Q{cue.num}</span>
              {cue.timecode && (
                <span className={isSelected ? 'text-white/90' : isTC ? 'text-[#4ADE80]' : 'text-zinc-300'}>
                  {cue.timecode}
                </span>
              )}
              {cue.isVisual && <Eye className="w-2.5 h-2.5 text-sky-300" />}
            </button>
          );
        })}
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
