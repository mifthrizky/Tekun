import { create } from 'zustand';
import {
  sessionRepository,
  type NewDistractionEvent,
} from '@/db/sessionRepository';
import type { SessionRecord, SessionSummary } from '@/shared/types';

interface HistoryState {
  sessions: SessionRecord[];
  lastSummary: SessionSummary | null;
  isLoaded: boolean;

  loadFromDb: () => Promise<void>;
  recordCompletedSession: (
    summary: SessionSummary,
    events?: NewDistractionEvent[],
  ) => Promise<SessionRecord>;
  setLastSummary: (summary: SessionSummary | null) => void;
  seedSampleSessions: () => Promise<void>;
  clearSessions: () => Promise<void>;
  downloadHistoryJson: () => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  sessions: [],
  lastSummary: null,
  isLoaded: false,

  loadFromDb: async () => {
    try {
      const sessions = await sessionRepository.listSessions();
      set({ sessions, isLoaded: true });
    } catch {
      set({ isLoaded: true });
    }
  },

  recordCompletedSession: async (summary, events = []) => {
    set({ lastSummary: summary });
    try {
      const saved = await sessionRepository.saveCompletedSession(
        summary,
        events,
      );
      set((state) => ({
        sessions: [saved, ...state.sessions.filter((s) => s.id !== saved.id)],
      }));
      return saved;
    } catch {
      // Fallback to in-memory record if IndexedDB is unavailable
      const fallbackId =
        get().sessions.length > 0
          ? Math.max(...get().sessions.map((s) => s.id)) + 1
          : 1;
      const fallback: SessionRecord = {
        id: fallbackId,
        startedAt: summary.startedAt,
        endedAt: summary.endedAt,
        plannedSeconds: summary.plannedSeconds,
        focusSeconds: summary.focusSeconds,
        tracked: summary.tracked,
        distractedSeconds: summary.distractedSeconds,
        distractionCounts: { ...summary.distractionCounts },
      };
      set((state) => ({ sessions: [fallback, ...state.sessions] }));
      return fallback;
    }
  },

  setLastSummary: (lastSummary) => set({ lastSummary }),

  seedSampleSessions: async () => {
    try {
      const sessions = await sessionRepository.seedSampleData();
      set({ sessions, isLoaded: true });
    } catch {
      // Ignore if IndexedDB is unavailable
    }
  },

  clearSessions: async () => {
    try {
      await sessionRepository.clearAllSessions();
    } catch {
      // Ignore if IndexedDB is unavailable
    }
    set({ sessions: [] });
  },

  downloadHistoryJson: async () => {
    const { sessions } = get();
    if (sessions.length === 0) return;

    let payload;
    try {
      payload = await sessionRepository.getExportPayload();
    } catch {
      payload = {
        app: 'Tekun' as const,
        version: 1 as const,
        exportedAt: new Date().toISOString(),
        sessions,
        events: [],
      };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tekun-history-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  },
}));
