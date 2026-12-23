import type { HeadPose } from '@/features/detection/types';

const RAD_TO_DEG = 180 / Math.PI;

/**
 * Extracts yaw, pitch, and roll (in degrees) from a 4x4 facial transformation
 * matrix returned by MediaPipe Face Landmarker.
 *
 * MediaPipe's Matrix.data is row-major (translation at indices 3, 7, 11) in
 * Tasks Vision, or column-major (translation at indices 12, 13, 14) in raw
 * WebGL matrices. We check layout automatically if needed and default to
 * MediaPipe Tasks Vision's standard column-major / OpenGL layout when
 * translation is zero.
 */
function round1(val: number): number {
  const rounded = Math.round(val * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function extractHeadPoseDegrees(
  matrixData: ArrayLike<number>,
  layout: 'column-major' | 'row-major' = 'column-major',
): HeadPose | null {
  if (!matrixData || matrixData.length < 16) {
    return null;
  }

  const at = (r: number, c: number) =>
    layout === 'row-major' ? matrixData[r * 4 + c] : matrixData[c * 4 + r];

  const r00 = at(0, 0);
  const r10 = at(1, 0);
  const r20 = at(2, 0);
  const r21 = at(2, 1);
  const r22 = at(2, 2);

  if (
    !Number.isFinite(r00) ||
    !Number.isFinite(r10) ||
    !Number.isFinite(r20) ||
    !Number.isFinite(r21) ||
    !Number.isFinite(r22)
  ) {
    return null;
  }

  const sy = Math.sqrt(r00 * r00 + r10 * r10);
  const yaw = Math.atan2(-r20, sy) * RAD_TO_DEG;
  const pitch = Math.atan2(r21, r22) * RAD_TO_DEG;
  const roll = Math.atan2(r10, r00) * RAD_TO_DEG;

  return {
    yaw: round1(yaw),
    pitch: round1(pitch),
    roll: round1(roll),
  };
}

/**
 * Computes the average head pose across multiple calibration samples
 * to establish a stable baseline study posture.
 */
export function averageHeadPoses(samples: HeadPose[]): HeadPose | null {
  if (samples.length === 0) return null;
  let yaw = 0;
  let pitch = 0;
  let roll = 0;
  for (const s of samples) {
    yaw += s.yaw;
    pitch += s.pitch;
    roll += s.roll;
  }
  const n = samples.length;
  return {
    yaw: Math.round((yaw / n) * 10) / 10,
    pitch: Math.round((pitch / n) * 10) / 10,
    roll: Math.round((roll / n) * 10) / 10,
  };
}
