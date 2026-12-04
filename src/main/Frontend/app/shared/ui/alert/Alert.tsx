import type { ReactNode } from 'react';
import './alert.scss';

type AlertVariant = 'success' | 'warning' | 'error' | 'info';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
}

interface InlineAlertProps {
  variant?: AlertVariant;
  children: ReactNode;
}

export function Alert({ variant = 'info', title, children }: AlertProps) {
  return (
    <div className={`ui-alert is-${variant}`} role="alert">
      {title ? <p className="ui-alert__title">{title}</p> : null}
      <div className="ui-alert__content">{children}</div>
    </div>
  );
}

export function InlineAlert({ variant = 'info', children }: InlineAlertProps) {
  return (
    <span className={`ui-inline-alert is-${variant}`} role="status">
      {children}
    </span>
  );
}
