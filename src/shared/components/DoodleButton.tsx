import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'accent-blue' | 'danger' | 'ghost';

interface DoodleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'doodle-box doodle-box--primary text-[var(--paper-bg)]',
  secondary: 'doodle-box text-[var(--ink-black)]',
  'accent-blue': 'doodle-box doodle-box--accent-blue text-[var(--pen-blue)]',
  danger: 'doodle-box doodle-box--accent-red text-[var(--pen-red)]',
  ghost: 'text-[var(--ink-black)] underline decoration-dashed underline-offset-4',
};

const sizeClasses = {
  sm: 'px-3.5 py-1.5 text-base',
  md: 'px-5 py-2.5 text-lg',
  lg: 'px-7 py-3 text-xl',
};

export function DoodleButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: DoodleButtonProps) {
  return (
    <button
      type={type}
      className={`btn inline-flex items-center justify-center gap-2 font-bold tracking-wide ${variantClasses[variant]} ${sizeClasses[size]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
