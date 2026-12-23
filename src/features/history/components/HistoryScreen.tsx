import { useNavigationStore } from '@/app/store/navigationStore';
import { useHistoryStore } from '@/features/history/historyStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import { DoodleCard } from '@/shared/components/DoodleCard';
import { DownloadIcon, PlayIcon } from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import {
  formatDuration,
  formatFocusScore,
  formatSessionDate,
  getCardTilt,
} from '@/shared/utils/format';

export function HistoryScreen() {
  const sessions = useHistoryStore((s) => s.sessions);
  const downloadHistoryJson = useHistoryStore((s) => s.downloadHistoryJson);
  const setActiveTab = useNavigationStore((s) => s.setActiveTab);

  return (
    <section aria-labelledby="history-title" className="flex-1 flex flex-col gap-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1
            id="history-title"
            className="m-0 text-3xl sm:text-4xl text-[var(--ink-black)]"
            style={{ fontFamily: 'var(--font-marker)' }}
          >
            {STRINGS.history.title}
          </h1>
          <p className="m-0 text-lg text-[var(--ink-muted)]">
            {STRINGS.history.subtitle}
          </p>
        </div>

        <DoodleButton
          variant="secondary"
          disabled={sessions.length === 0}
          onClick={downloadHistoryJson}
        >
          <DownloadIcon width={18} height={18} />
          <span>{STRINGS.history.downloadHistory}</span>
        </DoodleButton>
      </div>

      {sessions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center gap-5">
          <DoodleCard className="p-8 max-w-md space-y-4">
            <p className="m-0 text-2xl font-bold text-[var(--ink-black)]">
              {STRINGS.history.emptyState}
            </p>
            <DoodleButton
              variant="primary"
              onClick={() => setActiveTab('timer')}
            >
              <PlayIcon width={18} height={18} />
              <span>{STRINGS.history.emptyAction}</span>
            </DoodleButton>
          </DoodleCard>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2"
          data-testid="history-grid"
        >
          {sessions.map((session, index) => {
            const totalDistractions = Object.values(
              session.distractionCounts,
            ).reduce((sum, n) => sum + n, 0);

            const score = formatFocusScore({
              tracked: session.tracked,
              runningSeconds: session.focusSeconds,
              distractedSeconds: session.distractedSeconds,
            });

            return (
              <DoodleCard
                key={session.id}
                tiltDeg={getCardTilt(index)}
                className="p-5 flex flex-col justify-between gap-4"
                data-testid="history-card"
              >
                <div className="space-y-1">
                  <p className="m-0 text-sm font-bold uppercase tracking-wide text-[var(--ink-muted)]">
                    {formatSessionDate(session.startedAt)}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="m-0 text-sm text-[var(--ink-muted)]">
                      {STRINGS.history.focusTimeLabel}
                    </p>
                    <p
                      className="m-0 text-2xl text-[var(--ink-black)]"
                      style={{ fontFamily: 'var(--font-marker)' }}
                    >
                      {formatDuration(session.focusSeconds)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="m-0 text-sm text-[var(--ink-muted)]">
                      {STRINGS.history.focusScoreLabel}
                    </p>
                    <p
                      className={`m-0 text-2xl ${
                        session.tracked
                          ? 'text-[var(--pen-green)]'
                          : 'text-[var(--ink-muted)]'
                      }`}
                      style={{ fontFamily: 'var(--font-marker)' }}
                    >
                      {score}
                    </p>
                  </div>
                </div>

                <p className="m-0 pt-2 border-t border-dashed border-[var(--paper-edge)] text-sm text-[var(--ink-muted)]">
                  {session.tracked
                    ? STRINGS.history.distractionsCount(totalDistractions)
                    : STRINGS.history.untrackedLabel}
                </p>
              </DoodleCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
