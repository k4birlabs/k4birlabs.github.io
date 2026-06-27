export interface GradientTheme {
  id: string;
  label: string;
  swatchFrom: string;
  swatchTo: string;
}

export const GRADIENT_THEMES: GradientTheme[] = [
  { id: 'pulsar', label: 'Pulsar', swatchFrom: '#a78bfa', swatchTo: '#22d3ee' },
  { id: 'clinical', label: 'Clinical', swatchFrom: '#2dd4bf', swatchTo: '#34d399' },
  { id: 'arterial', label: 'Arterial', swatchFrom: '#fb7185', swatchTo: '#f43f5e' },
  { id: 'neural', label: 'Neural', swatchFrom: '#818cf8', swatchTo: '#c084fc' },
  { id: 'serum', label: 'Serum', swatchFrom: '#fbbf24', swatchTo: '#fb923c' },
  { id: 'oxygen', label: 'Oxygen', swatchFrom: '#38bdf8', swatchTo: '#67e8f9' },
];

export const DEFAULT_GRADIENT_THEME = 'serum';
export const GRADIENT_THEME_STORAGE_KEY = 'pulsar-gradient-theme';
