export type Theme = 'light' | 'dark' | 'sepia';

export type FontFamily = 'sans' | 'serif' | 'mono';

export type ReadWidth = 'narrow' | 'medium' | 'wide' | 'full';

export interface Settings {
  theme: Theme;
  fontSize: number;
  width: ReadWidth;
  fontFamily: FontFamily;
}

export interface Doc {
  name: string;
  content: string;
}

/** A markdown file found inside an opened folder. */
export interface FolderEntry {
  /** Path relative to the folder root, using `/` separators. */
  path: string;
  /** File name only. */
  name: string;
  read: () => Promise<string>;
}

export interface Folder {
  name: string;
  entries: FolderEntry[];
  /** Re-scan the folder from disk. Only available when opened via the directory picker API. */
  rescan?: () => Promise<Folder>;
}
