import { create } from 'zustand';

export const ONBOARDING_STORAGE_KEY = 'tekun-onboarding-seen-v1';

function readSeenFlag(): boolean {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function'
    ) {
      return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1';
    }
  } catch {
    // Ignore storage access restrictions
  }
  return false;
}

function writeSeenFlag(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.setItem === 'function'
    ) {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    }
  } catch {
    // Ignore storage access restrictions
  }
}

interface OnboardingState {
  isOpen: boolean;
  hasSeen: boolean;
  openGuide: () => void;
  dismissGuide: () => void;
  syncFromStorage: () => void;
}

const initialSeen = readSeenFlag();

export const useOnboardingStore = create<OnboardingState>((set) => ({
  isOpen: !initialSeen,
  hasSeen: initialSeen,

  openGuide: () => set({ isOpen: true }),

  dismissGuide: () => {
    writeSeenFlag();
    set({ isOpen: false, hasSeen: true });
  },

  syncFromStorage: () => {
    const seen = readSeenFlag();
    set({ hasSeen: seen, isOpen: !seen });
  },
}));
