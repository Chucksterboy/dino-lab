import type { CSSProperties } from 'react';

// Panorama dimensions use the 1352px library content area as their reference.
export const themes = [
  {
    id: 'amber', name: 'Amber Vault', effect: 'dust', tone: 'dark',
    page: '#150f09', rail: '#21170e', bar: '#17100b', panel: '#231a12', glow: '#392817',
    line: '#60432a', accent: '#ffca68', ink: '#fff2d9', muted: '#c8b79e', brand: '#ffbe57',
    radius: 11, width: 735, right: 194, top: -18,
  },
  {
    id: 'tide', name: 'Midnight Lagoon', effect: 'bubbles', tone: 'dark',
    page: '#021318', rail: '#06262c', bar: '#041a21', panel: '#08252f', glow: '#0a3a43',
    line: '#205361', accent: '#52eee1', ink: '#e0fffb', muted: '#9fc5ca', brand: '#55faeb',
    radius: 16, width: 1010, right: 46, top: -53,
  },
  {
    id: 'caldera', name: 'Caldera', effect: 'embers', tone: 'dark',
    page: '#130f10', rail: '#201516', bar: '#191314', panel: '#221d1e', glow: '#382827',
    line: '#59403a', accent: '#ff8b4e', ink: '#fff1e7', muted: '#cbb2a8', brand: '#ff8b4e',
    radius: 8, width: 912, right: 69, top: -52,
  },
  {
    id: 'blueprint', name: 'Cyanotype', effect: 'scan', tone: 'dark',
    page: '#031329', rail: '#07254a', bar: '#031932', panel: '#0b2543', glow: '#113656',
    line: '#295986', accent: '#7adfff', ink: '#e0f7ff', muted: '#9dbfdd', brand: '#7adfff',
    radius: 4, width: 822, right: 200, top: -27,
  },
  {
    id: 'journal', name: 'Field Journal', effect: 'pollen', tone: 'light',
    page: '#e8d5b3', rail: '#283b33', bar: '#273931', panel: '#fcf3de', glow: '#f4e6c9',
    line: '#bba37e', accent: '#225442', ink: '#302c23', muted: '#635741', brand: '#efcb85',
    radius: 7, width: 655, right: 199, top: -2,
  },
  {
    id: 'aurora', name: 'Moonflight', effect: 'stars', tone: 'dark',
    page: '#110e22', rail: '#201734', bar: '#15112b', panel: '#211c39', glow: '#342952',
    line: '#514371', accent: '#c9acff', ink: '#f5edff', muted: '#baafd2', brand: '#d0afff',
    radius: 15, width: 911, right: 107, top: -47,
  },
  {
    id: 'canopy', name: 'Fern Hollow', effect: 'fireflies', tone: 'dark',
    page: '#08170e', rail: '#102819', bar: '#0b1c13', panel: '#13291c', glow: '#243e26',
    line: '#365c3b', accent: '#cbf87d', ink: '#f0ffe2', muted: '#b0c6ad', brand: '#cbf87d',
    radius: 13, width: 930, right: 89, top: -53,
  },
  {
    id: 'glacier', name: 'Ice Age', effect: 'snow', tone: 'light',
    page: '#dae8f1', rail: '#233e56', bar: '#182f46', panel: '#f5fbff', glow: '#dfedf7',
    line: '#a1bed3', accent: '#135783', ink: '#172f46', muted: '#4a697d', brand: '#a3e7ff',
    radius: 12, width: 827, right: 157, top: -38,
  },
  {
    id: 'predator', name: 'Red Alert', effect: 'pulse', tone: 'dark',
    page: '#0b0b0f', rail: '#1e1016', bar: '#110f14', panel: '#19181e', glow: '#2b2129',
    line: '#52313b', accent: '#ff6474', ink: '#fff0f1', muted: '#c6a9b1', brand: '#ff6474',
    radius: 6, width: 1060, right: 49, top: -78,
  },
  {
    id: 'horizon', name: 'Last Light', effect: 'haze', tone: 'dark',
    page: '#201322', rail: '#381c30', bar: '#291626', panel: '#352034', glow: '#4c2a3e',
    line: '#754355', accent: '#ffbc88', ink: '#fff2e5', muted: '#e2b6b1', brand: '#ffbc88',
    radius: 12, width: 880, right: 136, top: -46,
  },
] as const;

export type Theme = (typeof themes)[number];
export const themeImage = (theme: Theme) => `/backgrounds/themes/${theme.id}.png`;

const preferenceKey = 'dinolab-theme';

export function loadTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(preferenceKey);
    return themes.find(theme => theme.id === saved) ?? null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme | null): boolean {
  try {
    if (theme) localStorage.setItem(preferenceKey, theme.id);
    else localStorage.removeItem(preferenceKey);
    return true;
  } catch {
    return false;
  }
}

// The startup screen and the portalled updater share the same theme as the app.
export function themeAttributes(theme: Theme | null) {
  if (!theme) return {};
  const { id, name: _name, effect, tone, radius, width, right, top, ...colors } = theme;
  const style = {
    ...Object.fromEntries(Object.entries(colors).map(([key, value]) => [`--theme-${key}`, value])),
    '--theme-art': `url("${themeImage(theme)}")`,
    '--theme-radius': radius + 'px',
    '--theme-width': width + 'px',
    '--theme-right': right + 'px',
    '--theme-top': top + 'px',
  } as CSSProperties;
  return { 'data-theme': id, 'data-tone': tone, 'data-effect': effect, style };
}
