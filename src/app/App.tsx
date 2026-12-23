import { useEffect } from 'react';
import { HowToUseModal } from '@/app/components/HowToUseModal';
import { NotebookShell } from '@/app/components/NotebookShell';
import { SquiggleFilter } from '@/app/components/SquiggleFilter';
import { useNavigationStore } from '@/app/store/navigationStore';
import { CameraCheckScreen } from '@/features/camera/components/CameraCheckScreen';
import { BreakSummaryScreen } from '@/features/history/components/BreakSummaryScreen';
import { HistoryScreen } from '@/features/history/components/HistoryScreen';
import { useHistoryStore } from '@/features/history/historyStore';
import { SettingsScreen } from '@/features/settings/components/SettingsScreen';
import { FocusSessionScreen } from '@/features/timer/components/FocusSessionScreen';
import { HomeScreen } from '@/features/timer/components/HomeScreen';
import { useTimerStore } from '@/features/timer/timerStore';
import { useAlertSoundLoop } from '@/features/timer/useAlertSoundLoop';
import { useDocumentTitle } from '@/features/timer/useDocumentTitle';
import { useTimer } from '@/features/timer/useTimer';

export function App() {
  const activeTab = useNavigationStore((s) => s.activeTab);
  const timerScreen = useNavigationStore((s) => s.timerScreen);
  const loadFromDb = useHistoryStore((s) => s.loadFromDb);
  const syncIdleDurationFromSettings = useTimerStore(
    (s) => s.syncIdleDurationFromSettings,
  );

  // Timestamp-based timer, repeating distraction audio nudges, & tab title
  useTimer();
  useAlertSoundLoop();
  useDocumentTitle();

  // Hydrate history from Dexie (IndexedDB) & align idle timer with persisted settings
  useEffect(() => {
    syncIdleDurationFromSettings();
    void loadFromDb();
  }, [loadFromDb, syncIdleDurationFromSettings]);

  const renderContent = () => {
    if (activeTab === 'history') {
      return <HistoryScreen />;
    }
    if (activeTab === 'settings') {
      return <SettingsScreen />;
    }

    switch (timerScreen) {
      case 'home':
        return <HomeScreen />;
      case 'camera-check':
        return <CameraCheckScreen />;
      case 'focus':
        return <FocusSessionScreen />;
      case 'break-summary':
        return <BreakSummaryScreen />;
    }
  };

  return (
    <>
      <SquiggleFilter />
      <NotebookShell>{renderContent()}</NotebookShell>
      <HowToUseModal />
    </>
  );
}
