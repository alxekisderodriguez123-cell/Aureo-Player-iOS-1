import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_EQUALIZER, DEFAULT_SETTINGS } from '../constants/presets';
import { DesktopSettings, EqualizerConfig } from '../types';

const SETTINGS_KEY = 'aureo_desktop_settings_v1';
const EQ_KEY = 'aureo_desktop_eq_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : fallback;
  } catch {
    return fallback;
  }
}

export function useDesktopPreferences() {
  const [settings, setSettings] = useState<DesktopSettings>(() =>
    readJson<DesktopSettings>(SETTINGS_KEY, DEFAULT_SETTINGS)
  );
  const [equalizer, setEqualizer] = useState<EqualizerConfig>(() =>
    readJson<EqualizerConfig>(EQ_KEY, DEFAULT_EQUALIZER)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EQ_KEY, JSON.stringify(equalizer));
    } catch {
      // Ignore storage quota errors
    }
  }, [equalizer]);

  const updateSettings = useCallback((patch: Partial<DesktopSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const updateEqualizer = useCallback((patch: Partial<EqualizerConfig>) => {
    setEqualizer((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    settings,
    equalizer,
    updateSettings,
    resetSettings,
    updateEqualizer,
  };
}
