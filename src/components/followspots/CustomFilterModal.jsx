import React, { useState, useMemo, useRef } from 'react';
import { X, Plus, Upload, Trash2 } from 'lucide-react';
import leeFilters from '../../data/leeFilters.json';
import roscoFilters from '../../data/roscoFilters.json';
import { useLang } from '../../i18n/LangContext.jsx';
import { resizeProjectLogoFile } from '../../utils/storage.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import FrameSwatch from './FrameSwatch.jsx';
import { isFrostItem } from '../../utils/tracking.js';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 56, g: 189, b: 248 };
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

export default function CustomFilterModal({ isOpen, onClose, onSave }) {
  const { t } = useLang();
  const fileRef = useRef(null);
  const [mode, setMode] = useState('single'); // 'single' | 'combo'
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#38BDF8');
  const [filterACode, setFilterACode] = useState('L201');
  const [filterBCode, setFilterBCode] = useState('R119');
  const [refImage, setRefImage] = useState('');
  const [imgError, setImgError] = useState('');

  const allCatalog = useMemo(() => [...leeFilters, ...roscoFilters], []);
  const catalogByCode = useMemo(
    () => new Map(allCatalog.map((g) => [g.code, g])),
    [allCatalog]
  );

  const catalogOptions = useMemo(
    () =>
      allCatalog.map((g) => ({
        value: g.code,
        label: `${g.code} · ${g.name}`,
        dotColor: g.hex,
        dotDiffused: isFrostItem(g)
      })),
    [allCatalog]
  );

  if (!isOpen) return null;

  const gelA = catalogByCode.get(filterACode) || allCatalog[0];
  const gelB = catalogByCode.get(filterBCode) || allCatalog[1];

  const effectiveCode =
    mode === 'combo'
      ? code.trim() || `${gelA?.code || ''}+${gelB?.code || ''}`
      : code.trim();
  const effectiveName =
    mode === 'combo'
      ? name.trim() || `${gelA?.name || ''} + ${gelB?.name || ''}`
      : name.trim() || effectiveCode;
  const effectiveHex = mode === 'combo' ? gelA?.hex || '#C2E0FF' : hex;
  const effectiveHex2 = mode === 'combo' ? gelB?.hex || '#F8FAFC' : '';

  const rgb = hexToRgb(hex);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeProjectLogoFile(file, 96);
      setImgError('');
      setRefImage(dataUrl);
    } catch {
      setImgError('Invalid image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!effectiveCode) return;
    onSave?.({
      code: effectiveCode,
      brand: 'Custom',
      name: effectiveName || effectiveCode,
      hex: effectiveHex,
      hex2: effectiveHex2,
      refImage
    });
    setCode('');
    setName('');
    setRefImage('');
    setImgError('');
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FrameSwatch
              hex={effectiveHex}
              hex2={effectiveHex2}
              refImage={refImage}
              diffused={
                /frost/i.test(effectiveName) ||
                /frost/i.test(effectiveCode) ||
                (mode === 'combo' && (isFrostItem(gelA) || isFrostItem(gelB)))
              }
              sizeClass="w-5 h-5"
            />
            <h2 className="text-sm font-bold text-zinc-100">
              {t('followspots.customModalTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 text-xs">
          <SegmentedControl
            fullWidth
            size="sm"
            value={mode}
            onChange={(val) => setMode(val)}
            options={[
              { value: 'single', label: t('followspots.customModeSingle') },
              { value: 'combo', label: t('followspots.customModeCombo') }
            ]}
          />

          {mode === 'single' ? (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#38BDF8'}
                  onChange={(e) => setHex(e.target.value.toUpperCase())}
                  className="w-8 h-8 bg-transparent border-0 cursor-pointer p-0 shrink-0"
                />
                <div className="flex-1 grid grid-cols-4 gap-1.5">
                  <div>
                    <label className="block text-[9.5px] text-zinc-500 mb-0.5">HEX</label>
                    <input
                      type="text"
                      maxLength={7}
                      value={hex}
                      onChange={(e) => setHex(e.target.value.toUpperCase())}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 font-mono text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                  {[
                    ['R', rgb.r, (v) => setHex(rgbToHex(v, rgb.g, rgb.b))],
                    ['G', rgb.g, (v) => setHex(rgbToHex(rgb.r, v, rgb.b))],
                    ['B', rgb.b, (v) => setHex(rgbToHex(rgb.r, rgb.g, v))]
                  ].map(([lbl, num, onNum]) => (
                    <div key={lbl}>
                      <label className="block text-[9.5px] text-zinc-500 mb-0.5">{lbl}</label>
                      <input
                        type="number"
                        min={0}
                        max={255}
                        value={num}
                        onChange={(e) => onNum(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1 font-mono text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('followspots.filterALabel')}
                </label>
                <SelectPopover
                  searchable
                  size="sm"
                  value={filterACode}
                  onChange={setFilterACode}
                  options={catalogOptions}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('followspots.filterBLabel')}
                </label>
                <SelectPopover
                  searchable
                  size="sm"
                  value={filterBCode}
                  onChange={setFilterBCode}
                  options={catalogOptions}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-4 space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('followspots.customCodePlaceholder')}
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={mode === 'combo' ? `${gelA?.code}+${gelB?.code}` : 'C1'}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
            <div className="col-span-8 space-y-1">
              <label className="block text-[11px] font-semibold text-zinc-400">
                {t('followspots.customNamePlaceholder')}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  mode === 'combo' ? `${gelA?.name} + ${gelB?.name}` : 'Split Frost + Blue'
                }
                className="w-full bg-zinc-950 border border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-400">
              {t('followspots.refImageLabel')}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('projects.uploadLogo')}</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              {refImage && (
                <button
                  type="button"
                  onClick={() => setRefImage('')}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-zinc-950 hover:bg-rose-950/60 border border-zinc-800 text-[11px] text-rose-300"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{t('projects.removeLogo')}</span>
                </button>
              )}
            </div>
            {imgError && <p className="text-[11px] text-rose-400">{imgError}</p>}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300"
          >
            {t('cueSheet.cancel')}
          </button>
          <button
            type="submit"
            disabled={!effectiveCode}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('followspots.saveFilter')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
