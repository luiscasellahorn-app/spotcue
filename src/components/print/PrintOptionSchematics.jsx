import React from 'react';

export function MicroLayoutIcon({ mode = 'autofit' }) {
  if (mode === 'autofit') {
    return (
      <svg width="38" height="22" viewBox="0 0 38 22" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="36" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.25" />
        <rect x="4" y="4.5" width="4.2" height="13" rx="0.8" fill="currentColor" opacity="0.4" />
        <rect x="10" y="4.5" width="5.2" height="13" rx="0.8" fill="#C084FC" />
        <rect x="16.8" y="4.5" width="5.2" height="13" rx="0.8" fill="#F472B6" />
        <rect x="23.6" y="4.5" width="5.2" height="13" rx="0.8" fill="#FBBF24" />
        <rect x="30.4" y="4.5" width="3.6" height="13" rx="0.8" fill="#2DD4BF" />
      </svg>
    );
  }
  return (
    <svg width="38" height="22" viewBox="0 0 38 22" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="16.5" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.25" />
      <rect x="20.5" y="1" width="16.5" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.25" />
      <rect x="4" y="4.5" width="4.6" height="13" rx="0.8" fill="#C084FC" />
      <rect x="10" y="4.5" width="4.6" height="13" rx="0.8" fill="#F472B6" />
      <rect x="23.5" y="4.5" width="4.6" height="13" rx="0.8" fill="#FBBF24" />
      <rect x="29.5" y="4.5" width="4.6" height="13" rx="0.8" fill="#2DD4BF" />
    </svg>
  );
}

export function MicroFlowIcon({ mode = 'keep_together' }) {
  if (mode === 'continuous' || mode === 'maxfit') {
    return (
      <svg width="36" height="22" viewBox="0 0 36 22" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
        <rect x="3.2" y="3.8" width="10.6" height="2.6" rx="0.6" fill="currentColor" opacity="0.85" />
        <rect x="3.2" y="8.2" width="10.6" height="2.6" rx="0.6" fill="#34D399" />
        <rect x="3.2" y="12.6" width="10.6" height="2.6" rx="0.6" fill="#FBBF24" />
        <rect x="20" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
        <rect x="22.2" y="3.8" width="10.6" height="2.6" rx="0.6" fill="#FBBF24" opacity="0.7" />
      </svg>
    );
  }
  if (mode === 'keep_together' || mode === 'whole') {
    return (
      <svg width="36" height="22" viewBox="0 0 36 22" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
        <rect x="3.2" y="3.8" width="10.6" height="2.8" rx="0.6" fill="currentColor" opacity="0.85" />
        <rect x="3.2" y="8.4" width="10.6" height="2.8" rx="0.6" fill="#34D399" />
        <rect x="20" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
        <rect x="22.2" y="3.8" width="10.6" height="2.8" rx="0.6" fill="#FBBF24" />
      </svg>
    );
  }
  return (
    <svg width="36" height="22" viewBox="0 0 36 22" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
      <rect x="3.2" y="3.8" width="10.6" height="2.8" rx="0.6" fill="currentColor" opacity="0.85" />
      <rect x="20" y="1" width="15" height="20" rx="2.2" stroke="currentColor" strokeWidth="1.25" />
      <rect x="22.2" y="3.8" width="10.6" height="2.8" rx="0.6" fill="#34D399" />
    </svg>
  );
}

export function MicroGroupingIcon({ mode = 'smart' }) {
  if (mode === 'identical') {
    return (
      <svg width="44" height="24" viewBox="0 0 44 24" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="42" height="22" rx="2.5" stroke="currentColor" strokeWidth="1.15" />
        <circle cx="6.5" cy="8.5" r="2.1" fill="#C084FC" />
        <circle cx="11.5" cy="8.5" r="2.1" fill="#F472B6" />
        <rect x="16" y="7.1" width="22" height="2.8" rx="0.8" fill="#34D399" />
        <circle cx="6.5" cy="16" r="2.1" fill="#2DD4BF" />
        <rect x="11.5" y="14.6" width="26.5" height="2.8" rx="0.8" fill="currentColor" opacity="0.65" />
      </svg>
    );
  }
  if (mode === 'none') {
    return (
      <svg width="44" height="24" viewBox="0 0 44 24" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="42" height="22" rx="2.5" stroke="currentColor" strokeWidth="1.15" />
        <circle cx="6.5" cy="6.5" r="1.9" fill="#C084FC" />
        <rect x="11" y="5.3" width="27" height="2.4" rx="0.7" fill="currentColor" opacity="0.8" />
        <circle cx="6.5" cy="12" r="1.9" fill="#F472B6" />
        <rect x="11" y="10.8" width="24" height="2.4" rx="0.7" fill="currentColor" opacity="0.65" />
        <circle cx="6.5" cy="17.5" r="1.9" fill="#2DD4BF" />
        <rect x="11" y="16.3" width="20" height="2.4" rx="0.7" fill="currentColor" opacity="0.5" />
      </svg>
    );
  }
  return (
    <svg width="44" height="24" viewBox="0 0 44 24" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="42" height="22" rx="2.5" stroke="currentColor" strokeWidth="1.15" />
      <circle cx="6.5" cy="7" r="2.1" fill="#C084FC" />
      <circle cx="11.5" cy="7" r="2.1" fill="#F472B6" />
      <rect x="16" y="5.6" width="22" height="2.8" rx="0.8" fill="currentColor" opacity="0.85" />
      <line x1="8" y1="12.5" x2="8" y2="19" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
      <circle cx="12.5" cy="14" r="1.6" fill="#C084FC" />
      <rect x="16" y="12.9" width="14" height="2.2" rx="0.7" fill="#C084FC" opacity="0.8" />
      <circle cx="12.5" cy="18.6" r="1.6" fill="#F472B6" />
      <rect x="16" y="17.5" width="16" height="2.2" rx="0.7" fill="#F472B6" opacity="0.8" />
    </svg>
  );
}
