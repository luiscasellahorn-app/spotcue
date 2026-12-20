import React from 'react';

export default function FrameSwatch({
  hex = '#FFFFFF',
  hex2 = '',
  refImage = '',
  sizeClass = 'w-3.5 h-3.5',
  className = ''
}) {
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
