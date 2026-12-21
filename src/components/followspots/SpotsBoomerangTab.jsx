import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  GripVertical,
  Plus,
  Star,
  Copy
} from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { generateId } from '../../utils/storage.js';
import { isBirthdayUpcoming } from '../../utils/privacy.js';
import { formatIntensityValue } from '../../utils/intensity.js';
import {
  normalizeSpotModifiers,
  getCueControllableModifiers,
  parseModifiersString,
  serializeModifiersList,
  isFrostItem
} from '../../utils/tracking.js';
import { deepClone } from '../../utils/versioning.js';
import { appendCommsChannel } from '../../utils/comms.js';
import SelectPopover from '../ui/SelectPopover.jsx';
import CommsChannelSelect from '../ui/CommsChannelSelect.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import BlockApplyFooter from '../ui/BlockApplyFooter.jsx';
import CardStatusBadges from '../ui/CardStatusBadges.jsx';
import GelCatalogGrid3Col from './GelCatalogGrid3Col.jsx';
import FrameSwatch from './FrameSwatch.jsx';
import SpotTagColorPicker from './SpotTagColorPicker.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import CustomFilterModal from './CustomFilterModal.jsx';
import {
  resolveDefaultPresets,
  areSwitchesAtDefaults,
  areSpotCueDefaultsAtDefaults,
  areColorFramesAtDefaults,
  areCodeLabelListsEqual
} from '../../utils/defaultPresets.js';
import { DEFAULT_BEAM_SIZES } from '../../data/defaults.js';

function computeReorderInsertIndex(fromIdx, targetIdx, pos, minIdx = 0) {
  const rawTarget = pos === 'after' ? targetIdx + 1 : targetIdx;
  const adjusted = fromIdx < rawTarget ? rawTarget - 1 : rawTarget;
  return Math.max(minIdx, adjusted);
}

function renumberBoomerangSlots(frames) {
  let fNum = 1;
  return (frames || []).map((frame) => {
    const isOpen =
      String(frame?.brand || '').toLowerCase() === 'open' ||
      String(frame?.slot || '').toLowerCase() === 'open' ||
      String(frame?.code || '').toLowerCase() === 'open';
    if (isOpen) {
      return { ...frame, slot: 'Open' };
    }
    const slot = `F${fNum}`;
    fNum += 1;
    return { ...frame, slot };
  });
}

function buildNormalizedSpotDraft(spot, fallbackBeams = []) {
  if (!spot) return null;
  const cloned = deepClone(spot);
  cloned.powerCircuit = cloned.powerCircuit || '';
  cloned.dmxAddress = cloned.dmxAddress || '';
  cloned.intercomChannel = cloned.intercomChannel || '';
  cloned.radioChannel = cloned.radioChannel || '';
  cloned.boothNotes = cloned.boothNotes || '';
  cloned.modifiers = normalizeSpotModifiers(cloned.modifiers);
  cloned.modifiersPlacement = cloned.modifiersPlacement === 'separate' ? 'separate' : 'color';
  cloned.defaultModifiers = String(cloned.defaultModifiers || '');
  cloned.beamSizes =
    Array.isArray(cloned.beamSizes) && cloned.beamSizes.length > 0
      ? cloned.beamSizes
      : deepClone(fallbackBeams || []);
  cloned.frames = Array.isArray(cloned.frames) ? cloned.frames : [];
  return cloned;
}

const techSlice = (sp) => ({
  name: sp?.name || '',
  location: sp?.location || '',
  fixtureModel: sp?.fixtureModel || '',
  accent: sp?.accent || '#A855F7',
  lensSetup: sp?.lensSetup || '',
  throwDistance: sp?.throwDistance || '',
  trimHeight: sp?.trimHeight || '',
  beamAngle: sp?.beamAngle || '',
  operatorId: sp?.operatorId || '',
  powerCircuit: sp?.powerCircuit || '',
  dmxAddress: sp?.dmxAddress || '',
  intercomChannel: sp?.intercomChannel || '',
  radioChannel: sp?.radioChannel || '',
  boothNotes: sp?.boothNotes || ''
});

const switchesSlice = (sp) => ({
  modifiers: normalizeSpotModifiers(sp?.modifiers).map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    hex: m.hex,
    enabled: Boolean(m.enabled),
    mode: m.mode === 'fixed_on' ? 'fixed_on' : 'cue'
  })),
  modifiersPlacement: sp?.modifiersPlacement === 'separate' ? 'separate' : 'color'
});

const defaultsSlice = (sp) => ({
  defaultIntensity: sp?.defaultIntensity ?? '100',
  defaultSize: sp?.defaultSize ?? 'Half Body',
  defaultColor: sp?.defaultColor ?? 'Open',
  defaultModifiers: String(sp?.defaultModifiers || '')
});

const framesSlice = (sp) =>
  (sp?.frames || []).map((f) => ({
    slot: f.slot || '',
    code: f.code || '',
    brand: f.brand || '',
    name: f.name || '',
    hex: f.hex || '',
    hex2: f.hex2 || '',
    refImage: f.refImage || ''
  }));

export default function SpotsBoomerangTab({
  project,
  operators = [],
  focusSpotId = null,
  isReadOnly,
  userDefaults = null,
  onUpdateProject,
  onAddSpot,
  onQuickCreateOperator,
  onJumpToCrew
}) {
  const { t, resolveBeamSize } = useLang();
  const activePresets = useMemo(() => resolveDefaultPresets(userDefaults), [userDefaults]);
  const spots = project.spots || [];

  const [selectedSpotId, setSelectedSpotId] = useState(() => focusSpotId || spots[0]?.id || null);

  useEffect(() => {
    if (focusSpotId) {
      setSelectedSpotId(focusSpotId);
    }
  }, [focusSpotId]);

  const baseSpot = spots.find((s) => s.id === selectedSpotId) || spots[0] || null;
  const opById = new Map(operators.map((o) => [o.id, o]));

  const committedBeamLibrary = project.beamSizes || [];
  const committedBeamShortcuts = project.beamNumericShortcuts !== false;
  const committedFrameShortcuts = project.frameNumericShortcuts !== false;
  const committedCustomGels = project.customGels || [];

  // Buffered per-spot & project-library draft state
  const [draftSpot, setDraftSpot] = useState(() =>
    buildNormalizedSpotDraft(baseSpot, committedBeamLibrary)
  );
  const [draftBeamLibrary, setDraftBeamLibrary] = useState(() => deepClone(committedBeamLibrary));
  const [draftBeamShortcuts, setDraftBeamShortcuts] = useState(committedBeamShortcuts);
  const [draftFrameShortcuts, setDraftFrameShortcuts] = useState(committedFrameShortcuts);
  const [draftCustomGels, setDraftCustomGels] = useState(() => deepClone(committedCustomGels));

  const prevProjectIdRef = useRef(project?.id);
  const prevSpotIdRef = useRef(baseSpot?.id);
  const prevBaseNormRef = useRef(buildNormalizedSpotDraft(baseSpot, committedBeamLibrary));
  const prevExtrasRef = useRef({
    beamLib: deepClone(committedBeamLibrary),
    beamShortcuts: committedBeamShortcuts,
    frameShortcuts: committedFrameShortcuts,
    customGels: deepClone(committedCustomGels)
  });

  useEffect(() => {
    const nextBase = buildNormalizedSpotDraft(baseSpot, committedBeamLibrary);
    const prevBase = prevBaseNormRef.current;
    const switchedEntity =
      project?.id !== prevProjectIdRef.current || baseSpot?.id !== prevSpotIdRef.current;

    if (switchedEntity || !prevBase || !nextBase) {
      setDraftSpot(nextBase);
      setDraftBeamLibrary(deepClone(committedBeamLibrary));
      setDraftBeamShortcuts(committedBeamShortcuts);
      setDraftFrameShortcuts(committedFrameShortcuts);
      setDraftCustomGels(deepClone(committedCustomGels));
    } else {
      setDraftSpot((prevDraft) => {
        if (!prevDraft) return nextBase;
        let nextDraft = prevDraft;
        if (JSON.stringify(techSlice(prevBase)) !== JSON.stringify(techSlice(nextBase))) {
          nextDraft = { ...nextDraft, ...techSlice(nextBase) };
        }
        if (JSON.stringify(switchesSlice(prevBase)) !== JSON.stringify(switchesSlice(nextBase))) {
          nextDraft = { ...nextDraft, ...switchesSlice(nextBase) };
        }
        if (JSON.stringify(defaultsSlice(prevBase)) !== JSON.stringify(defaultsSlice(nextBase))) {
          nextDraft = { ...nextDraft, ...defaultsSlice(nextBase) };
        }
        if (
          JSON.stringify(framesSlice(prevBase)) !== JSON.stringify(framesSlice(nextBase)) ||
          prevBase.defaultColor !== nextBase.defaultColor
        ) {
          nextDraft = {
            ...nextDraft,
            frames: deepClone(nextBase.frames || []),
            defaultColor: nextBase.defaultColor
          };
        }
        if (
          JSON.stringify(prevBase.beamSizes) !== JSON.stringify(nextBase.beamSizes) ||
          prevBase.defaultSize !== nextBase.defaultSize
        ) {
          nextDraft = {
            ...nextDraft,
            beamSizes: deepClone(nextBase.beamSizes || []),
            defaultSize: nextBase.defaultSize
          };
        }
        return nextDraft;
      });

      const prevEx = prevExtrasRef.current;
      if (JSON.stringify(prevEx.beamLib) !== JSON.stringify(committedBeamLibrary)) {
        setDraftBeamLibrary(deepClone(committedBeamLibrary));
      }
      if (prevEx.beamShortcuts !== committedBeamShortcuts) {
        setDraftBeamShortcuts(committedBeamShortcuts);
      }
      if (prevEx.frameShortcuts !== committedFrameShortcuts) {
        setDraftFrameShortcuts(committedFrameShortcuts);
      }
      if (JSON.stringify(prevEx.customGels) !== JSON.stringify(committedCustomGels)) {
        setDraftCustomGels(deepClone(committedCustomGels));
      }
    }

    prevProjectIdRef.current = project?.id;
    prevSpotIdRef.current = baseSpot?.id;
    prevBaseNormRef.current = nextBase;
    prevExtrasRef.current = {
      beamLib: deepClone(committedBeamLibrary),
      beamShortcuts: committedBeamShortcuts,
      frameShortcuts: committedFrameShortcuts,
      customGels: deepClone(committedCustomGels)
    };
  }, [project?.id, baseSpot?.id, project?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const [newBeamCode, setNewBeamCode] = useState('');
  const [newBeamLabel, setNewBeamLabel] = useState('');
  const [newFuncCode, setNewFuncCode] = useState('');
  const [newFuncName, setNewFuncName] = useState('');
  const [newFuncHex, setNewFuncHex] = useState('#A5F3FC');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [dragSpotId, setDragSpotId] = useState(null);
  const [spotDragOver, setSpotDragOver] = useState(null); // { id, pos: 'before' | 'after' }
  const [dragBeamIdx, setDragBeamIdx] = useState(null);
  const [beamDragOver, setBeamDragOver] = useState(null); // { idx, pos: 'before' | 'after' }
  const [dragFrameIdx, setDragFrameIdx] = useState(null);
  const [frameDragOver, setFrameDragOver] = useState(null); // { idx, pos: 'before' | 'after' }
  const [dropZoneActive, setDropZoneActive] = useState(null); // 'boomerang' | 'beams' | null

  const patchDraftSpot = (patch) => {
    if (isReadOnly) return;
    setDraftSpot((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const baseNorm = useMemo(
    () => buildNormalizedSpotDraft(baseSpot, committedBeamLibrary),
    [baseSpot, committedBeamLibrary]
  );

  // Per-block Dirty flags
  const techDirty = useMemo(
    () =>
      Boolean(draftSpot && baseNorm) &&
      JSON.stringify(techSlice(draftSpot)) !== JSON.stringify(techSlice(baseNorm)),
    [draftSpot, baseNorm]
  );

  const switchesDirty = useMemo(
    () =>
      Boolean(draftSpot && baseNorm) &&
      JSON.stringify(switchesSlice(draftSpot)) !== JSON.stringify(switchesSlice(baseNorm)),
    [draftSpot, baseNorm]
  );

  const defaultsDirty = useMemo(
    () =>
      Boolean(draftSpot && baseNorm) &&
      JSON.stringify(defaultsSlice(draftSpot)) !== JSON.stringify(defaultsSlice(baseNorm)),
    [draftSpot, baseNorm]
  );

  const framesDirty = useMemo(() => {
    if (!draftSpot || !baseNorm) return false;
    return (
      JSON.stringify(framesSlice(draftSpot)) !== JSON.stringify(framesSlice(baseNorm)) ||
      draftSpot.defaultColor !== baseNorm.defaultColor ||
      draftFrameShortcuts !== committedFrameShortcuts ||
      JSON.stringify(draftCustomGels) !== JSON.stringify(committedCustomGels)
    );
  }, [draftSpot, baseNorm, draftFrameShortcuts, committedFrameShortcuts, draftCustomGels, committedCustomGels]);

  const beamsSliceNorm = (sp, lib) => {
    const list = Array.isArray(sp?.beamSizes) && sp.beamSizes.length > 0 ? sp.beamSizes : lib;
    return list.map((b) => {
      const r = resolveBeamSize(b, lib);
      return `${r.code.trim().toLowerCase()}|${r.label.trim().toLowerCase()}`;
    });
  };

  const beamsDirty = useMemo(() => {
    if (!draftSpot || !baseNorm) return false;
    return (
      JSON.stringify(beamsSliceNorm(draftSpot, draftBeamLibrary)) !==
        JSON.stringify(beamsSliceNorm(baseNorm, committedBeamLibrary)) ||
      draftSpot.defaultSize !== baseNorm.defaultSize ||
      draftBeamShortcuts !== committedBeamShortcuts ||
      JSON.stringify(draftBeamLibrary) !== JSON.stringify(committedBeamLibrary)
    );
  }, [draftSpot, baseNorm, draftBeamLibrary, committedBeamLibrary, draftBeamShortcuts, committedBeamShortcuts]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persistent Data-Driven Sync Status across all followspots (never uses disappearing timeouts)
  const switchesSyncedAll = useMemo(() => {
    if (spots.length <= 1) return true;
    const first = JSON.stringify(switchesSlice(spots[0]));
    return spots.every((sp) => JSON.stringify(switchesSlice(sp)) === first);
  }, [spots]);

  const defaultsSyncedAll = useMemo(() => {
    if (spots.length <= 1) return true;
    const first = JSON.stringify(defaultsSlice(spots[0]));
    return spots.every((sp) => JSON.stringify(defaultsSlice(sp)) === first);
  }, [spots]);

  const boomerangSyncedAll = useMemo(() => {
    if (spots.length <= 1) return true;
    const sig = (sp) =>
      (sp.frames || [])
        .map((f) => `${String(f.code || '').trim().toLowerCase()}|${String(f.brand || '').trim().toLowerCase()}`)
        .join(',');
    const first = sig(spots[0]);
    return spots.every((sp) => sig(sp) === first);
  }, [spots]);

  const beamsSyncedAll = useMemo(() => {
    if (spots.length <= 1) return true;
    const sig = (sp) => {
      const list =
        Array.isArray(sp.beamSizes) && sp.beamSizes.length > 0 ? sp.beamSizes : committedBeamLibrary;
      return list.map((b) => resolveBeamSize(b, committedBeamLibrary).code.trim().toLowerCase()).join(',');
    };
    const first = sig(spots[0]);
    return spots.every((sp) => sig(sp) === first);
  }, [spots, committedBeamLibrary, resolveBeamSize]);

  const [techNameError, setTechNameError] = useState('');

  useEffect(() => {
    setTechNameError('');
  }, [baseSpot?.id, project?.id]);

  // --- Per-Block Apply / ApplyAll / Discard Handlers (preserving other blocks' unapplied drafts) ---
  const applyTechBlock = () => {
    if (!draftSpot || !baseSpot || isReadOnly) return;
    const trimmedName = String(draftSpot.name || '').trim();
    if (!trimmedName) {
      setTechNameError(t('validation.nameRequired'));
      return;
    }
    const dup = spots.some(
      (s) => s.id !== baseSpot.id && String(s.name || '').trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (dup) {
      setTechNameError(t('validation.duplicateName'));
      return;
    }
    setTechNameError('');
    const slice = { ...techSlice(draftSpot), name: trimmedName };
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) => (s.id === baseSpot.id ? { ...s, ...slice } : s))
    }));
  };

  const discardTechBlock = () => {
    if (!baseNorm) return;
    setTechNameError('');
    patchDraftSpot(techSlice(baseNorm));
  };

  const applySwitchesBlock = (toAll = false) => {
    if (!draftSpot || !baseSpot || isReadOnly) return;
    const slice = switchesSlice(draftSpot);
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) =>
        toAll || s.id === baseSpot.id
          ? { ...s, modifiers: deepClone(slice.modifiers), modifiersPlacement: slice.modifiersPlacement }
          : s
      )
    }));
  };

  const discardSwitchesBlock = () => {
    if (!baseNorm) return;
    patchDraftSpot(switchesSlice(baseNorm));
  };

  const applyDefaultsBlock = (toAll = false) => {
    if (!draftSpot || !baseSpot || isReadOnly) return;
    const slice = defaultsSlice(draftSpot);
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) =>
        toAll || s.id === baseSpot.id ? { ...s, ...slice } : s
      )
    }));
  };

  const discardDefaultsBlock = () => {
    if (!baseNorm) return;
    patchDraftSpot(defaultsSlice(baseNorm));
  };

  const applyFramesBlock = (toAll = false) => {
    if (!draftSpot || !baseSpot || isReadOnly) return;
    const sourceFrames = deepClone(draftSpot.frames || []);
    const validCodes = new Set(sourceFrames.map((f) => String(f.code || '').trim().toLowerCase()));
    const fallbackColor = sourceFrames[0]?.code || 'Open';
    const nextCustomGels = deepClone(draftCustomGels);

    onUpdateProject((proj) => ({
      ...proj,
      frameNumericShortcuts: draftFrameShortcuts,
      customGels: nextCustomGels,
      spots: (proj.spots || []).map((s) => {
        if (!toAll && s.id !== baseSpot.id) return s;
        if (s.id === baseSpot.id) {
          return {
            ...s,
            frames: sourceFrames,
            defaultColor: draftSpot.defaultColor
          };
        }
        return {
          ...s,
          frames: sourceFrames.map((f) => ({ ...f, id: generateId() })),
          defaultColor: validCodes.has(String(s.defaultColor || '').trim().toLowerCase())
            ? s.defaultColor
            : fallbackColor
        };
      })
    }));
  };

  const discardFramesBlock = () => {
    if (!baseNorm) return;
    patchDraftSpot({
      frames: deepClone(baseNorm.frames || []),
      defaultColor: baseNorm.defaultColor
    });
    setDraftFrameShortcuts(committedFrameShortcuts);
    setDraftCustomGels(deepClone(committedCustomGels));
  };

  const applyBeamsBlock = (toAll = false) => {
    if (!draftSpot || !baseSpot || isReadOnly) return;
    const nextLib = deepClone(draftBeamLibrary);
    const sourceSizes = (draftSpot.beamSizes || []).map((b) => ({
      code: String(b.code || ''),
      label: String(b.label || b.code || '')
    }));
    const validCodes = new Set(
      sourceSizes.map((b) => resolveBeamSize(b, nextLib).code.toLowerCase())
    );
    const fallbackVal = sourceSizes[0] ? resolveBeamSize(sourceSizes[0], nextLib).value : 'Half Body';

    onUpdateProject((proj) => ({
      ...proj,
      beamSizes: nextLib,
      beamNumericShortcuts: draftBeamShortcuts,
      spots: (proj.spots || []).map((sp) => {
        if (!toAll && sp.id !== baseSpot.id) return sp;
        if (sp.id === baseSpot.id) {
          return {
            ...sp,
            beamSizes: sourceSizes,
            defaultSize: draftSpot.defaultSize
          };
        }
        const spDefaultCode = resolveBeamSize(sp.defaultSize || '', nextLib).code.toLowerCase();
        const nextDefault = validCodes.has(spDefaultCode) ? sp.defaultSize : fallbackVal;
        return {
          ...sp,
          beamSizes: sourceSizes.map((b) => ({ ...b })),
          defaultSize: sourceSizes.length === 1 ? fallbackVal : nextDefault
        };
      })
    }));
  };

  const discardBeamsBlock = () => {
    if (!baseNorm) return;
    patchDraftSpot({
      beamSizes: deepClone(baseNorm.beamSizes || []),
      defaultSize: baseNorm.defaultSize
    });
    setDraftBeamLibrary(deepClone(committedBeamLibrary));
    setDraftBeamShortcuts(committedBeamShortcuts);
  };

  // --- Left Rail Immediate Actions (Add / Delete / Reorder Followspots) ---
  const countCuesForSpot = (spotId) =>
    (project.cues || []).filter((c) => {
      const act = c.spots?.[spotId];
      return act && (act.cmd || act.target || act.pos || act.intensity || act.color);
    }).length;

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

  const handleDuplicateSpot = (sourceSpot) => {
    if (!sourceSpot || isReadOnly) return;
    const cloned = deepClone(sourceSpot);
    cloned.id = generateId();
    cloned.frames = (cloned.frames || []).map((f) => ({ ...f, id: generateId() }));
    const existingNames = new Set((spots || []).map((s) => String(s.name || '').trim().toLowerCase()));
    const suffix = t('followspots.copySuffix') || 'Copy';
    const baseName = String(sourceSpot.name || 'FS').trim();
    let candidate = `${baseName} (${suffix})`;
    let counter = 2;
    while (existingNames.has(candidate.toLowerCase())) {
      candidate = `${baseName} (${suffix} ${counter})`;
      counter += 1;
    }
    cloned.name = candidate;
    onUpdateProject((proj) => {
      const list = [...(proj.spots || [])];
      const idx = list.findIndex((s) => s.id === sourceSpot.id);
      if (idx === -1) {
        list.push(cloned);
      } else {
        list.splice(idx + 1, 0, cloned);
      }
      return { ...proj, spots: list };
    });
    setSelectedSpotId(cloned.id);
  };

  const reorderSpots = (draggedId, targetId, pos = 'before') => {
    if (!draggedId || !targetId || draggedId === targetId) return;
    onUpdateProject((proj) => {
      const list = [...(proj.spots || [])];
      const fromIdx = list.findIndex((s) => s.id === draggedId);
      const toIdx = list.findIndex((s) => s.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return proj;
      const insertIdx = computeReorderInsertIndex(fromIdx, toIdx, pos, 0);
      const [moved] = list.splice(fromIdx, 1);
      list.splice(insertIdx, 0, moved);
      return { ...proj, spots: list };
    });
  };

  // --- Draft Optical Switches Handlers ---
  const toggleModifierEnabled = (modId) => {
    if (!draftSpot || isReadOnly) return;
    const nextMods = (draftSpot.modifiers || []).map((m) =>
      m.id === modId ? { ...m, enabled: !m.enabled } : m
    );
    patchDraftSpot({ modifiers: nextMods });
  };

  const setModifierMode = (modId, nextMode) => {
    if (!draftSpot || isReadOnly) return;
    const nextMods = (draftSpot.modifiers || []).map((m) =>
      m.id === modId ? { ...m, mode: nextMode } : m
    );
    patchDraftSpot({ modifiers: nextMods });
  };

  const deleteCustomModifier = (modId) => {
    if (!draftSpot || isReadOnly) return;
    patchDraftSpot({
      modifiers: (draftSpot.modifiers || []).filter((m) => m.id !== modId)
    });
  };

  const handleAddCustomModifier = (e) => {
    e.preventDefault();
    if (!draftSpot || isReadOnly) return;
    const code = newFuncCode.trim().toUpperCase().replace(/[^A-Z0-9.+_-]/g, '').slice(0, 6);
    const name = newFuncName.trim() || code;
    if (!code) return;
    if ((draftSpot.modifiers || []).some((m) => m.code.toUpperCase() === code)) {
      setNewFuncCode('');
      setNewFuncName('');
      return;
    }
    patchDraftSpot({
      modifiers: [
        ...(draftSpot.modifiers || []),
        {
          id: generateId(),
          code,
          name,
          hex: newFuncHex || '#A5F3FC',
          enabled: true,
          mode: 'cue'
        }
      ]
    });
    setNewFuncCode('');
    setNewFuncName('');
  };

  // --- Draft Beam Size Handlers ---
  const spotBeamSizes = useMemo(() => {
    if (!draftSpot) return draftBeamLibrary;
    return Array.isArray(draftSpot.beamSizes) && draftSpot.beamSizes.length > 0
      ? draftSpot.beamSizes
      : draftBeamLibrary;
  }, [draftSpot, draftBeamLibrary]);

  const assignBeamSizeToSpot = (beamItem, insertAtIdx = null) => {
    if (!draftSpot || isReadOnly) return;
    const item = resolveBeamSize(beamItem, draftBeamLibrary);
    const current = [...spotBeamSizes];
    const already = current.some(
      (b) => resolveBeamSize(b, draftBeamLibrary).code.toLowerCase() === item.code.toLowerCase()
    );
    if (already) return;
    const newEntry = { code: item.code, label: item.value };
    let nextList;
    if (typeof insertAtIdx === 'number') {
      const clamped = Math.max(0, Math.min(current.length, insertAtIdx));
      nextList = [...current];
      nextList.splice(clamped, 0, newEntry);
    } else {
      nextList = [...current, newEntry];
    }
    const patch = { beamSizes: nextList };
    if (nextList.length === 1) {
      patch.defaultSize = item.value;
    }
    patchDraftSpot(patch);
  };

  const handleAddBeamSize = (e) => {
    e.preventDefault();
    if (!draftSpot || isReadOnly) return;
    const code = newBeamCode.trim().toUpperCase().slice(0, 6);
    const label = newBeamLabel.trim() || code;
    if (!code && !label) return;
    const finalCode = code || label.slice(0, 5).toUpperCase();
    const finalLabel = label || finalCode;

    const existsInLib = draftBeamLibrary.some((b) => {
      const item = resolveBeamSize(b, draftBeamLibrary);
      return (
        item.code.toLowerCase() === finalCode.toLowerCase() ||
        item.label.toLowerCase() === finalLabel.toLowerCase()
      );
    });
    const nextLib = existsInLib
      ? draftBeamLibrary
      : [...draftBeamLibrary, { code: finalCode, label: finalLabel }];
    setDraftBeamLibrary(nextLib);

    const existsInSpot = spotBeamSizes.some(
      (b) => resolveBeamSize(b, nextLib).code.toLowerCase() === finalCode.toLowerCase()
    );
    const updatedSpotList = existsInSpot
      ? spotBeamSizes
      : [...spotBeamSizes, { code: finalCode, label: finalLabel }];
    patchDraftSpot({
      beamSizes: updatedSpotList,
      defaultSize: updatedSpotList.length === 1 ? finalLabel : draftSpot.defaultSize
    });

    setNewBeamCode('');
    setNewBeamLabel('');
  };

  const reorderSpotBeamSize = (fromIdx, toIdx, pos = 'before') => {
    if (!draftSpot || isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    const list = [...spotBeamSizes];
    if (fromIdx < 0 || fromIdx >= list.length || toIdx < 0 || toIdx >= list.length) return;
    const insertIdx = computeReorderInsertIndex(fromIdx, toIdx, pos, 0);
    const [m] = list.splice(fromIdx, 1);
    list.splice(insertIdx, 0, m);
    patchDraftSpot({ beamSizes: list });
  };

  const removeSpotBeamSize = (idx) => {
    if (!draftSpot || isReadOnly || spotBeamSizes.length <= 1) return;
    const list = [...spotBeamSizes];
    const [removed] = list.splice(idx, 1);
    if (list.length === 0) return;

    const removedRes = resolveBeamSize(removed, draftBeamLibrary);
    const activeRes = resolveBeamSize(draftSpot.defaultSize || '', draftBeamLibrary);
    const firstRes = resolveBeamSize(list[0], draftBeamLibrary);

    const patch = { beamSizes: list };
    if (list.length === 1 || removedRes.value.toLowerCase() === activeRes.value.toLowerCase()) {
      patch.defaultSize = firstRes.value;
    }
    patchDraftSpot(patch);
  };

  const deleteCustomBeamFromLibrary = (idx) => {
    if (isReadOnly || draftBeamLibrary.length <= 1) return;
    const list = [...draftBeamLibrary];
    const [removed] = list.splice(idx, 1);
    const removedCode = resolveBeamSize(removed, draftBeamLibrary).code.toLowerCase();
    setDraftBeamLibrary(list);

    const spList = spotBeamSizes.filter(
      (b) => resolveBeamSize(b, list).code.toLowerCase() !== removedCode
    );
    const finalSpList = spList.length > 0 ? spList : [list[0]];
    const activeCode = resolveBeamSize(draftSpot.defaultSize || '', list).code.toLowerCase();
    const nextDefault =
      finalSpList.length === 1 || activeCode === removedCode
        ? resolveBeamSize(finalSpList[0], list).value
        : draftSpot.defaultSize;
    patchDraftSpot({ beamSizes: finalSpList, defaultSize: nextDefault });
  };

  // --- Draft Color Frames Handlers ---
  const handleAddGelToBoomerang = (gel, insertAtIdx = null) => {
    if (!draftSpot || isReadOnly) return;
    const frames = [...(draftSpot.frames || [])];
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
    if (typeof insertAtIdx === 'number') {
      const clamped = Math.max(0, Math.min(frames.length, insertAtIdx));
      frames.splice(clamped, 0, newFrame);
    } else {
      frames.push(newFrame);
    }
    const renumbered = renumberBoomerangSlots(frames);
    const patch = { frames: renumbered };
    if (renumbered.length === 1) {
      patch.defaultColor = renumbered[0].code;
    }
    patchDraftSpot(patch);
  };

  const handleSaveCustomFilter = (gelData) => {
    if (!draftSpot || isReadOnly) return;
    const newGel = {
      id: generateId(),
      code: gelData.code,
      brand: 'Custom',
      name: gelData.name,
      hex: gelData.hex,
      ...(gelData.hex2 ? { hex2: gelData.hex2 } : {}),
      ...(gelData.refImage ? { refImage: gelData.refImage } : {})
    };
    const exists = draftCustomGels.some(
      (g) => g.code.trim().toLowerCase() === newGel.code.trim().toLowerCase()
    );
    if (!exists) {
      setDraftCustomGels((prev) => [newGel, ...prev]);
    }
    const nextFrame = { ...newGel, id: generateId(), slot: 'F1' };
    const renumbered = renumberBoomerangSlots([...(draftSpot.frames || []), nextFrame]);
    patchDraftSpot({
      frames: renumbered,
      defaultColor: renumbered.length === 1 ? renumbered[0].code : draftSpot.defaultColor
    });
  };

  const reorderFrame = (fromIdx, toIdx, pos = 'before') => {
    if (!draftSpot || isReadOnly || fromIdx === null || fromIdx === toIdx) return;
    const frames = [...(draftSpot.frames || [])];
    if (fromIdx < 0 || fromIdx >= frames.length || toIdx < 0 || toIdx >= frames.length) return;
    const insertIdx = computeReorderInsertIndex(fromIdx, toIdx, pos, 0);
    const [m] = frames.splice(fromIdx, 1);
    frames.splice(insertIdx, 0, m);
    patchDraftSpot({ frames: renumberBoomerangSlots(frames) });
  };

  const deleteFrame = (idx) => {
    if (!draftSpot) return;
    const frames = [...(draftSpot.frames || [])];
    if (frames.length <= 1) return;
    const [removed] = frames.splice(idx, 1);
    const renumbered = renumberBoomerangSlots(frames);
    const patch = { frames: renumbered };
    const removedCode = String(removed?.code || '').trim().toLowerCase();
    const activeCode = String(draftSpot.defaultColor || '').trim().toLowerCase();
    if (renumbered.length <= 1 || (removedCode && removedCode === activeCode)) {
      patch.defaultColor = renumbered[0]?.code || '';
    }
    patchDraftSpot(patch);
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
      const item = resolveBeamSize(sz, draftBeamLibrary);
      return { value: item.value, label: `${item.code} · ${item.label}` };
    })
  ];

  const defaultColorOptions = [
    { value: '', label: t('followspots.noneDefault') },
    ...(draftSpot?.frames || []).map((f) => {
      const showCode = f.code.trim().toLowerCase() !== f.slot.trim().toLowerCase();
      return {
        value: f.code,
        label: showCode ? `${f.slot} · ${f.code} (${f.name})` : `${f.slot} (${f.name})`,
        dotColor: f.hex,
        dotDiffused: isFrostItem(f)
      };
    })
  ];

  const cueControllableMods = useMemo(
    () => getCueControllableModifiers(draftSpot),
    [draftSpot]
  );

  const defaultActiveModCodes = useMemo(
    () => parseModifiersString(draftSpot?.defaultModifiers || ''),
    [draftSpot?.defaultModifiers]
  );

  const assignedBeamCodeSet = new Set(
    spotBeamSizes.map((b) => resolveBeamSize(b, draftBeamLibrary).code.toLowerCase())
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
            const isSelected = baseSpot?.id === spot.id;
            const op = spot.operatorId ? opById.get(spot.operatorId) : null;
            const bdaySoon = op ? isBirthdayUpcoming(op.birthday) : false;
            const cueCount = countCuesForSpot(spot.id);

            const spotDropPos = spotDragOver?.id === spot.id ? spotDragOver.pos : null;

            return (
              <div
                key={spot.id}
                draggable={!isReadOnly}
                onDragStart={(e) => {
                  setDragSpotId(spot.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', spot.id);
                }}
                onDragOver={(e) => {
                  if (isReadOnly || !dragSpotId || dragSpotId === spot.id) return;
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                  setSpotDragOver({ id: spot.id, pos });
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setSpotDragOver((prev) => (prev?.id === spot.id ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const pos = spotDragOver?.id === spot.id ? spotDragOver.pos : 'before';
                  if (!isReadOnly && dragSpotId) reorderSpots(dragSpotId, spot.id, pos);
                  setDragSpotId(null);
                  setSpotDragOver(null);
                }}
                onDragEnd={() => {
                  setDragSpotId(null);
                  setSpotDragOver(null);
                }}
                onClick={() => setSelectedSpotId(spot.id)}
                className={`relative rounded-lg border p-2.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10'
                    : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                }`}
              >
                {spotDropPos === 'before' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
                {spotDropPos === 'after' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                  />
                )}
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

                  <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-0.5 shrink-0">
                    {!isReadOnly && (
                      <button
                        type="button"
                        title={t('followspots.duplicateSpotTitle')}
                        onClick={() => handleDuplicateSpot(spot)}
                        className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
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
        {draftSpot && (
          <div className="max-w-5xl space-y-5">
            {/* 1. Technical Sheet */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-4">
              <div className="border-b border-zinc-800 pb-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: draftSpot.accent }}
                  />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                    {t('followspots.technicalSheet')} — {draftSpot.name}
                  </h2>
                  <CardStatusBadges
                    isDirty={techDirty}
                    isReadOnly={isReadOnly}
                    showSync={false}
                    t={t}
                  />
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5 pl-5">
                  {t('followspots.techSheetTip')}
                </p>
              </div>

              <div className="space-y-3.5 text-xs">
                {/* Row 1: Name (2) + Position (3) + Assigned Operator (4) + Tag Color (3) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.nameId')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={draftSpot.name}
                      onChange={(e) => {
                        setTechNameError('');
                        patchDraftSpot({ name: e.target.value });
                      }}
                      className={`w-full h-[31px] bg-zinc-950 border rounded-md px-2.5 text-zinc-100 focus:outline-none ${
                        techNameError
                          ? 'border-rose-500 focus:border-rose-400'
                          : 'border-zinc-800 focus:border-[#0A84FF]'
                      }`}
                    />
                    {techNameError && (
                      <p className="text-[10.5px] text-rose-400 leading-tight">{techNameError}</p>
                    )}
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.boothPosition')}
                    </label>
                    <input
                      type="text"
                      disabled={isReadOnly}
                      value={draftSpot.location || ''}
                      onChange={(e) => patchDraftSpot({ location: e.target.value })}
                      className="w-full h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.assignedOperator')}
                    </label>
                    <SelectPopover
                      searchable
                      searchPlaceholder={t('followspots.searchOrCreateOp')}
                      createOptionLabel={t('followspots.addOperator')}
                      onCreateOption={
                        !isReadOnly && onQuickCreateOperator
                          ? (name) => {
                              const created = onQuickCreateOperator(name);
                              if (created?.id) {
                                patchDraftSpot({ operatorId: created.id });
                              }
                            }
                          : null
                      }
                      emptyActionLabel={!isReadOnly ? t('followspots.manageCrewFooter') : ''}
                      onEmptyAction={!isReadOnly ? onJumpToCrew : null}
                      disabled={isReadOnly}
                      value={draftSpot.operatorId || ''}
                      onChange={(val) => patchDraftSpot({ operatorId: val })}
                      options={operatorOptions}
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.columnAccent')}
                    </label>
                    <SpotTagColorPicker
                      disabled={isReadOnly}
                      value={draftSpot.accent}
                      onChange={(hex) => patchDraftSpot({ accent: hex })}
                    />
                  </div>
                </div>

                {/* Technical Specifications (65%) + Full-Height Spot Notes (35%) */}
                <div className="border-t border-zinc-800/80 pt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  {/* Left Zone (65%): 3 sized-to-content sub-rows */}
                  <div className="lg:col-span-8 space-y-2.5">
                    {/* Sub-row 1: Fixture Model + Lens / Optics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.fixtureModel')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.fixtureModel || ''}
                          onChange={(e) => patchDraftSpot({ fixtureModel: e.target.value })}
                          placeholder="e.g. Robert Juliat Cyrano 2500W"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.lensOptics')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.lensSetup || ''}
                          onChange={(e) => patchDraftSpot({ lensSetup: e.target.value })}
                          placeholder="e.g. 7°–14.5° · Soft Frost"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                    </div>

                    {/* Sub-row 2: Short Numeric / Optical Specs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.throwDistance')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.throwDistance || ''}
                          onChange={(e) => patchDraftSpot({ throwDistance: e.target.value })}
                          placeholder="e.g. 28 m"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.trimHeight')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.trimHeight || ''}
                          onChange={(e) => patchDraftSpot({ trimHeight: e.target.value })}
                          placeholder="e.g. 11.5 m"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.beamAngle')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.beamAngle || ''}
                          onChange={(e) => patchDraftSpot({ beamAngle: e.target.value })}
                          placeholder="e.g. 22°"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.dmxAddress')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.dmxAddress || ''}
                          onChange={(e) => patchDraftSpot({ dmxAddress: e.target.value })}
                          placeholder="e.g. U1.401"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                    </div>

                    {/* Sub-row 3: Power / Circuit + Intercom + Radio */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-6 space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.powerCircuit')}
                        </label>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={draftSpot.powerCircuit || ''}
                          onChange={(e) => patchDraftSpot({ powerCircuit: e.target.value })}
                          placeholder="e.g. Dim 14 / Ckt A1"
                          className="h-[30px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 font-mono text-[11.5px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.intercomChannel')}
                        </label>
                        <CommsChannelSelect
                          type="intercom"
                          size="sm"
                          disabled={isReadOnly}
                          commsConfig={project.commsConfig}
                          value={draftSpot.intercomChannel || ''}
                          onChange={(val) => patchDraftSpot({ intercomChannel: val })}
                          onCreateChannel={(text) => {
                            const { nextCommsConfig, formattedValue } = appendCommsChannel(
                              project.commsConfig,
                              'intercom',
                              text,
                              generateId
                            );
                            if (!formattedValue) return;
                            onUpdateProject((proj) => ({
                              ...proj,
                              commsConfig: nextCommsConfig
                            }));
                            patchDraftSpot({ intercomChannel: formattedValue });
                          }}
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-[10.5px] font-semibold text-zinc-400">
                          {t('followspots.radioChannel')}
                        </label>
                        <CommsChannelSelect
                          type="radio"
                          size="sm"
                          disabled={isReadOnly}
                          commsConfig={project.commsConfig}
                          value={draftSpot.radioChannel || ''}
                          onChange={(val) => patchDraftSpot({ radioChannel: val })}
                          onCreateChannel={(text) => {
                            const { nextCommsConfig, formattedValue } = appendCommsChannel(
                              project.commsConfig,
                              'radio',
                              text,
                              generateId
                            );
                            if (!formattedValue) return;
                            onUpdateProject((proj) => ({
                              ...proj,
                              commsConfig: nextCommsConfig
                            }));
                            patchDraftSpot({ radioChannel: formattedValue });
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Zone (35%): Full-Height Spot Notes */}
                  <div className="lg:col-span-4 flex flex-col space-y-1">
                    <label className="block text-[10.5px] font-semibold text-zinc-400">
                      {t('followspots.spotNotesLabel')}
                    </label>
                    <textarea
                      rows={5}
                      disabled={isReadOnly}
                      value={draftSpot.boothNotes || ''}
                      onChange={(e) => patchDraftSpot({ boothNotes: e.target.value })}
                      placeholder={t('followspots.spotNotesPlaceholder')}
                      className="flex-1 min-h-[120px] w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF] resize-y"
                    />
                  </div>
                </div>
              </div>

              <BlockApplyFooter
                isDirty={techDirty}
                isReadOnly={isReadOnly}
                canApplyAll={false}
                onApply={applyTechBlock}
                onDiscard={discardTechBlock}
              />
            </div>

            {/* 2. Optical Switches (CTO, Frost, Custom) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.opticalSwitchesTitle')} — {draftSpot.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={switchesDirty}
                      isReadOnly={isReadOnly}
                      showSync={spots.length > 1}
                      isSyncedAll={switchesSyncedAll}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.opticalSwitchesTip')}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <div
                    title={
                      cueControllableMods.length === 0
                        ? t('followspots.opticalPlacementInactiveHint')
                        : undefined
                    }
                    className={`flex items-center gap-2 transition-opacity ${
                      cueControllableMods.length === 0 ? 'opacity-50' : ''
                    }`}
                  >
                    <span className="text-[10.5px] font-semibold text-zinc-400">
                      {t('followspots.cuePlacementLabel')}:
                    </span>
                    <SegmentedControl
                      size="sm"
                      disabled={isReadOnly || cueControllableMods.length === 0}
                      value={draftSpot.modifiersPlacement || 'color'}
                      onChange={(val) => patchDraftSpot({ modifiersPlacement: val })}
                      options={[
                        { value: 'color', label: t('followspots.placementInColor') },
                        { value: 'separate', label: t('followspots.placementSeparate') }
                      ]}
                    />
                  </div>
                  <ResetDefaultsButton
                    isReadOnly={isReadOnly}
                    isAtDefaults={areSwitchesAtDefaults(draftSpot, activePresets.opticalSwitches)}
                    onReset={() => {
                      const p = resolveDefaultPresets(userDefaults).opticalSwitches;
                      patchDraftSpot({
                        modifiers: p.modifiers,
                        modifiersPlacement: p.modifiersPlacement
                      });
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {(draftSpot.modifiers || []).map((mod) => {
                  const isBuiltin = mod.id === 'cto' || mod.id === 'frost';
                  return (
                    <div
                      key={mod.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                        mod.enabled
                          ? 'border-emerald-500/35 bg-emerald-950/15'
                          : 'border-zinc-800 bg-zinc-950'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ToggleSwitch
                          disabled={isReadOnly}
                          checked={Boolean(mod.enabled)}
                          onChange={() => toggleModifierEnabled(mod.id)}
                        />
                        <FrameSwatch
                          hex={mod.hex}
                          diffused={isFrostItem(mod)}
                          sizeClass="w-3.5 h-3.5"
                        />
                        <span className="font-mono font-bold text-zinc-100 shrink-0">
                          {mod.code}
                        </span>
                        <span className="text-zinc-400 truncate">{mod.name}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <SegmentedControl
                          size="sm"
                          disabled={isReadOnly || !mod.enabled}
                          value={mod.mode || 'cue'}
                          onChange={(val) => setModifierMode(mod.id, val)}
                          options={[
                            { value: 'cue', label: t('followspots.modePerCue') },
                            { value: 'fixed_on', label: t('followspots.modeFixedOn') }
                          ]}
                        />
                        {!isBuiltin && !isReadOnly && (
                          <InlineConfirmDelete
                            confirmLabel={t('cueSheet.confirm')}
                            onConfirm={() => deleteCustomModifier(mod.id)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isReadOnly && (
                <form onSubmit={handleAddCustomModifier} className="flex flex-wrap items-center gap-1.5 pt-1">
                  <input
                    type="color"
                    value={newFuncHex}
                    onChange={(e) => setNewFuncHex(e.target.value.toUpperCase())}
                    className="w-7 h-[30px] bg-transparent border-0 cursor-pointer p-0 shrink-0"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={newFuncCode}
                    onChange={(e) => setNewFuncCode(e.target.value.toUpperCase())}
                    placeholder={t('followspots.functionCodePlaceholder')}
                    className="w-24 bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1.5 font-mono text-xs uppercase text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <input
                    type="text"
                    value={newFuncName}
                    onChange={(e) => setNewFuncName(e.target.value)}
                    placeholder={t('followspots.functionNamePlaceholder')}
                    className="flex-1 min-w-[160px] bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-[#0A84FF] text-xs font-semibold text-zinc-200 hover:text-white transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('followspots.addFunctionBtn')}</span>
                  </button>
                </form>
              )}

              <BlockApplyFooter
                isDirty={switchesDirty}
                isReadOnly={isReadOnly}
                canApplyAll={spots.length > 1}
                isSyncedAll={switchesSyncedAll}
                onApply={() => applySwitchesBlock(false)}
                onApplyAll={() => applySwitchesBlock(true)}
                onDiscard={discardSwitchesBlock}
              />
            </div>

            {/* 3. Default Cue Values */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.defaultsTitle')} — {draftSpot.name}
                    </h3>
                    <CardStatusBadges
                      isDirty={defaultsDirty}
                      isReadOnly={isReadOnly}
                      showSync={spots.length > 1}
                      isSyncedAll={defaultsSyncedAll}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.defaultsTip')}
                  </p>
                </div>

                <ResetDefaultsButton
                  isReadOnly={isReadOnly}
                  isAtDefaults={areSpotCueDefaultsAtDefaults(draftSpot, activePresets.spotCueDefaults)}
                  onReset={() => patchDraftSpot(resolveDefaultPresets(userDefaults).spotCueDefaults)}
                />
              </div>

              <div
                className={`grid grid-cols-1 gap-2.5 text-xs ${
                  cueControllableMods.length > 0 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                }`}
              >
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.defaultInt')}
                  </label>
                  <SelectPopover
                    disabled={isReadOnly}
                    value={draftSpot.defaultIntensity ?? '100'}
                    onChange={(val) => patchDraftSpot({ defaultIntensity: val })}
                    options={defaultIntOptions}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.defaultSize')}
                  </label>
                  <SelectPopover
                    disabled={isReadOnly}
                    value={draftSpot.defaultSize ?? 'Half Body'}
                    onChange={(val) => patchDraftSpot({ defaultSize: val })}
                    options={defaultSizeOptions}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('followspots.defaultColor')}
                  </label>
                  <SelectPopover
                    disabled={isReadOnly}
                    value={draftSpot.defaultColor ?? 'Open'}
                    onChange={(val) => patchDraftSpot({ defaultColor: val })}
                    options={defaultColorOptions}
                  />
                </div>

                {cueControllableMods.length > 0 && (
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-400">
                      {t('followspots.defaultModifiers')}
                    </label>
                    <div className="min-h-[31px] bg-zinc-950 border border-zinc-800 rounded-md px-2 py-1 flex flex-wrap items-center gap-1">
                      {cueControllableMods.map((m) => {
                        const isOn = defaultActiveModCodes.includes(m.code);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={isReadOnly}
                            onClick={() => {
                              const next = isOn
                                ? defaultActiveModCodes.filter((c) => c !== m.code)
                                : [...defaultActiveModCodes, m.code];
                              patchDraftSpot({
                                defaultModifiers: serializeModifiersList(next, false)
                              });
                            }}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10.5px] font-mono font-bold transition-colors ${
                              isOn
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                            } disabled:opacity-40`}
                          >
                            <FrameSwatch
                              hex={m.hex}
                              diffused={isFrostItem(m)}
                              sizeClass="w-2.5 h-2.5"
                            />
                            <span>+{m.code}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <BlockApplyFooter
                isDirty={defaultsDirty}
                isReadOnly={isReadOnly}
                canApplyAll={spots.length > 1}
                isSyncedAll={defaultsSyncedAll}
                onApply={() => applyDefaultsBlock(false)}
                onApplyAll={() => applyDefaultsBlock(true)}
                onDiscard={discardDefaultsBlock}
              />
            </div>

            {/* 4. Dual-Column Color Frames: Library (Left) -> Assigned (Right) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.boomerangTitle')} — {draftSpot.name} ({draftSpot.frames?.length || 0})
                    </h3>
                    <CardStatusBadges
                      isDirty={framesDirty}
                      isReadOnly={isReadOnly}
                      showSync={spots.length > 1}
                      isSyncedAll={boomerangSyncedAll}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.boomerangTip')}
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <ToggleSwitch
                    disabled={isReadOnly}
                    checked={draftFrameShortcuts}
                    onChange={setDraftFrameShortcuts}
                    label={t('followspots.frameNumericShortcutsToggle')}
                  />
                  <ResetDefaultsButton
                    isReadOnly={isReadOnly}
                    isAtDefaults={areColorFramesAtDefaults(
                      draftSpot.frames,
                      draftSpot.defaultColor,
                      draftFrameShortcuts,
                      activePresets.colorFrames
                    )}
                    onReset={() => {
                      const p = resolveDefaultPresets(userDefaults).colorFrames;
                      patchDraftSpot({ frames: p.frames, defaultColor: p.defaultColor });
                      setDraftFrameShortcuts(p.frameNumericShortcuts);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Color Library */}
                <div className="lg:col-span-7">
                  <GelCatalogGrid3Col
                    compact
                    disabled={isReadOnly}
                    loadedFrames={draftSpot.frames || []}
                    customGels={draftCustomGels}
                    onOpenCustomModal={() => setCustomModalOpen(true)}
                    onAddGel={handleAddGelToBoomerang}
                  />
                </div>

                {/* Right Column: Assigned Frames (aligned top-for-top with Left Column) */}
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
                  className={`lg:col-span-5 lg:border-l lg:border-zinc-800 lg:pl-4 space-y-2 rounded-lg transition-colors ${
                    dropZoneActive === 'boomerang' ? 'ring-2 ring-[#0A84FF]/60 bg-[#0A84FF]/5 p-1 -m-1' : ''
                  }`}
                >
                  <div className="h-5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.assignedColumn', { name: draftSpot.name })}
                    </span>
                  </div>

                  <div className="h-[30px] flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>{t('followspots.dragOrClickHint')}</span>
                    <span className="text-[10px] font-semibold text-amber-400/90">
                      {t('followspots.defaultStarHint')}
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-[300px] overflow-y-auto">
                    {(draftSpot.frames || []).map((frame, idx) => {
                      const isOpenSlot =
                        String(frame.brand || '').toLowerCase() === 'open' ||
                        String(frame.slot || '').toLowerCase() === 'open';
                      const isDefault =
                        String(draftSpot.defaultColor ?? '').trim().toLowerCase() ===
                        String(frame.code || '').trim().toLowerCase();
                      const showCode =
                        frame.code.trim().toLowerCase() !== frame.slot.trim().toLowerCase();
                      const numKey = isOpenSlot ? '0' : frame.slot.replace(/^F/i, '');
                      const canDeleteFrame = !isReadOnly && (draftSpot.frames || []).length > 1;

                      const frameDropPos = frameDragOver?.idx === idx ? frameDragOver.pos : null;

                      return (
                        <div
                          key={frame.id}
                          draggable={!isReadOnly}
                          onDragStart={(e) => {
                            if (isReadOnly) return;
                            setDragFrameIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                          }}
                          onDragOver={(e) => {
                            if (isReadOnly) return;
                            const isGelDrag = e.dataTransfer.types.includes('application/x-spotcue-gel');
                            if (dragFrameIdx === null && !isGelDrag) return;
                            if (dragFrameIdx === idx) return;
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                            setFrameDragOver({ idx, pos });
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget)) {
                              setFrameDragOver((prev) => (prev?.idx === idx ? null : prev));
                            }
                          }}
                          onDrop={(e) => {
                            const dropPos =
                              frameDragOver?.idx === idx ? frameDragOver.pos : 'before';
                            const rawGel = e.dataTransfer.getData('application/x-spotcue-gel');
                            if (rawGel) {
                              e.preventDefault();
                              e.stopPropagation();
                              setDropZoneActive(null);
                              setFrameDragOver(null);
                              try {
                                const gel = JSON.parse(rawGel);
                                if (gel?.code) {
                                  handleAddGelToBoomerang(gel, dropPos === 'after' ? idx + 1 : idx);
                                }
                              } catch {}
                              return;
                            }
                            if (dragFrameIdx !== null) {
                              e.preventDefault();
                              reorderFrame(dragFrameIdx, idx, dropPos);
                              setDragFrameIdx(null);
                            }
                            setFrameDragOver(null);
                          }}
                          onDragEnd={() => {
                            setDragFrameIdx(null);
                            setFrameDragOver(null);
                          }}
                          className={`relative flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                            dragFrameIdx === idx ? 'opacity-50' : ''
                          }`}
                        >
                          {frameDropPos === 'before' && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                            />
                          )}
                          {frameDropPos === 'after' && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                            />
                          )}
                          <div className="flex items-center gap-2 min-w-0">
                            {!isReadOnly ? (
                              <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                            ) : (
                              <span className="w-3.5 shrink-0" />
                            )}
                            {draftFrameShortcuts && (
                              <span className="w-4 h-4 rounded bg-zinc-900 border border-zinc-700/80 font-mono text-[10px] font-bold text-zinc-400 flex items-center justify-center shrink-0">
                                {numKey}
                              </span>
                            )}
                            <FrameSwatch
                              hex={frame.hex}
                              hex2={frame.hex2 || ''}
                              refImage={frame.refImage || ''}
                              diffused={isFrostItem(frame)}
                              sizeClass="w-3.5 h-3.5"
                            />
                            <span className="ml-0.5 inline-flex items-center gap-1.5 min-w-0">
                              <span className="font-mono text-xs font-extrabold text-zinc-100 shrink-0">
                                {frame.slot}
                              </span>
                              {showCode && (
                                <span className="font-mono text-xs font-semibold text-zinc-200 shrink-0">
                                  {frame.code}
                                </span>
                              )}
                              <span className="text-xs font-normal text-zinc-400 truncate">
                                {frame.name}
                              </span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isReadOnly}
                              title={isDefault ? t('followspots.defaultBadge') : t('followspots.setAsDefault')}
                              onClick={() =>
                                patchDraftSpot({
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
                            <div className="min-w-[24px] flex items-center justify-end">
                              <InlineConfirmDelete
                                disabled={!canDeleteFrame}
                                confirmLabel={t('cueSheet.confirm')}
                                onConfirm={() => deleteFrame(idx)}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <BlockApplyFooter
                isDirty={framesDirty}
                isReadOnly={isReadOnly}
                canApplyAll={spots.length > 1}
                isSyncedAll={boomerangSyncedAll}
                onApply={() => applyFramesBlock(false)}
                onApplyAll={() => applyFramesBlock(true)}
                onDiscard={discardFramesBlock}
              />
            </div>

            {/* 5. Dual-Column Beam Sizes: Library (Left) -> Assigned (Right) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {t('followspots.beamSizesTitle')} — {draftSpot.name} ({spotBeamSizes.length})
                    </h3>
                    <CardStatusBadges
                      isDirty={beamsDirty}
                      isReadOnly={isReadOnly}
                      showSync={spots.length > 1}
                      isSyncedAll={beamsSyncedAll}
                      t={t}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {t('followspots.beamSizesTip')}
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <ToggleSwitch
                    disabled={isReadOnly}
                    checked={draftBeamShortcuts}
                    onChange={setDraftBeamShortcuts}
                    label={t('followspots.numericShortcutsToggle')}
                  />
                  <ResetDefaultsButton
                    isReadOnly={isReadOnly}
                    isAtDefaults={
                      areCodeLabelListsEqual(
                        spotBeamSizes.map((b) => resolveBeamSize(b, draftBeamLibrary)),
                        activePresets.spotBeamSizes.beamSizes
                      ) &&
                      String(draftSpot.defaultSize ?? 'Half Body').trim().toLowerCase() ===
                        String(activePresets.spotBeamSizes.defaultSize || 'Half Body')
                          .trim()
                          .toLowerCase() &&
                      Boolean(draftBeamShortcuts) ===
                        Boolean(activePresets.spotBeamSizes.beamNumericShortcuts)
                    }
                    onReset={() => {
                      const p = resolveDefaultPresets(userDefaults).spotBeamSizes;
                      patchDraftSpot({ beamSizes: p.beamSizes, defaultSize: p.defaultSize });
                      setDraftBeamShortcuts(p.beamNumericShortcuts);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Column: Show Beam Size Library */}
                <div className="lg:col-span-7 space-y-2">
                  <div className="h-5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.beamLibraryColumn')} ({draftBeamLibrary.length})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                    {draftBeamLibrary.map((sz, idx) => {
                      const item = resolveBeamSize(sz, draftBeamLibrary);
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
                            {!isReadOnly && draftBeamLibrary.length > 1 && (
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
                  <div className="h-5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      {t('followspots.assignedColumn', { name: draftSpot.name })}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {t('followspots.dragOrClickHint')}
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden max-h-[300px] overflow-y-auto">
                    {spotBeamSizes.map((sz, idx) => {
                      const item = resolveBeamSize(sz, draftBeamLibrary);
                      const isDefault =
                        resolveBeamSize(draftSpot.defaultSize || '', draftBeamLibrary).value.toLowerCase() ===
                        item.value.toLowerCase();

                      const beamDropPos = beamDragOver?.idx === idx ? beamDragOver.pos : null;

                      return (
                        <div
                          key={`${item.code}-${idx}`}
                          draggable={!isReadOnly}
                          onDragStart={(e) => {
                            setDragBeamIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                          }}
                          onDragOver={(e) => {
                            if (isReadOnly) return;
                            const isBeamDrag = e.dataTransfer.types.includes('application/x-spotcue-beam');
                            if (dragBeamIdx === null && !isBeamDrag) return;
                            if (dragBeamIdx === idx) return;
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                            setBeamDragOver({ idx, pos });
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget)) {
                              setBeamDragOver((prev) => (prev?.idx === idx ? null : prev));
                            }
                          }}
                          onDrop={(e) => {
                            const dropPos = beamDragOver?.idx === idx ? beamDragOver.pos : 'before';
                            const rawBeam = e.dataTransfer.getData('application/x-spotcue-beam');
                            if (rawBeam) {
                              e.preventDefault();
                              e.stopPropagation();
                              setDropZoneActive(null);
                              setBeamDragOver(null);
                              try {
                                const beam = JSON.parse(rawBeam);
                                if (beam) {
                                  assignBeamSizeToSpot(beam, dropPos === 'after' ? idx + 1 : idx);
                                }
                              } catch {}
                              return;
                            }
                            if (dragBeamIdx !== null) {
                              e.preventDefault();
                              reorderSpotBeamSize(dragBeamIdx, idx, dropPos);
                              setDragBeamIdx(null);
                            }
                            setBeamDragOver(null);
                          }}
                          onDragEnd={() => {
                            setDragBeamIdx(null);
                            setBeamDragOver(null);
                          }}
                          className={`relative flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-zinc-900/60 transition-colors ${
                            dragBeamIdx === idx ? 'opacity-50' : ''
                          }`}
                        >
                          {beamDropPos === 'before' && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                            />
                          )}
                          {beamDropPos === 'after' && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 inset-x-0 h-[2.5px] rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.95)] z-30"
                            />
                          )}
                          <div className="flex items-center gap-2 min-w-0">
                            {!isReadOnly && (
                              <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
                            )}
                            {draftBeamShortcuts && (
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
                                patchDraftSpot({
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

              <BlockApplyFooter
                isDirty={beamsDirty}
                isReadOnly={isReadOnly}
                canApplyAll={spots.length > 1}
                isSyncedAll={beamsSyncedAll}
                onApply={() => applyBeamsBlock(false)}
                onApplyAll={() => applyBeamsBlock(true)}
                onDiscard={discardBeamsBlock}
              />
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
