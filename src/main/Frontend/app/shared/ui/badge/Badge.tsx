import type { ReactNode } from 'react';
import './badge.scss';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeVariant = 'solid' | 'soft' | 'outline';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  variant?: BadgeVariant;
  rounded?: boolean;
}

export function Badge({
  children,
  tone = 'neutral',
  variant = 'soft',
  rounded = true,
}: BadgeProps) {
  return (
    <span
      className={`ui-badge is-${tone} is-${variant} ${rounded ? 'is-rounded' : ''}`}
      role="status"
    >
      {children}
    </span>
  );
}
