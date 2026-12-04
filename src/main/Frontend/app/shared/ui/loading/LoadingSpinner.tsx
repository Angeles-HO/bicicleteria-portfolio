import './loading-spinner.scss';

export type LoadingSpinnerSize = 'sm' | 'md' | 'lg';

interface LoadingSpinnerProps {
  size?: LoadingSpinnerSize;
  label?: string;
  centered?: boolean;
}

export function LoadingSpinner({
  size = 'md',
  label = 'Cargando...',
  centered = false,
}: LoadingSpinnerProps) {
  return (
    <div
      className={`ui-loading-spinner ${centered ? 'is-centered' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className={`ui-loading-spinner__circle is-${size}`} aria-hidden="true" />
      <span className="ui-loading-spinner__label">{label}</span>
    </div>
  );
}
