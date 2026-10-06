import type { FontFamily, ReadWidth, Settings, Theme } from '../types';

export const FONT_SIZE_MIN = 14;
export const FONT_SIZE_MAX = 24;

export const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'sepia', label: 'Sepia' },
];

export const WIDTHS: { value: ReadWidth; label: string }[] = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'medium', label: 'Medium' },
  { value: 'wide', label: 'Wide' },
  { value: 'full', label: 'Full' },
];

export const FONT_FAMILIES: { value: FontFamily; label: string }[] = [
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
];

const WIDTH_VALUES: Record<ReadWidth, string> = {
  narrow: '72ch',
  medium: '90ch',
  wide: '110ch',
  full: '100%',
};

const FONT_FAMILY_VALUES: Record<FontFamily, string> = {
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
};

export function prefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function defaultSettings(): Settings {
  return {
    theme: prefersDark() ? 'dark' : 'light',
    fontSize: 17,
    width: 'wide',
    fontFamily: 'sans',
  };
}

export function resolveSettings(partial: Partial<Settings> | null): Settings {
  const base = defaultSettings();
  if (!partial) return base;
  return {
    theme:
      partial.theme === 'light' ||
      partial.theme === 'dark' ||
      partial.theme === 'sepia'
        ? partial.theme
        : base.theme,
    fontSize:
      typeof partial.fontSize === 'number'
        ? Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, partial.fontSize))
        : base.fontSize,
    width:
      partial.width === 'narrow' ||
      partial.width === 'medium' ||
      partial.width === 'wide' ||
      partial.width === 'full'
        ? partial.width
        : base.width,
    fontFamily:
      partial.fontFamily === 'sans' ||
      partial.fontFamily === 'serif' ||
      partial.fontFamily === 'mono'
        ? partial.fontFamily
        : base.fontFamily,
  };
}

export function applySettings(settings: Settings): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', settings.theme);
  root.style.setProperty('--reader-font-size', `${settings.fontSize}px`);
  root.style.setProperty('--reader-width', WIDTH_VALUES[settings.width]);
  root.style.setProperty(
    '--reader-font-family',
    FONT_FAMILY_VALUES[settings.fontFamily],
  );
}
