import React, { useRef, useState } from 'react';
import { SPAN_LABELS } from '../../utils/printLayout.js';

/**
 * Constrained iOS-Widget-style modular block wrapper (ADR-14).
 * Zero chrome when editable === false; top-left drag pill + right-edge & curved
 * bottom-right corner drag-to-resize handles when editable === true.
 */
export default function PrintModularWidget({
  scope,
  id,
  span,
  spec,
  editable = false,
  activeScale = 1,
  hasCustomSpan = false,
  hasCustomCols = false,
  isDropTarget = false,
  onResizeSpan,
  onResetSpan,
  onResetCols,
  onDragStartWidget,
  onDragOverWidget,
  onDragLeaveWidget,
  onDropWidget,
  onDragEndWidget,
  labels = {},
  children
}) {
  const widgetRef = useRef(null);
  const [liveSpan, setLiveSpan] = useState(null);
  const [isResizing, setIsResizing] = useState(false);

  const effectiveSpan = liveSpan ?? span;
  const canResize = editable && Array.isArray(spec?.allowedSpans) && spec.allowedSpans.length > 1;

  const handleResizeMouseDown = (e) => {
    if (!canResize) return;
    e.preventDefault();
    e.stopPropagation();

    const el = widgetRef.current;
    const gridEl = el?.parentElement;
    if (!el || !gridEl) return;

    const scale = activeScale > 0 ? activeScale : 1;
    const gridWUnscaled = Math.max(200, gridEl.getBoundingClientRect().width / scale);
    const startX = e.clientX;
    const startWUnscaled = el.getBoundingClientRect().width / scale;
    const allowed = spec.allowedSpans;

    let currentSpan = allowed.reduce((best, s) => {
      const targetW = (s / 12) * gridWUnscaled;
      const bestW = (best / 12) * gridWUnscaled;
      return Math.abs(targetW - startWUnscaled) < Math.abs(bestW - startWUnscaled) ? s : best;
    }, allowed[allowed.length - 1]);

    setIsResizing(true);
    setLiveSpan(currentSpan);

    const onMove = (ev) => {
      const dxUnscaled = (ev.clientX - startX) / scale;
      const desiredSpan12 = ((startWUnscaled + dxUnscaled) / gridWUnscaled) * 12;
      const snapped = allowed.reduce(
        (best, s) => (Math.abs(s - desiredSpan12) < Math.abs(best - desiredSpan12) ? s : best),
        allowed[0]
      );
      if (snapped !== currentSpan) {
        currentSpan = snapped;
        setLiveSpan(snapped);
      }
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setIsResizing(false);
      setLiveSpan(null);
      onResizeSpan?.(scope, id, currentSpan);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  if (!editable) {
    return (
      <div
        className="mod-widget"
        data-widget-scope={scope}
        data-widget-id={id}
        style={{ gridColumn: `span ${span} / span ${span}` }}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={widgetRef}
      draggable={!isResizing}
      data-widget-scope={scope}
      data-widget-id={id}
      style={{ gridColumn: `span ${effectiveSpan} / span ${effectiveSpan}` }}
      className={`mod-widget is-editable${isResizing ? ' is-resizing' : ''}${
        isDropTarget ? ' is-drop-target' : ''
      }`}
      onDragStart={(e) => {
        if (
          isResizing ||
          e.target.closest('.col-resizer') ||
          e.target.closest('[data-resize-widget]')
        ) {
          e.preventDefault();
          return;
        }
        onDragStartWidget?.(e, scope, id);
      }}
      onDragOver={(e) => onDragOverWidget?.(e, scope, id)}
      onDragLeave={(e) => onDragLeaveWidget?.(e, scope, id)}
      onDrop={(e) => onDropWidget?.(e, scope, id)}
      onDragEnd={onDragEndWidget}
    >
      <div className="widget-pill" data-widget-chrome="1">
        <span className="widget-pill-grip" title={labels.dragTip || 'Arrastrá para mover de lugar'}>
          ⋮⋮
        </span>
        <span>{spec.label}</span>
        {canResize ? (
          <span className="widget-pill-badge" data-span-badge={`${scope}:${id}`}>
            {SPAN_LABELS[effectiveSpan] || `${effectiveSpan}/12`}
          </span>
        ) : (
          <span className="widget-pill-lock" title={spec.lockedReason || ''}>
            🔒 {SPAN_LABELS[effectiveSpan] || `${effectiveSpan}/12`}
          </span>
        )}
        {hasCustomCols && onResetCols && (
          <button
            type="button"
            className="widget-pill-cols"
            title={labels.resetColsTip || 'Restablecer anchos de columna'}
            onClick={(e) => {
              e.stopPropagation();
              onResetCols();
            }}
          >
            {labels.resetColsShort || '↺ cols'}
          </button>
        )}
        {hasCustomSpan && onResetSpan && (
          <button
            type="button"
            className="widget-pill-reset"
            title={labels.resetSizeTip || 'Restablecer tamaño'}
            onClick={(e) => {
              e.stopPropagation();
              onResetSpan(scope, id);
            }}
          >
            ↺
          </button>
        )}
      </div>

      {canResize && (
        <>
          <div
            className="widget-resize-edge"
            data-resize-widget={`${scope}:${id}`}
            title={labels.resizeEdgeTip || 'Arrastrá para cambiar el ancho'}
            onMouseDown={handleResizeMouseDown}
          />
          <div
            className="widget-resize-corner"
            data-resize-widget={`${scope}:${id}`}
            title={labels.resizeCornerTip || 'Arrastrá la esquina para ajustar tamaño'}
            onMouseDown={handleResizeMouseDown}
          />
        </>
      )}

      {children}
    </div>
  );
}
