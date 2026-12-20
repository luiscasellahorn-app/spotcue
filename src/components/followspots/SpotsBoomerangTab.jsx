import React, { useState, useEffect, useMemo } from 'react';
import {
  GripVertical,
  Plus,
  Copy,
  Check,
  Star
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { formatIntensityValue } from '../../utils/intensity.js';
import SelectPopover from '../ui/SelectPopover.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import GelCatalogGrid3Col from './GelCatalogGrid3Col.jsx';
import FrameSwatch from './FrameSwatch.jsx';
import SpotTagColorPicker from './SpotTagColorPicker.jsx';
import CustomFilterModal from './CustomFilterModal.jsx';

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
  onAddSpot,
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
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [confirmCopyAll, setConfirmCopyAll] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [beamCopiedFeedback, setBeamCopiedFeedback] = useState(false);
  const [defaultsAppliedFeedback, setDefaultsAppliedFeedback] = useState(false);
  const [dragSpotId, setDragSpotId] = useState(null);
  const [dragBeamIdx, setDragBeamIdx] = useState(null);
  const [dragFrameIdx, setDragFrameIdx] = useState(null);
  const [dropZoneActive, setDropZoneActive] = useState(null); // 'boomerang' | 'beams' | null

  const selectedSpot = spots.find((s) => s.id === selectedSpotId) || spots[0] || null;
  const opById = new Map(operators.map((o) => [o.id, o]));

  const showBeamLibrary = project.beamSizes || [];
  const beamNumericShortcuts = project.beamNumericShortcuts !== false;
  const customGels = project.customGels || [];

  const spotBeamSizes = useMemo(() => {
    if (!selectedSpot) return showBeamLibrary;
    return Array.isArray(selectedSpot.beamSizes) && selectedSpot.beamSizes.length > 0
      ? selectedSpot.beamSizes
      : showBeamLibrary;
  }, [selectedSpot, showBeamLibrary]);

  // Live Sync Status across all followspots
  const boomerangSynced = useMemo(() => {
    if (spots.length <= 1) return true;
    const sig = (sp) =>
      (sp.frames || [])
        .map((f) => `${String(f.code || '').trim().toLowerCase()}|${String(f.brand || '').trim().toLowerCase()}`)
        .join(',');
    const first = sig(spots[0]);
    return spots.every((sp) => sig(sp) === first);
  }, [spots]);

  const beamsSynced = useMemo(() => {
    if (spots.length <= 1) return true;
    const sig = (sp) => {
      const list = Array.isArray(sp.beamSizes) && sp.beamSizes.length > 0 ? sp.beamSizes : showBeamLibrary;
      return list
        .map((b) => resolveBeamSize(b, showBeamLibrary).code.trim().toLowerCase())
        .join(',');
    };
    const first = sig(spots[0]);
    return spots.every((sp) => sig(sp) === first);
  }, [spots, showBeamLibrary, resolveBeamSize]);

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

  // --- Per-Spot Beam Size Handlers ---
  const assignBeamSizeToSpot = (beamItem) => {
    if (!selectedSpot || isReadOnly) return;
    const item = resolveBeamSize(beamItem, showBeamLibrary);
    const current = [...spotBeamSizes];
    const already = current.some(
      (b) => resolveBeamSize(b, showBeamLibrary).code.toLowerCase() === item.code.toLowerCase()
    );
    if (already) return;
    const nextList = [...current, { code: item.code, label: item.value }];
    const patch = { beamSizes: nextList };
    if (nextList.length === 1) {
      patch.defaultSize = item.value;
    }
    updateSpot(selectedSpot.id, patch);
  };

  const handleAddBeamSize = (e) => {
    e.preventDefault();
    if (!selectedSpot || isReadOnly) return;
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;

    onUpdateProject((proj) => {
      const lib = [...(proj.beamSizes || [])];
      const existsInLib = lib.some((b) => {
        const item = resolveBeamSize(b, lib);
        return (
          item.code.toLowerCase() === finalCode.toLowerCase() ||
          item.label.toLowerCase() === finalLabel.toLowerCase()
        );
      });
      const nextLib = existsInLib ? lib : [...lib, { code: finalCode, label: finalLabel }];

      const nextSpots = (proj.spots || []).map((sp) => {
        if (sp.id !== selectedSpot.id) return sp;
        const curSpotList = Array.isArray(sp.beamSizes) && sp.beamSizes.length > 0 ? [...sp.beamSizes] : [...lib];
        const existsInSpot = curSpotList.some(
          (b) => resolveBeamSize(b, nextLib).code.toLowerCase() === finalCode.toLowerCase()
        );
        const updatedSpotList = existsInSpot
          ? curSpotList
          : [...curSpotList, { code: finalCode, label: finalLabel }];
        return {
          ...sp,
          beamSizes: updatedSpotList,
          defaultSize: updatedSpotList.length === 1 ? finalLabel : sp.defaultSize
        };
      });

      return { ...proj, beamSizes: nextLib, spots: nextSpots };
    });

    setNewBeamCode('');
    setNewBeamLabel('');
  };

  const reorderSpotBeamSize = (fromIdx, toIdx) => {
    if (!selectedSpot || isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    const list = [...spotBeamSizes];
    if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) return;
    const [m] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, m);
    updateSpot(selectedSpot.id, { beamSizes: list });
  };

  const removeSpotBeamSize = (idx) => {
    if (!selectedSpot || isReadOnly || spotBeamSizes.length <= 1) return;
    const list = [...spotBeamSizes];
    const [removed] = list.splice(idx, 1);
    if (list.length === 0) return;

    const removedRes = resolveBeamSize(removed, showBeamLibrary);
    const activeRes = resolveBeamSize(selectedSpot.defaultSize || '', showBeamLibrary);
    const firstRes = resolveBeamSize(list[0], showBeamLibrary);

    const patch = { beamSizes: list };
    if (list.length === 1 || removedRes.value.toLowerCase() === activeRes.value.toLowerCase()) {
      patch.defaultSize = firstRes.value;
    }
    updateSpot(selectedSpot.id, patch);
  };

  const deleteCustomBeamFromLibrary = (idx) => {
    if (isReadOnly) return;
    const list = [...showBeamLibrary];
    if (list.length <= 1) return;
    const [removed] = list.splice(idx, 1);
    const removedCode = resolveBeamSize(removed, showBeamLibrary).code.toLowerCase();

    onUpdateProject((proj) => ({
      ...proj,
      beamSizes: list,
      spots: (proj.spots || []).map((sp) => {
        const spList = (sp.beamSizes || []).filter(
          (b) => resolveBeamSize(b, list).code.toLowerCase() !== removedCode
        );
        const finalSpList = spList.length > 0 ? spList : [list[0]];
        const activeCode = resolveBeamSize(sp.defaultSize || '', list).code.toLowerCase();
        const nextDefault =
          finalSpList.length === 1 || activeCode === removedCode
            ? resolveBeamSize(finalSpList[0], list).value
            : sp.defaultSize;
        return { ...sp, beamSizes: finalSpList, defaultSize: nextDefault };
      })
    }));
  };

  const handleApplyBeamSizesToAll = () => {
    if (!selectedSpot || isReadOnly) return;
    const sourceSizes = spotBeamSizes.map((b) => ({
      code: String(b.code || ''),
      label: String(b.label || b.code || '')
    }));
    const validCodes = new Set(
      sourceSizes.map((b) => resolveBeamSize(b, showBeamLibrary).code.toLowerCase())
    );
    const fallbackVal = resolveBeamSize(sourceSizes[0], showBeamLibrary).value;

    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((sp) => {
        const spDefaultCode = resolveBeamSize(sp.defaultSize || '', showBeamLibrary).code.toLowerCase();
        const nextDefault = validCodes.has(spDefaultCode) ? sp.defaultSize : fallbackVal;
        return {
          ...sp,
          beamSizes: sourceSizes.map((b) => ({ ...b })),
          defaultSize: sourceSizes.length === 1 ? fallbackVal : nextDefault
        };
      })
    }));
    setBeamCopiedFeedback(true);
    setTimeout(() => setBeamCopiedFeedback(false), 1800);
  };

  // --- Boomerang Handlers ---
  const handleAddGelToBoomerang = (gel) => {
    if (!selectedSpot || isReadOnly) return;
    const frames = [...(selectedSpot.frames || [])];
    const newFrame = {
      id: generateId(),
      slot: 'F1',
      code: gel.code,
      brand: gel.brand || 'Custom',
      name: gel.name || gel.code,
      hex: gel.hex || '#FFFFFF',
      ...(gel.hex2 ? { hex2: gel.hex2 } : {}),
      ...(gel.refImage ? { refImage: gel.refImage } : {})
    };
    const renumbered = renumberBoomerangSlots([...frames, newFrame]);
    const patch = { frames: renumbered };
    if (renumbered.length === 1) {
      patch.defaultColor = renumbered[0].code;
    }
    updateSpot(selectedSpot.id, patch);
  };

  const handleSaveCustomFilter = (gelData) => {
    if (!selectedSpot || isReadOnly) return;
    const newGel = {
      id: generateId(),
      code: gelData.code,
      brand: 'Custom',
      name: gelData.name,
      hex: gelData.hex,
      ...(gelData.hex2 ? { hex2: gelData.hex2 } : {}),
      ...(gelData.refImage ? { refImage: gelData.refImage } : {})
    };

    onUpdateProject((proj) => {
      const existingCustom = Array.isArray(proj.customGels) ? proj.customGels : [];
      const exists = existingCustom.some(
        (g) => g.code.trim().toLowerCase() === newGel.code.trim().toLowerCase()
      );
      const nextCustomGels = exists ? existingCustom : [newGel, ...existingCustom];

      return {
        ...proj,
        customGels: nextCustomGels,
        spots: (proj.spots || []).map((sp) => {
          if (sp.id !== selectedSpot.id) return sp;
          const nextFrame = { ...newGel, id: generateId(), slot: 'F1' };
          const renumbered = renumberBoomerangSlots([...(sp.frames || []), nextFrame]);
          return {
            ...sp,
            frames: renumbered,
            defaultColor: renumbered.length === 1 ? renumbered[0].code : sp.defaultColor
          };
        })
      };
    });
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
    const [removed] = frames.splice(idx, 1);
    const renumbered = renumberBoomerangSlots(frames);
    const patch = { frames: renumbered };
    const removedCode = String(removed?.code || '').trim().toLowerCase();
    const activeCode = String(selectedSpot.defaultColor || '').trim().toLowerCase();
    if (renumbered.length <= 1 || (removedCode && removedCode === activeCode)) {
      patch.defaultColor = renumbered[0]?.code || 'Open';
    }
    updateSpot(selectedSpot.id, patch);
  };

  const handleCopyBoomerangToAll = () => {
    if (!selectedSpot) return;
    const sourceFrames = selectedSpot.frames || [];
    const validCodes = new Set(sourceFrames.map((f) => String(f.code || '').trim().toLowerCase()));
    const fallbackColor = sourceFrames[0]?.code || 'Open';

    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) =>
        s.id === selectedSpot.id
          ? s
          : {
              ...s,
              frames: sourceFrames.map((f) => ({ ...f, id: generateId() })),
              defaultColor: validCodes.has(String(s.defaultColor || '').trim().toLowerCase())
                ? s.defaultColor
                : fallbackColor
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
    ...spotBeamSizes.map((sz) => {
      const item = resolveBeamSize(sz, showBeamLibrary);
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

  const assignedBeamCodeSet = new Set(
    spotBeamSizes.map((b) => resolveBeamSize(b, showBeamLibrary).code.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden w-full">
      {/* Left Master Rail: Followspots list ONLY + Bottom + Followspot slot */}
      <aside className="w-full lg:w-[270px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-4 space-y-2.5">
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

          {!isReadOnly && onAddSpot && (
            <button
              type="button"
              onClick={onAddSpot}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-[#0A84FF] bg-zinc-950/40 hover:bg-[#0A84FF]/10 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>{t('followspots.addSpot')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Right Detail Pane */}
      <div className="flex-1 min-w-0 overflow-y-auto p-5">
        {selectedSpot && (
          <div className="max-w-5xl space-y-5">
            {/* 1. Compact Technical Sheet & Defaults */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="border-b border-zinc-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: selectedSpot.accent }}
                  />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                    {t('followspots.technicalSheet')} — {selectedSpot.name}
                  </h2>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5 pl-5">
                  {t('followspots.techSheetTip')}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {/* Row 1: Name (2) + Position (3) + Fixture Model (4) + Tag Color 4+Plus (3) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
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

                  <div className="sm:col-span-3 space-y-1">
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

                  <div className="sm:col-span-4 space-y-1">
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

                  <div className="sm:col-span-3 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.columnAccent')}
                    </label>
                    <SpotTagColorPicker
                      disabled={isReadOnly}
                      value={selectedSpot.accent}
                      onChange={(hex) => updateSpot(selectedSpot.id, { accent: hex })}
                    />
                  </div>
                </div>

                {/* Row 2: Optics (4) + Throw (3) + Trim (3) + Angle (2) */}
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                  <div className="col-span-2 sm:col-span-4 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.lensOptics')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.lensSetup || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { lensSetup: e.target.value })}
                      placeholder="e.g. 7°–14.5° · Soft Frost"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1">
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
                  <div className="sm:col-span-3 space-y-1">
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
                  <div className="sm:col-span-2 space-y-1">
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
                </div>

                {/* Row 3: Assigned Operator (5) + General Notes (7) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5 space-y-1">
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
                        <Plus className="w-3.5 h-3.5 text-[#0A84FF]" />
                        <span>{t('followspots.addCrewShortcut')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-7 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.spotNotesLabel')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={selectedSpot.boothNotes || ''}
                      onChange={(e) => updateSpot(selectedSpot.id, { boothNotes: e.target.value })}
                      placeholder={t('followspots.spotNotesPlaceholder')}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>
              </div>

              {/* Default Cue Values (Auto-fill) */}
              <div className="border-t border-zinc-800 pt-3 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.defaultsTitle')}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {t('followspots.defaultsTip')}
                    </p>
                  </div>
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

            {/* 2. Dual-Column Boomerang: Library (Left) -> Assigned (Right) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.boomerangTitle')} — {selectedSpot.name} ({selectedSpot.frames?.length || 0})
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                        boomerangSynced
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      }`}
                    >
                      <span>
                        {boomerangSynced
                          ? `✓ ${t('followspots.syncedAllSpots')}`
                          : t('followspots.customPerSpot')}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.boomerangTip')}
                  </p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2 flex-wrap">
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
                            <span>{t('followspots.applyListAll')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Color Library */}
                <div className="lg:col-span-7">
                  <GelCatalogGrid3Col
                    compact
                    disabled={isReadOnly}
                    loadedFrames={selectedSpot.frames || []}
                    customGels={customGels}
                    onOpenCustomModal={() => setCustomModalOpen(true)}
                    onAddGel={handleAddGelToBoomerang}
                  />
                </div>

                {/* Right Column: Assigned to Followspot */}
                <div
                  onDragOver={(e) => {
                    if (!isReadOnly && e.dataTransfer.types.includes('application/x-spotcue-gel')) {
                      e.preventDefault();
                      setDropZoneActive('boomerang');
                    }
                  }}
                  onDragLeave={() => setDropZoneActive(null)}
                  onDrop={(e) => {
                    setDropZoneActive(null);
                    if (isReadOnly) return;
                    const raw = e.dataTransfer.getData('application/x-spotcue-gel');
                    if (raw) {
                      e.preventDefault();
                      try {
                        const gel = JSON.parse(raw);
                        if (gel?.code) handleAddGelToBoomerang(gel);
                      } catch {}
                    }
                  }}
                  className={`lg:col-span-5 lg:border-l lg:border-zinc-800 lg:pl-4 space-y-2.5 rounded-lg transition-colors ${
                    dropZoneActive === 'boomerang' ? 'ring-2 ring-[#0A84FF]/60 bg-[#0A84FF]/5 p-1 -m-1' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.assignedColumn', { name: selectedSpot.name })}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {t('followspots.dragOrClickHint')}
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-[360px] overflow-y-auto">
                    {(selectedSpot.frames || []).map((frame, idx) => {
                      const isOpenSlot = frame.brand === 'Open' && idx === 0;
                      const isDefault =
                        String(selectedSpot.defaultColor ?? '').trim().toLowerCase() ===
                        String(frame.code || '').trim().toLowerCase();
                      const showCode =
                        frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();

                      return (
                        <div
                          key={frame.id}
                          draggable={!isReadOnly && !isOpenSlot}
                          onDragStart={() => !isOpenSlot && setDragFrameIdx(idx)}
                          onDragOver={(e) => {
                            if (!isReadOnly && !isOpenSlot) e.preventDefault();
                          }}
                          onDrop={() => {
                            if (dragFrameIdx !== null) {
                              reorderFrame(dragFrameIdx, idx);
                              setDragFrameIdx(null);
                            }
                          }}
                          onDragEnd={() => setDragFrameIdx(null)}
                          className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                            dragFrameIdx === idx ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {!isReadOnly && !isOpenSlot ? (
                              <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                            ) : (
                              <span className="w-3.5 shrink-0 font-mono text-[10px] text-zinc-600 text-center">
                                {isOpenSlot ? '0' : ''}
                              </span>
                            )}
                            <FrameSwatch
                              hex={frame.hex}
                              hex2={frame.hex2 || ''}
                              refImage={frame.refImage || ''}
                              sizeClass="w-3.5 h-3.5"
                            />
                            <span className="ml-1 inline-flex items-baseline gap-1.5 shrink-0">
                              <span className="font-mono font-black text-zinc-100">
                                {frame.slot}
                              </span>
                              {showCode && (
                                <span className="font-mono text-zinc-400 text-[11px]">
                                  {frame.code}
                                </span>
                              )}
                            </span>
                            <span className="text-zinc-300 truncate">{frame.name}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isReadOnly}
                              title={isDefault ? t('followspots.defaultBadge') : t('followspots.setAsDefault')}
                              onClick={() =>
                                updateSpot(selectedSpot.id, {
                                  defaultColor: isDefault ? '' : frame.code
                                })
                              }
                              className={`p-1 rounded transition-colors ${
                                isDefault
                                  ? 'text-amber-400'
                                  : 'text-zinc-600 hover:text-amber-300'
                              } disabled:opacity-40`}
                            >
                              <Star className="w-3.5 h-3.5" fill={isDefault ? 'currentColor' : 'none'} />
                            </button>
                            <InlineConfirmDelete
                              disabled={isReadOnly || isOpenSlot}
                              confirmLabel={t('cueSheet.confirm')}
                              onConfirm={() => deleteFrame(idx)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Dual-Column Beam Sizes: Library (Left) -> Assigned (Right) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.beamSizesTitle')} — {selectedSpot.name} ({spotBeamSizes.length})
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                        beamsSynced
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      }`}
                    >
                      <span>
                        {beamsSynced
                          ? `✓ ${t('followspots.syncedAllSpots')}`
                          : t('followspots.customPerSpot')}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.beamSizesTip')}
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <ToggleSwitch
                    disabled={isReadOnly}
                    checked={beamNumericShortcuts}
                    onChange={(val) =>
                      onUpdateProject((proj) => ({ ...proj, beamNumericShortcuts: val }))
                    }
                    label={t('followspots.numericShortcutsToggle')}
                  />

                  {!isReadOnly && (
                    <button
                      type="button"
                      disabled={spots.length <= 1}
                      onClick={handleApplyBeamSizesToAll}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 disabled:opacity-40"
                    >
                      {beamCopiedFeedback ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">{t('followspots.copiedSuccess')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t('followspots.applyListAll')}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Show Beam Size Library */}
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.beamLibraryColumn')} ({showBeamLibrary.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                    {showBeamLibrary.map((sz, idx) => {
                      const item = resolveBeamSize(sz, showBeamLibrary);
                      const isAssigned = assignedBeamCodeSet.has(item.code.toLowerCase());
                      return (
                        <div
                          key={`${item.code}-lib-${idx}`}
                          draggable={!isReadOnly && !isAssigned}
                          onDragStart={(e) => {
                            if (isReadOnly || isAssigned) return;
                            e.dataTransfer.setData('application/x-spotcue-beam', JSON.stringify(sz));
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                            isAssigned
                              ? 'border-emerald-500/35 bg-emerald-950/15'
                              : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700 cursor-grab active:cursor-grabbing'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700/80 text-zinc-100 shrink-0">
                              {item.code}
                            </span>
                            <span className="text-zinc-300 truncate">{item.label}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isAssigned ? (
                              <span className="text-[10px] font-semibold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/10">
                                ✓
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isReadOnly}
                                onClick={() => assignBeamSizeToSpot(sz)}
                                title={item.label}
                                className="w-6 h-6 rounded bg-zinc-900 hover:bg-[#0A84FF] border border-zinc-700 hover:border-[#0A84FF] flex items-center justify-center text-zinc-300 hover:text-white transition-colors disabled:opacity-40"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {!isReadOnly && showBeamLibrary.length > 1 && (
                              <InlineConfirmDelete
                                confirmLabel={t('cueSheet.confirm')}
                                onConfirm={() => deleteCustomBeamFromLibrary(idx)}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!isReadOnly && (
                    <form onSubmit={handleAddBeamSize} className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        maxLength={6}
                        value={newBeamCode}
                        onChange={(e) => setNewBeamCode(e.target.value.toUpperCase())}
                        placeholder={t('followspots.beamCodePlaceholder')}
                        className="w-20 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                      />
                      <input
                        type="text"
                        value={newBeamLabel}
                        onChange={(e) => setNewBeamLabel(e.target.value)}
                        placeholder={t('followspots.addBeamPlaceholder')}
                        className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('followspots.addSizeBtn')}</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Right Column: Assigned Sizes for Active Followspot */}
                <div
                  onDragOver={(e) => {
                    if (!isReadOnly && e.dataTransfer.types.includes('application/x-spotcue-beam')) {
                      e.preventDefault();
                      setDropZoneActive('beams');
                    }
                  }}
                  onDragLeave={() => setDropZoneActive(null)}
                  onDrop={(e) => {
                    setDropZoneActive(null);
                    if (isReadOnly) return;
                    const raw = e.dataTransfer.getData('application/x-spotcue-beam');
                    if (raw) {
                      e.preventDefault();
                      try {
                        const beam = JSON.parse(raw);
                        if (beam) assignBeamSizeToSpot(beam);
                      } catch {}
                    }
                  }}
                  className={`lg:col-span-5 lg:border-l lg:border-zinc-800 lg:pl-4 space-y-2 rounded-lg transition-colors ${
                    dropZoneActive === 'beams' ? 'ring-2 ring-[#0A84FF]/60 bg-[#0A84FF]/5 p-1 -m-1' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.assignedColumn', { name: selectedSpot.name })}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {t('followspots.dragOrClickHint')}
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-[300px] overflow-y-auto">
                    {spotBeamSizes.map((sz, idx) => {
                      const item = resolveBeamSize(sz, showBeamLibrary);
                      const isDefault =
                        resolveBeamSize(selectedSpot.defaultSize || '', showBeamLibrary).value.toLowerCase() ===
                        item.value.toLowerCase();

                      return (
                        <div
                          key={`${item.code}-${idx}`}
                          draggable={!isReadOnly}
                          onDragStart={() => setDragBeamIdx(idx)}
                          onDragOver={(e) => {
                            if (!isReadOnly) e.preventDefault();
                          }}
                          onDrop={() => {
                            if (dragBeamIdx !== null) {
                              reorderSpotBeamSize(dragBeamIdx, idx);
                              setDragBeamIdx(null);
                            }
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
                            {beamNumericShortcuts && (
                              <span className="w-4 h-4 rounded bg-zinc-900 border border-zinc-700/80 font-mono text-[10px] font-bold text-zinc-400 flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                            )}
                            <span className="font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700/80 text-zinc-100 shrink-0">
                              {item.code}
                            </span>
                            <span className="text-zinc-300 truncate">{item.label}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isReadOnly}
                              title={isDefault ? t('followspots.defaultBadge') : t('followspots.setAsDefault')}
                              onClick={() =>
                                updateSpot(selectedSpot.id, {
                                  defaultSize: isDefault ? '' : item.value
                                })
                              }
                              className={`p-1 rounded transition-colors ${
                                isDefault
                                  ? 'text-amber-400'
                                  : 'text-zinc-600 hover:text-amber-300'
                              } disabled:opacity-40`}
                            >
                              <Star className="w-3.5 h-3.5" fill={isDefault ? 'currentColor' : 'none'} />
                            </button>
                            <InlineConfirmDelete
                              disabled={isReadOnly || spotBeamSizes.length <= 1}
                              confirmLabel={t('cueSheet.confirm')}
                              onConfirm={() => removeSpotBeamSize(idx)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <CustomFilterModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onSave={handleSaveCustomFilter}
      />
    </div>
  );
}
