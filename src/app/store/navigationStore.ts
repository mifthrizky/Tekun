import { create } from 'zustand';
import type { NavTab, TimerScreen } from '@/shared/types';

interface NavigationState {
  activeTab: NavTab;
  timerScreen: TimerScreen;
  setActiveTab: (tab: NavTab) => void;
  setTimerScreen: (screen: TimerScreen) => void;
  goToTimerScreen: (screen: TimerScreen) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  activeTab: 'timer',
  timerScreen: 'home',
  setActiveTab: (activeTab) => set({ activeTab }),
  setTimerScreen: (timerScreen) => set({ timerScreen }),
  goToTimerScreen: (timerScreen) => set({ activeTab: 'timer', timerScreen }),
}));
