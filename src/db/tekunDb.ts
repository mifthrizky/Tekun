import Dexie, { type EntityTable } from 'dexie';
import type { DistractionEventRecord, SessionRecord } from '@/shared/types';

export class TekunDatabase extends Dexie {
  sessions!: EntityTable<SessionRecord, 'id'>;
  events!: EntityTable<DistractionEventRecord, 'id'>;

  constructor(name = 'tekun-db') {
    super(name);
    this.version(1).stores({
      sessions: '++id, startedAt, endedAt',
      events: '++id, sessionId, type, startedAt',
    });
  }
}

export const tekunDb = new TekunDatabase();
