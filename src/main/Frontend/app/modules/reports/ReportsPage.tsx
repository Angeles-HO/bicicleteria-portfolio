import { ActionTile } from '../../shared/ui/action-tile/ActionTile';
import { PageHero } from '../../shared/ui/page-hero/PageHero';
import './reports.scss';

const indicators = [
  {
    title: 'Ventas del dia',
    description: '12 operaciones registradas entre mostrador, reservas y accesorios.',
    accent: 'forest' as const,
  },
  {
    title: 'Tickets promedio',
    description: 'La facturacion media se sostiene por el empuje de gravel, urbana y repuestos.',
    accent: 'steel' as const,
  },
  {
    title: 'Alertas operativas',
    description: 'Dos referencias en stock critico y una revision pendiente de servicio tecnico.',
    accent: 'sun' as const,
  },
];

export function ReportsPage() {
  return (
    <>
      <PageHero
        eyebrow="Reportes"
        title="Seguimiento comercial y operativo"
        description="Consolida el estado del negocio con un tablero inicial pensado para ventas, reposicion y taller."
        metrics={[
          { label: 'Ventas hoy', value: '12', tone: 'success' },
          { label: 'Ordenes taller', value: '5', tone: 'neutral' },
          { label: 'Alertas', value: '3', tone: 'warning' },
        ]}
      />

      <section className="reports-grid">
        {indicators.map((indicator) => (
          <ActionTile
            key={indicator.title}
            title={indicator.title}
            description={indicator.description}
            accent={indicator.accent}
          />
        ))}
      </section>
    </>
  );
}
