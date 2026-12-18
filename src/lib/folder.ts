import type { Folder, FolderEntry } from '../types';

const MARKDOWN_RE = /\.(md|markdown|mdx)$/i;

/** Hidden folders (".git", ".github", …) and dependency folders are not scanned. */
function shouldSkipDir(name: string): boolean {
  return name.startsWith('.') || name === 'node_modules';
}

function compareEntries(a: FolderEntry, b: FolderEntry): number {
  return a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' });
}

// Minimal typings for the File System Access API (not in lib.dom for this TS version).
interface FsFileHandle {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
}
interface FsDirHandle {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<FsFileHandle | FsDirHandle>;
}
type ShowDirectoryPicker = (options?: { mode?: 'read' | 'readwrite' }) => Promise<FsDirHandle>;

function getDirectoryPicker(): ShowDirectoryPicker | undefined {
  return (window as unknown as { showDirectoryPicker?: ShowDirectoryPicker })
    .showDirectoryPicker;
}

/** True when the browser can show a native "choose folder" dialog with a rescan-able handle. */
export function supportsDirectoryPicker(): boolean {
  return typeof getDirectoryPicker() === 'function';
}

async function scanDirectory(
  dir: FsDirHandle,
  prefix: string,
  out: FolderEntry[],
): Promise<void> {
  for await (const child of dir.values()) {
    if (child.kind === 'directory') {
      if (!shouldSkipDir(child.name)) {
        await scanDirectory(child, `${prefix}${child.name}/`, out);
      }
    } else if (MARKDOWN_RE.test(child.name)) {
      out.push({
        path: `${prefix}${child.name}`,
        name: child.name,
        read: async () => (await child.getFile()).text(),
      });
    }
  }
}

async function folderFromHandle(handle: FsDirHandle): Promise<Folder> {
  const entries: FolderEntry[] = [];
  await scanDirectory(handle, '', entries);
  entries.sort(compareEntries);
  return {
    name: handle.name,
    entries,
    rescan: () => folderFromHandle(handle),
  };
}

/**
 * Show the native folder picker and list every markdown file inside.
 * Resolves to `null` if the user cancels.
 */
export async function pickFolder(): Promise<Folder | null> {
  const showDirectoryPicker = getDirectoryPicker();
  if (!showDirectoryPicker) return null;
  try {
    const handle = await showDirectoryPicker({ mode: 'read' });
    return await folderFromHandle(handle);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return null;
    throw err;
  }
}

/**
 * Build a folder from an `<input webkitdirectory>` selection
 * (fallback for browsers without `showDirectoryPicker`).
 */
export function folderFromFileList(files: FileList): Folder | null {
  const all = Array.from(files);
  if (all.length === 0) return null;

  const rootName = all[0].webkitRelativePath.split('/')[0] || 'Folder';
  const entries: FolderEntry[] = [];

  for (const file of all) {
    if (!MARKDOWN_RE.test(file.name)) continue;
    // webkitRelativePath looks like "root/sub/file.md" — drop the root segment.
    const segments = file.webkitRelativePath.split('/').slice(1);
    if (segments.length === 0) continue;
    if (segments.slice(0, -1).some(shouldSkipDir)) continue;
    entries.push({
      path: segments.join('/'),
      name: file.name,
      read: () => file.text(),
    });
  }

  entries.sort(compareEntries);
  return { name: rootName, entries };
}
