import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { SPOT_ACCENT_PALETTE } from '../../data/defaults.js';
import { useLang } from '../../i18n/LangContext.jsx';

const EXTRA_PRESETS = [
  ...SPOT_ACCENT_PALETTE,
  '#F59E0B',
  '#10B981',
  '#EF4444',
  '#EAB308'
];

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 168, g: 85, b: 247 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Number(n) || 0));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

export default function SpotTagColorPicker({
  value = '#A855F7',
  palette = SPOT_ACCENT_PALETTE,
  disabled = false,
  onChange
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(value);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    setHexDraft(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const updatePos = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.right - 236, window.innerWidth - 244));
      setCoords({ top: rect.bottom + 6, left });
    };
    updatePos();

    const handleOutside = (e) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', updatePos);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', updatePos);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const activePalette = Array.isArray(palette) && palette.length >= 4 ? palette : SPOT_ACCENT_PALETTE;
  const primary4 = activePalette.slice(0, 4);
  const extraPresets = Array.from(
    new Set([...activePalette, ...EXTRA_PRESETS].map((c) => c.toUpperCase()))
  );
  const isCustomColor = !primary4.some((p) => p.toLowerCase() === String(value).toLowerCase());
  const rgb = hexToRgb(value);

  return (
    <div className="h-[31px] flex items-center justify-start gap-2 pl-1.5 pr-1">
      {primary4.map((hex) => {
        const active = String(value).toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            disabled={disabled}
            onClick={() => onChange?.(hex)}
            className={`w-[18px] h-[18px] rounded-full transition-all shrink-0 ${
              active
                ? 'ring-2 ring-white ring-offset-2 ring-offset-zinc-900 opacity-100 scale-105'
                : 'opacity-75 hover:opacity-100 hover:scale-105'
            } disabled:opacity-40`}
            style={{ backgroundColor: hex }}
          />
        );
      })}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        title={t('followspots.moreColorsTitle')}
        className={`w-[18px] h-[18px] rounded-full border flex items-center justify-center transition-all shrink-0 ${
          isCustomColor
            ? 'border-white ring-2 ring-white ring-offset-2 ring-offset-zinc-900 text-white scale-105'
            : 'border-zinc-600 bg-zinc-800/80 hover:border-zinc-400 text-zinc-300'
        } disabled:opacity-40`}
        style={isCustomColor ? { backgroundColor: value } : undefined}
      >
        <Plus className="w-3 h-3" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            data-spotcue-select-portal="true"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999
            }}
            className="w-[236px] rounded-xl bg-zinc-900 border border-zinc-700 shadow-2xl p-3 space-y-3 text-xs"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {t('followspots.moreColorsTitle')}
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {extraPresets.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange?.(hex)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    String(value).toLowerCase() === hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            {/* Color Well + HEX */}
            <div className="flex items-center gap-2 pt-1 border-t border-zinc-800">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#A855F7'}
                onChange={(e) => onChange?.(e.target.value.toUpperCase())}
                className="w-7 h-7 bg-transparent border-0 cursor-pointer p-0 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <label className="block text-[9.5px] font-semibold text-zinc-500 uppercase">
                  HEX
                </label>
                <input
                  type="text"
                  maxLength={7}
                  value={hexDraft}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setHexDraft(next);
                    if (/^#[0-9A-F]{6}$/.test(next)) {
                      onChange?.(next);
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 font-mono text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            </div>

            {/* R / G / B inputs */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                ['R', rgb.r, (v) => onChange?.(rgbToHex(v, rgb.g, rgb.b))],
                ['G', rgb.g, (v) => onChange?.(rgbToHex(rgb.r, v, rgb.b))],
                ['B', rgb.b, (v) => onChange?.(rgbToHex(rgb.r, rgb.g, v))]
              ].map(([lbl, num, onNum]) => (
                <div key={lbl}>
                  <label className="block text-[9.5px] font-semibold text-zinc-500 mb-0.5">
                    {lbl}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={num}
                    onChange={(e) => onNum(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-1.5 py-1 font-mono text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
