export interface LightPalette {
  id: string;
  label: string;
  swatch: string;
}

export const LIGHT_PALETTES: LightPalette[] = [
  { id: 'linen', label: 'Linen', swatch: '#e3ddd2' },
  { id: 'slate', label: 'Slate', swatch: '#d4dae6' },
  { id: 'sage', label: 'Sage', swatch: '#d6dfd4' },
  { id: 'sand', label: 'Sand', swatch: '#e5dcc8' },
  { id: 'mist', label: 'Mist', swatch: '#ddd8e6' },
  { id: 'dusk', label: 'Dusk', swatch: '#e2d6d4' },
];

export const DEFAULT_LIGHT_PALETTE = 'dusk';
export const LIGHT_PALETTE_STORAGE_KEY = 'pulsar-light-palette';
