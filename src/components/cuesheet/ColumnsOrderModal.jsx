import React from 'react';
import { X, ArrowUp, ArrowDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_GLOBAL_COLS, DEFAULT_SPOT_COLS } from '../../data/defaults.js';
import { useLang } from '../../i18n/LangContext.jsx';

export default function ColumnsOrderModal({
  isOpen,
  spotDensity = 'compact',
  globalCols = [],
  spotCols = [],
  onClose,
  onChangeCols
}) {
  const { t } = useLang();
  if (!isOpen) return null;

  const isCompact = spotDensity !== 'stacked';

  const globalLabels = {
    timecode: t('cueSheet.colTime'),
    lxQ: t('cueSheet.colLxQ'),
    trigger: t('cueSheet.colTrigger'),
    notes: t('cueSheet.colNotes')
  };

  const spotLabels = {
    pos: t('cueSheet.posFull'),
    intensity: t('cueSheet.intFull'),
    time: t('cueSheet.timeFull'),
    size: t('cueSheet.sizeFull'),
    color: t('cueSheet.colorFull'),
    spotNotes: t('cueSheet.fsNote')
  };

  const toggleGlobal = (id) => {
    const next = globalCols.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
    onChangeCols({ globalCols: next });
  };

  const toggleSpotCol = (id) => {
    const next = spotCols.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
    onChangeCols({ spotCols: next });
  };

  const changeRow = (id, nextRow) => {
    const next = spotCols.map((c) => (c.id === id ? { ...c, row: nextRow } : c));
    onChangeCols({ spotCols: next });
  };

  const moveSpotCol = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= spotCols.length) return;
    const next = [...spotCols];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeCols({ spotCols: next });
  };

  const handleReset = () => {
    onChangeCols({
      spotDensity: 'compact',
      globalCols: DEFAULT_GLOBAL_COLS.map((c) => ({ ...c })),
      spotCols: DEFAULT_SPOT_COLS.map((c) => ({ ...c }))
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#0A84FF]" />
            <h2 className="text-sm font-bold text-zinc-100">{t('cueSheet.columnsModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5 text-xs max-h-[75vh] overflow-y-auto">
          {/* Cell Layout Density Preset */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('cueSheet.cellLayout')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeCols({ spotDensity: 'compact' })}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  isCompact
                    ? 'border-[#0A84FF] bg-[#0A84FF]/15 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="font-bold text-xs">{t('cueSheet.densityCompact')}</div>
                <div className="text-[10.5px] text-zinc-400 mt-0.5">
                  {t('cueSheet.densityCompactHint')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onChangeCols({ spotDensity: 'stacked' })}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  !isCompact
                    ? 'border-[#0A84FF] bg-[#0A84FF]/15 text-zinc-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="font-bold text-xs">{t('cueSheet.densityStacked')}</div>
                <div className="text-[10.5px] text-zinc-400 mt-0.5">
                  {t('cueSheet.densityStackedHint')}
                </div>
              </button>
            </div>
          </div>

          {/* Global Fields */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('cueSheet.globalColumns')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {globalCols.map((col) => (
                <label
                  key={col.id}
                  className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 cursor-pointer hover:border-zinc-700"
                >
                  <input
                    type="checkbox"
                    checked={col.visible}
                    onChange={() => toggleGlobal(col.id)}
                    className="accent-[#0A84FF]"
                  />
                  <span className="text-zinc-200 font-medium">{globalLabels[col.id] || col.id}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Followspot Fields & Order */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {t('cueSheet.spotColumns')}
            </h3>
            <div className="space-y-1.5">
              {spotCols.map((col, idx) => {
                const isNoteField = col.id === 'spotNotes';
                const isTimeField = col.id === 'time';
                return (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2"
                  >
                    <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={col.visible}
                        onChange={() => toggleSpotCol(col.id)}
                        className="accent-[#0A84FF]"
                      />
                      <span className="font-semibold text-zinc-200 truncate">
                        {spotLabels[col.id] || col.id}
                      </span>
                    </label>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isNoteField ? (
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                          {t('cueSheet.row4')}
                        </span>
                      ) : isTimeField ? (
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                          {isCompact ? t('cueSheet.row1') : t('cueSheet.row2')}
                        </span>
                      ) : !isCompact ? (
                        <div className="inline-flex rounded bg-zinc-900 border border-zinc-800 p-0.5">
                          <button
                            type="button"
                            onClick={() => changeRow(col.id, 2)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              col.row === 2 ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {t('cueSheet.row2')}
                          </button>
                          <button
                            type="button"
                            onClick={() => changeRow(col.id, 3)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              col.row === 3 ? 'bg-[#0A84FF] text-white' : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {t('cueSheet.row3')}
                          </button>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-400">
                          {t('cueSheet.row2')}
                        </span>
                      )}

                      {!isNoteField && !isTimeField && (
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveSpotCol(idx, -1)}
                            disabled={idx === 0}
                            title={t('cueSheet.moveUp')}
                            className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSpotCol(idx, 1)}
                            disabled={idx >= spotCols.length - 1}
                            title={t('cueSheet.moveDown')}
                            className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('cueSheet.resetDefaults')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md bg-[#0A84FF] hover:bg-[#409CFF] text-xs font-semibold text-white"
          >
            {t('cueSheet.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
