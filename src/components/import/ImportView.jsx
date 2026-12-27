import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { ALL_GEL_CATALOG } from '../../data/defaults.js';
import {
  parseDelimitedText,
  parseXlsxBuffer,
  parseDocxBuffer,
  fetchGoogleSheetsCsv
} from '../../utils/importReaders.js';
import {
  detectHeaderRowIndex,
  detectSpreadsheetLayout,
  autoMapColumns,
  extractDetectedSpots,
  buildRawDraftFromSheet
} from '../../utils/importMapper.js';
import { normalizeImportDraft } from '../../utils/importNormalizer.js';
import ModuleHeader from '../ui/ModuleHeader.jsx';
import ImportSpreadsheetsStep from './ImportSpreadsheetsStep.jsx';
import ImportMappingStep from './ImportMappingStep.jsx';
import ImportPreviewStep from './ImportPreviewStep.jsx';
import ImportAiTab from './ImportAiTab.jsx';
import ImportPackageTab from './ImportPackageTab.jsx';

export default function ImportView({
  activeProject = null,
  existingProjects = [],
  existingFolders = [],
  operators = [],
  onBack,
  onGoToBackups,
  onApplyStructuredImport,
  onApplySpotcueNewProject,
  onApplySpotcueMergeIntoActive
}) {
  const { lang, t } = useLang();
  const [activeTab, setActiveTab] = useState('spreadsheets'); // 'spreadsheets' | 'ai' | 'package'
  const [sheetStep, setSheetStep] = useState(1); // 1 | 2 | 3
  const [aiStep, setAiStep] = useState(1); // 1 | 2
  const [notice, setNotice] = useState(null); // { tone, text }

  // Spreadsheets source & mapping state
  const [source, setSource] = useState(null); // { kind, fileName, sheets }
  const [sheetError, setSheetError] = useState('');
  const [sheetPrivateError, setSheetPrivateError] = useState(false);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [headerRowIdx, setHeaderRowIdx] = useState(0);
  const [detectSections, setDetectSections] = useState(true);
  const [layout, setLayout] = useState('columns');
  const [colMappings, setColMappings] = useState([]);
  const [spotLinks, setSpotLinks] = useState([]);
  const [singleSpotTarget, setSingleSpotTarget] = useState(activeProject?.spots?.[0]?.id || 'new');

  // AI tab state
  const [aiJsonText, setAiJsonText] = useState('');
  const [aiRawDraft, setAiRawDraft] = useState(null);

  // Package tab state
  const [packageText, setPackageText] = useState('');

  // Shared preview state
  const [previewOptions, setPreviewOptions] = useState({
    omitEmptyCues: true,
    autoCutMode: 'new_cue',
    addSectionClosingOut: true,
    stripFillerZeroTime: true,
    addMissingGels: true
  });
  const [excludedCueIds, setExcludedCueIds] = useState(new Set());
  const [selectedCharacterNames, setSelectedCharacterNames] = useState([]);
  const [charInitKey, setCharInitKey] = useState('');
  const [destMode, setDestMode] = useState(activeProject ? 'append' : 'new');
  const [newTitle, setNewTitle] = useState('');
  const [newVenue, setNewVenue] = useState('');
  const [newFolder, setNewFolder] = useState('Season 2026');
  const [appendNumbering, setAppendNumbering] = useState('keep');
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);

  const initializeSheetMapping = (nextSource, nextSheetIdx = 0) => {
    const sheet = nextSource.sheets[nextSheetIdx] || nextSource.sheets[0];
    const rows = sheet?.rows || [];
    const hIdx = detectHeaderRowIndex(rows);
    const hRow = rows[hIdx] || [];
    const detectedLayout = detectSpreadsheetLayout(hRow);
    const mappings = autoMapColumns(hRow, detectedLayout);
    const spots = extractDetectedSpots(
      mappings,
      rows,
      hIdx,
      detectedLayout,
      activeProject?.spots || []
    );

    setActiveSheetIdx(nextSheetIdx);
    setHeaderRowIdx(hIdx);
    setLayout(detectedLayout);
    setColMappings(mappings);
    setSpotLinks(spots);
    setSingleSpotTarget(activeProject?.spots?.[0]?.id || 'new');
    setNewTitle(String(nextSource.fileName || 'Imported Show').replace(/\.[^.]+$/, ''));
    setNewVenue('');
    setExcludedCueIds(new Set());
    setCharInitKey('');
    setReplaceConfirmed(false);
    setSheetStep(2);
  };

  const handleLoadedRows = (nextSource) => {
    setSheetError('');
    setSheetPrivateError(false);
    setNotice(null);
    setSource(nextSource);
    initializeSheetMapping(nextSource, 0);
  };

  const handleSelectFile = async (file) => {
    if (!file) return;
    setSheetError('');
    setSheetPrivateError(false);
    setNotice(null);
    const name = file.name || '';
    const low = name.toLowerCase();

    if (low.endsWith('.pdf') || /\.(png|jpe?g|webp|gif|heic)$/i.test(low)) {
      setNotice({
        tone: 'warn',
        text: t('importModule.redirectAi', {
          kind: low.endsWith('.pdf') ? 'PDF' : name.split('.').pop().toUpperCase()
        })
      });
      setActiveTab('ai');
      setAiStep(1);
      return;
    }

    if (low.endsWith('.spotcue')) {
      const text = await file.text();
      setPackageText(text);
      setNotice({ tone: 'info', text: t('importModule.redirectPkg') });
      setActiveTab('package');
      return;
    }

    if (low.endsWith('.json')) {
      const text = await file.text();
      if (text.includes('spotcue-workspace-backup')) {
        setPackageText(text);
        setActiveTab('package');
      } else if (text.includes('spotcue-project')) {
        setPackageText(text);
        setNotice({ tone: 'info', text: t('importModule.redirectPkg') });
        setActiveTab('package');
      } else {
        setAiJsonText(text);
        setActiveTab('ai');
        setAiStep(1);
      }
      return;
    }

    if (low.endsWith('.xlsx') || low.endsWith('.xls')) {
      const buf = await file.arrayBuffer();
      const res = await parseXlsxBuffer(buf);
      if (!res.ok) {
        const keyMap = {
          LEGACY_XLS_UNSUPPORTED: 'importModule.errLegacyXls',
          EMPTY_WORKBOOK: 'importModule.errEmptyWorkbook'
        };
        setSheetError(t(keyMap[res.error] || 'importModule.errInvalidXlsx'));
        return;
      }
      handleLoadedRows({ kind: 'xlsx', fileName: name, sheets: res.sheets });
      return;
    }

    if (low.endsWith('.docx')) {
      const buf = await file.arrayBuffer();
      const res = await parseDocxBuffer(buf);
      if (!res.ok) {
        const keyMap = {
          NO_DOCX_TABLES: 'importModule.errNoDocxTables'
        };
        setSheetError(t(keyMap[res.error] || 'importModule.errInvalidDocx'));
        return;
      }
      handleLoadedRows({ kind: 'docx', fileName: name, sheets: res.sheets });
      return;
    }

    // CSV / TSV / TXT
    const text = await file.text();
    const rows = parseDelimitedText(text);
    if (rows.length < 2) {
      setSheetError(t('importModule.pasteEmpty'));
      return;
    }
    handleLoadedRows({
      kind: low.endsWith('.tsv') ? 'tsv' : 'csv',
      fileName: name,
      sheets: [{ name, rows }]
    });
  };

  const handleLoadGoogleSheet = async (url) => {
    setSheetError('');
    setSheetPrivateError(false);
    setIsLoadingSheet(true);
    const res = await fetchGoogleSheetsCsv(url);
    setIsLoadingSheet(false);
    if (!res.ok) {
      if (res.error === 'GOOGLE_SHEET_INVALID_URL') {
        setSheetError(t('importModule.sheetsInvalidUrl'));
      } else if (res.error === 'EMPTY_SHEET') {
        setSheetError(t('importModule.sheetsEmpty'));
      } else {
        setSheetPrivateError(true);
      }
      return;
    }
    handleLoadedRows({
      kind: 'sheets',
      fileName: 'Google Sheets',
      sheets: res.sheets
    });
  };

  const handleChangeHeaderRowIdx = (nextIdx) => {
    if (!source) return;
    const rows = source.sheets[activeSheetIdx]?.rows || [];
    const hRow = rows[nextIdx] || [];
    const mappings = autoMapColumns(hRow, layout);
    const spots = extractDetectedSpots(
      mappings,
      rows,
      nextIdx,
      layout,
      activeProject?.spots || []
    );
    setHeaderRowIdx(nextIdx);
    setColMappings(mappings);
    setSpotLinks(spots);
  };

  const handleChangeLayout = (nextLayout) => {
    if (!source) return;
    const rows = source.sheets[activeSheetIdx]?.rows || [];
    const hRow = rows[headerRowIdx] || [];
    const mappings = autoMapColumns(hRow, nextLayout);
    const spots = extractDetectedSpots(
      mappings,
      rows,
      headerRowIdx,
      nextLayout,
      activeProject?.spots || []
    );
    setLayout(nextLayout);
    setColMappings(mappings);
    setSpotLinks(spots);
  };

  const handleUpdateColMapping = (colIdx, role, spotKey) => {
    setColMappings((prev) =>
      prev.map((m) => (m.colIndex === colIdx ? { ...m, role, spotKey } : m))
    );
  };

  const handleAddSpotLink = () => {
    const nextNum = spotLinks.length + 1;
    setSpotLinks((prev) => [
      ...prev,
      { key: `FS${nextNum}`, label: `FS ${nextNum}`, matchTargetId: 'new' }
    ]);
  };

  const handleChangeSpotLink = (key, targetId) => {
    setSpotLinks((prev) =>
      prev.map((sp) => (sp.key === key ? { ...sp, matchTargetId: targetId } : sp))
    );
  };

  const sheetRawDraft = useMemo(() => {
    if (!source || sheetStep !== 3) return null;
    const sheet = source.sheets[activeSheetIdx] || source.sheets[0];
    return buildRawDraftFromSheet({
      rows: sheet?.rows || [],
      headerRowIdx,
      detectSections,
      layout,
      colMappings,
      spotLinks,
      singleSpotTarget,
      title: String(source.fileName || 'Imported Cue Sheet').replace(/\.[^.]+$/, ''),
      venue: ''
    });
  }, [
    source,
    sheetStep,
    activeSheetIdx,
    headerRowIdx,
    detectSections,
    layout,
    colMappings,
    spotLinks,
    singleSpotTarget
  ]);

  const activeRawDraft = activeTab === 'ai' ? aiRawDraft : sheetRawDraft;
  const effectiveDestMode = activeProject ? destMode : 'new';

  const normalized = useMemo(() => {
    if (!activeRawDraft) return null;
    return normalizeImportDraft(
      activeRawDraft,
      effectiveDestMode === 'new' ? null : activeProject,
      {
        autoCutMode: previewOptions.autoCutMode,
        addSectionClosingOut: previewOptions.addSectionClosingOut,
        lang,
        omitEmptyCues: previewOptions.omitEmptyCues,
        stripFillerZeroTime: previewOptions.stripFillerZeroTime,
        intensityFormat:
          effectiveDestMode === 'new'
            ? 'off_full'
            : activeProject?.intensityFormat || 'off_full',
        gelCatalog: ALL_GEL_CATALOG,
        checkCharactersAgainstTarget: effectiveDestMode !== 'new' && Boolean(activeProject)
      }
    );
  }, [activeRawDraft, effectiveDestMode, activeProject, previewOptions, lang]);

  // Initialize character checkboxes (numeric-only targets start unchecked)
  useEffect(() => {
    if (!normalized?.ok) return;
    const key = `${activeTab}:${normalized.title}:${normalized.newCharacters.map((c) => c.name).join('|')}:${effectiveDestMode}`;
    if (charInitKey === key) return;
    setCharInitKey(key);
    setSelectedCharacterNames(
      normalized.newCharacters.filter((c) => !c.isNumeric).map((c) => c.name)
    );
  }, [normalized, activeTab, effectiveDestMode, charInitKey]);

  const handleToggleSection = (secId, checked) => {
    if (!normalized) return;
    setExcludedCueIds((prev) => {
      const next = new Set(prev);
      normalized.cues
        .filter((c) => c.sectionId === secId)
        .forEach((c) => {
          if (checked) next.delete(c.id);
          else next.add(c.id);
        });
      return next;
    });
  };

  const handleToggleCue = (cueId, checked) => {
    setExcludedCueIds((prev) => {
      const next = new Set(prev);
      if (checked) next.delete(cueId);
      else next.add(cueId);
      return next;
    });
  };

  const handleConfirmStructured = () => {
    if (!normalized?.ok) return;
    onApplyStructuredImport({
      normalized,
      mode: effectiveDestMode,
      title: newTitle.trim() || normalized.title,
      venue: newVenue.trim(),
      folder: newFolder.trim() || 'Season 2026',
      appendNumbering,
      selectedCharacterNames,
      excludedCueIds,
      addMissingGels: previewOptions.addMissingGels
    });
  };

  const steps =
    activeTab === 'spreadsheets'
      ? [
          { n: 1, label: t('importModule.stepSource'), cur: sheetStep, enabled: true },
          { n: 2, label: t('importModule.stepMapping'), cur: sheetStep, enabled: Boolean(source) },
          { n: 3, label: t('importModule.stepPreview'), cur: sheetStep, enabled: Boolean(source) }
        ]
      : activeTab === 'ai'
        ? [
            { n: 1, label: t('importModule.stepSource'), cur: aiStep, enabled: true },
            {
              n: 2,
              label: t('importModule.stepPreview'),
              cur: aiStep,
              enabled: Boolean(aiRawDraft)
            }
          ]
        : [
            { n: 1, label: t('importModule.stepSource'), cur: packageText ? 2 : 1, enabled: true },
            {
              n: 2,
              label: t('importModule.stepPreview'),
              cur: packageText ? 2 : 1,
              enabled: Boolean(packageText)
            }
          ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-zinc-950">
      <ModuleHeader
        layout="split"
        title={t('importModule.title')}
        subtitle={t('importModule.subtitle')}
        subTabs={[
          { value: 'spreadsheets', label: t('importModule.tabSpreadsheets') },
          { value: 'ai', label: t('importModule.tabAi') },
          { value: 'package', label: t('importModule.tabPackage') }
        ]}
        activeSubTab={activeTab}
        onChangeSubTab={(nextTab) => {
          setActiveTab(nextTab);
          setNotice(null);
        }}
        subTabsRight={
          <div className="flex items-center gap-1.5 text-[11px]">
            {steps.map((s, idx) => {
              const active = s.n === s.cur;
              const done = s.n < s.cur;
              return (
                <React.Fragment key={s.n}>
                  {idx > 0 && <span className="text-zinc-700">›</span>}
                  <button
                    type="button"
                    disabled={!s.enabled || activeTab === 'package'}
                    onClick={() => {
                      if (activeTab === 'spreadsheets') setSheetStep(s.n);
                      else if (activeTab === 'ai') setAiStep(s.n);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md font-semibold transition-colors disabled:cursor-default ${
                      active
                        ? 'bg-[#0A84FF]/15 text-[#60A5FA] border border-[#0A84FF]/35'
                        : done
                          ? 'text-emerald-400 hover:bg-zinc-800/70'
                          : 'text-zinc-500 disabled:opacity-45'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-mono tabular-nums ${
                        active
                          ? 'bg-[#0A84FF] text-white'
                          : done
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {done ? <Check className="w-2.5 h-2.5" /> : s.n}
                    </span>
                    <span>{s.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        }
        actions={
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('importModule.backToProjects')}</span>
          </button>
        }
      />

      {notice && (
        <div
          className={`shrink-0 px-6 py-2 text-xs border-b flex items-center justify-between gap-2 ${
            notice.tone === 'warn'
              ? 'bg-amber-950/35 border-amber-500/35 text-amber-200'
              : 'bg-sky-950/35 border-sky-500/35 text-sky-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-70 hover:opacity-100 font-semibold"
          >
            ×
          </button>
        </div>
      )}

      {activeTab === 'spreadsheets' && sheetStep === 1 && (
        <ImportSpreadsheetsStep
          onSelectFile={handleSelectFile}
          onLoadedRows={handleLoadedRows}
          onLoadGoogleSheet={handleLoadGoogleSheet}
          errorMsg={sheetError}
          isLoadingSheet={isLoadingSheet}
          sheetPrivateError={sheetPrivateError}
        />
      )}

      {activeTab === 'spreadsheets' && sheetStep === 2 && source && (
        <ImportMappingStep
          source={source}
          activeSheetIdx={activeSheetIdx}
          onChangeSheetIdx={(idx) => initializeSheetMapping(source, idx)}
          headerRowIdx={headerRowIdx}
          onChangeHeaderRowIdx={handleChangeHeaderRowIdx}
          detectSections={detectSections}
          onChangeDetectSections={setDetectSections}
          layout={layout}
          onChangeLayout={handleChangeLayout}
          colMappings={colMappings}
          onUpdateColMapping={handleUpdateColMapping}
          spotLinks={spotLinks}
          onChangeSpotLink={handleChangeSpotLink}
          onAddSpotLink={handleAddSpotLink}
          singleSpotTarget={singleSpotTarget}
          onChangeSingleSpotTarget={setSingleSpotTarget}
          activeProject={activeProject}
          onBack={() => setSheetStep(1)}
          onContinue={() => {
            setExcludedCueIds(new Set());
            setCharInitKey('');
            setReplaceConfirmed(false);
            setSheetStep(3);
          }}
        />
      )}

      {activeTab === 'spreadsheets' && sheetStep === 3 && normalized?.ok && (
        <ImportPreviewStep
          normalized={normalized}
          activeProject={activeProject}
          existingFolders={existingFolders}
          options={previewOptions}
          onChangeOptions={setPreviewOptions}
          excludedCueIds={excludedCueIds}
          onToggleSection={handleToggleSection}
          onToggleCue={handleToggleCue}
          selectedCharacterNames={selectedCharacterNames}
          onChangeSelectedCharacters={setSelectedCharacterNames}
          destMode={destMode}
          onChangeDestMode={setDestMode}
          newTitle={newTitle}
          onChangeNewTitle={setNewTitle}
          newVenue={newVenue}
          onChangeNewVenue={setNewVenue}
          newFolder={newFolder}
          onChangeNewFolder={setNewFolder}
          appendNumbering={appendNumbering}
          onChangeAppendNumbering={setAppendNumbering}
          replaceConfirmed={replaceConfirmed}
          onChangeReplaceConfirmed={setReplaceConfirmed}
          onBack={() => setSheetStep(2)}
          onConfirm={handleConfirmStructured}
        />
      )}

      {activeTab === 'ai' && aiStep === 1 && (
        <ImportAiTab
          activeProject={activeProject}
          jsonText={aiJsonText}
          onChangeJsonText={setAiJsonText}
          onRedirectToPackage={(raw) => {
            setPackageText(raw);
            setActiveTab('package');
          }}
          onRedirectToBackups={onGoToBackups}
          onContinue={(rawDraft) => {
            setAiRawDraft(rawDraft);
            setNewTitle(rawDraft.title || '');
            setNewVenue(rawDraft.venue || '');
            setDestMode(activeProject ? 'new' : 'new');
            setExcludedCueIds(new Set());
            setCharInitKey('');
            setReplaceConfirmed(false);
            setAiStep(2);
          }}
        />
      )}

      {activeTab === 'ai' && aiStep === 2 && normalized?.ok && (
        <ImportPreviewStep
          normalized={normalized}
          activeProject={activeProject}
          existingFolders={existingFolders}
          options={previewOptions}
          onChangeOptions={setPreviewOptions}
          excludedCueIds={excludedCueIds}
          onToggleSection={handleToggleSection}
          onToggleCue={handleToggleCue}
          selectedCharacterNames={selectedCharacterNames}
          onChangeSelectedCharacters={setSelectedCharacterNames}
          destMode={destMode}
          onChangeDestMode={setDestMode}
          newTitle={newTitle}
          onChangeNewTitle={setNewTitle}
          newVenue={newVenue}
          onChangeNewVenue={setNewVenue}
          newFolder={newFolder}
          onChangeNewFolder={setNewFolder}
          appendNumbering={appendNumbering}
          onChangeAppendNumbering={setAppendNumbering}
          replaceConfirmed={replaceConfirmed}
          onChangeReplaceConfirmed={setReplaceConfirmed}
          onBack={() => setAiStep(1)}
          onConfirm={handleConfirmStructured}
        />
      )}

      {activeTab === 'package' && (
        <ImportPackageTab
          packageText={packageText}
          onChangePackageText={setPackageText}
          existingProjects={existingProjects}
          existingFolders={existingFolders}
          operators={operators}
          activeProject={activeProject}
          onGoToBackups={onGoToBackups}
          onConfirmNewProject={onApplySpotcueNewProject}
          onConfirmMergeIntoActive={onApplySpotcueMergeIntoActive}
        />
      )}
    </div>
  );
}
