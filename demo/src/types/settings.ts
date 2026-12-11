import { ThemeMode } from '../core/themeManager';

export interface AppSettings {
  editor: {
    fontFamily: 'monospace' | 'sans' | 'serif';
    fontSizeSp: number; // 12 to 24
    lineNumbers: boolean;
    wordWrap: boolean;
    lineHeight: number; // 1.4 to 1.8
  };
  appearance: {
    theme: ThemeMode;
    accentColor: string;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  editor: {
    fontFamily: 'monospace',
    fontSizeSp: 14,
    lineNumbers: false,
    wordWrap: true,
    lineHeight: 1.6,
  },
  appearance: {
    theme: 'tokyo-night',
    accentColor: '#7AA2F7',
  },
};
