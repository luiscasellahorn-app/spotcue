import React from 'react';
import { formatPrintVersionBadge } from '../../utils/printLayout.js';

export function PrintBindingMarks({ paperDims, bindingEdge = 'none', title = '' }) {
  if (bindingEdge === 'left') {
    const ys = [0.22, 0.5, 0.78].map((r) => Math.round(paperDims.heightPx * r));
    return ys.map((y, idx) => (
      <div
        key={`bind-l-${idx}`}
        title={title}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '16px',
          top: `${y - 8}px`,
          width: '16px',
          height: '16px',
          borderRadius: '9999px',
          border: '1.25px dashed rgba(113,113,122,0.55)',
          background: 'rgba(244,244,245,0.85)',
          pointerEvents: 'none',
          zIndex: 20
        }}
      />
    ));
  }
  if (bindingEdge === 'top') {
    const xs = [0.25, 0.5, 0.75].map((r) => Math.round(paperDims.widthPx * r));
    return xs.map((x, idx) => (
      <div
        key={`bind-t-${idx}`}
        title={title}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '14px',
          left: `${x - 8}px`,
          width: '16px',
          height: '16px',
          borderRadius: '9999px',
          border: '1.25px dashed rgba(113,113,122,0.55)',
          background: 'rgba(244,244,245,0.85)',
          pointerEvents: 'none',
          zIndex: 20
        }}
      />
    ));
  }
  return null;
}

export function PrintEditorialHeading({ accent = '#0A84FF', children, borderBottom = false }) {
  return (
    <div
      className={`flex items-center gap-2 text-[8.5px] font-extrabold uppercase tracking-[0.15em] text-zinc-800 ${
        borderBottom ? 'pb-1 border-b-[1.5px] border-zinc-800 mb-2' : 'mb-1.5'
      }`}
    >
      <span
        style={{
          display: 'inline-block',
          width: '3px',
          height: '10px',
          backgroundColor: accent,
          borderRadius: '1px',
          flexShrink: 0
        }}
      />
      <span>{children}</span>
    </div>
  );
}

export function PrintRunningHeader({
  project,
  subtitle,
  versionLabel = 'v1.0',
  todayStr = '',
  pageNum = 1,
  totalPages = 1,
  isEnrichedFirst = false,
  showLogo = true,
  showTeam = true,
  customNote = '',
  showCustomNote = false,
  customNoteEmptyLabel = '',
  highContrastBlack = false
}) {
  const accentHex = project.logoColor || '#0A84FF';
  const vBadge = formatPrintVersionBadge(versionLabel);
  const activeCastName = project.activeCast || '';
  const hasWideLogo = Boolean(project.productionLogo);
  const team = Array.isArray(project.creativeTeam) ? project.creativeTeam : [];
  const inkMain = highContrastBlack ? 'text-black' : 'text-zinc-950';
  const inkSub = highContrastBlack ? 'text-black' : 'text-zinc-500';
  const inkMeta = highContrastBlack ? 'text-black' : 'text-zinc-600';
  const inkLabel = highContrastBlack ? 'text-black' : 'text-zinc-700';
  const inkHeading = highContrastBlack ? 'text-black' : 'text-zinc-900';
  const borderMain = highContrastBlack ? 'border-black' : 'border-zinc-900';
  const borderSoft = highContrastBlack ? 'border-black' : 'border-zinc-200';
  const dividerBg = highContrastBlack ? 'bg-black' : 'bg-zinc-300';

  if (isEnrichedFirst) {
    return (
      <header className={`pb-2.5 border-b-[1.5px] ${borderMain} space-y-1.5`}>
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {showLogo && hasWideLogo ? (
              <img
                src={project.productionLogo}
                alt={project.title}
                className="h-10 max-w-[180px] object-contain shrink-0"
              />
            ) : (
              <div className="min-w-0">
                <div className={`font-serif-editorial text-[24px] font-bold tracking-tight ${inkMain} leading-none truncate`}>
                  {project.title}
                </div>
                {project.venue && (
                  <div className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${inkSub} mt-1 truncate`}>
                    {project.venue}
                  </div>
                )}
              </div>
            )}
            <div
              className="pl-3.5 border-l-2 space-y-0.5 min-w-0"
              style={{ borderLeftColor: accentHex }}
            >
              <div className={`text-[9px] font-extrabold uppercase tracking-[0.16em] ${inkHeading}`}>
                {subtitle}
              </div>
              {showLogo && hasWideLogo && project.venue && (
                <div className={`text-[9.5px] ${inkSub} truncate`}>{project.venue}</div>
              )}
            </div>
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            {activeCastName && (
              <div className={`text-[11px] font-extrabold ${inkMain} flex items-center justify-end gap-1.5`}>
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: accentHex }}
                />
                <span>{activeCastName}</span>
              </div>
            )}
            <div className={`font-mono tabular-nums text-[9px] ${inkMeta}`}>
              <strong className={inkMain}>{vBadge}</strong>
              {todayStr ? ` · ${todayStr}` : ''} ·{' '}
              <strong className={inkMain}>
                {pageNum} / {totalPages}
              </strong>
            </div>
          </div>
        </div>

        {showTeam && team.length > 0 && (
          <div className={`text-[8.2px] ${inkMeta} pt-1.5 border-t ${borderSoft} flex flex-wrap gap-x-3 gap-y-0.5`}>
            {team.slice(0, 4).map((m, idx) => (
              <span key={m.id || idx}>
                <span className={inkSub}>{m.role}:</span>{' '}
                <strong className={inkHeading}>{m.name}</strong>
              </span>
            ))}
          </div>
        )}

        {showCustomNote && (
          <div
            data-live-text="cover-custom"
            className={`text-[8px] ${inkLabel} italic whitespace-pre-wrap`}
          >
            {String(customNote || '').trim() || (
              <span className={highContrastBlack ? 'text-black' : 'text-zinc-400'}>
                {customNoteEmptyLabel}
              </span>
            )}
          </div>
        )}
      </header>
    );
  }

  return (
    <header className={`pb-1.5 border-b-[1.5px] ${borderMain} flex items-end justify-between gap-4`}>
      <div className="flex items-center gap-3 min-w-0">
        {hasWideLogo ? (
          <img
            src={project.productionLogo}
            alt={project.title}
            className="h-[26px] max-w-[130px] object-contain shrink-0"
          />
        ) : (
          <span className={`font-serif-editorial text-[16px] font-bold ${inkMain} leading-none whitespace-nowrap`}>
            {project.title}
          </span>
        )}
        <span className={`h-4 w-px ${dividerBg} shrink-0`} />
        <span className={`text-[8.8px] font-extrabold uppercase tracking-[0.14em] ${inkLabel} leading-tight truncate`}>
          {subtitle}
        </span>
      </div>
      <div className={`font-mono tabular-nums text-[8.6px] ${inkMeta} shrink-0 whitespace-nowrap`}>
        {[project.venue, activeCastName].filter(Boolean).join(' · ')}
        {project.venue || activeCastName ? ' · ' : ''}
        <strong className={inkMain}>{vBadge}</strong> ·{' '}
        <strong className={inkMain}>
          {pageNum} / {totalPages}
        </strong>
      </div>
    </header>
  );
}

export function PrintPageFooter({
  project,
  versionLabel = 'v1.0',
  pageNum = 1,
  totalPages = 1,
  extra = '',
  pageOfLabel = '',
  highContrastBlack = false
}) {
  const vBadge = formatPrintVersionBadge(versionLabel);
  return (
    <footer
      className={`mt-auto shrink-0 pt-2 border-t ${
        highContrastBlack ? 'border-black text-black' : 'border-zinc-300 text-zinc-500'
      } flex items-center justify-between text-[8.5px]`}
    >
      <span>
        SpotCue · {project.title} · {vBadge}
        {extra ? ` · ${extra}` : ''}
      </span>
      <span
        className={`font-mono tabular-nums font-bold ${
          highContrastBlack ? 'text-black' : 'text-zinc-800'
        }`}
      >
        {pageOfLabel}
      </span>
    </footer>
  );
}
