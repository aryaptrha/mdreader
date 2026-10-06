import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Maximize, Minus, Plus, X } from 'lucide-react';

const MIN_SCALE = 0.1;
const MAX_SCALE = 12;
const FIT_PADDING = 48;

interface Dimensions {
  width: number;
  height: number;
}

function svgDimensions(svg: string): Dimensions {
  const match = svg.match(/viewBox="([^"]+)"/);
  if (match) {
    const parts = match[1].trim().split(/[\s,]+/).map(Number);
    if (
      parts.length === 4 &&
      parts.every((n) => Number.isFinite(n)) &&
      parts[2] > 0 &&
      parts[3] > 0
    ) {
      return { width: parts[2], height: parts[3] };
    }
  }
  return { width: 800, height: 600 };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char] as string,
  );
}

function openInNewTab(svg: string, title: string): void {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  html, body { margin: 0; background: #ffffff; }
  body { padding: 24px; display: flex; justify-content: center; }
  svg { max-width: 100%; height: auto; }
</style>
</head>
<body>${svg}</body>
</html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

interface View {
  scale: number;
  x: number;
  y: number;
}

interface DiagramLightboxProps {
  svg: string;
  title: string;
  onClose: () => void;
}

export function DiagramLightbox({ svg, title, onClose }: DiagramLightboxProps) {
  const dimensions = useMemo(() => svgDimensions(svg), [svg]);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ px: number; py: number; vx: number; vy: number } | null>(
    null,
  );
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [grabbing, setGrabbing] = useState(false);

  const computeFit = useCallback((): number => {
    const stage = stageRef.current;
    if (!stage) return 1;
    const width = Math.max(1, stage.clientWidth - FIT_PADDING * 2);
    const height = Math.max(1, stage.clientHeight - FIT_PADDING * 2);
    return Math.min(width / dimensions.width, height / dimensions.height);
  }, [dimensions]);

  const reset = useCallback(() => {
    setView({ scale: computeFit(), x: 0, y: 0 });
  }, [computeFit]);

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, [reset]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const zoomBy = useCallback(
    (factor: number, anchorX?: number, anchorY?: number) => {
      setView((current) => {
        const next = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, current.scale * factor),
        );
        if (next === current.scale) return current;
        let dx = 0;
        let dy = 0;
        const stage = stageRef.current;
        if (stage && anchorX !== undefined && anchorY !== undefined) {
          const rect = stage.getBoundingClientRect();
          dx = anchorX - (rect.left + rect.width / 2);
          dy = anchorY - (rect.top + rect.height / 2);
        }
        const k = next / current.scale;
        return { scale: next, x: dx - k * (dx - current.x), y: dy - k * (dy - current.y) };
      });
    },
    [],
  );

  const zoomTo = useCallback((scale: number) => {
    setView((current) => {
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
      const k = next / current.scale;
      return { scale: next, x: current.x * k, y: current.y * k };
    });
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY / 400), event.clientX, event.clientY);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomBy(1.2);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomBy(1 / 1.2);
      } else if (event.key === '0') {
        event.preventDefault();
        reset();
      } else if (event.key === '1') {
        event.preventDefault();
        zoomTo(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, zoomBy, zoomTo, reset]);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    stageRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = {
      px: event.clientX,
      py: event.clientY,
      vx: view.x,
      vy: view.y,
    };
    setGrabbing(true);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    setView((current) => ({
      ...current,
      x: drag.vx + (event.clientX - drag.px),
      y: drag.vy + (event.clientY - drag.py),
    }));
  };

  const onPointerUp = (event: React.PointerEvent) => {
    dragRef.current = null;
    setGrabbing(false);
    stageRef.current?.releasePointerCapture?.(event.pointerId);
  };

  const onDoubleClick = (event: React.MouseEvent) => {
    if (view.scale > computeFit() * 1.05) reset();
    else zoomBy(2, event.clientX, event.clientY);
  };

  const fit = computeFit();
  const isFit = Math.abs(view.scale - fit) < 0.01;

  return (
    <div
      className="diagram-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Diagram: ${title}`}
    >
      <div className="diagram-lightbox__bar no-print">
        <span className="diagram-lightbox__title" title={title}>
          {title}
        </span>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => zoomBy(1 / 1.2)}
          aria-label="Zoom out"
          title="Zoom out (−)"
        >
          <Minus className="size-4" />
        </button>
        <span className="diagram-lightbox__zoom">{Math.round(view.scale * 100)}%</span>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => zoomBy(1.2)}
          aria-label="Zoom in"
          title="Zoom in (+)"
        >
          <Plus className="size-4" />
        </button>
        <button
          type="button"
          className="btn"
          onClick={reset}
          aria-pressed={isFit}
          title="Fit to screen (0)"
        >
          <Maximize className="size-4" />
          <span className="hidden sm:inline">Fit</span>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => zoomTo(1)}
          title="Actual size (1)"
        >
          1:1
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => openInNewTab(svg, title)}
          title="Open in a new tab"
        >
          <ExternalLink className="size-4" />
          <span className="hidden sm:inline">New tab</span>
        </button>
        <button
          type="button"
          className="btn btn--icon"
          onClick={onClose}
          aria-label="Close"
          title="Close (Esc)"
        >
          <X className="size-4" />
        </button>
      </div>

      <div
        ref={stageRef}
        className={`diagram-lightbox__stage${
          grabbing ? ' diagram-lightbox__stage--grabbing' : ''
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        <div
          className="diagram-lightbox__canvas"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>

      <div className="diagram-lightbox__hint no-print">
        Drag to pan · Scroll to zoom · Double-click to toggle · Esc to close
      </div>
    </div>
  );
}
