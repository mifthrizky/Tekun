import { useEffect } from 'react';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';
import type { DistractionType } from '@/shared/types';
import {
  playSoftAlertCue,
  type EscalationLevel,
} from '@/shared/utils/audioCue';

/**
 * Repeat intervals while a distraction remains ongoing.
 * - phone_use, eyes_closed, & looking_away: every 1s with gentle 3-level escalation
 * - out_of_frame: null (plays once; timer is already auto-paused while away)
 */
export const ALERT_REPEAT_INTERVAL_MS: Record<DistractionType, number | null> =
  {
    phone_use: 1_000,
    eyes_closed: 1_000,
    looking_away: 1_000,
    out_of_frame: null,
  };

/**
 * Periodically replays the active distraction cue with gentle escalation
 * while the user is still distracted, stopping immediately once they refocus
 * or dismiss the sticky note. Never duplicates logged Dexie events.
 */
export function useAlertSoundLoop(): void {
  const activeAlert = useTimerStore((s) => s.activeAlert);
  const runState = useTimerStore((s) => s.runState);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);

  useEffect(() => {
    if (!activeAlert || !soundEnabled) return;
    if (runState === 'paused') return;

    const intervalMs = ALERT_REPEAT_INTERVAL_MS[activeAlert.type];
    if (intervalMs === null) return;

    let repeatCount = 0;
    const id = window.setInterval(() => {
      repeatCount += 1;
      const level = Math.min(2, repeatCount) as EscalationLevel;
      playSoftAlertCue(activeAlert.type, level, { bypassCooldown: true });
    }, intervalMs);

    return () => {
      window.clearInterval(id);
    };
  }, [activeAlert, runState, soundEnabled]);
}
