import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Printer, FileSpreadsheet, FileJson, ShieldCheck } from 'lucide-react';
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
  PAPER_SIZES,
  getPaperDimensions,
  formatPrintColor
} from '../../utils/printLayout.js';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import {
  resolveDefaultPresets,
  DEFAULT_PRINT_VISIBLE_COLS
} from '../../utils/defaultPresets.js';
import PrintSheetPreview from './PrintSheetPreview.jsx';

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

  const [docType, setDocType] = useState(() => defaultPrint.docType);
  const [selectedSpotId, setSelectedSpotId] = useState(() => project?.spots?.[0]?.id || '');
  const [selectedMasterSpotIds, setSelectedMasterSpotIds] = useState(() =>
    (project?.spots || []).map((s) => s.id)
  );
  const [masterLayoutMode, setMasterLayoutMode] = useState(
    () => defaultPrint.masterLayoutMode
  );
  const [individualMode, setIndividualMode] = useState(() => defaultPrint.individualMode);
  const [paperSize, setPaperSize] = useState(() => defaultPrint.paperSize);
  const [orientation, setOrientation] = useState(() => defaultPrint.orientation);
  const [fontScale, setFontScale] = useState(() => defaultPrint.fontScale);
  const [colorFormat, setColorFormat] = useState(() => defaultPrint.colorFormat);
  const [previewZoomMode, setPreviewZoomMode] = useState('fit'); // 'fit' | 'actual'

  // Print Pro options
  const [includeCoverPage, setIncludeCoverPage] = useState(() => defaultPrint.includeCoverPage);
  const [includeTechSheet, setIncludeTechSheet] = useState(() => defaultPrint.includeTechSheet);
  const [breakPerSection, setBreakPerSection] = useState(() => defaultPrint.breakPerSection);
  const [includeInternalContacts, setIncludeInternalContacts] = useState(
    () => defaultPrint.includeInternalContacts
  );
  const [visiblePrintCols, setVisiblePrintCols] = useState(() => ({
    ...defaultPrint.visiblePrintCols
  }));

  const previewViewportRef = useRef(null);
  const previewStackRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(960);
  const [naturalHeight, setNaturalHeight] = useState(0);

  const paperDims = useMemo(
    () => getPaperDimensions(paperSize, orientation),
    [paperSize, orientation]
  );
  const naturalWidth = paperDims.widthPx;

  useEffect(() => {
    const vp = previewViewportRef.current;
    if (!vp || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect?.width) {
          setContainerWidth(Math.max(320, entry.contentRect.width));
        }
      }
    });
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const stack = previewStackRef.current;
    if (!stack || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect?.height) {
          setNaturalHeight(entry.contentRect.height);
        }
      }
    });
    ro.observe(stack);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (selectedSpotId === '__all__') return;
    if (
      project?.spots?.length &&
      !project.spots.some((s) => s.id === selectedSpotId)
    ) {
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

  // Dynamic @page size/orientation injection for window.print()
  useEffect(() => {
    const styleId = 'spotcue-dynamic-page-style';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${paperDims.cssSize}; margin: 10mm; } }`;
  }, [paperDims.cssSize]);

  if (!project) return null;

  const publicOperators = operators.map((o) => sanitizeOperatorForPublic(o));
  const safeOpById = new Map(publicOperators.map((o) => [o.id, o]));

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

  const toggleMasterSpot = (spotId) => {
    setSelectedMasterSpotIds((prev) => {
      if (prev.includes(spotId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== spotId);
      }
      return [...prev, spotId];
    });
  };

  const togglePrintCol = (colKey) => {
    setVisiblePrintCols((prev) => ({ ...prev, [colKey]: !prev[colKey] }));
  };

  const slugTitle = (project.title || 'spotcue')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const handlePrintPdf = () => {
    onRequestSeal(t('print.printPdf'), () => {
      setTimeout(() => {
        window.print();
      }, 90);
    });
  };

  const handleExportCsv = () => {
    onRequestSeal(t('print.exportCsv'), (sealedProject, sealedVersion) => {
      const te = (key, vars) => translateWithDict(lang, key, vars);
      const cues = getOrderedCues(sealedProject);
      const tracking = computeProjectTracking(sealedProject);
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
    });
  };

  const handleExportSpotcue = () => {
    onRequestSeal(t('print.exportSpotcue'), (sealedProject, sealedVersion) => {
      const payload = sanitizeProjectForSpotcueExport(sealedProject, operators);
      triggerDownload(
        `${slugTitle}_${sealedVersion.label}.spotcue`,
        JSON.stringify(payload, null, 2),
        'application/json'
      );
    });
  };

  const spotOptions = [
    ...((project.spots || []).length > 1
      ? [
          {
            value: '__all__',
            label: t('print.allSpotsPacket'),
            sublabel: t('print.allSpotsPacketSub', { count: (project.spots || []).length })
          }
        ]
      : []),
    ...(project.spots || []).map((s) => ({
      value: s.id,
      label: s.name,
      sublabel: s.location || '',
      dotColor: s.accent
    }))
  ];

  const paperOptions = PAPER_SIZES.map((p) => ({
    value: p.id,
    label: p.label,
    sublabel: p.dimLabel
  }));

  const availableWidth = Math.max(300, containerWidth - 36);
  const fitScale = Math.min(1, availableWidth / naturalWidth);
  const activeScale = previewZoomMode === 'fit' ? fitScale : 1;
  const scalePct = Math.round(fitScale * 100);

  const isPrintAtDefaults =
    docType === defaultPrint.docType &&
    individualMode === defaultPrint.individualMode &&
    masterLayoutMode === defaultPrint.masterLayoutMode &&
    paperSize === defaultPrint.paperSize &&
    orientation === defaultPrint.orientation &&
    fontScale === defaultPrint.fontScale &&
    colorFormat === defaultPrint.colorFormat &&
    includeCoverPage === defaultPrint.includeCoverPage &&
    includeTechSheet === defaultPrint.includeTechSheet &&
    breakPerSection === defaultPrint.breakPerSection &&
    includeInternalContacts === defaultPrint.includeInternalContacts &&
    selectedMasterSpotIds.length === (project?.spots || []).length &&
    Object.keys(DEFAULT_PRINT_VISIBLE_COLS).every(
      (k) => Boolean(visiblePrintCols[k]) === Boolean(defaultPrint.visiblePrintCols[k])
    );

  const handleResetPrintDefaults = () => {
    const p = resolveDefaultPresets(userDefaults).printOptions;
    setDocType(p.docType);
    setSelectedMasterSpotIds((project?.spots || []).map((s) => s.id));
    setSelectedSpotId(project?.spots?.[0]?.id || '');
    setMasterLayoutMode(p.masterLayoutMode);
    setIndividualMode(p.individualMode);
    setPaperSize(p.paperSize);
    setOrientation(p.orientation);
    setFontScale(p.fontScale);
    setColorFormat(p.colorFormat);
    setIncludeCoverPage(p.includeCoverPage);
    setIncludeTechSheet(p.includeTechSheet);
    setBreakPerSection(p.breakPerSection);
    setIncludeInternalContacts(p.includeInternalContacts);
    setVisiblePrintCols({ ...p.visiblePrintCols });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-zinc-950 print-only-container">
      <ModuleHeader
        layout="split"
        title={t('print.title')}
        subtitle={t('print.subtitle')}
        subTabs={[
          { value: 'master', label: 'Master' },
          { value: 'individual', label: 'Individual' }
        ]}
        activeSubTab={docType}
        onChangeSubTab={setDocType}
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
        {/* Left Fixed Rail (Hidden when printing) */}
        <aside className="no-print w-full lg:w-[300px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
              {t('settings.printOptionsTitle')}
            </span>
            <ResetDefaultsButton
              isAtDefaults={isPrintAtDefaults}
              onReset={handleResetPrintDefaults}
            />
          </div>

          {/* Individual Spot Selector */}
          {docType === 'individual' && (
            <div className="space-y-3 pb-3 border-b border-zinc-800">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('print.selectSpot')}
                </label>
                <SelectPopover
                  value={selectedSpotId}
                  onChange={setSelectedSpotId}
                  options={spotOptions}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('print.individualMode')}
                </label>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={individualMode}
                  onChange={setIndividualMode}
                  options={[
                    { value: 'compact', label: 'Compact' },
                    { value: 'aligned', label: 'Aligned' }
                  ]}
                />
              </div>
            </div>
          )}

          {/* Paper, Orientation & Font */}
          <div className="space-y-3 pb-3 border-b border-zinc-800">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.paperSize')}
              </label>
              <SelectPopover
                value={paperSize}
                onChange={setPaperSize}
                options={paperOptions}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.orientation')}
              </label>
              <SegmentedControl
                fullWidth
                size="sm"
                value={orientation}
                onChange={setOrientation}
                options={[
                  { value: 'landscape', label: t('print.landscape') },
                  { value: 'portrait', label: t('print.portrait') }
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.fontSize')}
              </label>
              <SegmentedControl
                fullWidth
                size="sm"
                value={fontScale}
                onChange={setFontScale}
                options={[
                  { value: 'compact', label: t('print.fontCompact') },
                  { value: 'normal', label: t('print.fontNormal') },
                  { value: 'large', label: t('print.fontLarge') }
                ]}
              />
            </div>
          </div>

          {/* Pages & Privacy Toggles */}
          <div className="space-y-2.5 pb-3 border-b border-zinc-800">
            <ToggleSwitch
              checked={includeCoverPage}
              onChange={setIncludeCoverPage}
              label={t('print.includeCoverPage')}
            />
            <ToggleSwitch
              checked={includeTechSheet}
              onChange={setIncludeTechSheet}
              label={t('print.includeTechSheet')}
            />
            <ToggleSwitch
              checked={breakPerSection}
              onChange={setBreakPerSection}
              label={t('print.breakPerSection')}
            />
            <ToggleSwitch
              tone="warning"
              checked={includeInternalContacts}
              onChange={setIncludeInternalContacts}
              label={t('print.includeInternalContacts')}
              description={t('print.internalContactsHint')}
            />
          </div>

          {/* Spots on Sheet + Spot Layout (Master mode) */}
          {docType === 'master' && (project.spots || []).length > 0 && (
            <div className="space-y-2.5 pb-3 border-b border-zinc-800">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.spotsToPrint')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(project.spots || []).map((spot) => {
                  const active = selectedMasterSpotIds.includes(spot.id);
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => toggleMasterSpot(spot.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: spot.accent || spot.color }}
                      />
                      <span>{spot.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1 pt-0.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {t('print.spotLayout')}
                </label>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={masterLayoutMode}
                  onChange={setMasterLayoutMode}
                  options={[
                    { value: 'autofit', label: t('print.layoutAutoFit') },
                    { value: 'split', label: t('print.layoutSplit') }
                  ]}
                />
              </div>

              {selectedMasterSpotIds.length > paperDims.maxSpotsPerSheet && (
                <p className="text-[10.5px] text-amber-400/90 leading-snug">
                  {masterLayoutMode === 'split'
                    ? t('print.splitSpreadHint', { max: paperDims.maxSpotsPerSheet })
                    : t('print.portraitTwoSpotTip')}
                </p>
              )}
            </div>
          )}

          {/* Cue Columns & Color Format */}
          <div className="space-y-3 pb-3 border-b border-zinc-800">
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.columnsToInclude')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['time', t('print.colTime')],
                  ['lx', t('print.colLx')],
                  ['trigger', t('print.colTrigger')],
                  ['notes', t('print.colNotes')],
                  ['pos', t('print.colPos')],
                  ['int', t('print.colInt')],
                  ['size', t('print.colSize')],
                  ['color', t('print.colColor')],
                  ['fsNote', t('print.colFsNote')]
                ].map(([key, label]) => {
                  const active = visiblePrintCols[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePrintCol(key)}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {t('print.colorFormat')}
              </label>
              <SegmentedControl
                fullWidth
                size="sm"
                value={colorFormat}
                onChange={setColorFormat}
                options={[
                  { value: 'frame', label: t('print.colorFrameOnly') },
                  { value: 'frame_code', label: t('print.colorFrameCode') },
                  { value: 'swatch_frame_code', label: t('print.colorSwatchFull') }
                ]}
              />
            </div>
          </div>

          {/* Compact Privacy Notice */}
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 flex items-start gap-2 text-[11px] text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{t('print.privacyNotice')}</span>
          </div>
        </aside>

        {/* Right Live Paginated Sheet Preview with Fit-to-Width Visual Scaling */}
        <div
          ref={previewViewportRef}
          className="flex-1 min-w-0 overflow-auto p-4 md:p-5 print-only-container"
        >
          <div className="no-print flex justify-end mb-2.5">
            <SegmentedControl
              size="sm"
              value={previewZoomMode}
              onChange={setPreviewZoomMode}
              options={[
                { value: 'fit', label: t('print.fitToWidth', { pct: scalePct }) },
                { value: 'actual', label: t('print.actualSize') }
              ]}
            />
          </div>

          <div
            className="print-scale-outer mx-auto overflow-hidden"
            style={{
              width: activeScale < 1 ? `${Math.round(naturalWidth * activeScale)}px` : '100%',
              height:
                activeScale < 1 && naturalHeight > 0
                  ? `${Math.ceil(naturalHeight * activeScale)}px`
                  : 'auto'
            }}
          >
            <div
              ref={previewStackRef}
              className="print-scale-inner"
              style={
                activeScale < 1
                  ? {
                      width: `${naturalWidth}px`,
                      transform: `scale(${activeScale})`,
                      transformOrigin: 'top left'
                    }
                  : undefined
              }
            >
              <PrintSheetPreview
                project={project}
                operators={operators}
                orderedCues={orderedCues}
                trackingByCue={trackingByCue}
                docType={docType}
                selectedSpotId={selectedSpotId}
                selectedMasterSpotIds={selectedMasterSpotIds}
                masterLayoutMode={masterLayoutMode}
                individualMode={individualMode}
                paperSize={paperSize}
                orientation={orientation}
                fontScale={fontScale}
                colorFormat={colorFormat}
                designerName={designerName}
                includeCoverPage={includeCoverPage}
                includeTechSheet={includeTechSheet}
                breakPerSection={breakPerSection}
                includeInternalContacts={includeInternalContacts}
                visiblePrintCols={visiblePrintCols}
                onToggleSectionPageBreak={handleToggleSectionPageBreak}
                onToggleCuePageBreak={handleToggleCuePageBreak}
                isReadOnly={isReadOnly}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
