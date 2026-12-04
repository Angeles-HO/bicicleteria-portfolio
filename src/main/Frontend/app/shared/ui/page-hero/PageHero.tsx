import type { ReactNode } from 'react';
import './page-hero.scss';

type HeroTone = 'neutral' | 'success' | 'warning';

interface HeroBadge {
  label: string;
  tone?: HeroTone;
}

interface HeroMetric {
  label: string;
  value: string;
  tone?: HeroTone;
}

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  badge?: HeroBadge;
  metrics?: readonly HeroMetric[];
  actions?: ReactNode;
}

export function PageHero({ eyebrow, title, description, badge, metrics, actions }: PageHeroProps) {
  return (
    <section className="page-hero card">
      <div className="page-hero__top">
        <div>
          <span className="page-hero__eyebrow">{eyebrow}</span>
          <h1 className="page-hero__title">{title}</h1>
          <p className="page-hero__description">{description}</p>
        </div>
        {badge ? (
          <span className={`page-hero__badge is-${badge.tone ?? 'neutral'}`}>{badge.label}</span>
        ) : null}
      </div>

      {metrics?.length ? (
        <div className="page-hero__metrics" aria-label="Resumen rapido">
          {metrics.map((metric) => (
            <article
              key={`${metric.label}-${metric.value}`}
              className={`page-hero__metric is-${metric.tone ?? 'neutral'}`}
            >
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>
      ) : null}

      {actions ? <div className="page-hero__actions">{actions}</div> : null}
    </section>
  );
}
