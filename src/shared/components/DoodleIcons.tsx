import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const baseProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function CameraOnIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M3 8.5C3 7.4 4 6.5 5.2 6.5h9.6c1.2 0 2.2.9 2.2 2v7c0 1.1-1 2-2.2 2H5.2c-1.2 0-2.2-.9-2.2-2v-7Z" />
      <path d="m17 10.2 4-2.2v8l-4-2.2" />
      <circle cx="9.8" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CameraOffIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M10.5 6.5h4.3c1.2 0 2.2.9 2.2 2v4.1" />
      <path d="M14.8 17.5H5.2c-1.2 0-2.2-.9-2.2-2v-7c0-.9.6-1.7 1.5-1.9" />
      <path d="m17 10.2 4-2.2v8l-2.1-1.2" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function CameraBlockedIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckDoodleIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4.5 12.8 9.6 17.5 19.5 6.5" />
    </svg>
  );
}

export function CirclePendingIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="12" r="7.5" strokeDasharray="4 3" />
    </svg>
  );
}

export function PhoneAlertIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <rect x="7" y="3" width="10" height="18" rx="2.2" />
      <path d="M11 17.5h2" />
    </svg>
  );
}

export function OutOfFrameIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 19.5c1.3-3.2 4-4.8 6.5-4.8s5.2 1.6 6.5 4.8" />
      <path d="M4 4l16 16" />
    </svg>
  );
}

export function LookingAwayIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="15" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function EyesClosedIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M3 11c2.2 3.2 5.4 4.5 9 4.5s6.8-1.3 9-4.5" />
      <path d="m7 14.3-1.3 2.5" />
      <path d="m12 15.5v3" />
      <path d="m17 14.3 1.3 2.5" />
    </svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M12 4v11" />
      <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

export function SoundOnIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4 9.5h4l5-4v13l-5-4H4v-5Z" />
      <path d="M16.5 9c1.2 1.5 1.2 4.5 0 6" />
      <path d="M19.2 6.8c2.2 2.8 2.2 7.6 0 10.4" />
    </svg>
  );
}

export function SoundOffIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4 9.5h4l5-4v13l-5-4H4v-5Z" />
      <path d="m16.5 9.5 4 5" />
      <path d="m20.5 9.5-4 5" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M7 5.5 19 12 7 18.5v-13Z" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M8 5.5v13" />
      <path d="M16 5.5v13" />
    </svg>
  );
}

export function ResetIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4.5 10.5A7.5 7.5 0 1 1 6 16.5" />
      <path d="M4.5 5.5v5h5" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function HelpCircleIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.1-2.5 3.6" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
