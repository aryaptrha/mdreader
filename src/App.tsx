import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { MarkdownView } from './components/MarkdownView';
import { SettingsPanel } from './components/SettingsPanel';
import { Toc } from './components/Toc';
import { TopBar } from './components/TopBar';
import { useLocalStorage } from './hooks/useLocalStorage';
import { SAMPLE_MARKDOWN } from './lib/sample';
import { applySettings, defaultSettings, resolveSettings } from './lib/settings';
import type { Doc, Settings } from './types';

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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const articleRef = useRef<HTMLElement>(null);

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
        fileInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
        onOpenFile={openFilePicker}
        onNew={() => {
          setDoc(null);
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

      {doc ? (
        <div className="mx-auto flex w-full max-w-[1900px] items-start">
          <main className="min-w-0 flex-1">
            <article
              ref={articleRef}
              className="mx-auto w-full px-5 py-8 sm:px-8 sm:py-12"
              style={{ maxWidth: 'var(--reader-width)' }}
            >
              <MarkdownView content={doc.content} theme={settings.theme} />
            </article>
          </main>
          {tocOpen && (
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
