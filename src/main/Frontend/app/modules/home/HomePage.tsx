import { APP_DESCRIPTION } from '../../configs/app.constants';
import { Link } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import './home.scss';

interface HomePageProps {
  apiStatus: string;
}

export function HomePage({ apiStatus }: HomePageProps) {
  const { user } = useAuth();
  const isOnline = apiStatus.toLowerCase() === 'ok';

  return (
    <section className="card home-hero">
      <header className="home-hero__header">
        <h2>Centro de Operaciones</h2>
        <span className={`status-badge ${isOnline ? 'is-ok' : 'is-warning'}`}>
          Backend: {apiStatus}
        </span>
      </header>

      <p className="home-hero__description">{APP_DESCRIPTION}</p>

      <div className="home-grid">
        <article className="home-panel">
          <h3>Sesion</h3>
          <p>
            {user ? `Conectado como ${user.username} (${user.role})` : 'No hay sesion iniciada'}
          </p>
          <Link to={user ? '/inventario' : '/login'}>
            {user ? 'Ir a inventario' : 'Iniciar sesion'}
          </Link>
        </article>

        <article className="home-panel">
          <h3>Inventario</h3>
          <p>Consulta bicicletas y prepara el flujo de ventas por modulo.</p>
          <Link to="/inventario">Abrir modulo</Link>
        </article>

        <article className="home-panel">
          <h3>Estado del sistema</h3>
          <p>
            API {isOnline ? 'operativa' : 'con incidencias'}. Continua con autenticacion, productos
            y reportes.
          </p>
          <Link to="/">Actualizar vista</Link>
        </article>
      </div>
    </section>
  );
}
