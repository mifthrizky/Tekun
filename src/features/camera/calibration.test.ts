import { describe, expect, it } from 'vitest';
import {
  averageHeadPoses,
  extractHeadPoseDegrees,
} from '@/features/camera/calibration';

describe('camera calibration math', () => {
  it('returns 0, 0, 0 for an identity 4x4 matrix', () => {
    const identity = [
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ];
    expect(extractHeadPoseDegrees(identity)).toEqual({
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
  });

  it('extracts pure yaw and pure pitch angles accurately', () => {
    const rad30 = (30 * Math.PI) / 180;
    // Column-major Ry(30 deg)
    const yawMat = [
      Math.cos(rad30), 0, -Math.sin(rad30), 0,
      0, 1, 0, 0,
      Math.sin(rad30), 0, Math.cos(rad30), 0,
      0, 0, 0, 1,
    ];
    const yawPose = extractHeadPoseDegrees(yawMat, 'column-major');
    expect(yawPose?.yaw).toBeCloseTo(30, 0);
    expect(yawPose?.pitch).toBeCloseTo(0, 0);

    const radNeg20 = (-20 * Math.PI) / 180;
    // Column-major Rx(-20 deg)
    const pitchMat = [
      1, 0, 0, 0,
      0, Math.cos(radNeg20), Math.sin(radNeg20), 0,
      0, -Math.sin(radNeg20), Math.cos(radNeg20), 0,
      0, 0, 0, 1,
    ];
    const pitchPose = extractHeadPoseDegrees(pitchMat, 'column-major');
    expect(pitchPose?.pitch).toBeCloseTo(-20, 0);
    expect(pitchPose?.yaw).toBeCloseTo(0, 0);
  });

  it('averages multiple head pose samples into a stable baseline', () => {
    expect(averageHeadPoses([])).toBeNull();
    expect(
      averageHeadPoses([
        { yaw: 2, pitch: -4, roll: 1 },
        { yaw: 4, pitch: -6, roll: -1 },
      ]),
    ).toEqual({ yaw: 3, pitch: -5, roll: 0 });
  });
});
