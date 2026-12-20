import React, { useState, useEffect, useRef } from 'react';
import { Trash2, X } from 'lucide-react';

export default function InlineConfirmDelete({
  onConfirm,
  disabled = false,
  label = '',
  confirmLabel = 'Confirm',
  className = ''
}) {
  const [confirming, setConfirming] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!confirming) return;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setConfirming(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setConfirming(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [confirming]);

  if (disabled) return null;

  if (confirming) {
    return (
      <div
        ref={rootRef}
        className={`inline-flex items-center gap-1 bg-rose-950/70 border border-rose-500/40 rounded-md px-1.5 py-0.5 shrink-0 ${className}`}
      >
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onConfirm?.();
          }}
          className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-[10px] font-bold text-white transition-colors"
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="p-0.5 rounded text-zinc-400 hover:text-zinc-100"
          aria-label="Cancel"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className={`inline-flex items-center gap-1 text-zinc-500 hover:text-rose-400 hover:bg-zinc-800/70 rounded p-1 transition-colors shrink-0 ${className}`}
      title={label || confirmLabel}
    >
      <Trash2 className="w-3.5 h-3.5" />
      {label && <span className="text-xs font-medium">{label}</span>}
    </button>
  );
}
