import { useMemo, useState } from 'react';
import { FileText, FolderOpen, RefreshCw, Search, X } from 'lucide-react';
import type { Folder } from '../types';

interface FolderPanelProps {
  folder: Folder;
  activePath: string | null;
  loading: boolean;
  onSelect: (path: string) => void;
  onChangeFolder: () => void;
  onRescan: () => void;
  onClose: () => void;
}

interface Group {
  dir: string;
  items: Folder['entries'];
}

export function FolderPanel({
  folder,
  activePath,
  loading,
  onSelect,
  onChangeFolder,
  onRescan,
  onClose,
}: FolderPanelProps) {
  const [query, setQuery] = useState('');

  const groups = useMemo<Group[]>(() => {
    const needle = query.trim().toLowerCase();
    const matches = needle
      ? folder.entries.filter((entry) => entry.path.toLowerCase().includes(needle))
      : folder.entries;

    const byDir = new Map<string, Folder['entries']>();
    for (const entry of matches) {
      const slash = entry.path.lastIndexOf('/');
      const dir = slash === -1 ? '' : entry.path.slice(0, slash);
      const bucket = byDir.get(dir);
      if (bucket) bucket.push(entry);
      else byDir.set(dir, [entry]);
    }
    // Root files first, then sub-folders alphabetically (entries are already sorted).
    return Array.from(byDir, ([dir, items]) => ({ dir, items })).sort((a, b) => {
      if (a.dir === '' || b.dir === '') return a.dir === '' ? -1 : 1;
      return a.dir.localeCompare(b.dir, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [folder.entries, query]);

  const shown = groups.reduce((sum, group) => sum + group.items.length, 0);
  const total = folder.entries.length;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-30 bg-black/40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="no-print fixed inset-y-0 left-0 z-40 flex w-80 max-w-[85vw] flex-col border-r lg:sticky lg:inset-auto lg:top-[58px] lg:z-0 lg:h-[calc(100vh-58px)] lg:w-72 lg:shrink-0"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        aria-label="Folder files"
      >
        <div className="flex items-center gap-1 p-3 pb-2">
          <FolderOpen className="size-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <h2 className="field-label min-w-0 flex-1 truncate" title={folder.name}>
            {folder.name}
          </h2>
          {folder.rescan && (
            <button
              type="button"
              className="btn btn--icon"
              onClick={onRescan}
              disabled={loading}
              aria-label="Rescan folder"
              title="Rescan folder for changes"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            className="btn btn--icon lg:hidden"
            onClick={onClose}
            aria-label="Close file list"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-3 pb-2">
          <label
            className="flex items-center gap-2 rounded-md border px-2 py-1.5"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <Search className="size-4 shrink-0" style={{ color: 'var(--muted)' }} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter files…"
              aria-label="Filter files"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              style={{ color: 'var(--text)' }}
            />
          </label>
          <p className="mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
            {query.trim()
              ? `${shown} of ${total} markdown ${total === 1 ? 'file' : 'files'}`
              : `${total} markdown ${total === 1 ? 'file' : 'files'}`}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {shown === 0 ? (
            <p className="px-2 py-3 text-sm" style={{ color: 'var(--muted)' }}>
              {total === 0
                ? 'No .md files found in this folder.'
                : 'No files match your filter.'}
            </p>
          ) : (
            <nav aria-label="Markdown files">
              {groups.map((group) => (
                <section key={group.dir} className="mb-2">
                  {group.dir && (
                    <h3
                      className="truncate px-2 pb-1 pt-2 text-xs font-medium"
                      style={{ color: 'var(--muted)' }}
                      title={group.dir}
                    >
                      {group.dir}/
                    </h3>
                  )}
                  <ul className="space-y-0.5">
                    {group.items.map((entry) => {
                      const active = entry.path === activePath;
                      return (
                        <li key={entry.path}>
                          <button
                            type="button"
                            onClick={() => onSelect(entry.path)}
                            title={entry.path}
                            aria-current={active ? 'page' : undefined}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors"
                            style={{
                              color: active ? 'var(--accent)' : 'var(--text)',
                              fontWeight: active ? 600 : 400,
                              backgroundColor: active ? 'var(--surface-2)' : 'transparent',
                            }}
                          >
                            <FileText
                              className="size-4 shrink-0"
                              style={{ color: active ? 'var(--accent)' : 'var(--muted)' }}
                            />
                            <span className="min-w-0 truncate">{entry.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </nav>
          )}
        </div>

        <div className="border-t p-2" style={{ borderColor: 'var(--border)' }}>
          <button type="button" className="btn btn--outline w-full" onClick={onChangeFolder}>
            <FolderOpen className="size-4" />
            Choose another folder
          </button>
        </div>
      </aside>
    </>
  );
}
