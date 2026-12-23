import type { FrameDetectionResult, HeadPose } from '@/features/detection/types';
import type { DistractionType, SensitivityLevel } from '@/shared/types';

export interface SensitivityThresholds {
  outOfFrameMs: number;
  phoneUseMs: number;
  lookingAwayMs: number;
  eyesClosedMs: number;
  phoneConfidence: number;
  yawDeltaDeg: number;
  pitchUpDeltaDeg: number;
  /** Generous downward allowance so looking down to write is NOT flagged. */
  pitchDownDeltaDeg: number;
  eyeBlinkThreshold: number;
  /** Grace window (ms) to tolerate a single dropped ML frame without flickering. */
  hysteresisGraceMs: number;
}

export const SENSITIVITY_PRESETS: Record<
  SensitivityLevel,
  SensitivityThresholds
> = {
  low: {
    outOfFrameMs: 13_000,
    phoneUseMs: 4_500,
    lookingAwayMs: 11_000,
    eyesClosedMs: 7_000,
    phoneConfidence: 0.55,
    yawDeltaDeg: 34,
    pitchUpDeltaDeg: 28,
    pitchDownDeltaDeg: 55,
    eyeBlinkThreshold: 0.68,
    hysteresisGraceMs: 1_400,
  },
  medium: {
    outOfFrameMs: 10_000,
    phoneUseMs: 3_000,
    lookingAwayMs: 8_000,
    eyesClosedMs: 5_000,
    phoneConfidence: 0.45,
    yawDeltaDeg: 28,
    pitchUpDeltaDeg: 22,
    pitchDownDeltaDeg: 48,
    eyeBlinkThreshold: 0.6,
    hysteresisGraceMs: 1_200,
  },
  high: {
    outOfFrameMs: 7_000,
    phoneUseMs: 2_000,
    lookingAwayMs: 6_000,
    eyesClosedMs: 3_500,
    phoneConfidence: 0.35,
    yawDeltaDeg: 22,
    pitchUpDeltaDeg: 18,
    pitchDownDeltaDeg: 42,
    eyeBlinkThreshold: 0.52,
    hysteresisGraceMs: 1_000,
  },
};

interface SignalTracker {
  sinceMs: number | null;
  lastSeenTrueMs: number | null;
  active: boolean;
}

export interface RuleTransitions {
  start: DistractionType[];
  end: DistractionType[];
}

function createTracker(): SignalTracker {
  return { sinceMs: null, lastSeenTrueMs: null, active: false };
}

export function isHeadLookingAway(
  current: HeadPose | null,
  baseline: HeadPose | null,
  thresholds: SensitivityThresholds,
): boolean {
  if (!current || !baseline) return false;

  const yawDelta = Math.abs(current.yaw - baseline.yaw);
  if (yawDelta > thresholds.yawDeltaDeg) {
    return true;
  }

  // Positive delta = looking higher than baseline; negative = looking down (writing)
  const pitchDelta = current.pitch - baseline.pitch;
  if (pitchDelta > thresholds.pitchUpDeltaDeg) {
    return true;
  }
  if (pitchDelta < -thresholds.pitchDownDeltaDeg) {
    return true;
  }

  return false;
}

export class DistractionRuleEngine {
  private trackers: Record<DistractionType, SignalTracker> = {
    out_of_frame: createTracker(),
    phone_use: createTracker(),
    looking_away: createTracker(),
    eyes_closed: createTracker(),
  };

  reset(): void {
    this.trackers = {
      out_of_frame: createTracker(),
      phone_use: createTracker(),
      looking_away: createTracker(),
      eyes_closed: createTracker(),
    };
  }

  evaluate(
    frame: FrameDetectionResult,
    options: {
      calibratedPose: HeadPose | null;
      sensitivity: SensitivityLevel;
    },
  ): RuleTransitions {
    const thresholds = SENSITIVITY_PRESETS[options.sensitivity];
    const now = frame.timestampMs;
    const start: DistractionType[] = [];
    const end: DistractionType[] = [];

    // 1. Out of frame: NO person by YOLO AND NO face by MediaPipe
    const isOutOfFrame = !frame.personDetected && !frame.faceDetected;
    this.updateTracker(
      'out_of_frame',
      isOutOfFrame,
      now,
      thresholds.outOfFrameMs,
      thresholds.hysteresisGraceMs,
      start,
      end,
    );

    const outOfFrameActive = this.trackers.out_of_frame.active;

    // 2. Phone use: ONLY when YOLO detects a cell phone above threshold
    // (Looking down alone NEVER triggers phone_use)
    const isPhoneUse =
      !outOfFrameActive &&
      frame.phoneDetected &&
      frame.phoneConfidence >= thresholds.phoneConfidence;
    this.updateTracker(
      'phone_use',
      isPhoneUse,
      now,
      thresholds.phoneUseMs,
      thresholds.hysteresisGraceMs,
      start,
      end,
    );

    // 3. Looking away: head pose differs strongly from calibrated baseline
    // Suppressed while out_of_frame is active
    const isLookingAway =
      !outOfFrameActive &&
      frame.faceDetected &&
      isHeadLookingAway(frame.headPose, options.calibratedPose, thresholds);
    this.updateTracker(
      'looking_away',
      isLookingAway,
      now,
      thresholds.lookingAwayMs,
      thresholds.hysteresisGraceMs,
      start,
      end,
    );

    // 4. Eyes closed: high eye-blink blendshape values for BOTH eyes
    const isEyesClosed =
      !outOfFrameActive &&
      frame.faceDetected &&
      frame.eyeBlinkLeft >= thresholds.eyeBlinkThreshold &&
      frame.eyeBlinkRight >= thresholds.eyeBlinkThreshold;
    this.updateTracker(
      'eyes_closed',
      isEyesClosed,
      now,
      thresholds.eyesClosedMs,
      thresholds.hysteresisGraceMs,
      start,
      end,
    );

    return { start, end };
  }

  private updateTracker(
    type: DistractionType,
    signal: boolean,
    now: number,
    triggerAfterMs: number,
    graceMs: number,
    startOut: DistractionType[],
    endOut: DistractionType[],
  ): void {
    const tracker = this.trackers[type];

    if (signal) {
      if (tracker.sinceMs === null) {
        tracker.sinceMs = now;
      }
      tracker.lastSeenTrueMs = now;

      if (!tracker.active && now - tracker.sinceMs >= triggerAfterMs) {
        tracker.active = true;
        startOut.push(type);
      }
      return;
    }

    // Signal is false — check if within brief frame-drop hysteresis window
    if (
      tracker.lastSeenTrueMs !== null &&
      now - tracker.lastSeenTrueMs <= graceMs
    ) {
      return;
    }

    // Grace period exceeded -> reset & end active distraction if needed
    tracker.sinceMs = null;
    tracker.lastSeenTrueMs = null;
    if (tracker.active) {
      tracker.active = false;
      endOut.push(type);
    }
  }
}
