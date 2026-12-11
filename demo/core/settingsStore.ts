import { useState, useEffect, useCallback } from 'react';
import { AppSettings, DEFAULT_SETTINGS } from '../types/settings';
import { ThemeMode, applyThemeToDom } from './themeManager';

/**
 * In-memory-only session settings hook for the OmniVault Interactive Web Demo.
 * Strictly avoids localStorage, sessionStorage, and IndexedDB so every refresh
 * starts from a clean default state.
 */
export function useSettings() {
  const [settings, setSettingsState] = useState<AppSettings>(() => ({
    editor: { ...DEFAULT_SETTINGS.editor },
    appearance: { ...DEFAULT_SETTINGS.appearance },
  }));

  useEffect(() => {
    applyThemeToDom(settings.appearance.theme);
  }, [settings.appearance.theme]);

  const updateSettings = useCallback((updater: (prev: AppSettings) => AppSettings) => {
    setSettingsState((prev) => {
      const next = updater(prev);
      applyThemeToDom(next.appearance.theme);
      return next;
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    updateSettings((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        theme,
      },
    }));
  }, [updateSettings]);

  const resetSettings = useCallback(() => {
    const fresh: AppSettings = {
      editor: { ...DEFAULT_SETTINGS.editor },
      appearance: { ...DEFAULT_SETTINGS.appearance },
    };
    setSettingsState(fresh);
    applyThemeToDom(fresh.appearance.theme);
  }, []);

  return {
    settings,
    updateSettings,
    setTheme,
    resetSettings,
  };
}
