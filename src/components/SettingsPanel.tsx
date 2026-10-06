import { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { Settings } from '../types';
import {
  defaultSettings,
  FONT_FAMILIES,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  THEMES,
  WIDTHS,
} from '../lib/settings';

interface SettingsPanelProps {
  open: boolean;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onReset: () => void;
  onClose: () => void;
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="seg__item"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({
  open,
  settings,
  onChange,
  onReset,
  onClose,
}: SettingsPanelProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const defaults = defaultSettings();
  const isDefault =
    settings.theme === defaults.theme &&
    settings.fontSize === defaults.fontSize &&
    settings.width === defaults.width &&
    settings.fontFamily === defaults.fontFamily;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="no-print fixed inset-y-0 right-0 z-50 w-80 max-w-[90vw] overflow-y-auto border-l p-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        role="dialog"
        aria-label="Reader settings"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-base font-semibold">Reading settings</h2>
          <button
            type="button"
            className="btn btn--icon"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="field-label">Theme</div>
            <Segmented
              label="Theme"
              value={settings.theme}
              options={THEMES}
              onChange={(theme) => onChange({ theme })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="field-label">Font size</span>
              <span className="text-sm" style={{ color: 'var(--muted)' }}>
                {settings.fontSize}px
              </span>
            </div>
            <input
              type="range"
              min={FONT_SIZE_MIN}
              max={FONT_SIZE_MAX}
              step={1}
              value={settings.fontSize}
              onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              className="w-full"
              style={{ accentColor: 'var(--accent)' }}
              aria-label="Font size"
            />
          </div>

          <div className="space-y-2">
            <div className="field-label">Content width</div>
            <Segmented
              label="Content width"
              value={settings.width}
              options={WIDTHS}
              onChange={(width) => onChange({ width })}
            />
          </div>

          <div className="space-y-2">
            <div className="field-label">Font family</div>
            <Segmented
              label="Font family"
              value={settings.fontFamily}
              options={FONT_FAMILIES}
              onChange={(fontFamily) => onChange({ fontFamily })}
            />
          </div>

          <button
            type="button"
            className="btn btn--outline w-full"
            onClick={onReset}
            disabled={isDefault}
            style={{ opacity: isDefault ? 0.5 : 1 }}
          >
            <RotateCcw className="size-4" />
            Reset to defaults
          </button>
        </div>
      </aside>
    </>
  );
}
