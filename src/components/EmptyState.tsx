import { useRef, useState } from 'react';
import { Clipboard, FolderOpen, Sparkles, Upload } from 'lucide-react';
import type { Doc } from '../types';

interface EmptyStateProps {
  onLoad: (doc: Doc) => void;
  onOpenFile: () => void;
  onOpenFolder: () => void;
  onLoadSample: () => void;
}

export function EmptyState({ onLoad, onOpenFile, onOpenFolder, onLoadSample }: EmptyStateProps) {
  const [text, setText] = useState('');
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void file.text().then((content) => onLoad({ name: file.name, content }));
    }
  };

  const readPasted = () => {
    if (!text.trim()) return;
    onLoad({ name: 'Pasted markdown', content: text });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold sm:text-3xl">Read a Markdown file</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          Drop a <code>.md</code> file, open one, or paste some markdown. This is a
          reader — it won't change your files.
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenFile}
        onDragEnter={handleDragEnter}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors"
        style={{
          borderColor: dragging ? 'var(--accent)' : 'var(--border)',
          backgroundColor: dragging ? 'var(--surface-2)' : 'var(--surface)',
        }}
      >
        <Upload
          className="size-8"
          style={{ color: dragging ? 'var(--accent)' : 'var(--muted)' }}
        />
        <span className="font-medium">Drop a .md file here</span>
        <span className="text-sm" style={{ color: 'var(--muted)' }}>
          or click to browse
        </span>
      </button>

      <button
        type="button"
        className="btn btn--outline mt-3 w-full"
        onClick={onOpenFolder}
        title="Choose a folder and list all the .md files inside it (Ctrl/Cmd+Shift+O)"
      >
        <FolderOpen className="size-4" />
        Open a folder of .md files
      </button>

      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
        <span className="text-xs font-medium uppercase" style={{ color: 'var(--muted)' }}>
          or paste
        </span>
        <span className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
      </div>

      <div
        className="rounded-xl border p-3"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="# Paste your markdown here…"
          spellCheck={false}
          rows={9}
          className="w-full resize-y bg-transparent p-2 font-mono text-sm outline-none"
          style={{ color: 'var(--text)' }}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn"
            onClick={onLoadSample}
            title="Load the built-in sample document"
          >
            <Sparkles className="size-4" />
            Load sample
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={readPasted}
            disabled={!text.trim()}
            style={{ opacity: text.trim() ? 1 : 0.5, cursor: text.trim() ? 'pointer' : 'not-allowed' }}
          >
            <Clipboard className="size-4" />
            Read markdown
          </button>
        </div>
      </div>
    </main>
  );
}
