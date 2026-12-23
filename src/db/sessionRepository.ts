import { tekunDb, type TekunDatabase } from '@/db/tekunDb';
import type {
  DistractionEventRecord,
  SessionRecord,
  SessionSummary,
} from '@/shared/types';

export type NewDistractionEvent = Omit<DistractionEventRecord, 'id' | 'sessionId'>;

export interface TekunHistoryExport {
  app: 'Tekun';
  version: 1;
  exportedAt: string;
  sessions: SessionRecord[];
  events: DistractionEventRecord[];
}

export function createSessionRepository(db: TekunDatabase = tekunDb) {
  return {
    async saveCompletedSession(
      summary: SessionSummary,
      events: NewDistractionEvent[],
    ): Promise<SessionRecord> {
      return db.transaction('rw', db.sessions, db.events, async () => {
        const recordWithoutId: Omit<SessionRecord, 'id'> = {
          startedAt: summary.startedAt,
          endedAt: summary.endedAt,
          plannedSeconds: summary.plannedSeconds,
          focusSeconds: summary.focusSeconds,
          tracked: summary.tracked,
          distractedSeconds: summary.distractedSeconds,
          distractionCounts: { ...summary.distractionCounts },
        };

        const sessionId = (await db.sessions.add(
          recordWithoutId as SessionRecord,
        )) as number;

        if (events.length > 0) {
          const eventRows: DistractionEventRecord[] = events.map((ev) => ({
            sessionId,
            type: ev.type,
            startedAt: ev.startedAt,
            durationSeconds: ev.durationSeconds,
          }));
          await db.events.bulkAdd(eventRows);
        }

        return {
          id: sessionId,
          ...recordWithoutId,
        };
      });
    },

    async listSessions(): Promise<SessionRecord[]> {
      return db.sessions.orderBy('startedAt').reverse().toArray();
    },

    async listEventsForSession(
      sessionId: number,
    ): Promise<DistractionEventRecord[]> {
      return db.events.where('sessionId').equals(sessionId).sortBy('startedAt');
    },

    async getExportPayload(): Promise<TekunHistoryExport> {
      const [sessions, events] = await Promise.all([
        db.sessions.orderBy('startedAt').reverse().toArray(),
        db.events.orderBy('startedAt').toArray(),
      ]);

      return {
        app: 'Tekun',
        version: 1,
        exportedAt: new Date().toISOString(),
        sessions,
        events,
      };
    },

    async clearAllSessions(): Promise<void> {
      await db.transaction('rw', db.sessions, db.events, async () => {
        await db.events.clear();
        await db.sessions.clear();
      });
    },

    async seedSampleData(nowMs = Date.now()): Promise<SessionRecord[]> {
      await this.clearAllSessions();

      const samples: Array<{
        summary: SessionSummary;
        events: NewDistractionEvent[];
      }> = [
        {
          summary: {
            startedAt: nowMs - 1000 * 60 * 60 * 50,
            endedAt: nowMs - 1000 * 60 * 60 * 50 + 1200 * 1000,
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
          },
          events: [],
        },
        {
          summary: {
            startedAt: nowMs - 1000 * 60 * 60 * 26,
            endedAt: nowMs - 1000 * 60 * 60 * 26 + 1500 * 1000,
            plannedSeconds: 1500,
            focusSeconds: 1500,
            tracked: true,
            distractedSeconds: 45,
            distractionCounts: {
              out_of_frame: 0,
              phone_use: 0,
              looking_away: 1,
              eyes_closed: 0,
            },
            nextBreakType: 'short-break',
          },
          events: [
            {
              type: 'looking_away',
              startedAt: nowMs - 1000 * 60 * 60 * 26 + 600 * 1000,
              durationSeconds: 45,
            },
          ],
        },
        {
          summary: {
            startedAt: nowMs - 1000 * 60 * 60 * 2,
            endedAt: nowMs - 1000 * 60 * 60 * 2 + 1500 * 1000,
            plannedSeconds: 1500,
            focusSeconds: 1500,
            tracked: true,
            distractedSeconds: 120,
            distractionCounts: {
              out_of_frame: 0,
              phone_use: 1,
              looking_away: 1,
              eyes_closed: 0,
            },
            nextBreakType: 'short-break',
          },
          events: [
            {
              type: 'phone_use',
              startedAt: nowMs - 1000 * 60 * 60 * 2 + 420 * 1000,
              durationSeconds: 75,
            },
            {
              type: 'looking_away',
              startedAt: nowMs - 1000 * 60 * 60 * 2 + 980 * 1000,
              durationSeconds: 45,
            },
          ],
        },
      ];

      for (const sample of samples) {
        await this.saveCompletedSession(sample.summary, sample.events);
      }

      return this.listSessions();
    },
  };
}

export const sessionRepository = createSessionRepository();
