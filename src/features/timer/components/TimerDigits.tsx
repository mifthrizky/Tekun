import { formatTimerParts } from '@/shared/utils/format';

interface TimerDigitsProps {
  seconds: number;
  size?: 'lg' | 'md';
  tone?: 'ink' | 'blue';
}

/**
 * Large marker-font timer readout.
 * - Each digit sits in a fixed-width box so numbers never jump horizontally.
 * - Deliberately has NO SVG filter, NO rotation, and NO idle animation
 *   to keep digits crisp and preserve CPU for on-device ML models.
 */
export function TimerDigits({
  seconds,
  size = 'lg',
  tone = 'ink',
}: TimerDigitsProps) {
  const parts = formatTimerParts(seconds);
  const fullLabel = `${parts.minutesTens}${parts.minutesOnes}:${parts.secondsTens}${parts.secondsOnes}`;

  const sizeClass =
    size === 'lg'
      ? 'text-6xl sm:text-7xl md:text-8xl leading-none'
      : 'text-4xl sm:text-5xl leading-none';

  const toneClass =
    tone === 'blue' ? 'text-[var(--pen-blue)]' : 'text-[var(--ink-black)]';

  const digitBoxClass = 'inline-flex justify-center w-[0.72em]';

  return (
    <div
      role="timer"
      aria-label={`Time remaining ${fullLabel}`}
      data-testid="timer-digits"
      className={`inline-flex items-baseline select-none ${sizeClass} ${toneClass}`}
      style={{ fontFamily: 'var(--font-marker)' }}
    >
      <span className={digitBoxClass} data-testid="timer-digit">
        {parts.minutesTens}
      </span>
      <span className={digitBoxClass} data-testid="timer-digit">
        {parts.minutesOnes}
      </span>
      <span className="inline-flex justify-center w-[0.38em]" aria-hidden="true">
        :
      </span>
      <span className={digitBoxClass} data-testid="timer-digit">
        {parts.secondsTens}
      </span>
      <span className={digitBoxClass} data-testid="timer-digit">
        {parts.secondsOnes}
      </span>
    </div>
  );
}
