import {
  CloseIcon,
  EyesClosedIcon,
  LookingAwayIcon,
  OutOfFrameIcon,
  PhoneAlertIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import type { ActiveAlert, DistractionType } from '@/shared/types';

interface AlertStickyNoteProps {
  alert: ActiveAlert | null;
  onDismiss?: () => void;
}

function AlertIcon({ type }: { type: DistractionType }) {
  switch (type) {
    case 'out_of_frame':
      return <OutOfFrameIcon width={22} height={22} />;
    case 'phone_use':
      return <PhoneAlertIcon width={22} height={22} />;
    case 'looking_away':
      return <LookingAwayIcon width={22} height={22} />;
    case 'eyes_closed':
      return <EyesClosedIcon width={22} height={22} />;
  }
}

export function AlertStickyNote({ alert, onDismiss }: AlertStickyNoteProps) {
  const copy = alert ? STRINGS.alerts.types[alert.type] : null;
  const isUrgent =
    alert?.type === 'out_of_frame' || alert?.type === 'phone_use';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={STRINGS.alerts.regionLabel}
      className="min-h-[76px] flex items-center justify-center"
    >
      {alert && copy && (
        <div
          data-testid="alert-sticky-note"
          data-alert-type={alert.type}
          className="doodle-box doodle-box--sticky w-full max-w-xl px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 shrink-0 ${
                isUrgent ? 'text-[var(--pen-red)]' : 'text-[var(--pen-blue)]'
              }`}
            >
              <AlertIcon type={alert.type} />
            </span>
            <div>
              <p
                className={`m-0 text-sm uppercase tracking-wider font-bold ${
                  isUrgent ? 'text-[var(--pen-red)]' : 'text-[var(--pen-blue)]'
                }`}
              >
                {copy.label}
              </p>
              <p className="m-0 text-lg font-bold text-[var(--ink-black)]">
                {copy.message}
              </p>
            </div>
          </div>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={STRINGS.alerts.dismiss}
              className="btn p-1.5 rounded text-[var(--ink-muted)] hover:text-[var(--ink-black)] shrink-0"
            >
              <CloseIcon width={18} height={18} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
