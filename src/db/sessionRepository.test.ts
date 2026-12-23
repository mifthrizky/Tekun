import { beforeEach, describe, expect, it } from 'vitest';
import { createSessionRepository } from '@/db/sessionRepository';
import { TekunDatabase } from '@/db/tekunDb';
import type { SessionSummary } from '@/shared/types';

describe('sessionRepository (Dexie / IndexedDB)', () => {
  let db: TekunDatabase;
  let repo: ReturnType<typeof createSessionRepository>;

  beforeEach(async () => {
    db = new TekunDatabase(`tekun-test-${Math.random().toString(36).slice(2)}`);
    repo = createSessionRepository(db);
    await repo.clearAllSessions();
  });

  it('saves completed sessions with linked distraction events and lists newest first', async () => {
    const first: SessionSummary = {
      startedAt: 1_000_000,
      endedAt: 2_500_000,
      plannedSeconds: 1500,
      focusSeconds: 1500,
      tracked: true,
      distractedSeconds: 30,
      distractionCounts: {
        out_of_frame: 0,
        phone_use: 1,
        looking_away: 0,
        eyes_closed: 0,
      },
      nextBreakType: 'short-break',
    };

    const second: SessionSummary = {
      startedAt: 5_000_000,
      endedAt: 6_200_000,
      plannedSeconds: 1500,
      focusSeconds: 1200,
      tracked: false,
      distractedSeconds: 0,
      distractionCounts: {
        out_of_frame: 0,
        phone_use: 0,
        looking_away: 0,
        eyes_closed: 0,
      },
      nextBreakType: 'short-break',
    };

    const savedFirst = await repo.saveCompletedSession(first, [
      { type: 'phone_use', startedAt: 1_400_000, durationSeconds: 30 },
    ]);
    const savedSecond = await repo.saveCompletedSession(second, []);

    const sessions = await repo.listSessions();
    expect(sessions.map((s) => s.id)).toEqual([savedSecond.id, savedFirst.id]);

    const firstEvents = await repo.listEventsForSession(savedFirst.id);
    expect(firstEvents).toHaveLength(1);
    expect(firstEvents[0]).toMatchObject({
      sessionId: savedFirst.id,
      type: 'phone_use',
      durationSeconds: 30,
    });
  });

  it('exports both sessions and events in JSON export payload and clears cleanly', async () => {
    await repo.seedSampleData(10_000_000);
    const payload = await repo.getExportPayload();

    expect(payload.app).toBe('Tekun');
    expect(payload.version).toBe(1);
    expect(payload.sessions.length).toBe(3);
    expect(payload.events.length).toBe(3);

    await repo.clearAllSessions();
    const afterClear = await repo.getExportPayload();
    expect(afterClear.sessions).toHaveLength(0);
    expect(afterClear.events).toHaveLength(0);
  });
});
