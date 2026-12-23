import {
  CameraBlockedIcon,
  CameraOffIcon,
  CameraOnIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import type { CameraStatus } from '@/shared/types';

interface CameraStatusBadgeProps {
  status: CameraStatus;
}

const STATUS_META: Record<
  CameraStatus,
  {
    textClass: string;
    borderClass: string;
    dotClass: string;
    label: string;
  }
> = {
  on: {
    textClass: 'text-[var(--pen-green)]',
    borderClass: 'border-[var(--pen-green)]',
    dotClass: 'bg-[var(--pen-green)]',
    label: STRINGS.focus.cameraStatus.on,
  },
  off: {
    textClass: 'text-[var(--ink-muted)]',
    borderClass: 'border-[var(--ink-muted)]',
    dotClass: 'bg-[var(--ink-muted)]',
    label: STRINGS.focus.cameraStatus.off,
  },
  blocked: {
    textClass: 'text-[var(--pen-red)]',
    borderClass: 'border-[var(--pen-red)]',
    dotClass: 'bg-[var(--pen-red)]',
    label: STRINGS.focus.cameraStatus.blocked,
  },
};

export function CameraStatusBadge({ status }: CameraStatusBadgeProps) {
  const meta = STATUS_META[status];

  return (
    <div
      data-testid="camera-status-badge"
      data-status={status}
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 bg-[var(--paper-card)] text-base font-bold ${meta.textClass} ${meta.borderClass}`}
    >
      {status === 'on' && <CameraOnIcon width={18} height={18} />}
      {status === 'off' && <CameraOffIcon width={18} height={18} />}
      {status === 'blocked' && <CameraBlockedIcon width={18} height={18} />}
      <span
        className={`inline-block w-2 h-2 rounded-full ${meta.dotClass}`}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </div>
  );
}
