import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Package, Upload, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';
import { inspectSpotcuePackage } from '../../utils/storage.js';
import { formatDisplayDate } from '../../utils/dates.js';
import { normalizeImportDraft } from '../../utils/importNormalizer.js';
import { ALL_GEL_CATALOG, SPOT_ACCENT_PALETTE } from '../../data/defaults.js';
import { ProjectAvatar } from '../inputs/CommandIcons.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import { ImportCuePreviewTable } from './ImportPreviewStep.jsx';

export default function ImportPackageTab({
  packageText,
  onChangePackageText,
  existingProjects = [],
  existingFolders = [],
  operators = [],
  activeProject,
  onGoToBackups,
  onConfirmNewProject,
  onConfirmMergeIntoActive
}) {
  const { lang, t } = useLang();
  const fileRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const inspection = useMemo(() => {
    if (!packageText) return null;
    return inspectSpotcuePackage(packageText, existingProjects, operators);
  }, [packageText, existingProjects, operators]);

  const [destMode, setDestMode] = useState('new'); // 'new' | 'active'
  const [activeAction, setActiveAction] = useState('append'); // 'append' | 'replace'
  const [titleInput, setTitleInput] = useState('');
  const [folderInput, setFolderInput] = useState('Season 2026');
  const [spotMap, setSpotMap] = useState({});
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);

  useEffect(() => {
    if (inspection?.ok) {
      setTitleInput(inspection.suggestedTitle);
      setFolderInput(inspection.folder || 'Season 2026');
      setReplaceConfirmed(false);
      const nextMap = {};
      const activeSpots = activeProject?.spots || [];
      (inspection.rawProject?.spots || []).forEach((sp, idx) => {
        const cleanName = String(sp?.name || '').trim().toLowerCase();
        const match =
          activeSpots.find((as) => String(as.name || '').trim().toLowerCase() === cleanName) ||
          activeSpots[idx] ||
          null;
        nextMap[sp.id] = match ? match.id : 'new';
      });
      setSpotMap(nextMap);
    }
  }, [inspection, activeProject]);

  const previewNormalized = useMemo(() => {
    if (!inspection?.ok || !activeProject) return null;
    const rawProj = inspection.rawProject;
    const secTitleById = new Map((rawProj.sections || []).map((s) => [s.id, s.title]));
    const sectionsMap = new Map();
    (rawProj.sections || []).forEach((s) => {
      sectionsMap.set(s.id, { title: s.title, cues: [] });
    });
    (rawProj.cues || []).forEach((c) => {
      if (!sectionsMap.has(c.sectionId)) {
        sectionsMap.set(c.sectionId, {
          title: secTitleById.get(c.sectionId) || '01 - Section',
          cues: []
        });
      }
      sectionsMap.get(c.sectionId).cues.push(c);
    });
    const spotOrder = (rawProj.spots || []).map((s, idx) => ({
      key: s.id,
      label: s.name || `FS ${idx + 1}`,
      targetSpotId: spotMap[s.id] || 'new'
    }));
    return normalizeImportDraft(
      {
        title: rawProj.title,
        venue: rawProj.venue,
        spotOrder,
        sections: Array.from(sectionsMap.values())
      },
      activeProject,
      {
        autoCutNoSpot: false,
        omitEmptyCues: false,
        stripFillerZeroTime: false,
        gelCatalog: ALL_GEL_CATALOG
      }
    );
  }, [inspection, activeProject, spotMap]);

  const readFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChangePackageText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const folderChoices = useMemo(() => {
    const set = new Set(['Season 2026', 'Repertory', ...(existingFolders || [])]);
    if (folderInput) set.add(folderInput);
    return Array.from(set).filter(Boolean);
  }, [existingFolders, folderInput]);

  if (!inspection || !inspection.ok) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              readFile(e.dataTransfer?.files?.[0]);
            }}
            className={`bg-zinc-900/70 border-2 border-dashed rounded-xl p-8 text-center space-y-4 transition-colors ${
              dragging ? 'border-[#0A84FF] bg-[#0A84FF]/10' : 'border-zinc-700'
            }`}
          >
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#0A84FF]/15 border border-[#0A84FF]/35 flex items-center justify-center text-[#60A5FA]">
              <Package className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-zinc-100">
                {t('importModule.pkgDropTitle')}
              </h2>
              <p className="text-xs text-zinc-400">{t('importModule.pkgDropHint')}</p>
            </div>
            <div className="pt-1">
              <input
                ref={fileRef}
                type="file"
                accept=".spotcue,.json,application/json"
                onChange={(e) => {
                  readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('importModule.dropBtn')}</span>
              </button>
            </div>
          </div>

          {inspection && !inspection.ok && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                inspection.error === 'IS_WORKSPACE_BACKUP'
                  ? 'bg-amber-950/35 border-amber-500/40'
                  : 'bg-rose-950/35 border-rose-500/40'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${
                    inspection.error === 'IS_WORKSPACE_BACKUP'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                />
                <span
                  className={
                    inspection.error === 'IS_WORKSPACE_BACKUP'
                      ? 'text-amber-300'
                      : 'text-rose-200'
                  }
                >
                  {inspection.error === 'IS_WORKSPACE_BACKUP'
                    ? t('importModule.pkgBackupErrorTitle')
                    : t('importModule.pkgInvalidError')}
                </span>
              </div>
              {inspection.error === 'IS_WORKSPACE_BACKUP' && (
                <>
                  <p className="text-xs text-amber-100/90 leading-relaxed">
                    {t('importModule.pkgBackupErrorMsg')}
                  </p>
                  <button
                    type="button"
                    onClick={onGoToBackups}
                    className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-bold text-zinc-950"
                  >
                    {t('importModule.pkgGoToBackups')}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const effectiveDestMode = activeProject ? destMode : 'new';
  const isReplace = effectiveDestMode === 'active' && activeAction === 'replace';
  const canConfirm = !isReplace || replaceConfirmed;
  const formattedDate = inspection.exportedAt
    ? formatDisplayDate(inspection.exportedAt.slice(0, 10), lang)
    : '—';
  const assignedOps = inspection.operatorMatches.filter((op) => op.name);

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Show summary */}
          <section className="lg:col-span-7 bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <ProjectAvatar
                logoImage={inspection.logoImage}
                logoText={inspection.logoText}
                logoColor={inspection.logoColor}
                sizeClass="w-11 h-11"
                roundedClass="rounded-lg"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-zinc-50">{inspection.title}</h2>
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 font-mono text-[10.5px] text-zinc-300">
                    {inspection.currentVersion}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  {inspection.venue || '—'} · {t('importModule.pkgDateLabel')}:{' '}
                  <span className="font-mono text-zinc-300 tabular-nums">{formattedDate}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                [t('importModule.pkgStatSections'), inspection.counts.sections],
                [t('importModule.pkgStatCues'), inspection.counts.cues],
                [t('importModule.pkgStatSpots'), inspection.counts.spots],
                [t('importModule.pkgStatCasts'), inspection.counts.casts],
                [t('importModule.pkgStatVersions'), inspection.counts.versions]
              ].map(([lbl, val]) => (
                <div
                  key={lbl}
                  className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-md bg-zinc-950 border border-zinc-800"
                >
                  <span className="text-[11px] text-zinc-400">{lbl}</span>
                  <span className="text-xs font-bold font-mono tabular-nums text-zinc-100">
                    {val}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onChangePackageText('')}
              className="text-[11.5px] font-medium text-zinc-400 hover:text-zinc-200 underline underline-offset-4"
            >
              {t('importModule.pkgLoadAnother')}
            </button>
          </section>

          {/* Operators & Privacy */}
          <section className="lg:col-span-5 bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                {t('importModule.pkgOperatorsTitle')}
              </h3>
              <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck className="w-3 h-3" />
                <span>{t('importModule.pkgPrivacyBadge')}</span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-snug">
              {t('importModule.pkgPrivacyHelp')}
            </p>
            {assignedOps.length === 0 ? (
              <p className="text-[11px] text-zinc-500">{t('importModule.pkgNoOperators')}</p>
            ) : (
              <div className="space-y-1.5">
                {assignedOps.map((op) => (
                  <div
                    key={op.spotId}
                    className="flex items-center gap-2 bg-zinc-950/70 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-mono text-[11px] text-zinc-400 w-10 shrink-0">
                      {op.spotName}
                    </span>
                    <span className="text-zinc-100 font-medium">
                      {op.name}
                      {op.callsign ? (
                        <span className="text-zinc-500"> ("{op.callsign}")</span>
                      ) : null}
                    </span>
                    <span
                      className={`ml-auto px-1.5 py-[1px] rounded text-[10px] font-semibold shrink-0 ${
                        op.matched
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {op.matched ? t('importModule.pkgMatchOk') : t('importModule.pkgMatchNone')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Two destination options */}
        <section className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('importModule.destTitle')}
            </span>
            <SegmentedControl
              size="sm"
              value={effectiveDestMode}
              onChange={(val) => {
                setDestMode(val);
                setReplaceConfirmed(false);
              }}
              options={[
                { value: 'new', label: t('importModule.destNew') },
                {
                  value: 'active',
                  label: t('importModule.pkgDestActiveLabel'),
                  disabled: !activeProject
                }
              ]}
            />
          </div>

          {effectiveDestMode === 'new' ? (
            <>
              <p className="text-xs text-zinc-400">{t('importModule.pkgDestNewHelp')}</p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('importModule.destNewTitleLabel')}
                  </label>
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    className="h-8 w-64 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-400">
                    {t('importModule.destNewFolderLabel')}
                  </label>
                  <input
                    type="text"
                    list="spotcue-pkg-folders"
                    value={folderInput}
                    onChange={(e) => setFolderInput(e.target.value)}
                    className="h-8 w-44 bg-zinc-950 border border-zinc-700 rounded-md px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                  <datalist id="spotcue-pkg-folders">
                    {folderChoices.map((f) => (
                      <option key={f} value={f} />
                    ))}
                  </datalist>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onConfirmNewProject({
                      rawText: inspection.rawText,
                      title: titleInput.trim() || inspection.suggestedTitle,
                      folder: folderInput.trim() || 'Season 2026'
                    })
                  }
                  className="ml-auto h-8 px-4 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-bold text-white"
                >
                  {t('importModule.confirmImportBtn')}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-zinc-400">
                {t('importModule.pkgDestActiveHelp', { show: activeProject?.title || '' })}
              </p>

              <SegmentedControl
                size="sm"
                value={activeAction}
                onChange={(val) => {
                  setActiveAction(val);
                  setReplaceConfirmed(false);
                }}
                options={[
                  { value: 'append', label: t('importModule.pkgActiveActionAppend') },
                  {
                    value: 'replace',
                    label: t('importModule.pkgActiveActionReplace'),
                    activeClass: 'bg-amber-500 text-zinc-950 shadow-sm'
                  }
                ]}
              />

              <div className="space-y-2">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-zinc-200">
                    {t('importModule.pkgSpotMapTitle')}
                  </h4>
                  <p className="text-[11px] text-zinc-500">
                    {t('importModule.pkgSpotMapSub', { show: activeProject?.title || '' })}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {(inspection.rawProject?.spots || []).map((sp, idx) => (
                    <div
                      key={sp.id}
                      className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            sp.accent || SPOT_ACCENT_PALETTE[idx % SPOT_ACCENT_PALETTE.length]
                        }}
                      />
                      <span className="text-xs font-semibold text-zinc-200 shrink-0">
                        {sp.name}
                      </span>
                      <span className="text-zinc-600 text-[10px]">→</span>
                      <select
                        value={spotMap[sp.id] || 'new'}
                        onChange={(e) =>
                          setSpotMap((prev) => ({ ...prev, [sp.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 h-7 bg-zinc-900 border border-zinc-700 rounded px-1.5 text-[11px] text-zinc-100 focus:outline-none focus:border-[#0A84FF]"
                      >
                        {(activeProject?.spots || []).map((target) => (
                          <option key={target.id} value={target.id}>
                            {target.name}
                          </option>
                        ))}
                        <option value="new">{t('importModule.spotNewOption')}</option>
                        <option value="ignore">{t('importModule.spotIgnoreOption')}</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {previewNormalized && (
                <ImportCuePreviewTable normalized={previewNormalized} showCheckboxes={false} />
              )}

              {isReplace ? (
                <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 p-3 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[240px] space-y-1">
                    <p className="text-xs font-bold text-amber-300">
                      {t('importModule.destReplaceWarnTitle')}
                    </p>
                    <p className="text-[11px] text-amber-100/90">
                      {t('importModule.destReplaceWarnBody', {
                        existing: activeProject?.cues?.length || 0,
                        show: activeProject?.title || '',
                        incoming: inspection.counts.cues
                      })}
                    </p>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={replaceConfirmed}
                        onChange={(e) => setReplaceConfirmed(e.target.checked)}
                        className="accent-amber-500"
                      />
                      <span>
                        {t('importModule.destReplaceConfirm', {
                          existing: activeProject?.cues?.length || 0,
                          show: activeProject?.title || ''
                        })}
                      </span>
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={!canConfirm}
                    onClick={() =>
                      onConfirmMergeIntoActive({
                        rawProject: inspection.rawProject,
                        mode: 'replace',
                        spotMap
                      })
                    }
                    className="h-8 px-4 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-zinc-950"
                  >
                    {t('importModule.confirmReplaceBtn')}
                  </button>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onConfirmMergeIntoActive({
                        rawProject: inspection.rawProject,
                        mode: 'append',
                        spotMap
                      })
                    }
                    className="h-8 px-4 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-bold text-white"
                  >
                    {t('importModule.confirmImportBtn')}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
