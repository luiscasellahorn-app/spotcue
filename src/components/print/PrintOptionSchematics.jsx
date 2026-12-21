import React from 'react';

export function CoverStyleSchematic({ mode = 'poster', caption = '' }) {
  const isPoster = mode !== 'editorial';
  return (
    <div className="rounded-md border border-zinc-800/90 bg-zinc-950/70 px-2.5 py-2 flex items-center gap-2.5">
      <div className="w-11 h-14 rounded-[3px] bg-white/95 border border-zinc-400 overflow-hidden flex flex-col shrink-0 shadow-sm">
        {/* Top accent strip */}
        <div className="h-[2.5px] w-full bg-[#0A84FF]" />
        <div className="p-1 flex-1 flex flex-col justify-between">
          {isPoster ? (
            /* Centered Poster Hero */
            <div className="rounded-[2px] bg-zinc-100 border border-zinc-200 px-1 py-1 flex flex-col items-center gap-[2px]">
              <div className="w-6 h-2.5 rounded-[1.5px] bg-[#0A84FF]/85" />
              <div className="h-[2.5px] w-7 bg-zinc-900 rounded-full" />
              <div className="h-[1.5px] w-4 bg-amber-500/80 rounded-full" />
            </div>
          ) : (
            /* Left Architectural Editorial Masthead */
            <div className="flex items-center justify-between gap-1 pb-1 border-b border-zinc-800">
              <div className="space-y-[2px]">
                <div className="w-5 h-2 rounded-[1px] bg-[#0A84FF]/85" />
                <div className="h-[2.5px] w-6 bg-zinc-900 rounded-full" />
              </div>
              <div className="w-2.5 h-2.5 rounded-[1.5px] bg-zinc-900 shrink-0" />
            </div>
          )}

          {/* Compact Playbill credit & cast cards */}
          <div className="space-y-[2.5px] pt-[2px]">
            <div className="grid grid-cols-2 gap-[2px]">
              <div className="border-l-[1.5px] border-[#0A84FF] pl-[2px] space-y-[1px]">
                <div className="h-[1.5px] w-3 bg-zinc-400 rounded-full" />
                <div className="h-[2px] w-full bg-zinc-800 rounded-full" />
              </div>
              <div className="border-l-[1.5px] border-[#0A84FF] pl-[2px] space-y-[1px]">
                <div className="h-[1.5px] w-3 bg-zinc-400 rounded-full" />
                <div className="h-[2px] w-full bg-zinc-800 rounded-full" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-[1.5px] pt-[1.5px] border-t border-zinc-200">
              <div className="h-[3px] rounded-[1px] bg-zinc-200" />
              <div className="h-[3px] rounded-[1px] bg-zinc-200" />
              <div className="h-[3px] rounded-[1px] bg-zinc-200" />
            </div>
          </div>
        </div>
      </div>
      <p className="text-[10px] leading-snug text-zinc-400">{caption}</p>
    </div>
  );
}

export function SectionFlowSchematic({ mode = 'keep_together', caption = '' }) {
  return (
    <div className="rounded-md border border-zinc-800/90 bg-zinc-950/70 px-2.5 py-2 flex items-center gap-2.5">
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Mini Sheet 1 */}
        <div className="w-8 h-11 rounded-[3px] bg-white/95 border border-zinc-400 p-1 flex flex-col gap-[2px] shadow-sm">
          <div className="h-[3.5px] w-full bg-zinc-800 rounded-[1px]" />
          <div className="h-[2px] w-full bg-zinc-300 rounded-[1px]" />
          <div className="h-[2px] w-full bg-zinc-300 rounded-[1px]" />
          {mode !== 'per_section' && (
            <>
              <div className="h-[3.5px] w-full bg-[#0A84FF] rounded-[1px] mt-[1px]" />
              <div className="h-[2px] w-full bg-sky-200 rounded-[1px]" />
              <div className="h-[2px] w-full bg-sky-200 rounded-[1px]" />
            </>
          )}
          {mode === 'continuous' && (
            <>
              <div className="h-[3.5px] w-full bg-amber-500 rounded-[1px] mt-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
            </>
          )}
        </div>

        {/* Mini Sheet 2 */}
        <div className="w-8 h-11 rounded-[3px] bg-white/95 border border-zinc-400 p-1 flex flex-col gap-[2px] shadow-sm">
          {mode === 'keep_together' && (
            <>
              <div className="h-[3.5px] w-full bg-amber-500 rounded-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
            </>
          )}
          {mode === 'continuous' && (
            <>
              <div className="h-[3px] w-full bg-amber-300 rounded-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
              <div className="h-[2px] w-full bg-amber-200 rounded-[1px]" />
            </>
          )}
          {mode === 'per_section' && (
            <>
              <div className="h-[3.5px] w-full bg-[#0A84FF] rounded-[1px]" />
              <div className="h-[2px] w-full bg-sky-200 rounded-[1px]" />
              <div className="h-[2px] w-full bg-sky-200 rounded-[1px]" />
            </>
          )}
        </div>
      </div>
      <p className="text-[10px] leading-snug text-zinc-400">{caption}</p>
    </div>
  );
}

export function MasterLayoutSchematic({ mode = 'autofit', caption = '' }) {
  const isSplit = mode === 'split';
  return (
    <div className="rounded-md border border-zinc-800/90 bg-zinc-950/70 px-2.5 py-2 flex items-center gap-2.5">
      <div className="flex items-center gap-1.5 shrink-0">
        {!isSplit ? (
          <div className="w-12 h-10 rounded-[3px] bg-white/95 border border-zinc-400 p-1 flex flex-col gap-[2px] shadow-sm">
            <div className="h-[3px] w-full bg-zinc-900 rounded-[1px]" />
            <div className="grid grid-cols-5 gap-[1.5px] flex-1">
              <div className="bg-zinc-300 rounded-[1px]" />
              <div className="bg-purple-400/70 rounded-[1px]" />
              <div className="bg-pink-400/70 rounded-[1px]" />
              <div className="bg-indigo-400/70 rounded-[1px]" />
              <div className="bg-teal-400/70 rounded-[1px]" />
            </div>
          </div>
        ) : (
          <>
            <div className="w-8 h-10 rounded-[3px] bg-white/95 border border-zinc-400 p-1 flex flex-col gap-[2px] shadow-sm">
              <div className="text-[5.5px] font-mono font-bold text-zinc-800 leading-none">
                1A
              </div>
              <div className="grid grid-cols-3 gap-[1.5px] flex-1">
                <div className="bg-zinc-300 rounded-[1px]" />
                <div className="bg-purple-400/80 rounded-[1px]" />
                <div className="bg-pink-400/80 rounded-[1px]" />
              </div>
            </div>
            <div className="w-8 h-10 rounded-[3px] bg-white/95 border border-zinc-400 p-1 flex flex-col gap-[2px] shadow-sm">
              <div className="text-[5.5px] font-mono font-bold text-zinc-800 leading-none">
                1B
              </div>
              <div className="grid grid-cols-3 gap-[1.5px] flex-1">
                <div className="bg-zinc-300 rounded-[1px]" />
                <div className="bg-indigo-400/80 rounded-[1px]" />
                <div className="bg-teal-400/80 rounded-[1px]" />
              </div>
            </div>
          </>
        )}
      </div>
      <p className="text-[10px] leading-snug text-zinc-400">{caption}</p>
    </div>
  );
}
