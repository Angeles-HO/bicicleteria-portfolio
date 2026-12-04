import './loading-skeleton.scss';

interface LoadingSkeletonProps {
  lines?: number;
  withAvatar?: boolean;
}

export function LoadingSkeleton({ lines = 3, withAvatar = false }: LoadingSkeletonProps) {
  return (
    <div className="ui-loading-skeleton" aria-hidden="true">
      {withAvatar ? <span className="ui-loading-skeleton__avatar" /> : null}
      <div className="ui-loading-skeleton__lines">
        {Array.from({ length: Math.max(lines, 1) }, (_, index) => (
          <span
            key={`skeleton-line-${index + 1}`}
            className={`ui-loading-skeleton__line ${index === lines - 1 ? 'is-last' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}
