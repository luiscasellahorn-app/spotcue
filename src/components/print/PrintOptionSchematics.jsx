import React from 'react';

export function MicroLayoutIcon({ mode = 'autofit' }) {
  if (mode === 'autofit') {
    return (
      <svg width="26" height="15" viewBox="0 0 26 15" fill="none" aria-hidden="true">
        <rect x="0.7" y="0.7" width="24.6" height="13.6" rx="1.8" stroke="currentColor" strokeWidth="1.1" />
        <rect x="3" y="3.5" width="3" height="8" rx="0.5" fill="currentColor" opacity="0.4" />
        <rect x="7" y="3.5" width="3.5" height="8" rx="0.5" fill="#A855F7" />
        <rect x="11.5" y="3.5" width="3.5" height="8" rx="0.5" fill="#EC4899" />
        <rect x="16" y="3.5" width="3.5" height="8" rx="0.5" fill="#818CF8" />
        <rect x="20.5" y="3.5" width="2.5" height="8" rx="0.5" fill="#14B8A6" />
      </svg>
    );
  }
  return (
    <svg width="26" height="15" viewBox="0 0 26 15" fill="none" aria-hidden="true">
      <rect x="0.7" y="0.7" width="11" height="13.6" rx="1.8" stroke="currentColor" strokeWidth="1.1" />
      <rect x="14.3" y="0.7" width="11" height="13.6" rx="1.8" stroke="currentColor" strokeWidth="1.1" />
      <rect x="2.8" y="3.5" width="3" height="8" rx="0.5" fill="#A855F7" />
      <rect x="6.8" y="3.5" width="3" height="8" rx="0.5" fill="#EC4899" />
      <rect x="16.4" y="3.5" width="3" height="8" rx="0.5" fill="#818CF8" />
      <rect x="20.4" y="3.5" width="3" height="8" rx="0.5" fill="#14B8A6" />
    </svg>
  );
}

export function MicroFlowIcon({ mode = 'keep_together' }) {
  if (mode === 'continuous' || mode === 'maxfit') {
    return (
      <svg width="26" height="16" viewBox="0 0 26 16" fill="none" aria-hidden="true">
        <rect x="0.7" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
        <rect x="2.3" y="2.8" width="7.6" height="1.8" rx="0.4" fill="currentColor" opacity="0.8" />
        <rect x="2.3" y="6" width="7.6" height="1.8" rx="0.4" fill="#0A84FF" />
        <rect x="2.3" y="9.2" width="7.6" height="1.8" rx="0.4" fill="#F59E0B" />
        <rect x="14.5" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
        <rect x="16.1" y="2.8" width="7.6" height="1.8" rx="0.4" fill="#F59E0B" opacity="0.6" />
      </svg>
    );
  }
  if (mode === 'keep_together' || mode === 'whole') {
    return (
      <svg width="26" height="16" viewBox="0 0 26 16" fill="none" aria-hidden="true">
        <rect x="0.7" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
        <rect x="2.3" y="2.8" width="7.6" height="2" rx="0.4" fill="currentColor" opacity="0.8" />
        <rect x="2.3" y="6" width="7.6" height="2" rx="0.4" fill="#0A84FF" />
        <rect x="14.5" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
        <rect x="16.1" y="2.8" width="7.6" height="2" rx="0.4" fill="#F59E0B" />
      </svg>
    );
  }
  return (
    <svg width="26" height="16" viewBox="0 0 26 16" fill="none" aria-hidden="true">
      <rect x="0.7" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
      <rect x="2.3" y="2.8" width="7.6" height="2" rx="0.4" fill="currentColor" opacity="0.8" />
      <rect x="14.5" y="0.7" width="10.8" height="14.6" rx="1.5" stroke="currentColor" strokeWidth="1.1" />
      <rect x="16.1" y="2.8" width="7.6" height="2" rx="0.4" fill="#0A84FF" />
    </svg>
  );
}
