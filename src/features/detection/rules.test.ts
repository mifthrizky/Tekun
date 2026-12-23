import { describe, expect, it } from 'vitest';
import {
  DistractionRuleEngine,
  SENSITIVITY_PRESETS,
} from '@/features/detection/rules';
import type { FrameDetectionResult, HeadPose } from '@/features/detection/types';

const BASELINE: HeadPose = { yaw: 0, pitch: 0, roll: 0 };

function makeFrame(
  timestampMs: number,
  overrides: Partial<FrameDetectionResult> = {},
): FrameDetectionResult {
  return {
    timestampMs,
    personDetected: true,
    phoneDetected: false,
    phoneConfidence: 0,
    faceDetected: true,
    headPose: { yaw: 0, pitch: 0, roll: 0 },
    eyeBlinkLeft: 0.1,
    eyeBlinkRight: 0.1,
    inferenceMs: 25,
    ...overrides,
  };
}

describe('DistractionRuleEngine', () => {
  it('triggers phone_use after 3s at medium sensitivity and survives a single dropped frame via hysteresis', () => {
    const engine = new DistractionRuleEngine();
    const opts = { calibratedPose: BASELINE, sensitivity: 'medium' as const };

    // 0s -> 2.4s: phone detected, not yet triggered
    expect(
      engine.evaluate(
        makeFrame(0, { phoneDetected: true, phoneConfidence: 0.7 }),
        opts,
      ).start,
    ).toEqual([]);
    expect(
      engine.evaluate(
        makeFrame(1200, { phoneDetected: true, phoneConfidence: 0.7 }),
        opts,
      ).start,
    ).toEqual([]);

    // Single missed frame at 1.6s (within 1.2s grace window) should NOT reset timer
    expect(
      engine.evaluate(
        makeFrame(1600, { phoneDetected: false, phoneConfidence: 0 }),
        opts,
      ).start,
    ).toEqual([]);

    // Phone still present at 3.2s -> triggers phone_use!
    expect(
      engine.evaluate(
        makeFrame(3200, { phoneDetected: true, phoneConfidence: 0.75 }),
        opts,
      ).start,
    ).toEqual(['phone_use']);

    // Phone put away for > grace period -> ends phone_use
    expect(
      engine.evaluate(makeFrame(4000, { phoneDetected: false }), opts).end,
    ).toEqual([]);
    expect(
      engine.evaluate(makeFrame(5000, { phoneDetected: false }), opts).end,
    ).toEqual(['phone_use']);
  });

  it('does NOT count looking down (writing) as phone_use or looking_away', () => {
    const engine = new DistractionRuleEngine();
    const opts = { calibratedPose: BASELINE, sensitivity: 'medium' as const };

    // Look down -30 deg for 16 seconds with no phone detected
    for (let t = 0; t <= 16_000; t += 400) {
      const res = engine.evaluate(
        makeFrame(t, {
          headPose: { yaw: 4, pitch: -30, roll: 0 },
          phoneDetected: false,
        }),
        opts,
      );
      expect(res.start).toEqual([]);
    }
  });

  it('triggers looking_away after 8s of large horizontal yaw turn and eyes_closed after 5s', () => {
    const engine = new DistractionRuleEngine();
    const opts = { calibratedPose: BASELINE, sensitivity: 'medium' as const };

    // Turn head 40 deg right for 8s
    let triggeredAway = false;
    for (let t = 0; t <= 8400; t += 400) {
      const res = engine.evaluate(
        makeFrame(t, { headPose: { yaw: 40, pitch: 0, roll: 0 } }),
        opts,
      );
      if (t < 8000) expect(res.start).toEqual([]);
      if (res.start.includes('looking_away')) triggeredAway = true;
    }
    expect(triggeredAway).toBe(true);

    // Reset and test eyes_closed for 5s (both eyes >= 0.6)
    engine.reset();
    let triggeredEyes = false;
    for (let t = 0; t <= 5200; t += 400) {
      const res = engine.evaluate(
        makeFrame(t, { eyeBlinkLeft: 0.75, eyeBlinkRight: 0.8 }),
        opts,
      );
      if (t < 5000) expect(res.start).toEqual([]);
      if (res.start.includes('eyes_closed')) triggeredEyes = true;
    }
    expect(triggeredEyes).toBe(true);
  });

  it('requires BOTH no person and no face for out_of_frame (10s) and resumes cleanly when back', () => {
    const engine = new DistractionRuleEngine();
    const opts = { calibratedPose: BASELINE, sensitivity: 'medium' as const };

    // Person still detected by YOLO even if face is hidden -> NOT out of frame
    for (let t = 0; t <= 12_000; t += 1000) {
      const res = engine.evaluate(
        makeFrame(t, { personDetected: true, faceDetected: false }),
        opts,
      );
      expect(res.start).toEqual([]);
    }

    // Both person and face gone -> triggers after 10s
    engine.reset();
    expect(
      engine.evaluate(
        makeFrame(0, { personDetected: false, faceDetected: false }),
        opts,
      ).start,
    ).toEqual([]);
    expect(
      engine.evaluate(
        makeFrame(10_000, { personDetected: false, faceDetected: false }),
        opts,
      ).start,
    ).toEqual(['out_of_frame']);

    // User returns -> ends out_of_frame after grace window
    expect(engine.evaluate(makeFrame(11_500), opts).end).toEqual([
      'out_of_frame',
    ]);
  });

  it('scales thresholds strictly across low, medium, and high sensitivity presets', () => {
    expect(SENSITIVITY_PRESETS.low.phoneUseMs).toBeGreaterThan(
      SENSITIVITY_PRESETS.medium.phoneUseMs,
    );
    expect(SENSITIVITY_PRESETS.medium.phoneUseMs).toBeGreaterThan(
      SENSITIVITY_PRESETS.high.phoneUseMs,
    );
    expect(SENSITIVITY_PRESETS.low.yawDeltaDeg).toBeGreaterThan(
      SENSITIVITY_PRESETS.high.yawDeltaDeg,
    );
  });
});
