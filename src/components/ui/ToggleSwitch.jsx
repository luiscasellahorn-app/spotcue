import React from 'react';

export default function ToggleSwitch({
  checked = false,
  onChange,
  disabled = false,
  tone = 'primary',
  label = null,
  description = null,
  className = ''
}) {
  const isOn = Boolean(checked);
  const trackColor = isOn
    ? tone === 'warning'
      ? 'bg-amber-500'
      : 'bg-[#0A84FF]'
    : 'bg-zinc-800';

  const switchButton = (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!isOn)}
      className={`relative inline-flex w-9 h-5 shrink-0 items-center rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/50 disabled:opacity-40 disabled:cursor-not-allowed ${trackColor}`}
    >
      <span
        className={`inline-block w-4 h-4 rounded-full bg-white shadow transition-transform ${
          isOn ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );

  if (!label) {
    return <span className={className}>{switchButton}</span>;
  }

  return (
    <div
      onClick={() => !disabled && onChange?.(!isOn)}
      className={`flex items-center justify-between gap-4 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-zinc-200">{label}</div>
        {description && (
          <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{description}</div>
        )}
      </div>
      <div onClick={(e) => e.stopPropagation()}>{switchButton}</div>
    </div>
  );
}
