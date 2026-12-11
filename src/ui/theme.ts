import { settings } from '../game/state';
import type { Accent } from '../game/types';
import { bus } from '../game/bus';

export type Resolved = 'light' | 'dark';

const media = window.matchMedia('(prefers-color-scheme: dark)');

export function resolvedTheme(): Resolved {
  if (settings.theme === 'system') return media.matches ? 'dark' : 'light';
  return settings.theme;
}

/**
 * Accent colours: flat signage inks rather than neon. Each has a bright shade for night mode and a deeper shade for
 * day mode so text and thin lines keep enough contrast on white.
 */
export const ACCENTS: Record<Accent, { name: string; dark: string; light: string; lightInk: string; lightFill?: string; lightFillInk?: string }> = {
  blue: { name: 'Blue', dark: '#4da3ff', light: '#0b4fa8', lightInk: '#ffffff' },
  teal: { name: 'Teal', dark: '#22c7b0', light: '#00716a', lightInk: '#ffffff' },
  green: { name: 'Green', dark: '#3fcf7f', light: '#17703d', lightInk: '#ffffff' },
  yellow: { name: 'Signal', dark: '#ffc400', light: '#8f5f00', lightInk: '#ffffff', lightFill: '#ffc400', lightFillInk: '#141517' },
  orange: { name: 'Orange', dark: '#ff8a1f', light: '#c24f00', lightInk: '#ffffff' },
  red: { name: 'Red', dark: '#ff4b5c', light: '#c8102e', lightInk: '#ffffff' },
  pink: { name: 'Pink', dark: '#ff6fae', light: '#b8186c', lightInk: '#ffffff' },
  purple: { name: 'Purple', dark: '#a68bff', light: '#5b36c9', lightInk: '#ffffff' },
};

export function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The accent hex for the current mode. */
export function accentColor(): string {
  const a = ACCENTS[settings.accent] ?? ACCENTS.blue;
  return resolvedTheme() === 'dark' ? a.dark : a.light;
}

export function applyTheme(): void {
  const root = document.documentElement;
  const dark = resolvedTheme() === 'dark';
  const a = ACCENTS[settings.accent] ?? ACCENTS.blue;
  const c = dark ? a.dark : a.light;
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.accent = settings.accent;
  root.style.setProperty('--accent', c);
  root.style.setProperty('--accent-soft', rgba(c, 0.12));
  root.style.setProperty('--accent-ink', dark ? '#141517' : a.lightInk);
  // sign plates are black in both modes, so they always use the bright shade
  root.style.setProperty('--sign-accent', a.dark);
  // solid fills (primary buttons, badges) can use a brighter shade than text needs
  root.style.setProperty('--accent-fill', dark ? c : a.lightFill ?? c);
  root.style.setProperty('--accent-fill-ink', dark ? '#141517' : a.lightFillInk ?? a.lightInk);
}

media.addEventListener('change', () => {
  if (settings.theme === 'system') {
    applyTheme();
    bus.emit('settings');
  }
});

/** Colours the 3D scene uses, kept in sync with the CSS tokens. */
export interface GlobePalette {
  ocean: string;
  oceanDeep: string;
  land: string;
  landDot: string;
  landDotAlpha: number;
  coast: string;
  coastAlpha: number;
  grid: string;
  gridAlpha: number;
  atmosphere: string;
  airport: string;
  arc: string;
  stars: boolean;
}

export function globePalette(): GlobePalette {
  const c = accentColor();
  return resolvedTheme() === 'dark'
    ? {
        ocean: '#121417', oceanDeep: '#0b0c0e', land: '#1e2024',
        landDot: '#ede8dc', landDotAlpha: 0.22, coast: c, coastAlpha: 0.75, grid: '#ede8dc', gridAlpha: 0.06,
        atmosphere: c, airport: '#7d7a72', arc: c, stars: true,
      }
    : {
        ocean: '#d6cdb8', oceanDeep: '#c7bda5', land: '#faf6ec',
        landDot: '#17150f', landDotAlpha: 0.2, coast: '#17150f', coastAlpha: 0.85, grid: '#17150f', gridAlpha: 0.08,
        atmosphere: '#fff6e0', airport: '#625b4e', arc: c, stars: false,
      };
}
