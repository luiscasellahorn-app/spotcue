import React from 'react';

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '').trim().replace('#', '');
  let r = 226;
  let g = 232;
  let b = 240;

  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const DIFFUSED_RADIAL_MASK =
  'radial-gradient(circle closest-side, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 28%, rgba(0,0,0,0.65) 52%, rgba(0,0,0,0.25) 76%, rgba(0,0,0,0) 100%)';

export default function FrameSwatch({
  hex = '#FFFFFF',
  hex2 = '',
  refImage = '',
  diffused = false,
  sizeClass = 'w-3.5 h-3.5',
  className = ''
}) {
  if (diffused) {
    if (refImage) {
      return (
        <img
          src={refImage}
          alt=""
          style={{
            WebkitMaskImage: DIFFUSED_RADIAL_MASK,
            maskImage: DIFFUSED_RADIAL_MASK
          }}
          className={`${sizeClass} rounded-full object-cover shrink-0 scale-[1.18] mx-[0.5px] ${className}`}
        />
      );
    }

    if (hex2) {
      return (
        <span
          className={`${sizeClass} rounded-full shrink-0 inline-block scale-[1.18] mx-[0.5px] ${className}`}
          style={{
            background: `linear-gradient(135deg, ${hex} 50%, ${hex2} 50%)`,
            WebkitMaskImage: DIFFUSED_RADIAL_MASK,
            maskImage: DIFFUSED_RADIAL_MASK,
            boxShadow: `0 0 4px 0.5px ${hexToRgba(hex, 0.4)}`
          }}
        />
      );
    }

    return (
      <span
        className={`${sizeClass} rounded-full shrink-0 inline-block scale-[1.18] mx-[0.5px] ${className}`}
        style={{
          background: `radial-gradient(circle closest-side, ${hexToRgba(hex, 1)} 0%, ${hexToRgba(
            hex,
            0.94
          )} 28%, ${hexToRgba(hex, 0.68)} 50%, ${hexToRgba(hex, 0.28)} 74%, ${hexToRgba(
            hex,
            0.07
          )} 90%, ${hexToRgba(hex, 0)} 100%)`,
          boxShadow: `0 0 4px 0.5px ${hexToRgba(hex, 0.42)}`
        }}
      />
    );
  }

  if (refImage) {
    return (
      <img
        src={refImage}
        alt=""
        className={`${sizeClass} rounded-full border border-white/30 object-cover shrink-0 ${className}`}
      />
    );
  }

  const style = hex2
    ? {
        background: `linear-gradient(135deg, ${hex} 50%, ${hex2} 50%)`
      }
    : {
        backgroundColor: hex
      };

  return (
    <span
      className={`${sizeClass} rounded-full border border-white/25 shrink-0 inline-block shadow-inner ${className}`}
      style={style}
    />
  );
}
