import type { KeyboardEvent, ReactNode } from 'react';
import { useNavigationStore } from '@/app/store/navigationStore';
import { useOnboardingStore } from '@/app/store/onboardingStore';
import { useTimerStore } from '@/features/timer/timerStore';
import { HelpCircleIcon } from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import type { NavTab } from '@/shared/types';
import { formatTimerParts } from '@/shared/utils/format';

interface NotebookShellProps {
  children: ReactNode;
}

const TABS: { id: NavTab; label: string }[] = [
  { id: 'timer', label: STRINGS.nav.timer },
  { id: 'history', label: STRINGS.nav.history },
  { id: 'settings', label: STRINGS.nav.settings },
];

const SPIRAL_HOLES = Array.from({ length: 10 }, (_, idx) => idx);

export function NotebookShell({ children }: NotebookShellProps) {
  const activeTab = useNavigationStore((s) => s.activeTab);
  const setActiveTab = useNavigationStore((s) => s.setActiveTab);
  const openGuide = useOnboardingStore((s) => s.openGuide);
  const runState = useTimerStore((s) => s.runState);
  const remainingSeconds = useTimerStore((s) => s.remainingSeconds);

  const isTimerLive = runState === 'running' || runState === 'auto-paused';
  const parts = formatTimerParts(remainingSeconds);
  const miniTime = `${parts.minutesTens}${parts.minutesOnes}:${parts.secondsTens}${parts.secondsOnes}`;

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = TABS[(idx + 1) % TABS.length];
      setActiveTab(next.id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length];
      setActiveTab(prev.id);
    }
  };

  return (
    <div className="min-h-screen px-3 py-4 sm:px-6 sm:py-8 flex flex-col items-center">
      <div className="w-full max-w-5xl flex flex-col flex-1">
        {/* Top Notebook Index Tabs */}
        <header className="flex items-end justify-between pl-4 sm:pl-16 pr-2 gap-3">
          <nav
            role="tablist"
            aria-label={STRINGS.nav.tabListLabel}
            className="flex items-end gap-1.5 sm:gap-2.5"
          >
            {TABS.map((tab, idx) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`index-tab px-4 sm:px-6 py-2 text-base sm:text-lg font-bold tracking-wide inline-flex items-center gap-2 ${
                    isSelected
                      ? 'text-[var(--ink-black)] -mb-[2px] pb-2.5 z-10'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-black)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'timer' && isTimerLive && activeTab !== 'timer' && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold border border-[var(--pen-green)] text-[var(--pen-green)] bg-[var(--paper-bg)]"
                      aria-label={`${STRINGS.nav.liveSessionBadge}: ${miniTime}`}
                    >
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--pen-green)]"
                        aria-hidden="true"
                      />
                      <span>{miniTime}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 pb-1.5">
            <button
              type="button"
              onClick={openGuide}
              className="btn inline-flex items-center gap-1.5 px-2.5 py-1 text-sm sm:text-base font-bold text-[var(--pen-blue)] hover:underline decoration-dashed underline-offset-4"
            >
              <HelpCircleIcon width={18} height={18} />
              <span>{STRINGS.onboarding.openButton}</span>
            </button>

            <span
              className="hidden sm:inline-block text-lg tracking-wider select-none"
              style={{ fontFamily: 'var(--font-marker)' }}
              aria-hidden="true"
            >
              {STRINGS.app.name}
            </span>
          </div>
        </header>

        {/* Main Notebook Sheet */}
        <div className="notebook-page doodle-box flex-1 flex flex-col min-h-[540px]">
          {/* Decorative notebook margin line & spiral punches (desktop) */}
          <div
            className="hidden sm:block notebook-margin-line"
            aria-hidden="true"
          />
          <div
            className="hidden sm:flex flex-col justify-between py-10 absolute left-3 top-0 bottom-0 pointer-events-none"
            aria-hidden="true"
          >
            {SPIRAL_HOLES.map((hole) => (
              <span
                key={hole}
                className="w-4 h-4 rounded-full border-2 border-[var(--ink-black)] bg-[var(--paper-bg)] inline-block opacity-70"
              />
            ))}
          </div>

          <main
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="flex-1 px-5 py-6 sm:pl-20 sm:pr-10 sm:py-9 flex flex-col"
          >
            {children}
          </main>

          {/* Privacy Footer + subtle creator signature */}
          <footer className="px-5 py-3.5 sm:pl-20 sm:pr-10 border-t-2 border-dashed border-[var(--paper-edge)] text-sm sm:text-base text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="m-0">{STRINGS.app.footer}</p>
            <p className="m-0">
              {STRINGS.app.builtByPrefix}{' '}
              <a
                href={STRINGS.app.authorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--pen-blue)] font-bold underline decoration-dashed underline-offset-4 hover:opacity-80"
              >
                {STRINGS.app.authorName}
              </a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
