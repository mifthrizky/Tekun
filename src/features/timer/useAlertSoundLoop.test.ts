import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  useSettingsStore,
} from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';
import {
  ALERT_REPEAT_INTERVAL_MS,
  useAlertSoundLoop,
} from '@/features/timer/useAlertSoundLoop';
import * as audioCue from '@/shared/utils/audioCue';

describe('useAlertSoundLoop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettingsStore.setState({ ...DEFAULT_SETTINGS, soundEnabled: true });
    useTimerStore.getState().prepareFocusSession({ tracked: true });
    useTimerStore.getState().start(1_000_000);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('replays phone_use every 1s with escalating levels 1 -> 2 -> 2 and stops immediately when cleared', () => {
    const spy = vi
      .spyOn(audioCue, 'playSoftAlertCue')
      .mockImplementation(() => {});

    renderHook(() => useAlertSoundLoop());

    // Initial alert plays level 0 inside beginDistraction
    act(() => {
      useTimerStore.getState().beginDistraction('phone_use', 1_001_000);
    });
    expect(spy).toHaveBeenCalledTimes(1);

    // +4s -> repeat #1 (level 1)
    act(() => {
      vi.advanceTimersByTime(ALERT_REPEAT_INTERVAL_MS.phone_use!);
    });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith('phone_use', 1, {
      bypassCooldown: true,
    });

    // +8s -> repeat #2 (level 2)
    act(() => {
      vi.advanceTimersByTime(ALERT_REPEAT_INTERVAL_MS.phone_use!);
    });
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith('phone_use', 2, {
      bypassCooldown: true,
    });

    // +12s -> repeat #3 stays capped at level 2
    act(() => {
      vi.advanceTimersByTime(ALERT_REPEAT_INTERVAL_MS.phone_use!);
    });
    expect(spy).toHaveBeenCalledTimes(4);
    expect(spy).toHaveBeenLastCalledWith('phone_use', 2, {
      bypassCooldown: true,
    });

    // Clear distraction -> loop stops immediately (no more calls after 20s)
    act(() => {
      useTimerStore.getState().endDistraction('phone_use', 1_015_000);
    });
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(spy).toHaveBeenCalledTimes(4);
    // Still counted as 1 distraction event, not 4
    expect(useTimerStore.getState().distractionCounts.phone_use).toBe(1);
  });

  it('replays looking_away every 1s and does NOT repeat out_of_frame', () => {
    const spy = vi
      .spyOn(audioCue, 'playSoftAlertCue')
      .mockImplementation(() => {});

    renderHook(() => useAlertSoundLoop());

    act(() => {
      useTimerStore.getState().beginDistraction('looking_away', 1_001_000);
    });
    expect(spy).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(spy).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith('looking_away', 1, {
      bypassCooldown: true,
    });

    // Switch to out_of_frame -> plays once only, does not spam an empty room
    act(() => {
      useTimerStore.getState().beginDistraction('out_of_frame', 1_010_000);
    });
    const countAfterOut = spy.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(spy).toHaveBeenCalledTimes(countAfterOut);
  });
});
