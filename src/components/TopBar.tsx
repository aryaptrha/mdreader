import {
  BookOpen,
  FilePlus2,
  FileText,
  FolderOpen,
  FolderTree,
  Moon,
  Printer,
  Settings as SettingsIcon,
  Sun,
} from 'lucide-react';
import type { Theme } from '../types';

interface TopBarProps {
  docName: string | null;
  theme: Theme;
  progress: number;
  tocOpen: boolean;
  hasFolder: boolean;
  folderOpen: boolean;
  onOpenFile: () => void;
  onOpenFolder: () => void;
  onToggleFolder: () => void;
  onNew: () => void;
  onToggleToc: () => void;
  onToggleTheme: () => void;
  onPrint: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  docName,
  theme,
  progress,
  tocOpen,
  hasFolder,
  folderOpen,
  onOpenFile,
  onOpenFolder,
  onToggleFolder,
  onNew,
  onToggleToc,
  onToggleTheme,
  onPrint,
  onOpenSettings,
}: TopBarProps) {
  const isDark = theme === 'dark';

  return (
    <header
      className="no-print sticky top-0 z-30 border-b"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="mx-auto flex h-14 max-w-[1700px] items-center gap-2 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="size-5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span className="shrink-0 font-semibold">MD Reader</span>
          {docName && (
            <span
              className="ml-1 hidden min-w-0 truncate text-sm sm:block"
              style={{ color: 'var(--muted)' }}
              title={docName}
            >
              / {docName}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className="btn btn--outline"
            onClick={onOpenFile}
            title="Open a file (Ctrl/Cmd+O)"
          >
            <FileText className="size-4" />
            <span className="hidden sm:inline">Open</span>
          </button>

          <button
            type="button"
            className="btn btn--outline"
            onClick={onOpenFolder}
            title="Open a folder and list its .md files (Ctrl/Cmd+Shift+O)"
          >
            <FolderOpen className="size-4" />
            <span className="hidden sm:inline">Folder</span>
          </button>

          {hasFolder && (
            <button
              type="button"
              className="btn btn--icon"
              onClick={onToggleFolder}
              aria-pressed={folderOpen}
              aria-label="Toggle folder file list"
              title="Folder files"
            >
              <FolderTree className="size-4" />
            </button>
          )}

          {docName && (
            <button
              type="button"
              className="btn btn--outline"
              onClick={onNew}
              title="Start a new document"
            >
              <FilePlus2 className="size-4" />
              <span className="hidden sm:inline">New</span>
            </button>
          )}

          {docName && (
            <button
              type="button"
              className="btn btn--icon"
              onClick={onToggleToc}
              aria-pressed={tocOpen}
              aria-label="Toggle table of contents"
              title="Table of contents"
            >
              <BookOpen className="size-4" />
            </button>
          )}

          <button
            type="button"
            className="btn btn--icon"
            onClick={onToggleTheme}
            aria-label="Toggle light and dark theme"
            title={isDark ? 'Switch to light' : 'Switch to dark'}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          {docName && (
            <button
              type="button"
              className="btn btn--icon"
              onClick={onPrint}
              aria-label="Print"
              title="Print"
            >
              <Printer className="size-4" />
            </button>
          )}

          <button
            type="button"
            className="btn btn--icon"
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Settings"
          >
            <SettingsIcon className="size-4" />
          </button>
        </div>
      </div>

      <div className="h-0.5 w-full" style={{ backgroundColor: 'var(--border)' }}>
        <div
          className="h-full"
          style={{
            width: `${Math.round(progress * 100)}%`,
            backgroundColor: 'var(--accent)',
            transition: 'width 0.1s linear',
          }}
        />
      </div>
    </header>
  );
}
