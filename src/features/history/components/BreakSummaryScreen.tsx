import { useNavigationStore } from '@/app/store/navigationStore';
import { CameraStatusBadge } from '@/features/camera/components/CameraStatusBadge';
import { useHistoryStore } from '@/features/history/historyStore';
import { TimerDigits } from '@/features/timer/components/TimerDigits';
import { useTimerStore } from '@/features/timer/timerStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import { DoodleCard } from '@/shared/components/DoodleCard';
import {
  EyesClosedIcon,
  LookingAwayIcon,
  OutOfFrameIcon,
  PauseIcon,
  PhoneAlertIcon,
  PlayIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import type { DistractionType } from '@/shared/types';
import { formatDuration, formatFocusScore } from '@/shared/utils/format';

const DISTRACTION_ROWS: { type: DistractionType; label: string }[] = [
  { type: 'out_of_frame', label: STRINGS.alerts.types.out_of_frame.label },
  { type: 'phone_use', label: STRINGS.alerts.types.phone_use.label },
  { type: 'looking_away', label: STRINGS.alerts.types.looking_away.label },
  { type: 'eyes_closed', label: STRINGS.alerts.types.eyes_closed.label },
];

function DistractionSmallIcon({ type }: { type: DistractionType }) {
  switch (type) {
    case 'out_of_frame':
      return <OutOfFrameIcon width={16} height={16} />;
    case 'phone_use':
      return <PhoneAlertIcon width={16} height={16} />;
    case 'looking_away':
      return <LookingAwayIcon width={16} height={16} />;
    case 'eyes_closed':
      return <EyesClosedIcon width={16} height={16} />;
  }
}

export function BreakSummaryScreen() {
  const goToTimerScreen = useNavigationStore((s) => s.goToTimerScreen);
  const lastSummary = useHistoryStore((s) => s.lastSummary);

  const phase = useTimerStore((s) => s.phase);
  const remainingSeconds = useTimerStore((s) => s.remainingSeconds);
  const runState = useTimerStore((s) => s.runState);
  const startBreakTimer = useTimerStore((s) => s.startBreakTimer);
  const pause = useTimerStore((s) => s.pause);
  const resume = useTimerStore((s) => s.resume);
  const startNextFocus = useTimerStore((s) => s.startNextFocus);

  const isLongBreak =
    lastSummary?.nextBreakType === 'long-break' || phase === 'long-break';

  const summary = lastSummary ?? {
    startedAt: Date.now(),
    endedAt: Date.now(),
    plannedSeconds: 1500,
    focusSeconds: 0,
    tracked: true,
    distractedSeconds: 0,
    distractionCounts: {
      out_of_frame: 0,
      phone_use: 0,
      looking_away: 0,
      eyes_closed: 0,
    },
    nextBreakType: isLongBreak ? 'long-break' : 'short-break',
  };

  const scoreText = formatFocusScore({
    tracked: summary.tracked,
    runningSeconds: summary.focusSeconds,
    distractedSeconds: summary.distractedSeconds,
  });

  const totalDistractions = Object.values(summary.distractionCounts).reduce(
    (sum, n) => sum + n,
    0,
  );

  return (
    <section
      aria-labelledby="break-summary-title"
      className="flex-1 flex flex-col gap-8"
    >
      {/* Break header + explicit Camera off status */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1
            id="break-summary-title"
            className="m-0 text-3xl sm:text-4xl text-[var(--pen-blue)]"
            style={{ fontFamily: 'var(--font-marker)' }}
          >
            {isLongBreak
              ? STRINGS.summary.titleLongBreak
              : STRINGS.summary.titleShortBreak}
          </h1>
          <p className="m-0 text-lg text-[var(--ink-muted)]">
            {STRINGS.summary.subtitle}
          </p>
        </div>

        <CameraStatusBadge status="off" />
      </div>

      {/* Break countdown panel (unrotated) */}
      <div className="flex flex-wrap items-center justify-between gap-6 py-4 px-6 rounded-lg border-2 border-dashed border-[var(--pen-blue)] bg-[var(--paper-bg)]/60">
        <div className="flex items-center gap-5 flex-wrap">
          <span className="text-xl font-bold text-[var(--pen-blue)]">
            {isLongBreak
              ? STRINGS.focus.phaseLongBreak
              : STRINGS.focus.phaseShortBreak}
          </span>
          <TimerDigits seconds={remainingSeconds} size="md" tone="blue" />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {runState === 'idle' && (
            <DoodleButton variant="accent-blue" onClick={() => startBreakTimer()}>
              <PlayIcon width={18} height={18} />
              <span>{STRINGS.summary.startBreak}</span>
            </DoodleButton>
          )}
          {runState === 'running' && (
            <DoodleButton variant="accent-blue" onClick={() => pause()}>
              <PauseIcon width={18} height={18} />
              <span>{STRINGS.summary.pauseBreak}</span>
            </DoodleButton>
          )}
          {runState === 'paused' && (
            <DoodleButton variant="accent-blue" onClick={() => resume()}>
              <PlayIcon width={18} height={18} />
              <span>{STRINGS.summary.resumeBreak}</span>
            </DoodleButton>
          )}
        </div>
      </div>

      {/* Three taped summary cards with fixed slight rotations (-2deg..2deg) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3">
        <DoodleCard
          taped
          tiltDeg={-1.4}
          className="p-6 flex flex-col justify-between gap-3"
          data-testid="summary-card-time"
        >
          <p className="m-0 text-base uppercase tracking-wider font-bold text-[var(--ink-muted)]">
            {STRINGS.summary.focusTimeCard}
          </p>
          <p
            className="m-0 text-4xl text-[var(--ink-black)]"
            style={{ fontFamily: 'var(--font-marker)' }}
          >
            {formatDuration(summary.focusSeconds)}
          </p>
        </DoodleCard>

        <DoodleCard
          taped
          tiltDeg={1.2}
          className="p-6 flex flex-col gap-3"
          data-testid="summary-card-distractions"
        >
          <p className="m-0 text-base uppercase tracking-wider font-bold text-[var(--ink-muted)]">
            {STRINGS.summary.distractionsCard}
          </p>

          {!summary.tracked ? (
            <p className="m-0 text-base text-[var(--ink-muted)]">
              {STRINGS.summary.trackingOffNote}
            </p>
          ) : totalDistractions === 0 ? (
            <p className="m-0 text-lg font-bold text-[var(--pen-green)]">
              {STRINGS.summary.noDistractions}
            </p>
          ) : (
            <ul className="m-0 p-0 list-none space-y-1.5 text-base">
              {DISTRACTION_ROWS.map((row) => (
                <li
                  key={row.type}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 text-[var(--ink-black)]">
                    <DistractionSmallIcon type={row.type} />
                    <span>{row.label}</span>
                  </span>
                  <span className="font-bold">
                    {summary.distractionCounts[row.type]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DoodleCard>

        <DoodleCard
          taped
          tiltDeg={-0.9}
          tone={summary.tracked && summary.focusSeconds > 0 ? 'green' : 'paper'}
          className="p-6 flex flex-col justify-between gap-3"
          data-testid="summary-card-score"
        >
          <p className="m-0 text-base uppercase tracking-wider font-bold text-[var(--ink-muted)]">
            {STRINGS.summary.focusScoreCard}
          </p>
          <p
            className={`m-0 text-4xl ${
              summary.tracked && summary.focusSeconds > 0
                ? 'text-[var(--pen-green)]'
                : 'text-[var(--ink-muted)]'
            }`}
            style={{ fontFamily: 'var(--font-marker)' }}
          >
            {scoreText}
          </p>
        </DoodleCard>
      </div>

      {/* Bottom next-step actions */}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <DoodleButton variant="primary" size="lg" onClick={startNextFocus}>
          <PlayIcon width={20} height={20} />
          <span>{STRINGS.summary.skipToNextFocus}</span>
        </DoodleButton>

        <DoodleButton
          variant="secondary"
          size="md"
          onClick={() => goToTimerScreen('home')}
        >
          {STRINGS.summary.backToHome}
        </DoodleButton>
      </div>
    </section>
  );
}
