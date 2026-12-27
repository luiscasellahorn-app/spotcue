import React from 'react';
import { Scissors } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import {
  CALLING_TWO_LINES_PRESET,
  CALLING_SINGLE_LINE_PRESET,
  cloneCallingFields
} from '../../utils/callingScript.js';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ToggleSwitch from '../ui/ToggleSwitch.jsx';
import { MicroGroupingIcon, MicroFlowIcon } from './PrintOptionSchematics.jsx';

function ChipToggle({ active, onClick, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors ${
        active
          ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function CompactSegmented({ value, onChange, options = [], colsClass = 'grid-cols-2' }) {
  return (
    <div
      role="group"
      className={`grid ${colsClass} rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 gap-0.5`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange?.(opt.value)}
            className={`px-1 py-1 rounded-md text-[10px] font-semibold leading-tight text-center transition-colors ${
              active
                ? 'bg-[#0A84FF] text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function FieldLineGroup({ lineNum, headerText, fieldsConfig, fieldLabels, onToggle, onMove, onSwitchLine, moveLabel }) {
  const items = fieldsConfig.filter((f) => f.line === lineNum);
  return (
    <div className="space-y-1">
      <div
        className={`text-[9.5px] font-bold ${
          lineNum === 1 ? 'text-sky-300' : 'text-zinc-400'
        }`}
      >
        {headerText}
      </div>
      {items.length > 0 ? (
        items.map((f, idx) => (
          <div
            key={f.key}
            className={`flex items-center gap-1 px-2 py-1 rounded border ${
              f.enabled
                ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                : 'bg-zinc-950 border-zinc-800/80 text-zinc-500'
            }`}
          >
            <button
              type="button"
              onClick={() => onToggle(f.key)}
              className="flex-1 text-left text-[10.5px] font-semibold flex items-center gap-1.5 min-w-0"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  f.enabled
                    ? lineNum === 1
                      ? 'bg-sky-400'
                      : 'bg-zinc-400'
                    : 'bg-zinc-700'
                }`}
              />
              <span className="truncate">{fieldLabels[f.key] || f.key}</span>
            </button>
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMove(f.key, -1)}
              className="w-4 text-center text-[10.5px] font-bold text-zinc-300 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed"
              aria-label="Move up"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={idx === items.length - 1}
              onClick={() => onMove(f.key, 1)}
              className="w-4 text-center text-[10.5px] font-bold text-zinc-300 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed"
              aria-label="Move down"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => onSwitchLine(f.key)}
              className="ml-0.5 px-1.5 py-[1px] rounded bg-zinc-950 border border-zinc-700 text-[9px] font-semibold text-zinc-300 hover:border-[#0A84FF] hover:text-sky-300 whitespace-nowrap"
            >
              {moveLabel}
            </button>
          </div>
        ))
      ) : (
        <div className="px-2 py-1.5 rounded border border-dashed border-zinc-800 text-[10px] italic text-zinc-500">
          —
        </div>
      )}
    </div>
  );
}

export default function PrintCallingRailControls({
  spots = [],
  selectedSpotIds = [],
  onToggleSpot,
  onSelectAllSpots,
  callingOptions,
  onChangeCallingOptions,
  sectionFlow,
  onChangeSectionFlow,
  colorFormat,
  onChangeColorFormat,
  manualBreaksCount = 0,
  onClearManualBreaks,
  isReadOnly = false
}) {
  const { t } = useLang();
  const opts = callingOptions;
  const update = (patch) => onChangeCallingOptions({ ...opts, ...patch });

  const fieldsConfig = opts.fieldsConfig || CALLING_TWO_LINES_PRESET;
  const fieldLabels = {
    target: t('print.calling.fields.target'),
    pos: t('print.calling.fields.pos'),
    spotNotes: t('print.calling.fields.spotNotes'),
    size: t('print.calling.fields.size'),
    intensity: t('print.calling.fields.intensity'),
    color: t('print.calling.fields.color'),
    time: t('print.calling.fields.time')
  };

  const handleToggleField = (key) => {
    update({
      fieldsConfig: fieldsConfig.map((f) =>
        f.key === key ? { ...f, enabled: !f.enabled } : f
      )
    });
  };

  const handleMoveField = (key, dir) => {
    const item = fieldsConfig.find((f) => f.key === key);
    if (!item) return;
    const sameLine = fieldsConfig.filter((f) => f.line === item.line);
    const localIdx = sameLine.findIndex((f) => f.key === key);
    const swapWith = sameLine[localIdx + dir];
    if (!swapWith) return;
    const copy = fieldsConfig.map((f) => ({ ...f }));
    const idxA = copy.findIndex((f) => f.key === item.key);
    const idxB = copy.findIndex((f) => f.key === swapWith.key);
    const tmp = copy[idxA];
    copy[idxA] = copy[idxB];
    copy[idxB] = tmp;
    update({ fieldsConfig: copy });
  };

  const handleSwitchLine = (key) => {
    const idx = fieldsConfig.findIndex((f) => f.key === key);
    if (idx < 0) return;
    const copy = fieldsConfig.map((f) => ({ ...f }));
    const [moved] = copy.splice(idx, 1);
    moved.line = moved.line === 1 ? 2 : 1;
    copy.push(moved);
    update({ fieldsConfig: copy });
  };

  const warnDesc =
    opts.warningMode === 'off'
      ? t('print.calling.descWarnOff')
      : opts.warningMode === 'all'
        ? t('print.calling.descWarnAll')
        : t('print.calling.descWarnSmart');

  const groupDesc =
    opts.groupingMode === 'identical'
      ? t('print.calling.descGrpIdentical')
      : opts.groupingMode === 'none'
        ? t('print.calling.descGrpNone')
        : t('print.calling.descGrpSmart');

  const flowDesc =
    sectionFlow === 'continuous'
      ? t('print.flowContinuousDesc')
      : sectionFlow === 'per_section'
        ? t('print.flowPerSectionDesc')
        : t('print.flowKeepTogetherDesc');

  const hasLine2 = fieldsConfig.some((f) => f.line === 2);

  return (
    <div className="space-y-3">
      {/* Priority 1: Followspots */}
      {spots.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-zinc-400">
              {t('print.spotsSelectedLabel', {
                active: selectedSpotIds.length,
                total: spots.length
              })}
            </span>
            {selectedSpotIds.length < spots.length && (
              <button
                type="button"
                onClick={onSelectAllSpots}
                className="text-[10px] font-semibold text-[#60A5FA] hover:underline"
              >
                {t('print.selectAllSpots')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {spots.map((spot) => {
              const active = selectedSpotIds.includes(spot.id);
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => onToggleSpot(spot.id)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-zinc-100'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: spot.accent || '#0A84FF' }}
                  />
                  <span>{spot.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Priority 2: Call timing */}
      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-sky-400">
          {t('print.calling.grpTimingTitle')}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold text-zinc-200">
              {t('print.calling.lblStandby')}
            </span>
            <ToggleSwitch
              checked={opts.standbyEnabled}
              onChange={(val) => update({ standbyEnabled: val })}
            />
          </div>
          {opts.standbyEnabled && (
            <>
              <div className="flex items-center gap-2">
                <span className="w-[56px] shrink-0 text-[9px] font-bold uppercase tracking-[0.04em] text-zinc-400">
                  {t('print.calling.lblStandbyLead')}
                </span>
                <div className="flex-1 min-w-0">
                  <CompactSegmented
                    colsClass="grid-cols-4"
                    value={opts.standbyLeadSec}
                    onChange={(val) => update({ standbyLeadSec: Number(val) })}
                    options={[
                      { value: 5, label: '5s' },
                      { value: 10, label: '10s' },
                      { value: 15, label: '15s' },
                      { value: 20, label: '20s' }
                    ]}
                  />
                </div>
              </div>
              <ChipToggle
                active={opts.respectManualStandby}
                onClick={() => update({ respectManualStandby: !opts.respectManualStandby })}
                className="w-full text-left leading-tight"
              >
                {t('print.calling.respectManual')}
              </ChipToggle>
              <p className="text-[10px] text-zinc-400 leading-snug">
                {t('print.calling.descRespectManual')}
              </p>
            </>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblWarn')}
          </span>
          <CompactSegmented
            colsClass="grid-cols-3"
            value={opts.warningMode}
            onChange={(val) => update({ warningMode: val })}
            options={[
              { value: 'off', label: t('print.calling.off') },
              { value: 'smart', label: t('print.calling.smart') },
              { value: 'all', label: t('print.calling.all') }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">{warnDesc}</p>
          {opts.warningMode !== 'off' && (
            <div className="flex items-center gap-2">
              <span className="w-[56px] shrink-0 text-[9px] font-bold uppercase tracking-[0.04em] text-zinc-400">
                {t('print.calling.lblWarnLead')}
              </span>
              <div className="flex-1 min-w-0">
                <CompactSegmented
                  colsClass="grid-cols-4"
                  value={opts.warningLeadSec}
                  onChange={(val) => update({ warningLeadSec: Number(val) })}
                  options={[
                    { value: 20, label: '20s' },
                    { value: 30, label: '30s' },
                    { value: 45, label: '45s' },
                    { value: 60, label: '60s' }
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblLeadCalc')}
          </span>
          <CompactSegmented
            colsClass="grid-cols-2"
            value={opts.leadTimeCalcMode}
            onChange={(val) => update({ leadTimeCalcMode: val })}
            options={[
              { value: 'exact', label: t('print.calling.leadExact') },
              { value: 'reading_compensated', label: t('print.calling.leadReading') }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">
            {opts.leadTimeCalcMode === 'exact'
              ? t('print.calling.descLeadExact')
              : t('print.calling.descLeadReading')}
          </p>
          {opts.leadTimeCalcMode === 'reading_compensated' && (
            <div className="flex items-center gap-2">
              <span className="w-[56px] shrink-0 text-[9px] font-bold uppercase tracking-[0.04em] text-zinc-400">
                {t('print.calling.lblPace')}
              </span>
              <div className="flex-1 min-w-0">
                <CompactSegmented
                  colsClass="grid-cols-3"
                  value={opts.readingPace}
                  onChange={(val) => update({ readingPace: val })}
                  options={[
                    { value: 'slow', label: t('print.calling.paceSlow') },
                    { value: 'normal', label: t('print.calling.paceNormal') },
                    { value: 'fast', label: t('print.calling.paceFast') }
                  ]}
                />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1 pt-1">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblTimelineMode')}
          </span>
          <CompactSegmented
            colsClass="grid-cols-2"
            value={opts.timelineMode}
            onChange={(val) => update({ timelineMode: val })}
            options={[
              { value: 'interleaved', label: t('print.calling.interleaved') },
              { value: 'grouped_by_cue', label: t('print.calling.groupedByCue') }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">
            {opts.timelineMode === 'interleaved'
              ? t('print.calling.descInterleaved')
              : t('print.calling.descGrouped')}
          </p>
        </div>
      </div>

      {/* Priority 3: What each call says */}
      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-sky-400">
          {t('print.calling.grpPhrasingTitle')}
        </div>

        <div className="space-y-1">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblGoStyle')}
          </span>
          <CompactSegmented
            colsClass="grid-cols-2"
            value={opts.goStyle}
            onChange={(val) => update({ goStyle: val })}
            options={[
              { value: 'concise', label: t('print.calling.concise') },
              { value: 'full', label: t('print.calling.full') }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">
            {opts.goStyle === 'concise'
              ? t('print.calling.descConcise')
              : t('print.calling.descFull')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <ChipToggle
            active={opts.speakCountdown}
            onClick={() => update({ speakCountdown: !opts.speakCountdown })}
          >
            {t('print.calling.chipCountdown')}
          </ChipToggle>
          <ChipToggle
            active={opts.adjustDeltaOnly}
            onClick={() => update({ adjustDeltaOnly: !opts.adjustDeltaOnly })}
          >
            {t('print.calling.chipDelta')}
          </ChipToggle>
        </div>

        <div className="space-y-1.5">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblPreset')}
          </span>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => update({ fieldsConfig: cloneCallingFields(CALLING_TWO_LINES_PRESET) })}
              className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors ${
                hasLine2
                  ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-sky-200'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-[#0A84FF]'
              }`}
            >
              {t('print.calling.presetTwoLines')}
            </button>
            <button
              type="button"
              onClick={() => update({ fieldsConfig: cloneCallingFields(CALLING_SINGLE_LINE_PRESET) })}
              className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold transition-colors ${
                !hasLine2
                  ? 'bg-[#0A84FF]/15 border-[#0A84FF] text-sky-200'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-[#0A84FF]'
              }`}
            >
              {t('print.calling.presetSingleLine')}
            </button>
          </div>
          <p className="text-[10px] text-zinc-400 leading-snug">
            {t('print.calling.descLines')}
          </p>
          <div className="space-y-2.5">
            <FieldLineGroup
              lineNum={1}
              headerText={t('print.calling.line1Header')}
              fieldsConfig={fieldsConfig}
              fieldLabels={fieldLabels}
              moveLabel={t('print.calling.moveToSecondary')}
              onToggle={handleToggleField}
              onMove={handleMoveField}
              onSwitchLine={handleSwitchLine}
            />
            <FieldLineGroup
              lineNum={2}
              headerText={t('print.calling.line2Header')}
              fieldsConfig={fieldsConfig}
              fieldLabels={fieldLabels}
              moveLabel={t('print.calling.moveToPrimary')}
              onToggle={handleToggleField}
              onMove={handleMoveField}
              onSwitchLine={handleSwitchLine}
            />
          </div>
        </div>
      </div>

      {/* Priority 4: How followspots group and display */}
      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-sky-400">
          {t('print.calling.grpGroupTitle')}
        </div>

        <div className="space-y-1.5">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblGroupMode')}
          </span>
          <SegmentedControl
            fullWidth
            size="stacked"
            value={opts.groupingMode}
            onChange={(val) => update({ groupingMode: val })}
            options={[
              {
                value: 'smart',
                label: (
                  <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                    <MicroGroupingIcon mode="smart" />
                    <span className="text-[9.5px] font-semibold leading-tight text-center whitespace-normal">
                      {t('print.calling.grpSmart')}
                    </span>
                  </span>
                )
              },
              {
                value: 'identical',
                label: (
                  <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                    <MicroGroupingIcon mode="identical" />
                    <span className="text-[9.5px] font-semibold leading-tight text-center whitespace-normal">
                      {t('print.calling.grpIdentical')}
                    </span>
                  </span>
                )
              },
              {
                value: 'none',
                label: (
                  <span className="flex flex-col items-center justify-center gap-1.5 leading-none">
                    <MicroGroupingIcon mode="none" />
                    <span className="text-[9.5px] font-semibold leading-tight text-center whitespace-normal">
                      {t('print.calling.grpNone')}
                    </span>
                  </span>
                )
              }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">{groupDesc}</p>
        </div>

        <div className="space-y-1">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblSpotLabel')}
          </span>
          <CompactSegmented
            colsClass="grid-cols-3"
            value={opts.spotLabelMode}
            onChange={(val) => update({ spotLabelMode: val })}
            options={[
              { value: 'id', label: t('print.calling.lblId') },
              { value: 'operator', label: t('print.calling.lblOp') },
              { value: 'both', label: t('print.calling.lblBoth') }
            ]}
          />
          <p className="text-[10px] text-zinc-400 leading-snug">
            {t('print.calling.descSpotLabel')}
          </p>
        </div>
      </div>

      {/* Priority 5: Additional cue details & format */}
      <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
        <div className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-sky-400">
          {t('print.calling.grpExtrasTitle')}
        </div>

        <div className="space-y-1.5">
          <span className="block text-[10.5px] font-semibold text-zinc-200">
            {t('print.calling.lblElements')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <ChipToggle active={opts.showLx} onClick={() => update({ showLx: !opts.showLx })}>
              {t('print.calling.chipLx')}
            </ChipToggle>
            <ChipToggle
              active={opts.showTrigger}
              onClick={() => update({ showTrigger: !opts.showTrigger })}
            >
              {t('print.calling.chipTrigger')}
            </ChipToggle>
            <ChipToggle
              active={opts.showCueNotes}
              onClick={() => update({ showCueNotes: !opts.showCueNotes })}
            >
              {t('print.calling.chipNotes')}
            </ChipToggle>
            <ChipToggle
              active={opts.showCheckboxes}
              onClick={() => update({ showCheckboxes: !opts.showCheckboxes })}
            >
              {t('print.calling.chipCheck')}
            </ChipToggle>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[10.5px] font-semibold text-zinc-200">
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

        <div className="space-y-1.5">
          <div className="text-[10.5px] font-semibold text-zinc-200">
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
      </div>
    </div>
  );
}
