import React from 'react';

export default function SegmentedControl({
  value,
  onChange,
  options = [],
  disabled = false,
  size = 'md',
  fullWidth = false,
  className = ''
}) {
  const padClass =
    size === 'stacked'
      ? 'px-1.5 py-1.5 text-[10.5px]'
      : size === 'sm'
        ? 'px-2.5 py-1 text-[11px]'
        : 'px-3 py-1.5 text-xs';

  return (
    <div
      role="group"
      className={`${
        fullWidth ? 'flex w-full' : 'inline-flex'
      } items-center rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 gap-0.5 ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        const activeStyle = opt.activeClass || 'bg-[#0A84FF] text-white shadow-sm';
        return (
          <button
            key={String(opt.value)}
            type="button"
            disabled={disabled || opt.disabled}
            onClick={() => !disabled && !opt.disabled && onChange?.(opt.value)}
            className={`${
              fullWidth
                ? size === 'stacked'
                  ? 'flex-1 min-w-0 text-center'
                  : 'flex-1 text-center'
                : ''
            } ${padClass} rounded-md font-semibold transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
              isActive
                ? activeStyle
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
