import React, { useState, useEffect } from 'react';
import {
  GripVertical,
  Plus,
  Copy,
  UserPlus,
  Check
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { SPOT_ACCENT_PALETTE } from '../../data/defaults.js';
import { generateId } from '../../utils/storage.js';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { formatIntensityValue } from '../../utils/intensity.js';
import SelectPopover from '../ui/SelectPopover.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import GelCatalogGrid3Col from './GelCatalogGrid3Col.jsx';

function renumberBoomerangSlots(frames) {
  let fNum = 1;
  return frames.map((frame, idx) => {
    if (idx === 0 && (frame.brand === 'Open' || frame.slot === 'Open')) {
      return { ...frame, slot: 'Open' };
    }
    const slot = `F${fNum}`;
    fNum += 1;
    return { ...frame, slot };
  });
}

export default function SpotsBoomerangTab({
  project,
  operators = [],
  focusSpotId = null,
  isReadOnly,
  onUpdateProject,
  onJumpToCrew
}) {
  const { t, resolveBeamSize } = useLang();
  const spots = project.spots || [];

  const [selectedSpotId, setSelectedSpotId] = useState(() => focusSpotId || spots[0]?.id || null);

  useEffect(() => {
    if (focusSpotId) {
      setSelectedSpotId(focusSpotId);
    }
  }, [focusSpotId]);

  const [newBeamCode, setNewBeamCode] = useState('');
  const [newBeamLabel, setNewBeamLabel] = useState('');
  const [customFilterOpen, setCustomFilterOpen] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [customHex, setCustomHex] = useState('#38BDF8');
  const [confirmCopyAll, setConfirmCopyAll] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [defaultsAppliedFeedback, setDefaultsAppliedFeedback] = useState(false);
  const [dragSpotId, setDragSpotId] = useState(null);
  const [dragBeamIdx, setDragBeamIdx] = useState(null);
  const [dragFrameIdx, setDragFrameIdx] = useState(null);

  const selectedSpot = spots.find((s) => s.id === selectedSpotId) || spots[0] || null;
  const opById = new Map(operators.map((o) => [o.id, o]));

  const countCuesForSpot = (spotId) =>
    (project.cues || []).filter((c) => {
      const act = c.spots?.[spotId];
      return act && (act.cmd || act.target || act.pos || act.intensity || act.color);
    }).length;

  const updateSpot = (spotId, patch) => {
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) => (s.id === spotId ? { ...s, ...patch } : s))
    }));
  };

  const handleDeleteSpot = (spotId) => {
    if (spots.length <= 1) return;
    onUpdateProject((proj) => {
      const nextSpots = (proj.spots || []).filter((s) => s.id !== spotId);
      const nextCues = (proj.cues || []).map((c) => {
        if (!c.spots || !c.spots[spotId]) return c;
        const copy = { ...c.spots };
        delete copy[spotId];
        return { ...c, spots: copy };
      });
      return { ...proj, spots: nextSpots, cues: nextCues };
    });
    if (selectedSpotId === spotId) {
      const remaining = spots.filter((s) => s.id !== spotId);
      setSelectedSpotId(remaining[0]?.id || null);
    }
  };

  const reorderSpots = (draggedId, targetId) => {
    if (!draggedId || !targetId || draggedId === targetId) return;
    onUpdateProject((proj) => {
      const list = [...(proj.spots || [])];
      const fromIdx = list.findIndex((s) => s.id === draggedId);
      const toIdx = list.findIndex((s) => s.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return proj;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...proj, spots: list };
    });
  };

  // Beam size handlers
  const handleAddBeamSize = (e) => {
    e.preventDefault();
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;

    const dup = (project.beamSizes || []).some((b) => {
      const item = resolveBeamSize(b, project.beamSizes);
      return (
        item.code.toLowerCase() === finalCode.toLowerCase() ||
        item.label.toLowerCase() === finalLabel.toLowerCase()
      );
    });
    if (dup) {
      setNewBeamCode('');
      setNewBeamLabel('');
      return;
    }
    onUpdateProject((proj) => ({
      ...proj,
      beamSizes: [...(proj.beamSizes || []), { code: finalCode, label: finalLabel }]
    }));
    setNewBeamCode('');
    setNewBeamLabel('');
  };

  const reorderBeamSize = (fromIdx, toIdx) => {
    if (isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    const list = [...(project.beamSizes || [])];
    if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) return;
    const [m] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, m);
    onUpdateProject((proj) => ({ ...proj, beamSizes: list }));
  };

  const deleteBeamSize = (idx) => {
    const list = [...(project.beamSizes || [])];
    list.splice(idx, 1);
    onUpdateProject((proj) => ({ ...proj, beamSizes: list }));
  };

  // Boomerang handlers
  const handleAddGelToBoomerang = (gel) => {
    if (!selectedSpot || isReadOnly) return;
    const frames = [...(selectedSpot.frames || [])];
    const newFrame = {
      id: generateId(),
      slot: 'F1',
      code: gel.code,
      brand: gel.brand,
      name: gel.name,
      hex: gel.hex
    };
    const renumbered = renumberBoomerangSlots([...frames, newFrame]);
    updateSpot(selectedSpot.id, { frames: renumbered });
  };

  const handleAddCustomFilter = (e) => {
    e.preventDefault();
    if (!selectedSpot || !customCode.trim()) return;
    handleAddGelToBoomerang({
      code: customCode.trim(),
      brand: 'Custom',
      name: customName.trim() || customCode.trim(),
      hex: customHex
    });
    setCustomCode('');
    setCustomName('');
    setCustomFilterOpen(false);
  };

  const reorderFrame = (fromIdx, toIdx) => {
    if (!selectedSpot || isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    const frames = [...(selectedSpot.frames || [])];
    if (fromIdx < 0 || fromIdx >= frames.length || toIdx < 0 || toIdx >= frames.length) return;
    if (frames[0]?.brand === 'Open' && (fromIdx === 0 || toIdx === 0)) return;
    const [m] = frames.splice(fromIdx, 1);
    frames.splice(toIdx, 0, m);
    updateSpot(selectedSpot.id, { frames: renumberBoomerangSlots(frames) });
  };

  const deleteFrame = (idx) => {
    if (!selectedSpot) return;
    const frames = [...(selectedSpot.frames || [])];
    frames.splice(idx, 1);
    updateSpot(selectedSpot.id, { frames: renumberBoomerangSlots(frames) });
  };

  const handleCopyBoomerangToAll = () => {
    if (!selectedSpot) return;
    const sourceFrames = selectedSpot.frames || [];
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) =>
        s.id === selectedSpot.id
          ? s
          : {
              ...s,
              frames: sourceFrames.map((f) => ({ ...f, id: generateId() }))
            }
      )
    }));
    setConfirmCopyAll(false);
    setCopiedFeedback(true);
    setTimeout(() => setCopiedFeedback(false), 1800);
  };

  const operatorOptions = [
    { value: '', label: `— ${t('followspots.unassignedOp')} —` },
    ...operators.map((op) => {
      const bday = isBirthdayUpcoming(op.birthday) ? ' 🎂' : '';
      const label = op.callsign ? `${op.name} ("${op.callsign}")` : op.name;
      return { value: op.id, label: `${label}${bday}`, sublabel: op.preferredBooth || '' };
    })
  ];

  const defaultIntOptions = [
    { value: '', label: t('followspots.noneDefault') },
    ...['100', '75', '50', '25'].map((val) => ({
      value: val,
      label: formatIntensityValue(val, project.intensityFormat || 'off_full')
    }))
  ];

  const defaultSizeOptions = [
    { value: '', label: t('followspots.noneDefault') },
    ...(project.beamSizes || []).map((sz) => {
      const item = resolveBeamSize(sz, project.beamSizes);
      return { value: item.value, label: `${item.code} · ${item.label}` };
    })
  ];

  const defaultColorOptions = [
    { value: '', label: t('followspots.noneDefault') },
    ...(selectedSpot?.frames || []).map((f) => {
      const showCode = f.code.trim().toLowerCase() !== f.slot.trim().toLowerCase();
      return {
        value: f.code,
        label: showCode ? `${f.slot} · ${f.code} (${f.name})` : `${f.slot} (${f.name})`,
        dotColor: f.hex
      };
    })
  ];

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden w-full">
      {/* Left Master Rail: Followspots list + Beam Sizes */}
      <aside className="w-full lg:w-[310px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-4 space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('followspots.listTitle')} ({spots.length})
            </h2>
          </div>

          <div className="space-y-2">
            {spots.map((spot) => {
              const isSelected = selectedSpot?.id === spot.id;
              const op = spot.operatorId ? opById.get(spot.operatorId) : null;
              const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;
              const cueCount = countCuesForSpot(spot.id);

              return (
                <div
                  key={spot.id}
                  draggable={!isReadOnly}
                  onDragStart={() => setDragSpotId(spot.id)}
                  onDragOver={(e) => {
                    if (!isReadOnly) e.preventDefault();
                  }}
                  onDrop={() => {
                    if (!isReadOnly && dragSpotId) reorderSpots(dragSpotId, spot.id);
                    setDragSpotId(null);
                  }}
                  onClick={() => setSelectedSpotId(spot.id)}
                  className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-zinc-600 mt-0.5 shrink-0 cursor-grab" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: spot.accent }}
                          />
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {spot.name}
                          </span>
                          {spot.location && (
                            <span className="text-[11px] text-zinc-400 truncate">
                              · {spot.location}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1.5 flex-wrap pl-4">
                          <span>
                            {op ? op.callsign || op.name : t('followspots.unassignedOp')}
                          </span>
                          {bdaySoon && (
                            <span title={t('followspots.birthdaySoon')}>🎂</span>
                          )}
                          <span>·</span>
                          <span className="font-mono text-zinc-500">
                            {t('followspots.cuesCount', { count: cueCount })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      <InlineConfirmDelete
                        disabled={isReadOnly || spots.length <= 1}
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() => handleDeleteSpot(spot.id)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Beam Sizes / Iris */}
        <div className="pt-4 border-t border-zinc-800 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            {t('followspots.beamSizesTitle')}
          </h3>
          <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-60 overflow-y-auto">
            {(project.beamSizes || []).map((sz, idx) => {
              const item = resolveBeamSize(sz, project.beamSizes);
              return (
                <div
                  key={`${item.code}-${idx}`}
                  draggable={!isReadOnly}
                  onDragStart={() => setDragBeamIdx(idx)}
                  onDragOver={(e) => {
                    if (!isReadOnly) e.preventDefault();
                  }}
                  onDrop={() => {
                    reorderBeamSize(dragBeamIdx, idx);
                    setDragBeamIdx(null);
                  }}
                  onDragEnd={() => setDragBeamIdx(null)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                    dragBeamIdx === idx ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {!isReadOnly && (
                      <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                    )}
                    <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700/80 text-zinc-100 shrink-0">
                      {item.code}
                    </span>
                    <span className="text-zinc-300 truncate">{item.label}</span>
                  </div>
                  <InlineConfirmDelete
                    disabled={isReadOnly}
                    confirmLabel={t('cueSheet.confirm')}
                    onConfirm={() => deleteBeamSize(idx)}
                  />
                </div>
              );
            })}
          </div>

          {!isReadOnly && (
            <form onSubmit={handleAddBeamSize} className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={6}
                value={newBeamCode}
                onChange={(e) => setNewBeamCode(e.target.value.toUpperCase())}
                placeholder={t('followspots.beamCodePlaceholder')}
                className="w-16 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
              <input
                type="text"
                value={newBeamLabel}
                onChange={(e) => setNewBeamLabel(e.target.value)}
                placeholder={t('followspots.addBeamPlaceholder')}
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>{t('followspots.add').replace(/^\+\s*/, '')}</span>
              </button>
            </form>
          )}
        </div>
      </aside>

      {/* Right Detail Pane: Technical Sheet + Boomerang + 3-col Offline Catalog */}
      <div className="flex-1 min-w-0 overflow-y-auto p-5">
        {selectedSpot && (
          <div className="max-w-4xl space-y-5">
            {/* Technical Sheet */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: selectedSpot.accent }}
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  {t('followspots.technicalSheet')} — {selectedSpot.name}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.nameId')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={selectedSpot.name}
                    onChange={(e) => updateSpot(selectedSpot.id, { name: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.boothPosition')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={selectedSpot.location || ''}
                    onChange={(e) => updateSpot(selectedSpot.id, { location: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.fixtureModel')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={selectedSpot.fixtureModel || ''}
                    onChange={(e) => updateSpot(selectedSpot.id, { fixtureModel: e.target.value })}
                    placeholder="e.g. Robert Juliat Cyrano 2500W"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.lensOptics')}
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={selectedSpot.lensSetup || ''}
                    onChange={(e) => updateSpot(selectedSpot.id, { lensSetup: e.target.value })}
                    placeholder="e.g. Short Throw 7°–14.5° · Soft Frost F5"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>

                <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.throwDistance')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.throwDistance || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { throwDistance: e.target.value })}
                      placeholder="e.g. 32 m"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.trimHeight')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.trimHeight || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { trimHeight: e.target.value })}
                      placeholder="e.g. 12.5 m"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.beamAngle')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.beamAngle || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { beamAngle: e.target.value })}
                      placeholder="e.g. 24°"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.intercomChannel')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.intercomChannel || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { intercomChannel: e.target.value })}
                      placeholder="e.g. Ch A"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.assignedOperator')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <SelectPopover
                      className="flex-1 min-w-0"
                      disabled={isReadOnly}
                      value={selectedSpot.operatorId || ''}
                      onChange={(val) => updateSpot(selectedSpot.id, { operatorId: val })}
                      options={operatorOptions}
                    />
                    <button
                      type="button"
                      onClick={onJumpToCrew}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{t('followspots.addCrewShortcut').replace(/^\+\s*/, '')}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.columnAccent')}
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {SPOT_ACCENT_PALETTE.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => updateSpot(selectedSpot.id, { accent: hex })}
                        className={`w-5 h-5 rounded-full border-2 transition-transform ${
                          selectedSpot.accent === hex
                            ? 'border-white scale-110'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <label className="inline-flex items-center gap-1 text-[10px] text-zinc-400 cursor-pointer ml-1">
                      <input
                        type="color"
                        disabled={isReadOnly}
                        value={selectedSpot.accent}
                        onChange={(e) => updateSpot(selectedSpot.id, { accent: e.target.value })}
                        className="w-5 h-5 bg-transparent border-0 cursor-pointer p-0"
                      />
                      <span>{t('followspots.customColor')}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-xs">
                <label className="block text-[11px] font-semibold text-zinc-400">
                  {t('followspots.boothNotes')}
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={selectedSpot.boothNotes || ''}
                  onChange={(e) => updateSpot(selectedSpot.id, { boothNotes: e.target.value })}
                  placeholder={t('followspots.boothNotesPlaceholder')}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              {/* Default Cue Values (Auto-fill) */}
              <div className="border-t border-zinc-800 pt-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    {t('followspots.defaultsTitle')}
                  </h3>
                  {!isReadOnly && (
                    <button
                      type="button"
                      disabled={spots.length <= 1}
                      onClick={() => {
                        const defPatch = {
                          defaultIntensity: selectedSpot.defaultIntensity ?? '100',
                          defaultSize: selectedSpot.defaultSize ?? 'Half Body',
                          defaultColor: selectedSpot.defaultColor ?? 'Open'
                        };
                        onUpdateProject((proj) => ({
                          ...proj,
                          spots: (proj.spots || []).map((s) => ({ ...s, ...defPatch }))
                        }));
                        setDefaultsAppliedFeedback(true);
                        setTimeout(() => setDefaultsAppliedFeedback(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 disabled:opacity-40"
                    >
                      {defaultsAppliedFeedback ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">{t('followspots.defaultsApplied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t('followspots.applyDefaultsAll')}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.defaultInt')}
                    </label>
                    <SelectPopover
                      disabled={isReadOnly}
                      value={selectedSpot.defaultIntensity ?? '100'}
                      onChange={(val) => updateSpot(selectedSpot.id, { defaultIntensity: val })}
                      options={defaultIntOptions}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.defaultSize')}
                    </label>
                    <SelectPopover
                      disabled={isReadOnly}
                      value={selectedSpot.defaultSize ?? 'Half Body'}
                      onChange={(val) => updateSpot(selectedSpot.id, { defaultSize: val })}
                      options={defaultSizeOptions}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.defaultColor')}
                    </label>
                    <SelectPopover
                      disabled={isReadOnly}
                      value={selectedSpot.defaultColor ?? 'Open'}
                      onChange={(val) => updateSpot(selectedSpot.id, { defaultColor: val })}
                      options={defaultColorOptions}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Boomerang Rack */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  {t('followspots.boomerangTitle')} — {selectedSpot.name} ({selectedSpot.frames?.length || 0})
                </h3>

                {!isReadOnly && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCustomFilterOpen((o) => !o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t('followspots.addCustomFilter').replace(/^\+\s*/, '')}</span>
                    </button>

                    {confirmCopyAll ? (
                      <div className="flex items-center gap-1.5 bg-zinc-950 border border-[#0A84FF]/40 rounded px-2 py-0.5 text-[11px]">
                        <span className="text-zinc-300">{t('followspots.confirmCopyAll')}</span>
                        <button
                          type="button"
                          onClick={handleCopyBoomerangToAll}
                          className="px-2 py-0.5 rounded bg-[#0A84FF] text-white font-semibold"
                        >
                          {t('cueSheet.confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCopyAll(false)}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300"
                        >
                          {t('cueSheet.cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={spots.length <= 1}
                        onClick={() => setConfirmCopyAll(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 disabled:opacity-40"
                      >
                        {copiedFeedback ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">{t('followspots.copiedSuccess')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{t('followspots.copyBoomerangAll')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {customFilterOpen && !isReadOnly && (
                <form
                  onSubmit={handleAddCustomFilter}
                  className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 flex flex-wrap items-center gap-2 text-xs"
                >
                  <input
                    type="color"
                    value={customHex}
                    onChange={(e) => setCustomHex(e.target.value)}
                    className="w-7 h-7 bg-transparent border-0 cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                    placeholder={t('followspots.customCodePlaceholder')}
                    className="w-28 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 font-mono text-xs text-zinc-100"
                  />
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={t('followspots.customNamePlaceholder')}
                    className="flex-1 min-w-[140px] bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
                  >
                    {t('followspots.saveFilter')}
                  </button>
                </form>
              )}

              <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden">
                {(selectedSpot.frames || []).map((frame, idx) => {
                  const isOpenSlot = frame.brand === 'Open' && idx === 0;
                  return (
                    <div
                      key={frame.id}
                      draggable={!isReadOnly && !isOpenSlot}
                      onDragStart={() => !isOpenSlot && setDragFrameIdx(idx)}
                      onDragOver={(e) => {
                        if (!isReadOnly && !isOpenSlot) e.preventDefault();
                      }}
                      onDrop={() => {
                        reorderFrame(dragFrameIdx, idx);
                        setDragFrameIdx(null);
                      }}
                      onDragEnd={() => setDragFrameIdx(null)}
                      className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                        dragFrameIdx === idx ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {!isReadOnly && !isOpenSlot ? (
                          <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                        ) : (
                          <span className="w-3.5 shrink-0" />
                        )}
                        <span
                          className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: frame.hex }}
                        />
                        <span className="font-mono font-black text-zinc-100 w-10 shrink-0">
                          {frame.slot}
                        </span>
                        {frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase() && (
                          <span className="font-mono text-zinc-400 shrink-0">
                            {frame.code}
                          </span>
                        )}
                        <span className="text-zinc-300 truncate">{frame.name}</span>
                        {frame.brand !== 'Open' && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400 shrink-0">
                            {frame.brand}
                          </span>
                        )}
                      </div>

                      <InlineConfirmDelete
                        disabled={isReadOnly || isOpenSlot}
                        confirmLabel={t('cueSheet.confirm')}
                        onConfirm={() => deleteFrame(idx)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Offline Catalog 3-Column Grid */}
            <GelCatalogGrid3Col
              disabled={isReadOnly}
              onAddGel={handleAddGelToBoomerang}
            />
          </div>
        )}
      </div>
    </div>
  );
}
