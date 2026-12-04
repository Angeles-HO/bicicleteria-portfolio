import type { ReactNode } from 'react';
import './action-tile.scss';

type ActionTileAccent = 'forest' | 'steel' | 'sun';

interface ActionTileProps {
  title: string;
  description: string;
  accent?: ActionTileAccent;
  footer?: ReactNode;
}

export function ActionTile({ title, description, accent = 'steel', footer }: ActionTileProps) {
  return (
    <article className={`action-tile is-${accent}`}>
      <div className="action-tile__body">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {footer ? <div className="action-tile__footer">{footer}</div> : null}
    </article>
  );
}
