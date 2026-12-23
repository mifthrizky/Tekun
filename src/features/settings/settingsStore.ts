import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { SensitivityLevel, SettingsConfig } from '@/shared/types';

function getSafeStorage(): StateStorage {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    // Fallback to in-memory storage when localStorage is blocked/unavailable
  }
  const memory = new Map<string, string>();
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    removeItem: (key) => {
      memory.delete(key);
    },
  };
}

export const DEFAULT_SETTINGS: SettingsConfig = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  sensitivity: 'medium',
  soundEnabled: true,
  soundVolume: 0.7,
  cameraTrackingEnabled: true,
};

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.7;
  return Math.round(Math.max(0.1, Math.min(1, value)) * 100) / 100;
}

interface SettingsState extends SettingsConfig {
  setFocusMinutes: (minutes: number) => void;
  setShortBreakMinutes: (minutes: number) => void;
  setLongBreakMinutes: (minutes: number) => void;
  setSessionsBeforeLongBreak: (count: number) => void;
  setSensitivity: (level: SensitivityLevel) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  setCameraTrackingEnabled: (enabled: boolean) => void;
  resetDefaults: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setFocusMinutes: (minutes) =>
        set({ focusMinutes: clampInt(minutes, 1, 120) }),
      setShortBreakMinutes: (minutes) =>
        set({ shortBreakMinutes: clampInt(minutes, 1, 60) }),
      setLongBreakMinutes: (minutes) =>
        set({ longBreakMinutes: clampInt(minutes, 1, 90) }),
      setSessionsBeforeLongBreak: (count) =>
        set({ sessionsBeforeLongBreak: clampInt(count, 1, 12) }),
      setSensitivity: (sensitivity) => set({ sensitivity }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setSoundVolume: (soundVolume) =>
        set({ soundVolume: clampVolume(soundVolume) }),
      setCameraTrackingEnabled: (cameraTrackingEnabled) =>
        set({ cameraTrackingEnabled }),
      resetDefaults: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'tekun-settings-v1',
      storage: createJSONStorage(() => getSafeStorage()),
      partialize: (state) => ({
        focusMinutes: state.focusMinutes,
        shortBreakMinutes: state.shortBreakMinutes,
        longBreakMinutes: state.longBreakMinutes,
        sessionsBeforeLongBreak: state.sessionsBeforeLongBreak,
        sensitivity: state.sensitivity,
        soundEnabled: state.soundEnabled,
        soundVolume: state.soundVolume,
        cameraTrackingEnabled: state.cameraTrackingEnabled,
      }),
    },
  ),
);
