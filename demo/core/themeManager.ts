import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type ThemeMode = 'tokyo-night' | 'nord-slate' | 'monochrome-light';

export interface ThemeColors {
  id: ThemeMode;
  name: string;
  isDark: boolean;
  bgCanvas: string;
  bgSidebar: string;
  bgSurface: string;
  bgSurfaceHover: string;
  bgActive: string;
  accentPrimary: string;
  accentSecondary: string;
  btnPrimaryBg: string;
  btnPrimaryText: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderDivider: string;
  borderSubtle: string;
  lineGutterBg: string;
  lineGutterText: string;
  tabActiveBg: string;
  tabInactiveBg: string;
  statusBadgeBg: string;
  statusBadgeText: string;
}

export const THEME_PALETTES: Record<ThemeMode, ThemeColors> = {
  'tokyo-night': {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    isDark: true,
    bgCanvas: '#16161E',
    bgSidebar: '#1F2335',
    bgSurface: '#24283B',
    bgSurfaceHover: '#292E42',
    bgActive: '#283457',
    accentPrimary: '#7AA2F7',
    accentSecondary: '#BB9AF7',
    btnPrimaryBg: '#3B6EF6',
    btnPrimaryText: '#FFFFFF',
    textPrimary: '#C0CAF5',
    textSecondary: '#9AA5CE',
    textMuted: '#6873A6',
    borderDivider: 'rgba(255, 255, 255, 0.08)',
    borderSubtle: 'rgba(255, 255, 255, 0.14)',
    lineGutterBg: '#16161E',
    lineGutterText: '#565F89',
    tabActiveBg: '#1F2335',
    tabInactiveBg: '#16161E',
    statusBadgeBg: 'rgba(158, 206, 106, 0.12)',
    statusBadgeText: '#9ECE6A',
  },
  'nord-slate': {
    id: 'nord-slate',
    name: 'Nord Slate',
    isDark: true,
    bgCanvas: '#2E3440',
    bgSidebar: '#3B4252',
    bgSurface: '#434C5E',
    bgSurfaceHover: '#4C566A',
    bgActive: '#434C5E',
    accentPrimary: '#88C0D0',
    accentSecondary: '#B48EAD',
    btnPrimaryBg: '#4C6F99',
    btnPrimaryText: '#ECEFF4',
    textPrimary: '#ECEFF4',
    textSecondary: '#D8DEE9',
    textMuted: '#91A0BC',
    borderDivider: 'rgba(255, 255, 255, 0.10)',
    borderSubtle: 'rgba(255, 255, 255, 0.16)',
    lineGutterBg: '#2E3440',
    lineGutterText: '#7B88A1',
    tabActiveBg: '#3B4252',
    tabInactiveBg: '#2E3440',
    statusBadgeBg: 'rgba(163, 190, 140, 0.15)',
    statusBadgeText: '#A3BE8C',
  },
  'monochrome-light': {
    id: 'monochrome-light',
    name: 'Monochrome Light',
    isDark: false,
    bgCanvas: '#F8F9FA',
    bgSidebar: '#FFFFFF',
    bgSurface: '#ECEFF2',
    bgSurfaceHover: '#E2E6EA',
    bgActive: '#E5E9F0',
    accentPrimary: '#1D4ED8',
    accentSecondary: '#6D28D9',
    btnPrimaryBg: '#18181B',
    btnPrimaryText: '#FFFFFF',
    textPrimary: '#18181B',
    textSecondary: '#3F3F46',
    textMuted: '#63636E',
    borderDivider: 'rgba(24, 24, 27, 0.10)',
    borderSubtle: 'rgba(24, 24, 27, 0.18)',
    lineGutterBg: '#F4F5F7',
    lineGutterText: '#71717A',
    tabActiveBg: '#FFFFFF',
    tabInactiveBg: '#F1F3F5',
    statusBadgeBg: 'rgba(21, 128, 61, 0.10)',
    statusBadgeText: '#15803D',
  },
};

export function normalizeThemeMode(raw: string | undefined): ThemeMode {
  if (raw === 'nord-deep' || raw === 'nord-slate') return 'nord-slate';
  if (raw === 'high-contrast-light' || raw === 'monochrome-light') return 'monochrome-light';
  return 'tokyo-night';
}

export function applyThemeToDom(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const palette = THEME_PALETTES[mode] || THEME_PALETTES['tokyo-night'];
  const root = document.documentElement;

  root.setAttribute('data-theme', mode);
  root.style.setProperty('--bg-canvas', palette.bgCanvas);
  root.style.setProperty('--bg-sidebar', palette.bgSidebar);
  root.style.setProperty('--bg-surface', palette.bgSurface);
  root.style.setProperty('--bg-surface-hover', palette.bgSurfaceHover);
  root.style.setProperty('--bg-active', palette.bgActive);
  root.style.setProperty('--accent-primary', palette.accentPrimary);
  root.style.setProperty('--accent-secondary', palette.accentSecondary);
  root.style.setProperty('--btn-primary-bg', palette.btnPrimaryBg);
  root.style.setProperty('--btn-primary-text', palette.btnPrimaryText);
  root.style.setProperty('--text-primary', palette.textPrimary);
  root.style.setProperty('--text-secondary', palette.textSecondary);
  root.style.setProperty('--text-muted', palette.textMuted);
  root.style.setProperty('--border-divider', palette.borderDivider);
  root.style.setProperty('--border-subtle', palette.borderSubtle);
  root.style.setProperty('--line-gutter-bg', palette.lineGutterBg);
  root.style.setProperty('--line-gutter-text', palette.lineGutterText);
  root.style.setProperty('--tab-active-bg', palette.tabActiveBg);
  root.style.setProperty('--tab-inactive-bg', palette.tabInactiveBg);
  root.style.setProperty('--status-badge-bg', palette.statusBadgeBg);
  root.style.setProperty('--status-badge-text', palette.statusBadgeText);

  document.body.style.backgroundColor = palette.bgCanvas;
  document.body.style.color = palette.textPrimary;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', palette.bgCanvas);
  }
}

interface ThemeContextType {
  themeMode: ThemeMode;
  theme: ThemeColors;
  setTheme: (theme: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'tokyo-night',
  theme: THEME_PALETTES['tokyo-night'],
  setTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);
