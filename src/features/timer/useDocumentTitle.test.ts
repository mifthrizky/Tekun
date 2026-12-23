import { describe, expect, it } from 'vitest';
import { computeDocumentTitle } from '@/features/timer/useDocumentTitle';
import { STRINGS } from '@/shared/strings';

describe('computeDocumentTitle', () => {
  it('shows default app title when idle', () => {
    expect(
      computeDocumentTitle({
        phase: 'focus',
        runState: 'idle',
        remainingSeconds: 1500,
        activeAlert: null,
      }),
    ).toBe(STRINGS.app.documentTitle);
  });

  it('shows live countdown while focusing and during breaks', () => {
    expect(
      computeDocumentTitle({
        phase: 'focus',
        runState: 'running',
        remainingSeconds: 1499,
        activeAlert: null,
      }),
    ).toBe('24:59 · Focus — Tekun');

    expect(
      computeDocumentTitle({
        phase: 'short-break',
        runState: 'running',
        remainingSeconds: 299,
        activeAlert: null,
      }),
    ).toBe('04:59 · Break — Tekun');
  });

  it('surfaces active alerts and auto-paused state in the tab title', () => {
    expect(
      computeDocumentTitle({
        phase: 'focus',
        runState: 'running',
        remainingSeconds: 1452,
        activeAlert: { id: '1', type: 'phone_use', triggeredAt: 1 },
      }),
    ).toBe('⚠ Phone use · 24:12 — Tekun');

    expect(
      computeDocumentTitle({
        phase: 'focus',
        runState: 'auto-paused',
        remainingSeconds: 1452,
        activeAlert: { id: '2', type: 'out_of_frame', triggeredAt: 2 },
      }),
    ).toBe('⏸ Timer paused · 24:12 — Tekun');
  });
});
