import type { HTMLAttributes, ReactNode } from 'react';

interface DoodleCardProps extends HTMLAttributes<HTMLDivElement> {
  taped?: boolean;
  tiltDeg?: number;
  tone?: 'paper' | 'sticky' | 'blue' | 'red' | 'green';
  children: ReactNode;
}

const toneClasses = {
  paper: '',
  sticky: 'doodle-box--sticky',
  blue: 'doodle-box--accent-blue',
  red: 'doodle-box--accent-red',
  green: 'doodle-box--accent-green',
};

export function DoodleCard({
  taped = false,
  tiltDeg,
  tone = 'paper',
  className = '',
  style,
  children,
  ...rest
}: DoodleCardProps) {
  const combinedStyle =
    tiltDeg !== undefined
      ? { ...style, transform: `rotate(${tiltDeg}deg)` }
      : style;

  return (
    <div
      className={`doodle-box ${toneClasses[tone]} ${taped ? 'tape' : ''} ${className}`.trim()}
      style={combinedStyle}
      {...rest}
    >
      {children}
    </div>
  );
}
