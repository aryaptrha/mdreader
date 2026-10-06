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
