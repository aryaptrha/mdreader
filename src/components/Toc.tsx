import { useEffect, useState, type RefObject } from 'react';
import { X } from 'lucide-react';

interface Heading {
  id: string;
  text: string;
  level: number;
}

interface TocProps {
  containerRef: RefObject<HTMLElement | null>;
  contentKey: string;
  onClose: () => void;
}

export function Toc({ containerRef, contentKey, onClose }: TocProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const elements = Array.from(
      root.querySelectorAll<HTMLElement>('h1, h2, h3, h4'),
    );
    setHeadings(
      elements
        .map((el) => ({
          id: el.id,
          text: el.textContent?.trim() ?? '',
          level: Number(el.tagName.charAt(1)),
        }))
        .filter((heading) => heading.id && heading.text),
    );
    setActiveId('');
  }, [containerRef, contentKey]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || headings.length === 0) return;

    const elements = headings
      .map((heading) => root.querySelector<HTMLElement>(`#${CSS.escape(heading.id)}`))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-84px 0px -70% 0px', threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings, containerRef]);

  const goTo = (id: string) => {
    const el = containerRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="no-print fixed inset-y-0 right-0 z-40 w-72 overflow-y-auto border-l p-4 lg:sticky lg:inset-auto lg:top-[58px] lg:z-0 lg:h-[calc(100vh-58px)] lg:w-64 lg:shrink-0 lg:rounded-none"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="field-label">Contents</h2>
          <button
            type="button"
            className="btn btn--icon lg:hidden"
            onClick={onClose}
            aria-label="Close contents"
          >
            <X className="size-4" />
          </button>
        </div>

        {headings.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            No headings found.
          </p>
        ) : (
          <nav aria-label="Table of contents">
            <ul className="space-y-0.5">
              {headings.map((heading) => {
                const active = activeId === heading.id;
                return (
                  <li key={heading.id}>
                    <button
                      type="button"
                      onClick={() => goTo(heading.id)}
                      title={heading.text}
                      className="block w-full truncate rounded-md py-1 pr-2 text-left text-sm transition-colors"
                      style={{
                        paddingLeft: `${(heading.level - 1) * 0.75 + 0.5}rem`,
                        color: active ? 'var(--accent)' : 'var(--muted)',
                        fontWeight: active ? 600 : 400,
                        backgroundColor: active ? 'var(--surface-2)' : 'transparent',
                      }}
                    >
                      {heading.text}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </aside>
    </>
  );
}
