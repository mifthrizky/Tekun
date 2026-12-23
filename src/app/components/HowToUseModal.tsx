import { useEffect, useRef, useState } from 'react';
import { useOnboardingStore } from '@/app/store/onboardingStore';
import {
  ArrowLeftIcon,
  CameraOnIcon,
  CheckDoodleIcon,
  CloseIcon,
  PhoneAlertIcon,
  PlayIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';

const STEP_ICONS = [CameraOnIcon, PlayIcon, PhoneAlertIcon, CheckDoodleIcon];
const TOTAL_SLIDES = 2;

export function HowToUseModal() {
  const isOpen = useOnboardingStore((s) => s.isOpen);
  const dismissGuide = useOnboardingStore((s) => s.dismissGuide);
  const [slide, setSlide] = useState(0);
  const primaryRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSlide(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    primaryRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissGuide();
      } else if (event.key === 'ArrowRight') {
        setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
      } else if (event.key === 'ArrowLeft') {
        setSlide((s) => Math.max(0, s - 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dismissGuide]);

  if (!isOpen) {
    return null;
  }

  const startIndex = slide * 2;
  const visibleSteps = STRINGS.onboarding.steps.slice(
    startIndex,
    startIndex + 2,
  );
  const isLastSlide = slide === TOTAL_SLIDES - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2b2b2b]/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          dismissGuide();
        }
      }}
      data-testid="how-to-use-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-use-title"
        className="doodle-box tape w-full max-w-lg p-5 sm:p-7 flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="space-y-0.5">
            <h2
              id="how-to-use-title"
              className="m-0 text-2xl sm:text-3xl text-[var(--ink-black)] leading-tight"
              style={{ fontFamily: 'var(--font-marker)' }}
            >
              {STRINGS.onboarding.titlePrefix}{' '}
              <span className="highlight">{STRINGS.app.name}</span>
            </h2>
            <p className="m-0 text-base text-[var(--ink-muted)]">
              {STRINGS.onboarding.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={dismissGuide}
            aria-label={STRINGS.onboarding.closeLabel}
            className="btn p-1 rounded text-[var(--ink-muted)] hover:text-[var(--ink-black)] shrink-0"
          >
            <CloseIcon width={20} height={20} />
          </button>
        </div>

        {/* 2 compact steps for the active slide */}
        <ol className="m-0 p-0 list-none flex flex-col gap-3" data-testid="onboarding-slide">
          {visibleSteps.map((step, idx) => {
            const absoluteIdx = startIndex + idx;
            const Icon = STEP_ICONS[absoluteIdx] ?? CheckDoodleIcon;
            return (
              <li
                key={step.title}
                className="flex items-start gap-3 p-3 rounded-lg border-2 border-dashed border-[var(--paper-edge)] bg-[var(--paper-bg)]/60"
              >
                <span
                  className="shrink-0 w-7 h-7 rounded-full border-2 border-[var(--ink-black)] bg-[var(--paper-card)] flex items-center justify-center text-[var(--pen-blue)] mt-0.5"
                  aria-hidden="true"
                >
                  <Icon width={16} height={16} />
                </span>
                <div className="space-y-0.5">
                  <p className="m-0 text-base sm:text-lg font-bold text-[var(--ink-black)] leading-snug">
                    {absoluteIdx + 1}. {step.title}
                  </p>
                  <p className="m-0 text-sm sm:text-base text-[var(--ink-muted)] leading-snug">
                    {step.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Privacy note */}
        <p className="m-0 px-3.5 py-2 rounded-lg bg-[var(--sticky-yellow)] border-2 border-[var(--ink-black)] text-sm sm:text-base font-bold text-[var(--ink-black)]">
          {STRINGS.onboarding.privacyCallout}
        </p>

        {/* Compact slide navigation footer */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            {slide > 0 ? (
              <button
                type="button"
                onClick={() => setSlide((s) => Math.max(0, s - 1))}
                className="btn doodle-box px-3.5 py-1.5 text-base font-bold text-[var(--ink-black)] inline-flex items-center gap-1.5"
              >
                <ArrowLeftIcon width={16} height={16} />
                <span>{STRINGS.onboarding.back}</span>
              </button>
            ) : (
              <span className="text-sm font-bold text-[var(--ink-muted)]">
                {STRINGS.onboarding.stepCounter(slide + 1, TOTAL_SLIDES)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Slide indicator dots */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: TOTAL_SLIDES }, (_, i) => (
                <span
                  key={i}
                  className={`inline-block w-2.5 h-2.5 rounded-full border-2 border-[var(--ink-black)] ${
                    i === slide
                      ? 'bg-[var(--ink-black)]'
                      : 'bg-[var(--paper-bg)]'
                  }`}
                />
              ))}
            </div>

            {!isLastSlide ? (
              <button
                ref={primaryRef}
                type="button"
                onClick={() => setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1))}
                className="btn doodle-box doodle-box--primary text-[var(--paper-bg)] px-5 py-2 text-base font-bold tracking-wide inline-flex items-center gap-1.5"
              >
                <span>{STRINGS.onboarding.next}</span>
                <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                ref={primaryRef}
                type="button"
                onClick={dismissGuide}
                className="btn doodle-box doodle-box--primary text-[var(--paper-bg)] px-5 py-2 text-base font-bold tracking-wide inline-flex items-center gap-2"
              >
                <PlayIcon width={16} height={16} />
                <span>{STRINGS.onboarding.gotIt}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
