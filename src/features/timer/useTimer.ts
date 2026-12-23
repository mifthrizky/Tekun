import { useEffect } from 'react';
import { useTimerStore } from '@/features/timer/timerStore';

/**
 * Keeps the timer synchronized with wall-clock timestamps.
 * - Polls at 250ms while running so digit transitions feel crisp.
 * - Immediately re-syncs on visibilitychange / window focus so
 *   throttled background tabs never accumulate drift.
 */
export function useTimer(): void {
  const runState = useTimerStore((s) => s.runState);
  const syncNow = useTimerStore((s) => s.syncNow);

  useEffect(() => {
    if (runState !== 'running') return;

    syncNow(Date.now());
    const intervalId = window.setInterval(() => {
      syncNow(Date.now());
    }, 250);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncNow(Date.now());
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [runState, syncNow]);
}
