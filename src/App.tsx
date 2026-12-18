import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { FolderPanel } from './components/FolderPanel';
import { MarkdownView } from './components/MarkdownView';
import { SettingsPanel } from './components/SettingsPanel';
import { Toc } from './components/Toc';
import { TopBar } from './components/TopBar';
import { useLocalStorage } from './hooks/useLocalStorage';
import { folderFromFileList, pickFolder, supportsDirectoryPicker } from './lib/folder';
import { SAMPLE_MARKDOWN } from './lib/sample';
import { applySettings, defaultSettings, resolveSettings } from './lib/settings';
import type { Doc, Folder, Settings } from './types';

const DOC_KEY = 'mdreader:doc';
const SETTINGS_KEY = 'mdreader:settings';
const DOC_SIZE_LIMIT = 1_000_000;

function readStoredDoc(): Doc | null {
  try {
    const raw = localStorage.getItem(DOC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Doc>;
    if (typeof parsed.content === 'string' && typeof parsed.name === 'string') {
      return { name: parsed.name, content: parsed.content };
    }
  } catch {
    // Ignore malformed storage.
  }
  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

export function App() {
  const [storedSettings, setStoredSettings] = useLocalStorage<Settings>(
    SETTINGS_KEY,
    defaultSettings(),
  );
  const settings = useMemo(() => resolveSettings(storedSettings), [storedSettings]);

  const [doc, setDoc] = useState<Doc | null>(() => readStoredDoc());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches,
  );
  const [progress, setProgress] = useState(0);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderLoading, setFolderLoading] = useState(false);
  const [activePath, setActivePath] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const readIdRef = useRef(0);
  const articleRef = useRef<HTMLElement>(null);

  const showFolder = useCallback((next: Folder) => {
    setFolder(next);
    setActivePath(null);
    setFolderOpen(true);
  }, []);

  const openFolder = useCallback(async () => {
    if (!supportsDirectoryPicker()) {
      folderInputRef.current?.click();
      return;
    }
    try {
      const picked = await pickFolder();
      if (picked) showFolder(picked);
    } catch {
      // Permission denied or unreadable folder — fall back to the classic picker.
      folderInputRef.current?.click();
    }
  }, [showFolder]);

  const rescanFolder = useCallback(async () => {
    if (!folder?.rescan) return;
    setFolderLoading(true);
    try {
      const fresh = await folder.rescan();
      setFolder(fresh);
    } catch {
      // Folder became unreadable — keep the previous listing.
    } finally {
      setFolderLoading(false);
    }
  }, [folder]);

  const selectFolderFile = useCallback(
    async (path: string) => {
      const entry = folder?.entries.find((item) => item.path === path);
      if (!entry) return;
      const id = ++readIdRef.current;
      try {
        const content = await entry.read();
        if (id !== readIdRef.current) return; // a newer selection superseded this one
        setActivePath(path);
        setDoc({ name: path, content });
        setSettingsOpen(false);
        window.scrollTo({ top: 0 });
        if (!window.matchMedia('(min-width: 1024px)').matches) setFolderOpen(false);
      } catch {
        // File was moved or became unreadable — ignore.
      }
    },
    [folder],
  );

  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      if (doc && doc.content.length <= DOC_SIZE_LIMIT) {
        localStorage.setItem(DOC_KEY, JSON.stringify(doc));
      } else {
        localStorage.removeItem(DOC_KEY);
      }
    } catch {
      // Ignore quota / private-mode failures.
    }
  }, [doc]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        if (e.shiftKey) openFolder();
        else fileInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openFolder]);

  useEffect(() => {
    const prevent = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  useEffect(() => {
    if (doc) return;
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const text = e.clipboardData?.getData('text');
      if (text && text.trim()) {
        setDoc({ name: 'Pasted markdown', content: text });
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [doc]);

  useEffect(() => {
    if (!doc) {
      setProgress(0);
      return;
    }
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [doc]);

  const loadDoc = useCallback((next: Doc) => {
    setDoc(next);
    setSettingsOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const loadFromFile = useCallback(
    async (file: File) => {
      try {
        const content = await file.text();
        loadDoc({ name: file.name, content });
      } catch {
        // Unreadable file — ignore.
      }
    },
    [loadDoc],
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setStoredSettings((prev) => ({ ...resolveSettings(prev), ...patch }));
    },
    [setStoredSettings],
  );

  const toggleTheme = useCallback(() => {
    setStoredSettings((prev) => {
      const current = resolveSettings(prev);
      return { ...current, theme: current.theme === 'dark' ? 'light' : 'dark' };
    });
  }, [setStoredSettings]);

  return (
    <div className="min-h-screen">
      <TopBar
        docName={doc ? doc.name : null}
        theme={settings.theme}
        progress={progress}
        tocOpen={tocOpen}
        hasFolder={folder !== null}
        folderOpen={folderOpen}
        onOpenFile={openFilePicker}
        onOpenFolder={() => void openFolder()}
        onToggleFolder={() => setFolderOpen((open) => !open)}
        onNew={() => {
          setDoc(null);
          setActivePath(null);
          window.scrollTo({ top: 0 });
        }}
        onToggleToc={() => setTocOpen((open) => !open)}
        onToggleTheme={toggleTheme}
        onPrint={() => window.print()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,.mdx,.txt,text/markdown"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadFromFile(file);
          e.target.value = '';
        }}
      />

      <input
        ref={folderInputRef}
        type="file"
        className="hidden"
        // @ts-expect-error webkitdirectory is non-standard but widely supported
        webkitdirectory=""
        multiple
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            const picked = folderFromFileList(files);
            if (picked) showFolder(picked);
          }
          e.target.value = '';
        }}
      />

      {doc || folder ? (
        <div className="mx-auto flex w-full max-w-[1900px] items-start">
          {folder && folderOpen && (
            <FolderPanel
              folder={folder}
              activePath={activePath}
              loading={folderLoading}
              onSelect={(path) => void selectFolderFile(path)}
              onChangeFolder={() => void openFolder()}
              onRescan={() => void rescanFolder()}
              onClose={() => setFolderOpen(false)}
            />
          )}
          <main className="min-w-0 flex-1">
            <article
              ref={articleRef}
              className="mx-auto w-full px-5 py-8 sm:px-8 sm:py-12"
              style={{ maxWidth: 'var(--reader-width)' }}
            >
              {doc ? (
                <MarkdownView content={doc.content} theme={settings.theme} />
              ) : (
                <p className="py-16 text-center" style={{ color: 'var(--muted)' }}>
                  Choose a file from the list to start reading.
                </p>
              )}
            </article>
          </main>
          {doc && tocOpen && (
            <Toc
              containerRef={articleRef}
              contentKey={`${doc.name}:${doc.content.length}`}
              onClose={() => setTocOpen(false)}
            />
          )}
        </div>
      ) : (
        <EmptyState
          onLoad={loadDoc}
          onOpenFile={openFilePicker}
          onOpenFolder={() => void openFolder()}
          onLoadSample={() =>
            loadDoc({ name: 'sample.md', content: SAMPLE_MARKDOWN })
          }
        />
      )}

      <SettingsPanel
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onReset={() => setStoredSettings(defaultSettings())}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
