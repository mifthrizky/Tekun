import { STRINGS } from '@/shared/strings';

// Fixed, deterministic tilts between -2deg and +2deg (never random per render)
const CARD_TILTS = [-1.6, 1.3, -0.9, 1.8, -1.2, 0.7] as const;

export function getCardTilt(index: number): number {
  const safeIndex = Math.abs(Math.floor(index)) % CARD_TILTS.length;
  return CARD_TILTS[safeIndex];
}

export interface TimerDigitsParts {
  minutesTens: string;
  minutesOnes: string;
  secondsTens: string;
  secondsOnes: string;
}

export function formatTimerParts(totalSeconds: number): TimerDigitsParts {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  const minStr = String(minutes).padStart(2, '0');
  const secStr = String(seconds).padStart(2, '0');

  return {
    minutesTens: minStr.slice(0, -1),
    minutesOnes: minStr.slice(-1),
    secondsTens: secStr[0],
    secondsOnes: secStr[1],
  };
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  if (clamped === 0) {
    return '0m';
  }
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  if (seconds === 0) {
    return `${minutes}m`;
  }
  return `${minutes}m ${seconds}s`;
}

export function calculateFocusScore(params: {
  tracked: boolean;
  runningSeconds: number;
  distractedSeconds: number;
}): number | null {
  if (!params.tracked || params.runningSeconds <= 0) {
    return null;
  }
  const cleanSeconds = Math.max(0, params.runningSeconds - params.distractedSeconds);
  const ratio = Math.min(1, cleanSeconds / params.runningSeconds);
  return Math.round(ratio * 100);
}

export function formatFocusScore(params: {
  tracked: boolean;
  runningSeconds: number;
  distractedSeconds: number;
}): string {
  if (!params.tracked) {
    return STRINGS.summary.notTracked;
  }
  if (params.runningSeconds <= 0) {
    return STRINGS.summary.noTimeRan;
  }
  const score = calculateFocusScore(params);
  return score === null ? STRINGS.summary.noTimeRan : `${score}%`;
}

export function formatSessionDate(timestampMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}
