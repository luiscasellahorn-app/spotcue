import React from 'react';
import { ChevronDown, ShieldCheck, Scissors, LayoutGrid } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { PAPER_SIZES } from '../../utils/printLayout.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import SelectPopover from '../ui/SelectPopover.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import ResetDefaultsButton from '../ui/ResetDefaultsButton.jsx';
import { MicroLayoutIcon, MicroFlowIcon } from './PrintOptionSchematics.jsx';
import PrintCallingRailControls from './PrintCallingRailControls.jsx';

function AccordionSection({
  id,
  title,
  isOpen,
  onToggleOpen,
  hasSwitch = false,
  enabled = true,
  onToggleEnabled,
  children
}) {
  return (
    <section className="border-b border-zinc-800/90">
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2.5 select-none transition-colors ${
          isOpen ? 'bg-zinc-900/70' : 'hover:bg-zinc-900/40'
        }`}
      >
        <button
          type="button"
          onClick={() => onToggleOpen(id)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 text-zinc-400 shrink-0 transition-transform ${
              isOpen ? 'rotate-0' : '-rotate-90'
            }`}
          />
          <span
            className={`text-[11px] font-bold uppercase tracking-[0.09em] truncate ${
              enabled || !hasSwitch ? 'text-zinc-100' : 'text-zinc-500'
            }`}
          >
            {title}
          </span>
        </button>

        {hasSwitch && (
          <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            <ToggleSwitch checked={enabled} onChange={onToggleEnabled} />
          </div>
        )}
      </div>

      {isOpen && (
        <div className="px-3 pb-3 pt-1.5 space-y-2.5 bg-zinc-950/35">
          {hasSwitch && !enabled ? (
            <p className="text-[10.5px] italic text-zinc-500">{children}</p>
          ) : (
            children
          )}
        </div>
      )}
    </section>
  );
}

function InlineRow({ label, labelWidth = 'w-[56px]', children }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`${labelWidth} shrink-0 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.04em] text-zinc-400`}
      >
        {label}
      </span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function ChipToggle({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors ${
        active
          ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
      }`}
    >
      {children}
    </button>
  );
}

export default function PrintLeftRail({
  project,
  docType,
  isReadOnly = false,
  isPrintAtDefaults = true,
  onResetPrintDefaults,
  openAccordions,
  onToggleAccordion,

  // Paper
  paperSize,
  onChangePaperSize,
  orientation,
  onChangeOrientation,
  fontScale,
  onChangeFontScale,
  marginPreset,
  onChangeMarginPreset,
  bindingEdge,
  onChangeBindingEdge,

  // Cover
  includeCoverPage,
  onChangeIncludeCoverPage,
  coverPreset,
  onChangeCoverPreset,
  coverCustomEdit,
  onToggleCoverCustomEdit,
  coverBlocks,
  onToggleCoverBlock,
  coverCustomText,
  onChangeCoverCustomText,
  castPlacement,
  onChangeCastPlacement,
  includeInternalContacts,
  onChangeIncludeInternalContacts,

  // Tech Sheet
  includeTechSheet,
  onChangeIncludeTechSheet,
  techPages,
  onChangeTechPages,
  boomerangMode,
  onChangeBoomerangMode,
  techLayoutMode,
  onChangeTechLayoutMode,
  techBlocks,
  onToggleTechBlock,
  techCustomText,
  onChangeTechCustomText,
  fixtureColWidths,
  onResetFixtureColWidths,

  // Cue Sheet
  selectedSpotId,
  onChangeSelectedSpotId,
  selectedMasterSpotIds,
  onToggleMasterSpot,
  onSelectAllMasterSpots,
  individualMode,
  onChangeIndividualMode,
  masterLayoutMode,
  onChangeMasterLayoutMode,
  splitStrategy,
  onChangeSplitStrategy,
  sectionFlow,
  onChangeSectionFlow,
  visiblePrintCols,
  onTogglePrintCol,
  colorFormat,
  onChangeColorFormat,
  manualBreaksCount,
  onClearManualBreaks,

  // Calling Script
  callingOptions,
  onChangeCallingOptions
}) {
  const { t } = useLang();
  const spots = project?.spots || [];
  const charCount = (project?.characters || []).length;

  const paperOptions = PAPER_SIZES.map((p) => ({
    value: p.id,
    label: p.label,
    sublabel: p.dimLabel
  }));

  const spotOptions = [
    ...(spots.length > 1
      ? [
          {
            value: '__all__',
            label: t('print.allSpotsPacket'),
            sublabel: t('print.allSpotsPacketSub', { count: spots.length })
          }
        ]
      : []),
    ...spots.map((s) => ({
      value: s.id,
      label: s.name,
      sublabel: s.location || '',
      dotColor: s.accent
    }))
  ];

  const coverDesc =
    coverPreset === 'dossier'
      ? t('print.coverDossierDesc')
      : coverPreset === 'header'
        ? t('print.coverHeaderDesc')
        : t('print.coverVisualDesc');

  const techPagesDesc =
    techPages === '1'
      ? t('print.techPages1Desc')
      : techPages === '2'
        ? t('print.techPages2Desc')
        : t('print.techPagesAutoDesc');

  const boomDesc =
    boomerangMode === 'individual'
      ? t('print.boomerangIndividualDesc')
      : t('print.boomerangGroupedDesc');

  const techLayoutDesc =
    techLayoutMode === 'linear'
      ? t('print.techLayoutLinearDesc')
      : techLayoutMode === 'custom'
        ? t('print.techLayoutCustomDesc')
        : t('print.techLayoutOptimalDesc');

  const flowDesc =
    sectionFlow === 'continuous'
      ? t('print.flowContinuousDesc')
      : sectionFlow === 'per_section'
        ? t('print.flowPerSectionDesc')
        : t('print.flowKeepTogetherDesc');

  const splitDesc =
    splitStrategy === 'zone'
      ? t('print.splitZoneDesc')
      : splitStrategy === 'manual'
        ? t('print.splitManualDesc')
        : t('print.splitBalancedDesc');

  return (
    <aside className="no-print w-full lg:w-[300px] shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-800 bg-zinc-900/50 flex flex-col min-h-0 max-h-[42vh] lg:max-h-none">
      {/* Rail Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-zinc-800 bg-zinc-900/80">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-zinc-300">
          {t('settings.printOptionsTitle')}
        </span>
        <ResetDefaultsButton isAtDefaults={isPrintAtDefaults} onReset={onResetPrintDefaults} />
      </div>

      {/* Scrollable Accordions */}
      <div id="left-rail-scroll" className="flex-1 overflow-y-auto text-xs">
        {/* 1. PAPEL (Always included) */}
        <AccordionSection
          id="paper"
          title={t('print.groupPaper')}
          isOpen={Boolean(openAccordions.paper)}
          onToggleOpen={onToggleAccordion}
        >
          <div className="flex items-end gap-2">
            <div className="w-[92px] shrink-0">
              <SelectPopover
                size="sm"
                value={paperSize}
                onChange={onChangePaperSize}
                options={paperOptions}
              />
            </div>
            <div className="flex-1 min-w-0">
              <SegmentedControl
                fullWidth
                size="sm"
                value={orientation}
                onChange={onChangeOrientation}
                options={[
                  { value: 'landscape', label: t('print.landscape') },
                  { value: 'portrait', label: t('print.portrait') }
                ]}
              />
            </div>
          </div>

          <InlineRow label={t('print.textLabel')}>
            <SegmentedControl
              fullWidth
              size="sm"
              value={fontScale}
              onChange={onChangeFontScale}
              options={[
                { value: 'compact', label: t('print.fontCompact') },
                { value: 'normal', label: t('print.fontNormal') },
                { value: 'large', label: t('print.fontLarge') }
              ]}
            />
          </InlineRow>

          <InlineRow label={t('print.marginsLabel')}>
            <SegmentedControl
              fullWidth
              size="sm"
              value={marginPreset}
              onChange={onChangeMarginPreset}
              options={[
                { value: 'narrow', label: t('print.marginNarrow') },
                { value: 'normal', label: t('print.marginNormal') },
                { value: 'wide', label: t('print.marginWide') }
              ]}
            />
          </InlineRow>

          <InlineRow label={t('print.bindingLabel')}>
            <SegmentedControl
              fullWidth
              size="sm"
              value={bindingEdge}
              onChange={onChangeBindingEdge}
              options={[
                { value: 'none', label: t('print.bindingNone') },
                { value: 'left', label: t('print.bindingLeft') },
                { value: 'top', label: t('print.bindingTop') }
              ]}
            />
          </InlineRow>
        </AccordionSection>

        {/* 2. PORTADA */}
        <AccordionSection
          id="cover"
          title={t('print.groupCover')}
          isOpen={Boolean(openAccordions.cover)}
          onToggleOpen={onToggleAccordion}
          hasSwitch
          enabled={includeCoverPage}
          onToggleEnabled={onChangeIncludeCoverPage}
        >
          {!includeCoverPage ? (
            t('print.blockDisabledHint')
          ) : (
            <>
              <InlineRow label={t('print.formatLabel')}>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={coverPreset}
                  onChange={onChangeCoverPreset}
                  options={[
                    { value: 'visual', label: t('print.coverLayoutVisual') },
                    { value: 'dossier', label: t('print.coverLayoutDossier') },
                    { value: 'header', label: t('print.coverLayoutHeader') }
                  ]}
                />
              </InlineRow>
              <p className="text-[10.5px] leading-snug text-zinc-400">{coverDesc}</p>

              <button
                type="button"
                onClick={onToggleCoverCustomEdit}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  coverCustomEdit
                    ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-sky-200'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t('print.coverCustomizeBtn')}</span>
                </span>
                <span
                  className={`px-1.5 py-[1px] rounded text-[9px] font-mono uppercase ${
                    coverCustomEdit
                      ? 'bg-[#0A84FF] text-white'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {coverCustomEdit ? t('print.statusActive') : t('print.statusEdit')}
                </span>
              </button>

              {coverCustomEdit && (
                <p className="text-[10px] leading-snug text-sky-300/90">
                  {coverPreset === 'header'
                    ? t('print.coverEditHeaderHint')
                    : t('print.coverEditGridHint')}
                </p>
              )}

              {(coverPreset !== 'visual' || coverCustomEdit) && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                    {t('print.coverBlocksLabel')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ['logo', t('print.blockLogo')],
                      ['team', t('print.blockTeam')],
                      ...(coverPreset !== 'header'
                        ? [
                            ['operators', t('print.blockOperators')],
                            ['cast', t('print.blockCast')],
                            ['notes', t('print.blockNotes')]
                          ]
                        : []),
                      ['customText', t('print.blockCustomText')]
                    ].map(([key, label]) => (
                      <ChipToggle
                        key={key}
                        active={Boolean(coverBlocks[key])}
                        onClick={() => onToggleCoverBlock(key)}
                      >
                        {label}
                      </ChipToggle>
                    ))}
                  </div>
                  {coverBlocks.customText && (
                    <textarea
                      rows={2}
                      value={coverCustomText}
                      onChange={(e) => onChangeCoverCustomText(e.target.value)}
                      placeholder={t('print.customTextCoverPlaceholder')}
                      className="w-full rounded-md bg-zinc-950 border border-zinc-700 focus:border-[#0A84FF] focus:outline-none px-2 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 resize-none"
                    />
                  )}
                </div>
              )}

              {coverPreset !== 'header' && charCount > 0 && coverBlocks.cast !== false && (
                <div className="space-y-1 pt-0.5">
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                    {t('print.castPlacementLabel', { count: charCount })}
                  </div>
                  <SegmentedControl
                    fullWidth
                    size="sm"
                    value={castPlacement}
                    onChange={onChangeCastPlacement}
                    options={[
                      { value: 'auto', label: t('print.castAuto') },
                      { value: 'cover', label: t('print.castInline') },
                      { value: 'separate', label: t('print.castSeparate') }
                    ]}
                  />
                </div>
              )}

              <div className="pt-1 border-t border-zinc-800/70">
                <ToggleSwitch
                  checked={includeInternalContacts}
                  onChange={onChangeIncludeInternalContacts}
                  label={t('print.includeInternalContacts')}
                  description={t('print.internalContactsHint')}
                />
              </div>
            </>
          )}
        </AccordionSection>

        {/* 3. FICHA TÉCNICA */}
        <AccordionSection
          id="tech"
          title={t('print.groupTech')}
          isOpen={Boolean(openAccordions.tech)}
          onToggleOpen={onToggleAccordion}
          hasSwitch
          enabled={includeTechSheet}
          onToggleEnabled={onChangeIncludeTechSheet}
        >
          {!includeTechSheet ? (
            t('print.blockDisabledHint')
          ) : (
            <>
              {/* Exact approved order: 1. Páginas -> 2. Boomerang -> 3. Diseño -> 4. Bloques */}
              <InlineRow label={t('print.techPagesLabel')} labelWidth="w-[68px]">
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={techPages}
                  onChange={onChangeTechPages}
                  options={[
                    { value: 'auto', label: t('print.techPagesAuto') },
                    { value: '1', label: t('print.techPages1') },
                    { value: '2', label: t('print.techPages2') }
                  ]}
                />
              </InlineRow>
              <p className="text-[10px] leading-snug text-zinc-400">{techPagesDesc}</p>

              <InlineRow label={t('print.boomerangLabel')} labelWidth="w-[68px]">
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={boomerangMode}
                  onChange={onChangeBoomerangMode}
                  options={[
                    { value: 'grouped', label: t('print.boomerangGrouped') },
                    { value: 'individual', label: t('print.boomerangIndividual') }
                  ]}
                />
              </InlineRow>
              <p className="text-[10px] leading-snug text-zinc-400">{boomDesc}</p>

              <div className="space-y-1 pt-0.5">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                  {t('print.techLayoutLabel')}
                </div>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={techLayoutMode}
                  onChange={onChangeTechLayoutMode}
                  options={[
                    { value: 'optimal', label: t('print.techLayoutOptimal') },
                    { value: 'linear', label: t('print.techLayoutLinear') },
                    { value: 'custom', label: t('print.techLayoutCustom') }
                  ]}
                />
                <p className="text-[10px] leading-snug text-zinc-400">{techLayoutDesc}</p>
                {Array.isArray(fixtureColWidths) && (
                  <button
                    type="button"
                    onClick={onResetFixtureColWidths}
                    className="w-full py-1 rounded border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 text-[10px] font-semibold text-sky-300 transition-colors"
                  >
                    ↺ {t('print.resetColWidths')}
                  </button>
                )}
              </div>

              <div className="space-y-1.5 pt-0.5">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                  {t('print.techBlocksLabel')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['fixtures', t('print.blockFixtures')],
                    ['boomerang', t('print.blockBoomerang')],
                    ['houseNotes', t('print.blockHouseNotes')],
                    ['glossary', t('print.blockGlossary')],
                    ['customText', t('print.blockCustomText')]
                  ].map(([key, label]) => (
                    <ChipToggle
                      key={key}
                      active={Boolean(techBlocks[key])}
                      onClick={() => onToggleTechBlock(key)}
                    >
                      {label}
                    </ChipToggle>
                  ))}
                </div>
                {techBlocks.customText && (
                  <textarea
                    rows={2}
                    value={techCustomText}
                    onChange={(e) => onChangeTechCustomText(e.target.value)}
                    placeholder={t('print.customTextTechPlaceholder')}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-700 focus:border-[#0A84FF] focus:outline-none px-2 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 resize-none"
                  />
                )}
              </div>
            </>
          )}
        </AccordionSection>

        {/* 4. CUE SHEET / GUION DE LLAMADA (Always included — no switch) */}
        <AccordionSection
          id="cues"
          title={docType === 'calling' ? t('print.callingScriptTab') : t('print.groupCueSheet')}
          isOpen={Boolean(openAccordions.cues)}
          onToggleOpen={onToggleAccordion}
        >
          {docType === 'calling' ? (
            <PrintCallingRailControls
              spots={spots}
              selectedSpotIds={selectedMasterSpotIds}
              onToggleSpot={onToggleMasterSpot}
              onSelectAllSpots={onSelectAllMasterSpots}
              callingOptions={callingOptions}
              onChangeCallingOptions={onChangeCallingOptions}
              sectionFlow={sectionFlow}
              onChangeSectionFlow={onChangeSectionFlow}
              colorFormat={colorFormat}
              onChangeColorFormat={onChangeColorFormat}
              manualBreaksCount={manualBreaksCount}
              onClearManualBreaks={onClearManualBreaks}
              isReadOnly={isReadOnly}
            />
          ) : (
            <>
              {docType === 'individual' ? (
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                  {t('print.selectSpot')}
                </div>
                <SelectPopover
                  size="sm"
                  value={selectedSpotId}
                  onChange={onChangeSelectedSpotId}
                  options={spotOptions}
                />
              </div>

              <div className="space-y-1">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                  {t('print.individualMode')}
                </div>
                <SegmentedControl
                  fullWidth
                  size="sm"
                  value={individualMode}
                  onChange={onChangeIndividualMode}
                  options={[
                    { value: 'compact', label: t('print.modeCompact') },
                    { value: 'aligned', label: t('print.modeAligned') }
                  ]}
                />
                <p className="text-[10px] text-zinc-400 leading-snug">
                  {individualMode === 'aligned'
                    ? t('print.modeAlignedDesc')
                    : t('print.modeCompactDesc')}
                </p>
              </div>
            </div>
          ) : (
            spots.length > 0 && (
              <div className="space-y-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                      {t('print.spotsSelectedLabel', {
                        active: selectedMasterSpotIds.length,
                        total: spots.length
                      })}
                    </span>
                    {selectedMasterSpotIds.length < spots.length && (
                      <button
                        type="button"
                        onClick={onSelectAllMasterSpots}
                        className="text-[10px] font-semibold text-[#60A5FA] hover:underline"
                      >
                        {t('print.selectAllSpots')}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {spots.map((spot) => {
                      const active = selectedMasterSpotIds.includes(spot.id);
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => onToggleMasterSpot(spot.id)}
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: spot.accent || '#0A84FF' }}
                          />
                          <span>{spot.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedMasterSpotIds.length > 1 && (
                  <div className="space-y-1.5">
                    <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                      {t('print.spotLayout')}
                    </div>
                    <SegmentedControl
                      fullWidth
                      size="stacked"
                      value={masterLayoutMode}
                      onChange={onChangeMasterLayoutMode}
                      options={[
                        {
                          value: 'autofit',
                          label: (
                            <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                              <MicroLayoutIcon mode="autofit" />
                              <span className="text-[10.5px] font-semibold truncate max-w-full">
                                {t('print.layoutAutoFit')}
                              </span>
                            </span>
                          )
                        },
                        {
                          value: 'split',
                          label: (
                            <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                              <MicroLayoutIcon mode="split" />
                              <span className="text-[10.5px] font-semibold truncate max-w-full">
                                {t('print.layoutSplit')}
                              </span>
                            </span>
                          )
                        }
                      ]}
                    />
                    <p className="text-[10px] leading-snug text-zinc-400">
                      {masterLayoutMode === 'split'
                        ? t('print.splitSchematicDesc')
                        : t('print.autoFitSchematicDesc')}
                    </p>

                    {masterLayoutMode === 'split' && (
                      <div className="space-y-1 pt-0.5">
                        <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
                          {t('print.splitStrategyLabel')}
                        </div>
                        <SegmentedControl
                          fullWidth
                          size="sm"
                          value={splitStrategy}
                          onChange={onChangeSplitStrategy}
                          options={[
                            { value: 'balanced', label: t('print.splitBalanced') },
                            { value: 'zone', label: t('print.splitZone') },
                            { value: 'manual', label: t('print.splitManual') }
                          ]}
                        />
                        <p className="text-[10px] leading-snug text-zinc-400">{splitDesc}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          )}

          {/* Section Pagination: Continuo | Agrupadas | 1 por hoja */}
          <div className="space-y-1.5 pt-0.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
              {t('print.sectionFlowLabel')}
            </div>
            <SegmentedControl
              fullWidth
              size="stacked"
              value={sectionFlow}
              onChange={onChangeSectionFlow}
              options={[
                {
                  value: 'continuous',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                      <MicroFlowIcon mode="continuous" />
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.flowContinuous')}
                      </span>
                    </span>
                  )
                },
                {
                  value: 'keep_together',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                      <MicroFlowIcon mode="keep_together" />
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.flowKeepTogether')}
                      </span>
                    </span>
                  )
                },
                {
                  value: 'per_section',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                      <MicroFlowIcon mode="per_section" />
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.flowPerSection')}
                      </span>
                    </span>
                  )
                }
              ]}
            />
            <p className="text-[10px] leading-snug text-zinc-400">{flowDesc}</p>

            {!isReadOnly && manualBreaksCount > 0 && (
              <button
                type="button"
                onClick={onClearManualBreaks}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-[10.5px] font-semibold text-rose-200 transition-colors"
              >
                <Scissors className="w-3 h-3 text-rose-400" />
                <span>
                  {manualBreaksCount === 1
                    ? t('print.clearManualBreakSingle')
                    : t('print.clearManualBreaks', { count: manualBreaksCount })}
                </span>
              </button>
            )}
          </div>

          {/* Cue Fields (10 fields incl. Duración) */}
          <div className="space-y-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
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
                ['dur', t('print.colDur')],
                ['size', t('print.colSize')],
                ['color', t('print.colColor')],
                ['fsNote', t('print.colFsNote')]
              ].map(([key, label]) => (
                <ChipToggle
                  key={key}
                  active={Boolean(visiblePrintCols[key])}
                  onClick={() => onTogglePrintCol(key)}
                >
                  {label}
                </ChipToggle>
              ))}
            </div>
          </div>

          {/* Color Format with Inline Swatch Previews (unified SegmentedControl) */}
          <div className="space-y-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
              {t('print.colorFormat')}
            </div>
            <SegmentedControl
              fullWidth
              size="stacked"
              value={colorFormat}
              onChange={onChangeColorFormat}
              options={[
                {
                  value: 'frame',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1 leading-none">
                      <span className="inline-flex items-center px-1.5 py-[2px] rounded bg-black/25 font-mono text-[9px] leading-none text-zinc-100">
                        F1
                      </span>
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.colorFrameOnly')}
                      </span>
                    </span>
                  )
                },
                {
                  value: 'frame_code',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1 leading-none">
                      <span className="inline-flex items-center px-1.5 py-[2px] rounded bg-black/25 font-mono text-[9px] leading-none text-zinc-100">
                        F1 · L201
                      </span>
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.colorFrameCode')}
                      </span>
                    </span>
                  )
                },
                {
                  value: 'swatch_frame_code',
                  label: (
                    <span className="flex flex-col items-center justify-center gap-1 leading-none">
                      <span className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded bg-black/25 font-mono text-[9px] leading-none text-zinc-100">
                        <span
                          className="inline-block w-2 h-2 rounded-full border border-white/60 shrink-0"
                          style={{ backgroundColor: '#5B9BD5' }}
                        />
                        <span>F1 · L201</span>
                      </span>
                      <span className="text-[10px] font-semibold truncate max-w-full">
                        {t('print.colorSwatchFull')}
                      </span>
                    </span>
                  )
                }
              ]}
            />
          </div>
            </>
          )}
        </AccordionSection>
      </div>

      {/* Privacy Footer */}
      <div className="shrink-0 px-3 py-2 border-t border-zinc-800 bg-zinc-950/70 flex items-center gap-2 text-[10px] text-zinc-400">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span className="truncate">{t('print.privacyBadgeShort')}</span>
      </div>
    </aside>
  );
}
