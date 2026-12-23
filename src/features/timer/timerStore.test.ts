import { beforeEach, describe, expect, it } from 'vitest';
import { useNavigationStore } from '@/app/store/navigationStore';
import { sessionRepository } from '@/db/sessionRepository';
import { useHistoryStore } from '@/features/history/historyStore';
import {
  DEFAULT_SETTINGS,
  useSettingsStore,
} from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';

describe('timerStore — timestamp accuracy & distraction lifecycle', () => {
  beforeEach(async () => {
    await sessionRepository.clearAllSessions();
    useSettingsStore.setState({ ...DEFAULT_SETTINGS, soundEnabled: false });
    useHistoryStore.setState({ sessions: [], lastSummary: null, isLoaded: true });
    useNavigationStore.setState({ activeTab: 'timer', timerScreen: 'focus' });
    useTimerStore.setState({ completedFocusCount: 0 });
    useTimerStore.getState().prepareFocusSession({ tracked: true });
  });

  it('tracks a full 25-minute session from timestamps with zero drift across pauses', () => {
    const t0 = 1_700_000_000_000;
    const store = useTimerStore.getState();

    store.start(t0);
    // Simulate a background tab jump of 10 minutes (600s)
    useTimerStore.getState().syncNow(t0 + 600_000);
    expect(useTimerStore.getState().remainingSeconds).toBe(900);
    expect(useTimerStore.getState().elapsedRunningSeconds).toBe(600);

    // Pause for 5 minutes — elapsed should NOT advance while paused
    useTimerStore.getState().pause(t0 + 600_000);
    useTimerStore.getState().syncNow(t0 + 900_000);
    expect(useTimerStore.getState().remainingSeconds).toBe(900);

    // Resume and run the remaining 15 minutes (900s)
    useTimerStore.getState().resume(t0 + 900_000);
    useTimerStore.getState().syncNow(t0 + 1_800_000);

    // Focus completed -> transitioned to short-break & Break/Summary screen
    expect(useTimerStore.getState().phase).toBe('short-break');
    expect(useNavigationStore.getState().timerScreen).toBe('break-summary');
    expect(useHistoryStore.getState().lastSummary?.focusSeconds).toBe(1500);
  });

  it('auto-pauses on out_of_frame, resumes on return, and logs phone_use without pausing', () => {
    const t0 = 1_700_000_000_000;

    useTimerStore.getState().start(t0);
    // Phone use at +60s for 20s: timer keeps running
    useTimerStore.getState().beginDistraction('phone_use', t0 + 60_000);
    expect(useTimerStore.getState().runState).toBe('running');

    useTimerStore.getState().endDistraction('phone_use', t0 + 80_000);
    expect(useTimerStore.getState().distractedSeconds).toBe(20);
    expect(useTimerStore.getState().sessionEvents).toHaveLength(1);
    expect(useTimerStore.getState().sessionEvents[0]).toMatchObject({
      type: 'phone_use',
      durationSeconds: 20,
    });

    // Out of frame at +100s for 30s: auto-pauses and resumes cleanly without losing running time
    useTimerStore.getState().beginDistraction('out_of_frame', t0 + 100_000);
    expect(useTimerStore.getState().runState).toBe('auto-paused');
    expect(useTimerStore.getState().elapsedRunningSeconds).toBe(100);

    useTimerStore.getState().endDistraction('out_of_frame', t0 + 130_000);
    expect(useTimerStore.getState().runState).toBe('running');
    expect(useTimerStore.getState().activeAlert).toBeNull();
    // Out-of-frame time is paused time, not distracted running time
    expect(useTimerStore.getState().distractedSeconds).toBe(20);
    expect(useTimerStore.getState().sessionEvents).toHaveLength(2);

    // 50s later, total running time should be 150s (not 180s)
    useTimerStore.getState().syncNow(t0 + 180_000);
    expect(useTimerStore.getState().elapsedRunningSeconds).toBe(150);
  });
});
