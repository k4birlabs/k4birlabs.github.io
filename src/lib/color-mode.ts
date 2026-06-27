export type ColorMode = 'light' | 'dark';

export const DEFAULT_COLOR_MODE: ColorMode = 'dark';
export const COLOR_MODE_STORAGE_KEY = 'pulsar-color-mode';

export function isColorMode(value: string | null | undefined): value is ColorMode {
  return value === 'light' || value === 'dark';
}
