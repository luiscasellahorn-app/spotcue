import React from 'react';

/**
 * Isolated SpotCue product brand mark so it can be swapped cleanly in the future.
 */
export function SpotCueLogo({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#18181B" stroke="#27272A" strokeWidth="1.5" />
      <path d="M9 10 L26 18 L20 26 L8 12 Z" fill="url(#spotcue_beam)" />
      <rect
        x="5.5"
        y="7.5"
        width="6.5"
        height="4"
        rx="1.2"
        transform="rotate(28 8.75 9.5)"
        fill="#F4F4F5"
      />
      <circle cx="22.5" cy="22" r="4" fill="#0A84FF" fillOpacity="0.28" stroke="#0A84FF" strokeWidth="1.4" />
      <circle cx="22.5" cy="22" r="1.5" fill="#F4F4F5" />
      <defs>
        <linearGradient id="spotcue_beam" x1="8" y1="10" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A84FF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.18" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Reusable ProjectAvatar: displays uploaded production logoImage when available,
 * otherwise falls back to colored badge with 1–4 auto-scaled initials.
 */
export function ProjectAvatar({
  logoImage = '',
  logoText = 'SC',
  logoColor = '#0A84FF',
  sizeClass = 'w-5 h-5',
  roundedClass = 'rounded',
  className = ''
}) {
  const isSafeRasterDataUrl =
    typeof logoImage === 'string' &&
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(logoImage);

  if (isSafeRasterDataUrl) {
    return (
      <span
        className={`${sizeClass} ${roundedClass} inline-flex items-center justify-center overflow-hidden bg-zinc-900 border border-zinc-700/80 shrink-0 ${className}`}
      >
        <img src={logoImage} alt="" className="w-full h-full object-cover" />
      </span>
    );
  }

  const label = String(logoText || 'SC').trim().slice(0, 4).toUpperCase() || 'SC';
  const len = label.length;

  let textScale = 'text-[10px]';
  if (sizeClass.includes('w-10') || sizeClass.includes('w-9')) {
    textScale = len <= 2 ? 'text-sm' : len === 3 ? 'text-xs tracking-tight' : 'text-[10px] tracking-tighter';
  } else if (sizeClass.includes('w-8') || sizeClass.includes('w-7')) {
    textScale = len <= 2 ? 'text-xs' : len === 3 ? 'text-[10px] tracking-tight' : 'text-[8.5px] tracking-tighter';
  } else {
    textScale = len <= 2 ? 'text-[10px]' : len === 3 ? 'text-[8px] tracking-tight' : 'text-[6.5px] tracking-tighter';
  }

  return (
    <span
      className={`${sizeClass} ${roundedClass} inline-flex items-center justify-center font-black text-white shrink-0 leading-none select-none ${textScale} ${className}`}
      style={{ backgroundColor: logoColor || '#0A84FF' }}
    >
      {label}
    </span>
  );
}

/**
 * Custom SVG icons for the 9 official SpotCue followspot commands.
 * Clean minimal strokes: Fade = diagonal arrow only (no baseline), Snap = step only (no arrowhead).
 */
export function CommandIcon({ cmd, className = 'w-3.5 h-3.5 shrink-0' }) {
  switch (cmd) {
    case 'fade_in':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M3 13 L13 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 3 H13 V8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'snap_in':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M2.5 12.5 H8 V3.5 H13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'iris_in':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8" cy="8" r="1.8" fill="currentColor" />
          <path d="M8 2.5 V4.2 M8 11.8 V13.5 M2.5 8 H4.2 M11.8 8 H13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'fade_out':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M3 3 L13 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 13 H13 V7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'snap_out':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M2.5 3.5 H8 V12.5 H13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'iris_out':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="2 2" />
          <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3.5 3.5 L6 6 M12.5 3.5 L10 6 M3.5 12.5 L6 10 M12.5 12.5 L10 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'slide':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M2 8 H13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M9.5 4 L13.8 8 L9.5 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'standby':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <circle cx="8" cy="8.5" r="5.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 5.5 V8.6 L10.2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 2 H9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'adjust':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M2.5 5 H13.5 M2.5 11 H13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="6" cy="5" r="2" fill="#09090B" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10.5" cy="11" r="2" fill="#09090B" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
          <path d="M4 8 H12" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}
