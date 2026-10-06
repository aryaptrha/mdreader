import { useContext, useEffect, useState } from 'react';
import type { MermaidConfig } from 'mermaid';
import { Maximize2 } from 'lucide-react';
import { ReaderThemeContext } from '../lib/reader-theme';
import { DiagramLightbox } from './DiagramLightbox';
import type { Theme } from '../types';

const MERMAID_THEME: Record<Theme, MermaidConfig['theme']> = {
  light: 'default',
  dark: 'dark',
  sepia: 'neutral',
};

type MermaidApi = typeof import('mermaid')['default'];

let loader: Promise<MermaidApi> | null = null;

function loadMermaid(): Promise<MermaidApi> {
  if (!loader) loader = import('mermaid').then((module) => module.default);
  return loader;
}

/**
 * Mermaid emits `<svg width="100%" style="max-width: …">`, which shrinks wide
 * diagrams until the labels are unreadable. Pin the SVG to its viewBox size so
 * it renders at natural scale; the container scrolls instead of shrinking.
 */
function withNaturalSize(svg: string): string {
  const viewBox = svg.match(/viewBox="([^"]+)"/);
  if (!viewBox) return svg;
  const parts = viewBox[1].trim().split(/[\s,]+/).map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isFinite(n)) ||
    parts[2] <= 0 ||
    parts[3] <= 0
  ) {
    return svg;
  }
  const [, , width, height] = parts;

  return svg.replace(/<svg\b[^>]*>/, (tag) => {
    const withoutSize = tag
      .replace(/\sstyle="([^"]*)"/, (_match, styles: string) => {
        const kept = styles
          .split(';')
          .map((part) => part.trim())
          .filter((part) => part && !part.startsWith('max-width'))
          .join('; ');
        return kept ? ` style="${kept}"` : '';
      })
      .replace(/\swidth="[^"]*"/, '')
      .replace(/\sheight="[^"]*"/, '');
    return withoutSize.replace(
      /^<svg\b/,
      `<svg width="${width}" height="${height}"`,
    );
  });
}

export function Mermaid({ chart }: { chart: string }) {
  const theme = useContext(ReaderThemeContext);
  const [svg, setSvg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError(null);

    (async () => {
      try {
        const mermaid = await loadMermaid();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: MERMAID_THEME[theme],
          suppressErrorRendering: true,
          fontFamily: 'inherit',
        });
        const id = `mermaid-${Math.random().toString(36).slice(2)}`;
        const { svg: rendered } = await mermaid.render(id, chart);
        if (!cancelled) setSvg(withNaturalSize(rendered));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chart, theme]);

  if (error) {
    return (
      <div className="mermaid-fallback">
        <div className="mermaid-fallback__note">Diagram error: {error}</div>
        <pre>
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  const openViewer = () => {
    if (svg) setOpen(true);
  };

  return (
    <div className="mermaid-figure">
      <div
        className="mermaid-diagram"
        role="button"
        tabIndex={0}
        aria-label="Open diagram in full view"
        onClick={openViewer}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openViewer();
          }
        }}
      >
        {svg ? (
          <div
            className="mermaid-diagram__svg"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <span className="mermaid-diagram__loading">Rendering diagram…</span>
        )}
      </div>

      {svg && (
        <button
          type="button"
          className="mermaid-figure__expand no-print"
          onClick={openViewer}
          title="Open full view"
          aria-label="Open diagram in full view"
        >
          <Maximize2 className="size-3.5" />
          Expand
        </button>
      )}

      {open && svg && (
        <DiagramLightbox
          svg={svg}
          title="Mermaid diagram"
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
