import { create } from 'zustand';
import { useNavigationStore } from '@/app/store/navigationStore';
import type { NewDistractionEvent } from '@/db/sessionRepository';
import { useCameraStore } from '@/features/camera/cameraStore';
import { useHistoryStore } from '@/features/history/historyStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import {
  EMPTY_DISTRACTION_COUNTS,
  type ActiveAlert,
  type DistractionCounts,
  type DistractionType,
  type SessionPhase,
  type SessionSummary,
  type TimerRunState,
} from '@/shared/types';
import {
  playResumeCue,
  playSessionCompleteCue,
  playSoftAlertCue,
  unlockAudioContext,
} from '@/shared/utils/audioCue';

interface ActiveDistraction {
  type: DistractionType;
  startedAt: number;
}

interface TimerState {
  phase: SessionPhase;
  completedFocusCount: number;
  plannedSeconds: number;
  remainingSeconds: number;
  elapsedRunningSeconds: number;
  phaseStartedAtMs: number | null;
  accumulatedRunningMs: number;
  distractedSeconds: number;
  distractionCounts: DistractionCounts;
  activeDistraction: ActiveDistraction | null;
  sessionEvents: NewDistractionEvent[];
  runState: TimerRunState;
  trackingForSession: boolean;
  sessionStartedAt: number | null;
  activeAlert: ActiveAlert | null;

  prepareFocusSession: (options: { tracked: boolean }) => void;
  start: (nowMs?: number) => void;
  pause: (nowMs?: number) => void;
  resume: (nowMs?: number) => void;
  reset: () => void;
  syncNow: (nowMs?: number) => void;
  finishFocusSession: (nowMs?: number) => void;
  startBreakTimer: (nowMs?: number) => void;
  startNextFocus: () => void;
  beginDistraction: (type: DistractionType, nowMs?: number) => void;
  endDistraction: (type?: DistractionType, nowMs?: number) => void;
  triggerAlert: (type: DistractionType, nowMs?: number) => void;
  clearAlert: (nowMs?: number) => void;
  syncIdleDurationFromSettings: () => void;
}

function resolveNow(nowMs?: unknown): number {
  return typeof nowMs === 'number' && Number.isFinite(nowMs)
    ? nowMs
    : Date.now();
}

function getPhaseDurationSeconds(phase: SessionPhase): number {
  const s = useSettingsStore.getState();
  if (phase === 'focus') return s.focusMinutes * 60;
  if (phase === 'short-break') return s.shortBreakMinutes * 60;
  return s.longBreakMinutes * 60;
}

function computeElapsedMs(state: TimerState, nowMs: number): number {
  const runningDelta =
    state.runState === 'running' && state.phaseStartedAtMs !== null
      ? Math.max(0, nowMs - state.phaseStartedAtMs)
      : 0;
  return state.accumulatedRunningMs + runningDelta;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  phase: 'focus',
  completedFocusCount: 0,
  plannedSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  elapsedRunningSeconds: 0,
  phaseStartedAtMs: null,
  accumulatedRunningMs: 0,
  distractedSeconds: 0,
  distractionCounts: { ...EMPTY_DISTRACTION_COUNTS },
  activeDistraction: null,
  sessionEvents: [],
  runState: 'idle',
  trackingForSession: true,
  sessionStartedAt: null,
  activeAlert: null,

  prepareFocusSession: ({ tracked }) => {
    const duration = getPhaseDurationSeconds('focus');
    if (!tracked) {
      useCameraStore.getState().stopCamera();
    }
    set({
      phase: 'focus',
      plannedSeconds: duration,
      remainingSeconds: duration,
      elapsedRunningSeconds: 0,
      phaseStartedAtMs: null,
      accumulatedRunningMs: 0,
      distractedSeconds: 0,
      distractionCounts: { ...EMPTY_DISTRACTION_COUNTS },
      activeDistraction: null,
      sessionEvents: [],
      runState: 'idle',
      trackingForSession: tracked,
      sessionStartedAt: null,
      activeAlert: null,
    });
  },

  start: (nowMs) => {
    unlockAudioContext();
    const now = resolveNow(nowMs);
    const state = get();
    set({
      runState: 'running',
      phaseStartedAtMs: now,
      sessionStartedAt: state.sessionStartedAt ?? now,
    });
  },

  pause: (nowMs) => {
    const now = resolveNow(nowMs);
    const state = get();
    if (state.runState !== 'running') return;
    const totalElapsedMs = computeElapsedMs(state, now);
    const elapsedSec = Math.floor(totalElapsedMs / 1000);
    set({
      runState: 'paused',
      accumulatedRunningMs: totalElapsedMs,
      phaseStartedAtMs: null,
      elapsedRunningSeconds: elapsedSec,
      remainingSeconds: Math.max(0, state.plannedSeconds - elapsedSec),
    });
  },

  resume: (nowMs) => {
    const now = resolveNow(nowMs);
    const state = get();
    if (state.runState !== 'paused' && state.runState !== 'auto-paused') return;
    if (state.activeDistraction?.type === 'out_of_frame') {
      get().endDistraction('out_of_frame', now);
      return;
    }
    set({
      runState: 'running',
      phaseStartedAtMs: now,
      activeAlert:
        state.activeAlert?.type === 'out_of_frame' ? null : state.activeAlert,
    });
  },

  reset: () => {
    const { phase } = get();
    const duration = getPhaseDurationSeconds(phase);
    set({
      plannedSeconds: duration,
      remainingSeconds: duration,
      elapsedRunningSeconds: 0,
      phaseStartedAtMs: null,
      accumulatedRunningMs: 0,
      distractedSeconds: 0,
      distractionCounts: { ...EMPTY_DISTRACTION_COUNTS },
      activeDistraction: null,
      sessionEvents: [],
      runState: 'idle',
      sessionStartedAt: null,
      activeAlert: null,
    });
  },

  syncNow: (nowMs) => {
    const now = resolveNow(nowMs);
    const state = get();
    if (state.runState !== 'running') return;

    const totalElapsedMs = computeElapsedMs(state, now);
    const elapsedSec = Math.floor(totalElapsedMs / 1000);
    const nextRemaining = Math.max(0, state.plannedSeconds - elapsedSec);

    if (nextRemaining === 0) {
      if (state.phase === 'focus') {
        set({
          accumulatedRunningMs: state.plannedSeconds * 1000,
          phaseStartedAtMs: null,
          elapsedRunningSeconds: state.plannedSeconds,
          remainingSeconds: 0,
        });
        get().finishFocusSession(now);
      } else {
        playSessionCompleteCue();
        set({
          accumulatedRunningMs: state.plannedSeconds * 1000,
          phaseStartedAtMs: null,
          elapsedRunningSeconds: state.plannedSeconds,
          remainingSeconds: 0,
          runState: 'idle',
        });
      }
      return;
    }

    if (
      nextRemaining !== state.remainingSeconds ||
      elapsedSec !== state.elapsedRunningSeconds
    ) {
      set({
        remainingSeconds: nextRemaining,
        elapsedRunningSeconds: elapsedSec,
      });
    }
  },

  finishFocusSession: (nowMs) => {
    const now = resolveNow(nowMs);
    // Close any in-progress distraction first so its duration is logged accurately
    if (get().activeDistraction) {
      get().endDistraction(undefined, now);
    }

    const state = get();
    const settings = useSettingsStore.getState();
    const totalElapsedMs = computeElapsedMs(state, now);
    const finalFocusSeconds = Math.min(
      state.plannedSeconds,
      Math.floor(totalElapsedMs / 1000),
    );

    const nextCompleted = state.completedFocusCount + 1;
    const isLongBreak = nextCompleted % settings.sessionsBeforeLongBreak === 0;
    const nextBreakType: 'short-break' | 'long-break' = isLongBreak
      ? 'long-break'
      : 'short-break';

    // Always stop the camera on break & summary
    useCameraStore.getState().stopCamera();
    playSessionCompleteCue();

    const summary: SessionSummary = {
      startedAt: state.sessionStartedAt ?? now,
      endedAt: now,
      plannedSeconds: state.plannedSeconds,
      focusSeconds: finalFocusSeconds,
      tracked: state.trackingForSession,
      distractedSeconds: Math.min(finalFocusSeconds, state.distractedSeconds),
      distractionCounts: { ...state.distractionCounts },
      nextBreakType,
    };

    if (finalFocusSeconds > 0) {
      void useHistoryStore
        .getState()
        .recordCompletedSession(summary, state.sessionEvents);
    } else {
      useHistoryStore.getState().setLastSummary(summary);
    }

    const breakDuration = getPhaseDurationSeconds(nextBreakType);
    set({
      phase: nextBreakType,
      completedFocusCount: nextCompleted,
      plannedSeconds: breakDuration,
      remainingSeconds: breakDuration,
      elapsedRunningSeconds: 0,
      phaseStartedAtMs: null,
      accumulatedRunningMs: 0,
      activeDistraction: null,
      sessionEvents: [],
      runState: 'idle',
      activeAlert: null,
      sessionStartedAt: null,
    });

    useNavigationStore.getState().goToTimerScreen('break-summary');
  },

  startBreakTimer: (nowMs) => {
    unlockAudioContext();
    const now = resolveNow(nowMs);
    set({
      runState: 'running',
      phaseStartedAtMs: now,
    });
  },

  startNextFocus: () => {
    const settings = useSettingsStore.getState();
    const cameraEnabled = settings.cameraTrackingEnabled;
    get().prepareFocusSession({ tracked: cameraEnabled });
    if (cameraEnabled) {
      useNavigationStore.getState().goToTimerScreen('camera-check');
    } else {
      useNavigationStore.getState().goToTimerScreen('focus');
    }
  },

  beginDistraction: (type, nowMs = Date.now()) => {
    const current = get();
    // If a different distraction is active, close it before starting the new one
    if (current.activeDistraction && current.activeDistraction.type !== type) {
      get().endDistraction(current.activeDistraction.type, nowMs);
    }

    const state = get();
    if (state.activeDistraction?.type === type) {
      return;
    }

    const counts: DistractionCounts = {
      ...state.distractionCounts,
      [type]: state.distractionCounts[type] + 1,
    };

    playSoftAlertCue(type);

    // Only Out of frame auto-pauses the timer; phone_use alerts & logs only
    if (type === 'out_of_frame' && state.runState === 'running') {
      const totalElapsedMs = computeElapsedMs(state, nowMs);
      const elapsedSec = Math.floor(totalElapsedMs / 1000);
      set({
        activeAlert: { id: `${type}-${nowMs}`, type, triggeredAt: nowMs },
        activeDistraction: { type, startedAt: nowMs },
        distractionCounts: counts,
        runState: 'auto-paused',
        accumulatedRunningMs: totalElapsedMs,
        phaseStartedAtMs: null,
        elapsedRunningSeconds: elapsedSec,
        remainingSeconds: Math.max(0, state.plannedSeconds - elapsedSec),
      });
      return;
    }

    set({
      activeAlert: { id: `${type}-${nowMs}`, type, triggeredAt: nowMs },
      activeDistraction: { type, startedAt: nowMs },
      distractionCounts: counts,
    });
  },

  endDistraction: (type, nowMs = Date.now()) => {
    const state = get();
    const active = state.activeDistraction;
    if (!active) return;
    if (type && active.type !== type) return;

    const durationSeconds = Math.max(
      1,
      Math.round((nowMs - active.startedAt) / 1000),
    );
    const completedEvent: NewDistractionEvent = {
      type: active.type,
      startedAt: active.startedAt,
      durationSeconds,
    };

    // Out-of-frame auto-pauses the timer, so its time wasn't counted as running time.
    // All other distractions occur while the timer is running and reduce the focus score.
    const addedDistracted =
      active.type === 'out_of_frame' ? 0 : durationSeconds;

    const shouldAutoResume =
      active.type === 'out_of_frame' && state.runState === 'auto-paused';

    if (shouldAutoResume) {
      playResumeCue();
    }

    set({
      activeDistraction: null,
      activeAlert:
        state.activeAlert?.type === active.type ? null : state.activeAlert,
      sessionEvents: [...state.sessionEvents, completedEvent],
      distractedSeconds: state.distractedSeconds + addedDistracted,
      runState: shouldAutoResume ? 'running' : state.runState,
      phaseStartedAtMs: shouldAutoResume ? nowMs : state.phaseStartedAtMs,
    });
  },

  // Convenience action used by DevPreviewBar & manual triggers
  triggerAlert: (type, nowMs = Date.now()) => {
    get().beginDistraction(type, nowMs);
  },

  clearAlert: (nowMs) => {
    const now = resolveNow(nowMs);
    const state = get();
    if (state.activeDistraction) {
      get().endDistraction(state.activeDistraction.type, now);
      return;
    }
    const shouldResume = state.runState === 'auto-paused';
    set({
      activeAlert: null,
      runState: shouldResume ? 'running' : state.runState,
      phaseStartedAtMs: shouldResume ? now : state.phaseStartedAtMs,
    });
  },

  syncIdleDurationFromSettings: () => {
    const state = get();
    if (state.runState !== 'idle' || state.elapsedRunningSeconds > 0) return;
    const duration = getPhaseDurationSeconds(state.phase);
    set({
      plannedSeconds: duration,
      remainingSeconds: duration,
    });
  },
}));
