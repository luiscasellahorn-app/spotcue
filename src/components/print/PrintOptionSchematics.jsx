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
