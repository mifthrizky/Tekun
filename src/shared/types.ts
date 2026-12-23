export type NavTab = 'timer' | 'history' | 'settings';

export type TimerScreen = 'home' | 'camera-check' | 'focus' | 'break-summary';

export type SessionPhase = 'focus' | 'short-break' | 'long-break';

export type TimerRunState = 'idle' | 'running' | 'paused' | 'auto-paused';

export type CameraStatus = 'on' | 'off' | 'blocked';

export type DistractionType =
  | 'out_of_frame'
  | 'phone_use'
  | 'looking_away'
  | 'eyes_closed';

export type SensitivityLevel = 'low' | 'medium' | 'high';

export interface ActiveAlert {
  id: string;
  type: DistractionType;
  triggeredAt: number;
}

export type DistractionCounts = Record<DistractionType, number>;

export interface DistractionEventRecord {
  id?: number;
  sessionId: number;
  type: DistractionType;
  startedAt: number;
  durationSeconds: number;
}

export interface SessionRecord {
  id: number;
  startedAt: number;
  endedAt: number;
  plannedSeconds: number;
  focusSeconds: number;
  tracked: boolean;
  distractedSeconds: number;
  distractionCounts: DistractionCounts;
}

export interface SessionSummary {
  startedAt: number;
  endedAt: number;
  plannedSeconds: number;
  focusSeconds: number;
  tracked: boolean;
  distractedSeconds: number;
  distractionCounts: DistractionCounts;
  nextBreakType: 'short-break' | 'long-break';
}

export interface SettingsConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  sensitivity: SensitivityLevel;
  soundEnabled: boolean;
  soundVolume: number;
  cameraTrackingEnabled: boolean;
}

export const EMPTY_DISTRACTION_COUNTS: DistractionCounts = {
  out_of_frame: 0,
  phone_use: 0,
  looking_away: 0,
  eyes_closed: 0,
};
