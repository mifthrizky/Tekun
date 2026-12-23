import { describe, expect, it } from 'vitest';
import {
  calculateFocusScore,
  formatDuration,
  formatFocusScore,
  formatTimerParts,
  getCardTilt,
} from '@/shared/utils/format';

describe('format utilities', () => {
  it('returns deterministic tilt values strictly between -2 and 2 degrees', () => {
    const firstPass = Array.from({ length: 12 }, (_, i) => getCardTilt(i));
    const secondPass = Array.from({ length: 12 }, (_, i) => getCardTilt(i));

    expect(firstPass).toEqual(secondPass);
    for (const deg of firstPass) {
      expect(deg).toBeGreaterThanOrEqual(-2);
      expect(deg).toBeLessThanOrEqual(2);
    }
  });

  it('splits seconds into fixed-width timer digit parts', () => {
    expect(formatTimerParts(25 * 60)).toEqual({
      minutesTens: '2',
      minutesOnes: '5',
      secondsTens: '0',
      secondsOnes: '0',
    });

    expect(formatTimerParts(59)).toEqual({
      minutesTens: '0',
      minutesOnes: '0',
      secondsTens: '5',
      secondsOnes: '9',
    });

    expect(formatTimerParts(-5)).toEqual({
      minutesTens: '0',
      minutesOnes: '0',
      secondsTens: '0',
      secondsOnes: '0',
    });
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(45)).toBe('45s');
    expect(formatDuration(1500)).toBe('25m');
    expect(formatDuration(1525)).toBe('25m 25s');
  });

  it('computes and formats focus scores per PRD/DESIGN rules', () => {
    expect(
      formatFocusScore({
        tracked: false,
        runningSeconds: 1500,
        distractedSeconds: 0,
      }),
    ).toBe('Not tracked');

    expect(
      formatFocusScore({
        tracked: true,
        runningSeconds: 0,
        distractedSeconds: 0,
      }),
    ).toBe('—');

    expect(
      calculateFocusScore({
        tracked: true,
        runningSeconds: 1000,
        distractedSeconds: 130,
      }),
    ).toBe(87);

    expect(
      formatFocusScore({
        tracked: true,
        runningSeconds: 1000,
        distractedSeconds: 130,
      }),
    ).toBe('87%');
  });
});
