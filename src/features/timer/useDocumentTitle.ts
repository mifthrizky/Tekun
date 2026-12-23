import { useEffect } from 'react';
import { useTimerStore } from '@/features/timer/timerStore';
import { STRINGS } from '@/shared/strings';
import type { ActiveAlert, SessionPhase, TimerRunState } from '@/shared/types';
import { formatTimerParts } from '@/shared/utils/format';

export function computeDocumentTitle(params: {
  phase: SessionPhase;
  runState: TimerRunState;
  remainingSeconds: number;
  activeAlert: ActiveAlert | null;
}): string {
  const { phase, runState, remainingSeconds, activeAlert } = params;
  const parts = formatTimerParts(remainingSeconds);
  const mmss = `${parts.minutesTens}${parts.minutesOnes}:${parts.secondsTens}${parts.secondsOnes}`;

  if (activeAlert) {
    if (runState === 'auto-paused') {
      return `⏸ Timer paused · ${mmss} — ${STRINGS.app.name}`;
    }
    const label = STRINGS.alerts.types[activeAlert.type].label;
    return `⚠ ${label} · ${mmss} — ${STRINGS.app.name}`;
  }

  if (runState === 'running') {
    const phaseLabel = phase === 'focus' ? 'Focus' : 'Break';
    return `${mmss} · ${phaseLabel} — ${STRINGS.app.name}`;
  }

  if (runState === 'paused' || runState === 'auto-paused') {
    return `⏸ Paused · ${mmss} — ${STRINGS.app.name}`;
  }

  return STRINGS.app.documentTitle;
}

export function useDocumentTitle(): void {
  const phase = useTimerStore((s) => s.phase);
  const runState = useTimerStore((s) => s.runState);
  const remainingSeconds = useTimerStore((s) => s.remainingSeconds);
  const activeAlert = useTimerStore((s) => s.activeAlert);

  useEffect(() => {
    document.title = computeDocumentTitle({
      phase,
      runState,
      remainingSeconds,
      activeAlert,
    });
  }, [phase, runState, remainingSeconds, activeAlert]);
}
