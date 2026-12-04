import './route-loading.scss';

interface RouteLoadingProps {
  isVisible: boolean;
  label?: string;
}

export function RouteLoading({ isVisible, label = 'Cargando vista...' }: RouteLoadingProps) {
  return (
    <div className={`route-loading ${isVisible ? 'is-visible' : ''}`} aria-hidden={!isVisible}>
      <div className="route-loading__panel" role="status" aria-live="polite">
        <span className="route-loading__spinner" />
        <p>{label}</p>
      </div>
    </div>
  );
}
