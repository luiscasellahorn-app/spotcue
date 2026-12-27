import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { SPOT_ACCENT_PALETTE } from '../../data/defaults.js';
import { isSectionSeparatorRow, SPOT_FIELD_ROLES } from '../../utils/importMapper.js';

function LayoutSchematic({ mode }) {
  if (mode === 'columns') {
    return (
      <svg viewBox="0 0 38 22" className="w-[38px] h-[22px] mx-auto mb-1" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="36" height="20" rx="2.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="3" y="3.5" width="7" height="15" rx="1" fill="currentColor" fillOpacity="0.18" />
        <rect x="12" y="3.5" width="11" height="4" rx="0.8" fill="#A855F7" fillOpacity="0.85" />
        <rect x="25" y="3.5" width="10" height="4" rx="0.8" fill="#EC4899" fillOpacity="0.85" />
        <rect x="12" y="9.5" width="11" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.3" />
        <rect x="25" y="9.5" width="10" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.3" />
        <rect x="12" y="14.5" width="11" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.3" />
        <rect x="25" y="14.5" width="10" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.3" />
      </svg>
    );
  }
  if (mode === 'rows') {
    return (
      <svg viewBox="0 0 38 22" className="w-[38px] h-[22px] mx-auto mb-1" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="36" height="20" rx="2.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
        <rect x="3.5" y="3.5" width="7" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.45" />
        <rect x="12.5" y="3.5" width="7" height="3.5" rx="0.8" fill="#A855F7" fillOpacity="0.9" />
        <rect x="21.5" y="3.5" width="13" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.25" />
        <rect x="3.5" y="9" width="7" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.45" />
        <rect x="12.5" y="9" width="7" height="3.5" rx="0.8" fill="#EC4899" fillOpacity="0.9" />
        <rect x="21.5" y="9" width="13" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.25" />
        <rect x="3.5" y="14.5" width="7" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.45" />
        <rect x="12.5" y="14.5" width="7" height="3.5" rx="0.8" fill="#818CF8" fillOpacity="0.9" />
        <rect x="21.5" y="14.5" width="13" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.25" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 38 22" className="w-[38px] h-[22px] mx-auto mb-1" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="36" height="20" rx="2.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
      <rect x="3.5" y="3.5" width="31" height="4" rx="0.8" fill="#14B8A6" fillOpacity="0.85" />
      <rect x="3.5" y="9.5" width="8" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.35" />
      <rect x="13" y="9.5" width="21.5" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.22" />
      <rect x="3.5" y="14.8" width="8" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.35" />
      <rect x="13" y="14.8" width="21.5" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}

const PREVIEW_MAX_ROWS = 18;

export default function ImportMappingStep({
  source,
  activeSheetIdx,
  onChangeSheetIdx,
  headerRowIdx,
  onChangeHeaderRowIdx,
  detectSections,
  onChangeDetectSections,
  layout,
  onChangeLayout,
  colMappings,
  onUpdateColMapping,
  spotLinks,
  onChangeSpotLink,
  onAddSpotLink,
  singleSpotTarget,
  onChangeSingleSpotTarget,
  activeProject,
  onBack,
  onContinue
}) {
  const { t } = useLang();
  const sheet = source.sheets[activeSheetIdx] || source.sheets[0] || { name: '', rows: [] };
  const rows = sheet.rows || [];
  const maxCols = useMemo(() => rows.reduce((m, r) => Math.max(m, r.length), 1), [rows]);
  const shownRows = rows.slice(0, PREVIEW_MAX_ROWS);

  const layoutHelp =
    layout === 'columns'
      ? t('importModule.layoutHelpCols')
      : layout === 'rows'
        ? t('importModule.layoutHelpRows')
        : t('importModule.layoutHelpSingle');

  const roleLabels = {
    ignore: t('importModule.mapIgnore'),
    section: t('importModule.mapSection'),
    num: t('importModule.mapNum'),
    time: t('importModule.mapTime'),
    lx: t('importModule.mapLx'),
    visual: t('importModule.mapVisual'),
    trigger: t('importModule.mapTrigger'),
    cueNote: t('importModule.mapCueNote'),
    spotName: t('importModule.mapSpotName'),
    cmd: t('importModule.mapCmd'),
    target: t('importModule.mapTarget'),
    pos: t('importModule.mapPos'),
    intensity: t('importModule.mapInt'),
    dur: t('importModule.mapDur'),
    size: t('importModule.mapSize'),
    color: t('importModule.mapColor'),
    modifiers: t('importModule.mapMods'),
    spotNotes: t('importModule.mapSpotNote')
  };

  const spotChoices = useMemo(() => {
    if (layout === 'single') return [{ key: 'FS1', label: 'FS 1' }];
    if (layout === 'rows') return [{ key: '__DEFAULT__', label: t('importModule.mapSpotName') }];
    return spotLinks.length > 0 ? spotLinks : [{ key: 'FS1', label: 'FS 1' }];
  }, [layout, spotLinks, t]);

  const activeSpots = activeProject?.spots || [];
  const encodeVal = (m) => {
    if (!m || m.role === 'ignore') return 'ignore';
    if (SPOT_FIELD_ROLES.includes(m.role)) {
      const sk = layout === 'single' ? 'FS1' : layout === 'rows' ? '__DEFAULT__' : m.spotKey || 'FS1';
      return `${m.role}::${sk}`;
    }
    return m.role;
  };

  const decodeAndApply = (colIdx, rawVal) => {
    if (rawVal === 'ignore') {
      onUpdateColMapping(colIdx, 'ignore', null);
      return;
    }
    if (rawVal.includes('::')) {
      const [role, spotKey] = rawVal.split('::');
      onUpdateColMapping(colIdx, role, spotKey);
      return;
    }
    onUpdateColMapping(colIdx, rawVal, null);
  };

  const maxHeaderChoices = Math.min(Math.max(rows.length, 1), 10);

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left Rail */}
      <aside className="w-full lg:w-[310px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/40 overflow-y-auto p-4 space-y-5 text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <span className="px-1.5 py-0.5 rounded bg-[#0A84FF]/15 border border-[#0A84FF]/35 text-[10px] font-mono font-bold text-[#60A5FA] uppercase">
            {source.kind}
          </span>
          <span className="text-xs font-semibold text-zinc-100 break-all">{source.fileName}</span>
        </div>

        {source.sheets.length > 1 && (
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('importModule.sheetLabel')}
            </label>
            <select
              value={activeSheetIdx}
              onChange={(e) => onChangeSheetIdx(Number(e.target.value))}
              className="w-full h-8 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
            >
              {source.sheets.map((sh, idx) => (
                <option key={`${sh.name}-${idx}`} value={idx}>
                  {sh.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                {t('importModule.headerRowLabel')}
              </label>
              <select
                value={headerRowIdx}
                onChange={(e) => onChangeHeaderRowIdx(Number(e.target.value))}
                className="w-20 h-7 bg-zinc-950 border border-zinc-700 rounded-md px-2 text-xs font-mono tabular-nums text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              >
                {Array.from({ length: maxHeaderChoices }, (_, i) => (
                  <option key={i} value={i}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[11px] text-zinc-500">{t('importModule.headerRowHelp')}</p>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={detectSections}
              onChange={(e) => onChangeDetectSections(e.target.checked)}
              className="mt-0.5 accent-[#0A84FF]"
            />
            <span>
              <span className="block text-xs font-semibold text-zinc-200">
                {t('importModule.detectSectionsLabel')}
              </span>
              <span className="block text-[11px] text-zinc-500">
                {t('importModule.detectSectionsHelp')}
              </span>
            </span>
          </label>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            {t('importModule.layoutLabel')}
          </label>
          <SegmentedControl
            fullWidth
            size="stacked"
            value={layout}
            onChange={onChangeLayout}
            options={[
              {
                value: 'columns',
                label: (
                  <span className="block">
                    <LayoutSchematic mode="columns" />
                    <span>{t('importModule.layoutCols')}</span>
                  </span>
                )
              },
              {
                value: 'rows',
                label: (
                  <span className="block">
                    <LayoutSchematic mode="rows" />
                    <span>{t('importModule.layoutRows')}</span>
                  </span>
                )
              },
              {
                value: 'single',
                label: (
                  <span className="block">
                    <LayoutSchematic mode="single" />
                    <span>{t('importModule.layoutSingle')}</span>
                  </span>
                )
              }
            ]}
          />
          <p className="text-[11px] text-zinc-400 leading-snug">{layoutHelp}</p>
        </div>

        {/* Followspot Matcher */}
        <div className="space-y-2.5 pt-2 border-t border-zinc-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                {t('importModule.spotMatchTitle')}
              </h3>
              {layout === 'columns' && (
                <button
                  type="button"
                  onClick={onAddSpotLink}
                  className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t('importModule.addSpotBtn')}</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">{t('importModule.spotMatchHelp')}</p>
          </div>

          {layout === 'single' ? (
            <div className="space-y-1">
              <label className="block text-[11px] text-zinc-400">
                {t('importModule.singleSpotTargetLabel')}
              </label>
              <select
                value={singleSpotTarget}
                onChange={(e) => onChangeSingleSpotTarget(e.target.value)}
                className="w-full h-8 bg-zinc-950 border border-zinc-700 rounded-md px-2 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
              >
                {activeSpots.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                    {sp.location ? ` · ${sp.location}` : ''}
                  </option>
                ))}
                <option value="new">{t('importModule.spotNewOption')}</option>
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              {spotLinks.map((sp, i) => (
                <div
                  key={sp.key}
                  className="flex items-center gap-2 bg-zinc-950/70 border border-zinc-800 rounded-md px-2 py-1.5"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: SPOT_ACCENT_PALETTE[i % SPOT_ACCENT_PALETTE.length]
                    }}
                  />
                  <span className="text-xs font-semibold text-zinc-200 w-14 shrink-0">
                    {sp.label}
                  </span>
                  <span className="text-zinc-600 text-[10px]">→</span>
                  <select
                    value={sp.matchTargetId}
                    onChange={(e) => onChangeSpotLink(sp.key, e.target.value)}
                    className="flex-1 min-w-0 h-7 bg-zinc-900 border border-zinc-700 rounded px-2 text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    {activeSpots.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name}
                        {target.location ? ` · ${target.location}` : ''}
                      </option>
                    ))}
                    <option value="new">{t('importModule.spotNewOption')}</option>
                    <option value="ignore">{t('importModule.spotIgnoreOption')}</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Right: Raw Preview Table */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="shrink-0 px-5 py-3 border-b border-zinc-800 bg-zinc-950 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-100">
              {t('importModule.rawTableTitle')}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {t('importModule.rawTableSub', {
                shown: shownRows.length,
                total: rows.length,
                sheet: sheet.name
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
            >
              {t('importModule.backToSource')}
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
            >
              {t('importModule.continueToPreview')} →
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <table className="min-w-max border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-900 border border-zinc-800">
                <th className="px-2 py-2 text-[10px] font-mono text-zinc-500 border-r border-zinc-800 text-center w-12">
                  #
                </th>
                {Array.from({ length: maxCols }, (_, ci) => {
                  const mapping = colMappings[ci] || { role: 'ignore', spotKey: null };
                  const isMapped = mapping.role !== 'ignore';
                  return (
                    <th
                      key={ci}
                      className={`p-1.5 border-r border-zinc-800 text-left align-top ${
                        isMapped ? 'bg-[#0A84FF]/10' : 'bg-zinc-900/60'
                      }`}
                    >
                      <select
                        value={encodeVal(mapping)}
                        onChange={(e) => decodeAndApply(ci, e.target.value)}
                        className={`h-7 min-w-[140px] bg-zinc-950 border rounded px-2 text-[11px] font-semibold focus:outline-none focus:border-[#0A84FF] ${
                          isMapped
                            ? 'border-[#0A84FF]/55 text-[#93C5FD]'
                            : 'border-zinc-700 text-zinc-400'
                        }`}
                      >
                        <option value="ignore">{roleLabels.ignore}</option>
                        <option value="section">{roleLabels.section}</option>
                        <option value="num">{roleLabels.num}</option>
                        <option value="time">{roleLabels.time}</option>
                        <option value="lx">{roleLabels.lx}</option>
                        <option value="visual">{roleLabels.visual}</option>
                        <option value="trigger">{roleLabels.trigger}</option>
                        <option value="cueNote">{roleLabels.cueNote}</option>
                        {layout === 'rows' && (
                          <option value="spotName">{roleLabels.spotName}</option>
                        )}
                        {spotChoices.map((sp) => (
                          <optgroup
                            key={sp.key}
                            label={layout === 'columns' ? sp.label : t('importModule.spotMatchTitle')}
                          >
                            {SPOT_FIELD_ROLES.map((role) => (
                              <option key={`${role}::${sp.key}`} value={`${role}::${sp.key}`}>
                                {layout === 'columns'
                                  ? `${sp.label} · ${roleLabels[role]}`
                                  : roleLabels[role]}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shownRows.map((row, ri) => {
                const isBefore = ri < headerRowIdx;
                const isHeader = ri === headerRowIdx;
                const isSec =
                  detectSections && !isHeader && !isBefore && isSectionSeparatorRow(row, colMappings);
                const rowCls = isHeader
                  ? 'bg-[#0A84FF]/15 text-white font-semibold'
                  : isBefore
                    ? 'bg-zinc-950/60 text-zinc-500 italic opacity-60'
                    : isSec
                      ? 'bg-zinc-800/90 text-zinc-100 font-bold'
                      : 'bg-zinc-950 text-zinc-300';

                return (
                  <tr key={ri} className={`border-x border-b border-zinc-800 ${rowCls}`}>
                    <td className="px-2 py-2 border-r border-zinc-800 font-mono text-[10px] text-center whitespace-nowrap">
                      {ri + 1}
                      {isHeader && (
                        <span className="block text-[8px] uppercase text-[#60A5FA] font-sans">
                          {t('importModule.rowHeaderBadge')}
                        </span>
                      )}
                      {isSec && (
                        <span className="block text-[8px] uppercase text-amber-300 font-sans">
                          {t('importModule.rowSectionBadge')}
                        </span>
                      )}
                      {isBefore && (
                        <span className="block text-[8px] uppercase text-zinc-500 font-sans">
                          {t('importModule.rowSkippedBadge')}
                        </span>
                      )}
                    </td>
                    {Array.from({ length: maxCols }, (_, ci) => {
                      const isMapped = (colMappings[ci]?.role || 'ignore') !== 'ignore';
                      return (
                        <td
                          key={ci}
                          className={`px-2.5 py-2 border-r border-zinc-800 whitespace-nowrap ${
                            isMapped && !isBefore ? '' : 'opacity-50'
                          }`}
                        >
                          {row[ci] ?? ''}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
