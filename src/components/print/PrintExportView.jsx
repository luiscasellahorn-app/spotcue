import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Printer, FileSpreadsheet, FileJson } from 'lucide-react';
import { useLang, translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  formatTargetDisplay,
  computeProjectTracking,
  getOrderedCues
} from '../../utils/tracking.js';
import {
  sanitizeOperatorForPublic,
  sanitizeProjectForSpotcueExport
} from '../../utils/privacy.js';
import {
  MARGIN_PRESETS,
  getPaperDimensions,
  formatPrintColor,
  normalizeCoverLayout
} from '../../utils/printLayout.js';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import {
  resolveDefaultPresets,
  DEFAULT_PRINT_VISIBLE_COLS,
  DEFAULT_PRINT_COVER_BLOCKS,
  DEFAULT_PRINT_TECH_BLOCKS
} from '../../utils/defaultPresets.js';
import {
  buildCallingScript,
  normalizeCallingOptions,
  formatCallingSeconds
} from '../../utils/callingScript.js';
import PrintLeftRail from './PrintLeftRail.jsx';
import PrintSheetPreview from './PrintSheetPreview.jsx';

const GUTTER_LEFT = 88;
const DEFAULT_COVER_ORDER = ['team', 'operators', 'cast', 'notes', 'customText'];
const DEFAULT_TECH_ORDER = ['fixtures', 'boomerang', 'houseNotes', 'glossary', 'customText'];

function escapeCsvCell(val) {
  let str = String(val ?? '');
  const trimmed = str.trimStart();
  if (
    trimmed.length > 0 &&
    (/^[=+@\t\r]/.test(trimmed) ||
      (trimmed.startsWith('-') && !/^-\d+(\.\d+)?s?$/.test(trimmed)))
  ) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PrintExportView({
  project,
  operators = [],
  orderedCues = [],
  trackingByCue = {},
  designerName = '',
  isReadOnly = false,
  userDefaults = null,
  onUpdateProject,
  onRequestSeal
}) {
  const { lang, t } = useLang();
  const defaultPrint = useMemo(
    () => resolveDefaultPresets(userDefaults).printOptions,
    [userDefaults]
  );

  // Core document options
  const [docType, setDocType] = useState(() => defaultPrint.docType);
  const [selectedSpotId, setSelectedSpotId] = useState(() => project?.spots?.[0]?.id || '');
  const [selectedMasterSpotIds, setSelectedMasterSpotIds] = useState(() =>
    (project?.spots || []).map((s) => s.id)
  );
  const [masterLayoutMode, setMasterLayoutMode] = useState(() => defaultPrint.masterLayoutMode);
  const [splitStrategy, setSplitStrategy] = useState(() => defaultPrint.splitStrategy || 'balanced');
  const [manualColBreaks, setManualColBreaks] = useState([]);
  const [individualMode, setIndividualMode] = useState(() => defaultPrint.individualMode);

  // Paper
  const [paperSize, setPaperSize] = useState(() => defaultPrint.paperSize);
  const [orientation, setOrientation] = useState(() => defaultPrint.orientation);
  const [marginPreset, setMarginPreset] = useState(() => defaultPrint.marginPreset || 'normal');
  const [bindingEdge, setBindingEdge] = useState(() => defaultPrint.bindingEdge || 'none');
  const [fontScale, setFontScale] = useState(() => defaultPrint.fontScale);
  const [colorFormat, setColorFormat] = useState(() => defaultPrint.colorFormat);

  // Cover
  const [includeCoverPage, setIncludeCoverPage] = useState(() => defaultPrint.includeCoverPage);
  const [coverPreset, setCoverPreset] = useState(() =>
    normalizeCoverLayout(defaultPrint.coverLayout)
  );
  const [coverCustomEdit, setCoverCustomEdit] = useState(false);
  const [coverBlocks, setCoverBlocks] = useState(() => ({
    ...DEFAULT_PRINT_COVER_BLOCKS,
    ...(defaultPrint.coverBlocks || {})
  }));
  const [coverOrder, setCoverOrder] = useState(DEFAULT_COVER_ORDER);
  const [coverSpans, setCoverSpans] = useState({});
  const [coverCustomText, setCoverCustomText] = useState('');
  const [castPlacement, setCastPlacement] = useState(() => defaultPrint.castPlacement || 'auto');
  const [includeInternalContacts, setIncludeInternalContacts] = useState(
    () => defaultPrint.includeInternalContacts
  );

  // Tech Sheet
  const [includeTechSheet, setIncludeTechSheet] = useState(() => defaultPrint.includeTechSheet);
  const [techPages, setTechPages] = useState(() => defaultPrint.techPages || 'auto');
  const [boomerangMode, setBoomerangMode] = useState(() => defaultPrint.boomerangMode || 'grouped');
  const [techLayoutMode, setTechLayoutMode] = useState(
    () => defaultPrint.techLayoutMode || 'optimal'
  );
  const [techBlocks, setTechBlocks] = useState(() => ({
    ...DEFAULT_PRINT_TECH_BLOCKS,
    ...(defaultPrint.techBlocks || {})
  }));
  const [techOrder, setTechOrder] = useState(DEFAULT_TECH_ORDER);
  const [techSpans, setTechSpans] = useState({});
  const [techCustomText, setTechCustomText] = useState('');
  const [fixtureColWidths, setFixtureColWidths] = useState(null);

  // Cue Sheet
  const [sectionFlow, setSectionFlow] = useState(() => defaultPrint.sectionFlow);
  const [visiblePrintCols, setVisiblePrintCols] = useState(() => ({
    ...DEFAULT_PRINT_VISIBLE_COLS,
    ...(defaultPrint.visiblePrintCols || {})
  }));

  // Calling Script
  const [callingOptions, setCallingOptions] = useState(() =>
    normalizeCallingOptions(defaultPrint.callingOptions)
  );
  const [userTouchedOrientation, setUserTouchedOrientation] = useState(false);
  const [callingStats, setCallingStats] = useState({
    total: 0,
    warnings: 0,
    standbys: 0,
    gos: 0
  });

  // UI chrome
  const [previewFilter, setPreviewFilter] = useState('all'); // all | cover | tech | cues
  const [zoomMode, setZoomMode] = useState('fit'); // fit | custom
  const [zoomScale, setZoomScale] = useState(1);
  const [openAccordions, setOpenAccordions] = useState({
    paper: true,
    cover: true,
    tech: true,
    cues: true
  });
  const [manifestInfo, setManifestInfo] = useState({
    totalPages: 0,
    coverCount: 0,
    techCount: 0,
    cueCount: 0
  });
  const [dragState, setDragState] = useState(null);
  const [dropTargetKey, setDropTargetKey] = useState('');

  const previewViewportRef = useRef(null);
  const [containerSize, setContainerSize] = useState({ width: 960, height: 680 });

  const paperDims = useMemo(
    () => getPaperDimensions(paperSize, orientation),
    [paperSize, orientation]
  );

  useEffect(() => {
    const vp = previewViewportRef.current;
    if (!vp || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect?.width;
        const h = entry.contentRect?.height;
        if (w || h) {
          setContainerSize((prev) => ({
            width: w ? Math.max(320, w) : prev.width,
            height: h ? Math.max(260, h) : prev.height
          }));
        }
      }
    });
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (selectedSpotId === '__all__') return;
    if (project?.spots?.length && !project.spots.some((s) => s.id === selectedSpotId)) {
      setSelectedSpotId(project.spots[0].id);
    }
  }, [project?.spots, selectedSpotId]);

  useEffect(() => {
    const validIds = new Set((project?.spots || []).map((s) => s.id));
    setSelectedMasterSpotIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      return kept.length > 0 ? kept : Array.from(validIds);
    });
  }, [project?.spots]);

  // Dynamic @page size & margin injection for window.print()
  useEffect(() => {
    const styleId = 'spotcue-dynamic-page-style';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    const mm = MARGIN_PRESETS[marginPreset]?.mm ?? MARGIN_PRESETS.normal.mm;
    const minPageH = `calc(${paperDims.cssHeight} - ${mm * 2}mm - 2px)`;
    styleEl.textContent = `@media print { @page { size: ${paperDims.cssSize}; margin: ${mm}mm; } :root { --spotcue-print-page-min-h: ${minPageH}; } }`;
  }, [paperDims.cssSize, paperDims.cssHeight, marginPreset]);

  const handleManifestChange = useCallback((next) => {
    setManifestInfo((prev) =>
      prev.totalPages === next.totalPages &&
      prev.coverCount === next.coverCount &&
      prev.techCount === next.techCount &&
      prev.cueCount === next.cueCount
        ? prev
        : next
    );
  }, []);

  const handleCallingStatsChange = useCallback((next) => {
    setCallingStats((prev) =>
      prev.total === next.total &&
      prev.warnings === next.warnings &&
      prev.standbys === next.standbys &&
      prev.gos === next.gos
        ? prev
        : next
    );
  }, []);

  const handleOrientationChange = (nextOrient) => {
    setUserTouchedOrientation(true);
    setOrientation(nextOrient);
  };

  const handleDocTypeChange = (nextDocType) => {
    setDocType(nextDocType);
    if (!userTouchedOrientation) {
      setOrientation(nextDocType === 'calling' ? 'portrait' : 'landscape');
    }
  };

  if (!project) return null;

  const publicOperators = operators.map((o) => sanitizeOperatorForPublic(o));
  const safeOpById = new Map(publicOperators.map((o) => [o.id, o]));

  const manualBreaksCount =
    (project.sections || []).filter((s) => Boolean(s.pageBreakBefore)).length +
    (project.cues || []).filter((c) => Boolean(c.pageBreakBefore)).length;

  const handleToggleSectionPageBreak = (sectionId) => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      sections: (proj.sections || []).map((sec) =>
        sec.id === sectionId ? { ...sec, pageBreakBefore: !sec.pageBreakBefore } : sec
      )
    }));
  };

  const handleToggleCuePageBreak = (cueId) => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      cues: (proj.cues || []).map((c) =>
        c.id === cueId ? { ...c, pageBreakBefore: !c.pageBreakBefore } : c
      )
    }));
  };

  const handleClearManualBreaks = () => {
    if (isReadOnly || manualBreaksCount === 0) return;
    onUpdateProject((proj) => ({
      ...proj,
      sections: (proj.sections || []).map((sec) =>
        sec.pageBreakBefore ? { ...sec, pageBreakBefore: false } : sec
      ),
      cues: (proj.cues || []).map((c) =>
        c.pageBreakBefore ? { ...c, pageBreakBefore: false } : c
      )
    }));
  };

  const toggleAccordion = (id) => {
    setOpenAccordions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleMasterSpot = (spotId) => {
    setSelectedMasterSpotIds((prev) => {
      if (prev.includes(spotId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== spotId);
      }
      return [...prev, spotId];
    });
    setManualColBreaks([]);
  };

  const handleToggleColBreak = (idx) => {
    setMasterLayoutMode('split');
    setSplitStrategy('manual');
    setManualColBreaks((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const togglePrintCol = (colKey) => {
    setVisiblePrintCols((prev) => ({ ...prev, [colKey]: !prev[colKey] }));
  };

  const toggleCoverBlock = (blockKey) => {
    setCoverBlocks((prev) => ({ ...prev, [blockKey]: !prev[blockKey] }));
  };

  const toggleTechBlock = (blockKey) => {
    setTechBlocks((prev) => ({ ...prev, [blockKey]: !prev[blockKey] }));
  };

  const handleCoverPresetChange = (nextPreset) => {
    setCoverPreset(nextPreset);
    setCoverCustomEdit(false);
    setCoverSpans({});
  };

  const handleToggleCoverCustomEdit = () => {
    setCoverCustomEdit((prev) => {
      const next = !prev;
      if (next && coverPreset === 'visual') {
        setCoverPreset('dossier');
      }
      return next;
    });
  };

  const widgetHandlers = {
    onResizeSpan: (scope, id, nextSpan) => {
      if (scope === 'cover') setCoverSpans((prev) => ({ ...prev, [id]: nextSpan }));
      else setTechSpans((prev) => ({ ...prev, [id]: nextSpan }));
    },
    onResetSpan: (scope, id) => {
      if (scope === 'cover') {
        setCoverSpans((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      } else {
        setTechSpans((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }
    },
    onDragStartWidget: (e, scope, id) => {
      setDragState({ scope, id });
      e.dataTransfer.effectAllowed = 'move';
      try {
        e.dataTransfer.setData('text/plain', `${scope}:${id}`);
      } catch {
        // ignore synthetic drag events without writable dataTransfer
      }
    },
    onDragOverWidget: (e, scope, id) => {
      if (!dragState || dragState.scope !== scope || dragState.id === id) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const key = `${scope}:${id}`;
      if (dropTargetKey !== key) setDropTargetKey(key);
    },
    onDragLeaveWidget: (_e, scope, id) => {
      const key = `${scope}:${id}`;
      setDropTargetKey((prev) => (prev === key ? '' : prev));
    },
    onDropWidget: (e, scope, targetId) => {
      e.preventDefault();
      setDropTargetKey('');
      if (!dragState || dragState.scope !== scope || dragState.id === targetId) {
        setDragState(null);
        return;
      }
      const reorder = (list) => {
        const next = [...list];
        const fromIdx = next.indexOf(dragState.id);
        const toIdx = next.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1) return list;
        next.splice(fromIdx, 1);
        next.splice(toIdx, 0, dragState.id);
        return next;
      };
      if (scope === 'cover') setCoverOrder(reorder);
      else setTechOrder(reorder);
      setDragState(null);
    },
    onDragEndWidget: () => {
      setDragState(null);
      setDropTargetKey('');
    }
  };

  // True Whole-Page Fit: Portrait fits full page height; Landscape fits width (+ left gutter)
  const trackW = paperDims.widthPx + GUTTER_LEFT;
  const availableW = Math.max(280, containerSize.width - 36);
  const availableH = Math.max(260, containerSize.height - 36);
  const fitScale =
    orientation === 'portrait'
      ? Math.min(1, availableW / trackW, availableH / paperDims.heightPx)
      : Math.min(1, availableW / trackW);
  const activeScale = zoomMode === 'fit' ? fitScale : zoomScale;
  const displayZoomPct = Math.round(activeScale * 100);

  const handleZoomStep = (delta) => {
    setZoomMode('custom');
    setZoomScale((prev) => {
      const base = zoomMode === 'fit' ? fitScale : prev;
      return Math.max(0.35, Math.min(1.6, Math.round((base + delta) * 100) / 100));
    });
  };

  const slugTitle = (project.title || 'spotcue')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const handlePrintPdf = () => {
    onRequestSeal(
      t('print.printPdf'),
      () => {
        setTimeout(() => {
          window.print();
        }, 90);
      },
      'print'
    );
  };

  const handleExportCsv = () => {
    onRequestSeal(
      t('print.exportCsv'),
      (sealedProject, sealedVersion) => {
      const te = (key, vars) => translateWithDict(lang, key, vars);
      const cues = getOrderedCues(sealedProject);
      const tracking = computeProjectTracking(sealedProject);

      if (docType === 'calling') {
        const res = buildCallingScript({
          project: sealedProject,
          operators,
          orderedCues: cues,
          trackingByCue: tracking,
          selectedSpotIds: selectedMasterSpotIds,
          options: callingOptions,
          colorFormat,
          lang
        });
        const callHeaders = [
          'Section',
          te('print.calling.colQ'),
          te('print.calling.colTime'),
          te('print.calling.colCall'),
          te('print.colLx'),
          'Visual',
          te('print.calling.chipTrigger'),
          te('print.calling.chipNotes'),
          te('print.calling.colScript')
        ];
        const callRows = [callHeaders.map(escapeCsvCell).join(',')];

        const formatGroupLine = (grp) => {
          const cmdWord = te(`commands.${grp.cmd}`).toUpperCase();
          const parts = [grp.label, cmdWord];
          if (grp.common?.target) parts.push(grp.common.target);
          else if (grp.common?.targetRef) parts.push(`(${grp.common.targetRef})`);
          if (grp.common?.pos) parts.push(grp.common.pos);
          if (grp.common?.spotNotes) parts.push(grp.common.spotNotes);
          if (grp.common?.size) parts.push(grp.common.size);
          if (grp.common?.intensity) parts.push(grp.common.intensity);
          if (grp.common?.colorObj?.text) parts.push(grp.common.colorObj.text);
          if (grp.common?.time) parts.push(te('print.calling.inDur', { t: grp.common.time }));
          if (grp.diffs && grp.diffs.length > 0) {
            const diffStr = grp.diffs
              .map((d) => {
                const df = [];
                if (d.fields?.target) df.push(d.fields.target);
                if (d.fields?.pos) df.push(d.fields.pos);
                if (d.fields?.size) df.push(d.fields.size);
                if (d.fields?.intensity) df.push(d.fields.intensity);
                if (d.fields?.colorObj?.text) df.push(d.fields.colorObj.text);
                if (d.fields?.time) df.push(te('print.calling.inDur', { t: d.fields.time }));
                if (d.fields?.spotNotes) df.push(d.fields.spotNotes);
                return df.length > 0 ? `${d.label}: ${df.join(' · ')}` : '';
              })
              .filter(Boolean)
              .join(' | ');
            if (diffStr) parts.push(`[${diffStr}]`);
          }
          return parts.filter(Boolean).join(' · ');
        };

        res.events.forEach((ev) => {
          const tc = ev.timeSec !== null ? formatCallingSeconds(ev.timeSec) : '';
          const callLabel =
            ev.type === 'warning'
              ? te('print.calling.badgeWarn')
              : ev.type === 'standby'
                ? te('print.calling.badgeStandby')
                : te('print.calling.badgeGo');
          const scriptText =
            ev.type === 'warning'
              ? `${ev.textHint}${callingOptions.speakCountdown && ev.leadSec > 0 ? ` · ${te('print.calling.inSeconds', { s: ev.leadSec })}` : ''}`
              : (ev.groups || []).map(formatGroupLine).join(' ; ') +
                (ev.type === 'standby' && callingOptions.speakCountdown && ev.leadSec > 0
                  ? ` · ${te('print.calling.inSeconds', { s: ev.leadSec })}`
                  : '');

          callRows.push(
            [
              ev.sectionTitle,
              ev.cueNum,
              tc,
              callLabel,
              ev.type === 'go' ? ev.lxQ || '' : '',
              ev.type === 'go' && ev.isVisual ? te('print.calling.visualBadge') : '',
              ev.type === 'go' ? ev.trigger || '' : '',
              ev.type === 'go' ? ev.cueNotes || '' : '',
              scriptText
            ]
              .map(escapeCsvCell)
              .join(',')
          );

          if (ev.trailingStandbyGroups && ev.trailingStandbyGroups.length > 0) {
            const targetNums = Array.from(
              new Set(ev.trailingStandbyGroups.map((g) => g.forCueNum).filter(Boolean))
            );
            callRows.push(
              [
                ev.sectionTitle,
                ev.cueNum,
                tc,
                `${te('print.calling.badgeStandby')}${targetNums.length ? ` -> Cue ${targetNums.join(', ')}` : ''}`,
                '',
                '',
                '',
                '',
                ev.trailingStandbyGroups.map(formatGroupLine).join(' ; ')
              ]
                .map(escapeCsvCell)
                .join(',')
            );
          }
        });

        triggerDownload(
          `${slugTitle}_calling_${sealedVersion.label}.csv`,
          '\uFEFF' + callRows.join('\r\n'),
          'text/csv;charset=utf-8'
        );
        return;
      }

      const unassignedLabel = te('cast.unassignedActor');

      const allProjSpots = sealedProject.spots || [];
      let spotsToExport = allProjSpots;
      if (docType === 'individual') {
        spotsToExport =
          selectedSpotId === '__all__'
            ? allProjSpots
            : allProjSpots.filter((s) => s.id === selectedSpotId);
      } else if (selectedMasterSpotIds.length > 0) {
        const filtered = allProjSpots.filter((s) => selectedMasterSpotIds.includes(s.id));
        if (filtered.length > 0) spotsToExport = filtered;
      }

      const headers = [
        'Section',
        te('print.colQ'),
        te('print.colTime'),
        'Mode',
        te('print.colLx'),
        'Visual',
        te('print.colTrigger'),
        'Notes'
      ];

      spotsToExport.forEach((sp) => {
        const op = sp.operatorId ? safeOpById.get(sp.operatorId) : null;
        const opSuffix = op ? ` (${op.callsign || op.name})` : '';
        const prefix = `${sp.name}${opSuffix}`;
        headers.push(
          `${prefix} ${te('print.colCmd')}`,
          `${prefix} ${te('print.colTarget')}`,
          `${prefix} ${te('print.colPos')}`,
          `${prefix} ${te('print.colInt')}`,
          `${prefix} ${te('print.colDur')}`,
          `${prefix} ${te('print.colSize')}`,
          `${prefix} ${te('print.colColor')}`,
          `${prefix} ${te('print.colFsNote')}`
        );
      });

      const secTitleById = new Map((sealedProject.sections || []).map((s) => [s.id, s.title]));
      const rows = [headers.map(escapeCsvCell).join(',')];

      cues.forEach((cue) => {
        if (
          docType === 'individual' &&
          selectedSpotId !== '__all__' &&
          individualMode === 'compact' &&
          spotsToExport[0]
        ) {
          const act = cue.spots?.[spotsToExport[0].id];
          if (!act || (!act.cmd && !act.target && !act.pos && !act.intensity && !act.color)) {
            return;
          }
        }

        const row = [
          secTitleById.get(cue.sectionId) || '',
          cue.num,
          cue.timecode || '',
          (cue.timeMode || 'tc').toUpperCase(),
          cue.lxQ || '',
          cue.isVisual ? 'VISUAL' : '',
          cue.trigger || '',
          cue.notes || ''
        ];

        spotsToExport.forEach((sp) => {
          const cell = tracking[cue.id]?.[sp.id] || {};
          const act = cue.spots?.[sp.id] || {};
          const eff = cell.effective || {};
          const cmd = act.cmd || '';
          const inherit = !cmd && cell.isTracked ? true : cmd === 'adjust';

          const cmdLabel = cmd
            ? te(`commands.${cmd}`)
            : cell.isTracked
              ? `-> ${te('commands.track')}`
              : '';

          const rawTarget = act.target || (inherit ? eff.target : '');
          const targetLabel = formatTargetDisplay(
            rawTarget,
            sealedProject.characters || [],
            sealedProject.activeCast,
            sealedProject.targetDisplayMode || 'character',
            unassignedLabel
          ).display;

          const sizeRaw = act.size || (inherit ? eff.size : '');
          const colorCode = act.color || (inherit ? eff.color : '');
          const modStr =
            String(act.modifiers || '').toUpperCase() === 'NONE'
              ? ''
              : act.modifiers || (inherit ? eff.modifiers : '');
          const formattedColor =
            colorCode || modStr
              ? formatPrintColor(sp, colorCode, modStr, colorFormat).text
              : '';

          row.push(
            cmdLabel,
            targetLabel,
            act.pos || (inherit ? eff.pos : ''),
            act.intensity || (inherit ? eff.intensity : ''),
            act.time || '',
            sizeRaw ? translateBeamSize(sizeRaw, lang) : '',
            formattedColor,
            act.spotNotes || ''
          );
        });

        rows.push(row.map(escapeCsvCell).join(','));
      });

      const bom = '\uFEFF';
      triggerDownload(
        `${slugTitle}_${sealedVersion.label}.csv`,
        bom + rows.join('\r\n'),
        'text/csv;charset=utf-8'
      );
      },
      'csv'
    );
  };

  const handleExportSpotcue = () => {
    onRequestSeal(
      t('print.exportSpotcue'),
      (sealedProject, sealedVersion) => {
        const payload = sanitizeProjectForSpotcueExport(sealedProject, operators);
        triggerDownload(
          `${slugTitle}_${sealedVersion.label}.spotcue`,
          JSON.stringify(payload, null, 2),
          'application/json'
        );
      },
      'spotcue'
    );
  };

  const isPrintAtDefaults =
    docType === defaultPrint.docType &&
    individualMode === defaultPrint.individualMode &&
    masterLayoutMode === defaultPrint.masterLayoutMode &&
    splitStrategy === (defaultPrint.splitStrategy || 'balanced') &&
    paperSize === defaultPrint.paperSize &&
    orientation === defaultPrint.orientation &&
    marginPreset === (defaultPrint.marginPreset || 'normal') &&
    bindingEdge === (defaultPrint.bindingEdge || 'none') &&
    fontScale === defaultPrint.fontScale &&
    colorFormat === defaultPrint.colorFormat &&
    includeCoverPage === defaultPrint.includeCoverPage &&
    coverPreset === normalizeCoverLayout(defaultPrint.coverLayout) &&
    !coverCustomEdit &&
    !coverCustomText &&
    Object.keys(coverSpans).length === 0 &&
    castPlacement === (defaultPrint.castPlacement || 'auto') &&
    includeTechSheet === defaultPrint.includeTechSheet &&
    techPages === (defaultPrint.techPages || 'auto') &&
    boomerangMode === (defaultPrint.boomerangMode || 'grouped') &&
    techLayoutMode === (defaultPrint.techLayoutMode || 'optimal') &&
    !techCustomText &&
    Object.keys(techSpans).length === 0 &&
    fixtureColWidths === null &&
    sectionFlow === defaultPrint.sectionFlow &&
    includeInternalContacts === defaultPrint.includeInternalContacts &&
    selectedMasterSpotIds.length === (project?.spots || []).length &&
    Object.keys(DEFAULT_PRINT_VISIBLE_COLS).every(
      (k) => Boolean(visiblePrintCols[k]) === Boolean(defaultPrint.visiblePrintCols[k])
    ) &&
    Object.keys(DEFAULT_PRINT_COVER_BLOCKS).every(
      (k) => Boolean(coverBlocks[k]) === Boolean(defaultPrint.coverBlocks?.[k])
    ) &&
    Object.keys(DEFAULT_PRINT_TECH_BLOCKS).every(
      (k) => Boolean(techBlocks[k]) === Boolean(defaultPrint.techBlocks?.[k])
    ) &&
    JSON.stringify(callingOptions) ===
      JSON.stringify(normalizeCallingOptions(defaultPrint.callingOptions));

  const handleResetPrintDefaults = () => {
    const p = resolveDefaultPresets(userDefaults).printOptions;
    setDocType(p.docType);
    setSelectedMasterSpotIds((project?.spots || []).map((s) => s.id));
    setSelectedSpotId(project?.spots?.[0]?.id || '');
    setMasterLayoutMode(p.masterLayoutMode);
    setSplitStrategy(p.splitStrategy || 'balanced');
    setManualColBreaks([]);
    setIndividualMode(p.individualMode);
    setPaperSize(p.paperSize);
    setOrientation(p.orientation);
    setUserTouchedOrientation(false);
    setMarginPreset(p.marginPreset || 'normal');
    setBindingEdge(p.bindingEdge || 'none');
    setFontScale(p.fontScale);
    setColorFormat(p.colorFormat);
    setIncludeCoverPage(p.includeCoverPage);
    setCoverPreset(normalizeCoverLayout(p.coverLayout));
    setCoverCustomEdit(false);
    setCoverBlocks({ ...DEFAULT_PRINT_COVER_BLOCKS, ...(p.coverBlocks || {}) });
    setCoverOrder(DEFAULT_COVER_ORDER);
    setCoverSpans({});
    setCoverCustomText('');
    setCastPlacement(p.castPlacement || 'auto');
    setIncludeTechSheet(p.includeTechSheet);
    setTechPages(p.techPages || 'auto');
    setBoomerangMode(p.boomerangMode || 'grouped');
    setTechLayoutMode(p.techLayoutMode || 'optimal');
    setTechBlocks({ ...DEFAULT_PRINT_TECH_BLOCKS, ...(p.techBlocks || {}) });
    setTechOrder(DEFAULT_TECH_ORDER);
    setTechSpans({});
    setTechCustomText('');
    setFixtureColWidths(null);
    setSectionFlow(p.sectionFlow);
    setIncludeInternalContacts(p.includeInternalContacts);
    setVisiblePrintCols({ ...DEFAULT_PRINT_VISIBLE_COLS, ...(p.visiblePrintCols || {}) });
    setCallingOptions(normalizeCallingOptions(p.callingOptions));
    setPreviewFilter('all');
  };

  const anyCustomEditActive =
    (previewFilter === 'all' && (coverCustomEdit || techLayoutMode === 'custom')) ||
    (previewFilter === 'cover' && coverCustomEdit) ||
    (previewFilter === 'tech' && techLayoutMode === 'custom');
  const paperLabel = paperDims.spec.label;
  const orientLabel = orientation === 'portrait' ? t('print.portrait') : t('print.landscape');
  const pageUnit =
    manifestInfo.totalPages === 1 ? t('print.pageUnitSingular') : t('print.pageUnitPlural');

  const filterButtons = [
    { value: 'all', label: t('print.filterAll', { count: manifestInfo.totalPages }), disabled: false },
    { value: 'cover', label: t('print.filterCover'), disabled: manifestInfo.coverCount === 0 },
    { value: 'tech', label: t('print.filterTech'), disabled: manifestInfo.techCount === 0 },
    {
      value: 'cues',
      label: docType === 'calling' ? t('print.filterCalling') : t('print.filterCues'),
      disabled: manifestInfo.cueCount === 0
    }
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-zinc-950 print-only-container">
      <ModuleHeader
        layout="split"
        title={t('print.title')}
        subtitle={t('print.subtitle')}
        subTabs={[
          { value: 'master', label: 'Master' },
          { value: 'individual', label: 'Individual' },
          { value: 'calling', label: t('print.callingScriptTab') }
        ]}
        activeSubTab={docType}
        onChangeSubTab={handleDocTypeChange}
        subTabsRight={
          <div
            className="inline-flex items-center gap-1.5"
            title={t('print.filterTooltip')}
          >
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-500 mr-0.5">
              {t('print.filterLabel')}
            </span>
            <div className="inline-flex items-center rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 gap-0.5">
              {filterButtons.map((btn) => {
                const active = previewFilter === btn.value;
                return (
                  <button
                    key={btn.value}
                    type="button"
                    disabled={btn.disabled}
                    onClick={() => setPreviewFilter(btn.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#0A84FF] text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('print.exportCsv')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportSpotcue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
            >
              <FileJson className="w-3.5 h-3.5 text-sky-400" />
              <span>{t('print.exportSpotcue')}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-bold text-white shadow-sm transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t('print.printPdf')}</span>
            </button>
          </>
        }
      />

      {/* Split Master-Detail Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden print-only-container">
        <PrintLeftRail
          project={project}
          docType={docType}
          isReadOnly={isReadOnly}
          isPrintAtDefaults={isPrintAtDefaults}
          onResetPrintDefaults={handleResetPrintDefaults}
          openAccordions={openAccordions}
          onToggleAccordion={toggleAccordion}
          paperSize={paperSize}
          onChangePaperSize={setPaperSize}
          orientation={orientation}
          onChangeOrientation={handleOrientationChange}
          fontScale={fontScale}
          onChangeFontScale={setFontScale}
          marginPreset={marginPreset}
          onChangeMarginPreset={setMarginPreset}
          bindingEdge={bindingEdge}
          onChangeBindingEdge={setBindingEdge}
          includeCoverPage={includeCoverPage}
          onChangeIncludeCoverPage={setIncludeCoverPage}
          coverPreset={coverPreset}
          onChangeCoverPreset={handleCoverPresetChange}
          coverCustomEdit={coverCustomEdit}
          onToggleCoverCustomEdit={handleToggleCoverCustomEdit}
          coverBlocks={coverBlocks}
          onToggleCoverBlock={toggleCoverBlock}
          coverCustomText={coverCustomText}
          onChangeCoverCustomText={setCoverCustomText}
          castPlacement={castPlacement}
          onChangeCastPlacement={setCastPlacement}
          includeInternalContacts={includeInternalContacts}
          onChangeIncludeInternalContacts={setIncludeInternalContacts}
          includeTechSheet={includeTechSheet}
          onChangeIncludeTechSheet={setIncludeTechSheet}
          techPages={techPages}
          onChangeTechPages={setTechPages}
          boomerangMode={boomerangMode}
          onChangeBoomerangMode={setBoomerangMode}
          techLayoutMode={techLayoutMode}
          onChangeTechLayoutMode={setTechLayoutMode}
          techBlocks={techBlocks}
          onToggleTechBlock={toggleTechBlock}
          techCustomText={techCustomText}
          onChangeTechCustomText={setTechCustomText}
          fixtureColWidths={fixtureColWidths}
          onResetFixtureColWidths={() => setFixtureColWidths(null)}
          selectedSpotId={selectedSpotId}
          onChangeSelectedSpotId={setSelectedSpotId}
          selectedMasterSpotIds={selectedMasterSpotIds}
          onToggleMasterSpot={toggleMasterSpot}
          onSelectAllMasterSpots={() => {
            setSelectedMasterSpotIds((project.spots || []).map((s) => s.id));
            setManualColBreaks([]);
          }}
          individualMode={individualMode}
          onChangeIndividualMode={setIndividualMode}
          masterLayoutMode={masterLayoutMode}
          onChangeMasterLayoutMode={setMasterLayoutMode}
          splitStrategy={splitStrategy}
          onChangeSplitStrategy={setSplitStrategy}
          sectionFlow={sectionFlow}
          onChangeSectionFlow={setSectionFlow}
          visiblePrintCols={visiblePrintCols}
          onTogglePrintCol={togglePrintCol}
          colorFormat={colorFormat}
          onChangeColorFormat={setColorFormat}
          manualBreaksCount={manualBreaksCount}
          onClearManualBreaks={handleClearManualBreaks}
          callingOptions={callingOptions}
          onChangeCallingOptions={setCallingOptions}
        />

        {/* Right Live Sheet Viewport */}
        <section className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-zinc-950/90 print-only-container">
          {/* Preview Toolbar */}
          <div
            id="preview-toolbar"
            className="no-print shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-zinc-800/90 bg-zinc-900/50 text-[11px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-semibold text-zinc-200 whitespace-nowrap">
                {t('print.previewSummary', {
                  count: manifestInfo.totalPages,
                  unit: pageUnit,
                  paper: paperLabel,
                  orient: orientLabel
                })}
              </span>
              <span
                className={`text-[10.5px] truncate hidden md:inline ${
                  anyCustomEditActive ? 'text-sky-300' : 'text-zinc-400'
                }`}
              >
                {anyCustomEditActive
                  ? t('print.hintEditActive')
                  : docType === 'calling'
                    ? t('print.calling.statsSummary', {
                        total: callingStats.total,
                        warn: callingStats.warnings,
                        stby: callingStats.standbys,
                        go: callingStats.gos
                      })
                    : t('print.hintDefault')}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title={
                  orientation === 'portrait'
                    ? t('print.zoomFitPortraitTip')
                    : t('print.zoomFitLandscapeTip')
                }
                onClick={() => setZoomMode('fit')}
                className={`px-2 py-1 rounded border text-[10.5px] font-semibold transition-colors ${
                  zoomMode === 'fit'
                    ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {t('print.zoomFit')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoomMode('custom');
                  setZoomScale(1);
                }}
                className={`px-2 py-1 rounded border text-[10.5px] font-semibold font-mono transition-colors ${
                  zoomMode === 'custom' && Math.round(zoomScale * 100) === 100
                    ? 'bg-[#0A84FF] border-[#0A84FF] text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {t('print.actualSize')}
              </button>
              <div className="inline-flex items-center rounded border border-zinc-800 bg-zinc-950 ml-1">
                <button
                  type="button"
                  title={t('print.zoomOut')}
                  onClick={() => handleZoomStep(-0.1)}
                  className="px-2 py-1 text-zinc-300 hover:bg-zinc-800 font-bold leading-none"
                >
                  −
                </button>
                <span className="px-2 py-1 font-mono text-[10.5px] tabular-nums text-zinc-200 border-x border-zinc-800 min-w-[44px] text-center">
                  {displayZoomPct}%
                </span>
                <button
                  type="button"
                  title={t('print.zoomIn')}
                  onClick={() => handleZoomStep(0.1)}
                  className="px-2 py-1 text-zinc-300 hover:bg-zinc-800 font-bold leading-none"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Scrolling Paper Canvas */}
          <div
            ref={previewViewportRef}
            className="flex-1 overflow-auto p-5 print-only-container"
          >
            <div className="flex justify-center print-only-container">
              <div
                className="print-scale-outer"
                style={{
                  width: `${Math.round(trackW * activeScale)}px`
                }}
              >
                <div
                  className="print-scale-inner"
                  style={{
                    width: `${trackW}px`,
                    paddingLeft: `${GUTTER_LEFT}px`,
                    transform: `scale(${activeScale})`,
                    transformOrigin: 'top left'
                  }}
                >
                  <PrintSheetPreview
                    project={project}
                    operators={operators}
                    orderedCues={orderedCues}
                    trackingByCue={trackingByCue}
                    designerName={designerName}
                    docType={docType}
                    previewFilter={previewFilter}
                    selectedSpotId={selectedSpotId}
                    selectedMasterSpotIds={selectedMasterSpotIds}
                    masterLayoutMode={masterLayoutMode}
                    splitStrategy={splitStrategy}
                    manualColBreaks={manualColBreaks}
                    onToggleColBreak={handleToggleColBreak}
                    individualMode={individualMode}
                    paperSize={paperSize}
                    orientation={orientation}
                    marginPreset={marginPreset}
                    bindingEdge={bindingEdge}
                    fontScale={fontScale}
                    colorFormat={colorFormat}
                    includeCoverPage={includeCoverPage}
                    coverPreset={coverPreset}
                    coverCustomEdit={coverCustomEdit}
                    coverBlocks={coverBlocks}
                    coverOrder={coverOrder}
                    coverSpans={coverSpans}
                    coverCustomText={coverCustomText}
                    castPlacement={castPlacement}
                    includeTechSheet={includeTechSheet}
                    techPages={techPages}
                    boomerangMode={boomerangMode}
                    techLayoutMode={techLayoutMode}
                    techBlocks={techBlocks}
                    techOrder={techOrder}
                    techSpans={techSpans}
                    techCustomText={techCustomText}
                    fixtureColWidths={fixtureColWidths}
                    onChangeFixtureColWidths={setFixtureColWidths}
                    sectionFlow={sectionFlow}
                    includeInternalContacts={includeInternalContacts}
                    visiblePrintCols={visiblePrintCols}
                    onToggleSectionPageBreak={handleToggleSectionPageBreak}
                    onToggleCuePageBreak={handleToggleCuePageBreak}
                    activeScale={activeScale}
                    dropTargetKey={dropTargetKey}
                    widgetHandlers={widgetHandlers}
                    isReadOnly={isReadOnly}
                    onManifestChange={handleManifestChange}
                    callingOptions={callingOptions}
                    onCallingStatsChange={handleCallingStatsChange}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
