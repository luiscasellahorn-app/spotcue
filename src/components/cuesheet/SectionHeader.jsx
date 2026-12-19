import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useLang } from '../../i18n/LangContext.jsx';

export default function SectionHeader({
  section,
  cueCount,
  isReadOnly,
  onToggleCollapse,
  onRename,
  onAddCue,
  onDeleteSection,
  onDropCueToSection
}) {
  const { t } = useLang();
  const [titleDraft, setTitleDraft] = useState(section.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    setTitleDraft(section.title);
  }, [section.title]);

  const commitRename = () => {
    const trimmed = titleDraft.trim() || section.title;
    setTitleDraft(trimmed);
    if (trimmed !== section.title) {
      onRename(section.id, trimmed);
    }
  };

  const countBadge =
    cueCount === 1
      ? t('cueSheet.cuesCountOne')
      : t('cueSheet.cuesCountMany', { count: cueCount });

  return (
    <div
      onDragOver={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        if (isReadOnly) return;
        e.preventDefault();
        setIsDragOver(false);
        const draggedCueId = e.dataTransfer.getData('text/spotcue-cue-id');
        if (draggedCueId && onDropCueToSection) {
          onDropCueToSection(draggedCueId, section.id);
        }
      }}
      className={`w-full bg-zinc-800/85 border-y border-zinc-700/70 select-none transition-colors ${
        isDragOver ? 'ring-2 ring-inset ring-[#0A84FF] bg-[#0A84FF]/15' : ''
      }`}
    >
      {/* Inner sticky wrapper spans exact visible viewport width: title left, actions flush right */}
      <div
        style={{ width: 'var(--sheet-viewport-w, 100%)' }}
        className="sticky left-0 z-20 flex items-center justify-between gap-3 px-3 py-1.5 border-l-[3px] border-l-[#0A84FF] bg-zinc-800/95"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => onToggleCollapse(section.id)}
            className="p-0.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700/60"
          >
            {section.collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {/* Pixel-snapped editable title using inline-grid + invisible sizer span */}
          <div className="inline-grid items-center max-w-[420px]">
            <span
              aria-hidden="true"
              className="col-start-1 row-start-1 invisible whitespace-pre px-1.5 py-0.5 text-[14px] font-extrabold tracking-tight"
            >
              {titleDraft || ' '}
            </span>
            <input
              type="text"
              size={1}
              disabled={isReadOnly}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                  setTitleDraft(section.title);
                  e.currentTarget.blur();
                }
              }}
              className="col-start-1 row-start-1 w-full focus:min-w-[140px] bg-transparent px-1 py-0.5 rounded text-[14px] font-extrabold tracking-tight text-zinc-100 focus:outline-none focus:bg-zinc-900 focus:ring-1 focus:ring-[#0A84FF] disabled:opacity-90"
            />
          </div>

          {/* Badge snapped directly to the last character of section title */}
          <span className="px-2 py-0.5 rounded-full bg-zinc-900/90 border border-zinc-700 text-[11px] font-mono tabular-nums text-zinc-300 shrink-0">
            {countBadge}
          </span>
        </div>

        {!isReadOnly && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onAddCue(section.id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 hover:bg-[#0A84FF] border border-zinc-700 hover:border-[#0A84FF] text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>{t('cueSheet.addCue').replace(/^\+\s*/, '')}</span>
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 rounded px-2 py-0.5">
                <span className="text-[11px] text-rose-200">
                  {t('cueSheet.confirmDeleteSection', { count: cueCount })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSection(section.id);
                    setConfirmDelete(false);
                  }}
                  className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-[10px] font-bold text-white"
                >
                  {t('cueSheet.confirm')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200"
                >
                  {t('cueSheet.cancel')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (cueCount === 0) {
                    onDeleteSection(section.id);
                  } else {
                    setConfirmDelete(true);
                  }
                }}
                title={t('cueSheet.deleteSection')}
                className="p-1 rounded text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
