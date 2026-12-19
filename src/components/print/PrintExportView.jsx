import React, { useState, useEffect } from 'react';
import { Printer, FileSpreadsheet, FileJson, ShieldCheck } from 'lucide-react';
import { useLang, translateWithDict, translateBeamSize } from '../../i18n/LangContext.jsx';
import {
  formatFrameLabel,
  formatTargetDisplay,
  computeProjectTracking,
  getOrderedCues
} from '../../utils/tracking.js';
import {
  sanitizeOperatorForPublic,
  sanitizeProjectForSpotcueExport,
  formatPublicOperatorLabel
} from '../../utils/privacy.js';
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
  onUpdateProject,
  onRequestSeal
}) {
  const { lang, t } = useLang();

  const [docType, setDocType] = useState('master'); // 'master' | 'individual'
  const [selectedSpotId, setSelectedSpotId] = useState(() => project?.spots?.[0]?.id || '');
  const [individualMode, setIndividualMode] = useState('compact'); // 'compact' | 'aligned'
  const [paperSize, setPaperSize] = useState('a4'); // 'a4' | 'letter'
  const [orientation, setOrientation] = useState('landscape'); // 'landscape' | 'portrait'
  const [fontScale, setFontScale] = useState('normal'); // 'compact' | 'normal' | 'large'
  const [exportLang, setExportLang] = useState(lang);

  useEffect(() => {
    if (
      project?.spots?.length &&
      !project.spots.some((s) => s.id === selectedSpotId)
    ) {
      setSelectedSpotId(project.spots[0].id);
    }
  }, [project?.spots, selectedSpotId]);

  // Dynamic @page size/orientation injection for window.print()
  useEffect(() => {
    const styleId = 'spotcue-dynamic-page-style';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${paperSize} ${orientation}; margin: 10mm; } }`;
  }, [paperSize, orientation]);

  if (!project) return null;

  const publicOperators = operators.map((o) => sanitizeOperatorForPublic(o));
  const safeOpById = new Map(publicOperators.map((o) => [o.id, o]));

  const handleQuickOperatorChange = (spotId, nextOpId) => {
    if (isReadOnly) return;
    onUpdateProject((proj) => ({
      ...proj,
      spots: (proj.spots || []).map((s) =>
        s.id === spotId ? { ...s, operatorId: nextOpId } : s
      )
    }));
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
      const te = (key, vars) => translateWithDict(exportLang, key, vars);
      const cues = getOrderedCues(sealedProject);
      const tracking = computeProjectTracking(sealedProject);
      const unassignedLabel = te('cast.unassignedActor');

      const spotsToExport =
        docType === 'individual'
          ? (sealedProject.spots || []).filter((s) => s.id === selectedSpotId)
          : sealedProject.spots || [];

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
        if (docType === 'individual' && individualMode === 'compact' && spotsToExport[0]) {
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

          row.push(
            cmdLabel,
            targetLabel,
            act.pos || (inherit ? eff.pos : ''),
            act.intensity || (inherit ? eff.intensity : ''),
            act.time || '',
            sizeRaw ? translateBeamSize(sizeRaw, exportLang) : '',
            colorCode ? formatFrameLabel(sp, colorCode) : '',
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

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-950 p-4 md:p-6 print-only-container">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Controls Panel (Hidden when printing) */}
        <div className="no-print space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-zinc-100">{t('print.title')}</h1>
              <p className="text-xs text-zinc-400 mt-0.5">{t('print.subtitle')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('print.exportCsv')}</span>
              </button>
              <button
                type="button"
                onClick={handleExportSpotcue}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200"
              >
                <FileJson className="w-3.5 h-3.5 text-sky-400" />
                <span>{t('print.exportSpotcue')}</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-bold text-white shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('print.printPdf')}</span>
              </button>
            </div>
          </div>

          {/* Privacy Banner */}
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 flex items-center gap-2 text-xs text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t('print.privacyNotice')}</span>
          </div>

          {/* Print Configuration Grid */}
          <div
            className={`rounded-xl border border-zinc-800 bg-zinc-900 p-4 grid grid-cols-1 sm:grid-cols-2 ${
              docType === 'individual' ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
            } gap-3 text-xs`}
          >
            {/* Document Type */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-zinc-400">
                {t('print.documentType')}
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              >
                <option value="master">{t('print.masterSheet')}</option>
                <option value="individual">{t('print.individualSheet')}</option>
              </select>
            </div>

            {docType === 'individual' ? (
              <>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase text-zinc-400">
                    {t('print.selectSpot')}
                  </label>
                  <select
                    value={selectedSpotId}
                    onChange={(e) => setSelectedSpotId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    {(project.spots || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · {s.location}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase text-zinc-400">
                    {t('print.individualMode')}
                  </label>
                  <select
                    value={individualMode}
                    onChange={(e) => setIndividualMode(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    <option value="compact">{t('print.modeCompact')}</option>
                    <option value="aligned">{t('print.modeAligned')}</option>
                  </select>
                </div>
              </>
            ) : (
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-zinc-400">
                  {t('print.fontSize')}
                </label>
                <select
                  value={fontScale}
                  onChange={(e) => setFontScale(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                >
                  <option value="compact">{t('print.fontCompact')}</option>
                  <option value="normal">{t('print.fontNormal')}</option>
                  <option value="large">{t('print.fontLarge')}</option>
                </select>
              </div>
            )}

            <div className="space-y-1 lg:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-zinc-400">
                {t('print.paperSize')} & {t('print.orientation')}
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value)}
                  className="w-24 shrink-0 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                >
                  <option value="a4">A4</option>
                  <option value="letter">Letter</option>
                </select>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                  className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                >
                  <option value="landscape">{t('print.landscape')}</option>
                  <option value="portrait">{t('print.portrait')}</option>
                </select>
              </div>
            </div>

            {/* Independent Export Language */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase text-zinc-400">
                {t('print.exportLang')}
              </label>
              <div className="grid grid-cols-2 rounded bg-zinc-950 border border-zinc-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setExportLang('en')}
                  className={`py-1 rounded font-bold text-xs ${
                    exportLang === 'en' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setExportLang('es')}
                  className={`py-1 rounded font-bold text-xs ${
                    exportLang === 'es' ? 'bg-[#0A84FF] text-white' : 'text-zinc-400'
                  }`}
                >
                  ES
                </button>
              </div>
            </div>
          </div>

          {/* Quick Daily Operator Assignment Bar */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {t('print.quickOpsTitle')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {(project.spots || []).map((spot) => (
                <div
                  key={spot.id}
                  className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded px-2 py-1"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: spot.accent }}
                  />
                  <span className="font-bold text-zinc-200 shrink-0">{spot.name}:</span>
                  <select
                    disabled={isReadOnly}
                    value={spot.operatorId || ''}
                    onChange={(e) => handleQuickOperatorChange(spot.id, e.target.value)}
                    className="w-full min-w-0 bg-transparent text-xs text-zinc-100 focus:outline-none"
                  >
                    <option value="" className="bg-zinc-950">
                      — {t('print.unassignedOp')} —
                    </option>
                    {publicOperators.map((op) => (
                      <option key={op.id} value={op.id} className="bg-zinc-950">
                        {formatPublicOperatorLabel(op, '')}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Printable Sheet Preview */}
        <PrintSheetPreview
          project={project}
          operators={operators}
          orderedCues={orderedCues}
          trackingByCue={trackingByCue}
          docType={docType}
          selectedSpotId={selectedSpotId}
          individualMode={individualMode}
          paperSize={paperSize}
          orientation={orientation}
          fontScale={fontScale}
          exportLang={exportLang}
          designerName={designerName}
        />
      </div>
    </div>
  );
}
