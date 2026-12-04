import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useParams } from 'react-router-dom';
import { API_BASE_URL } from '../../../configs/app.constants';
import { useAuth } from '../../../shared/auth/AuthContext';
import { Alert } from '../../../shared/ui/alert/Alert';
import { formatCurrency } from '../../../shared/utils/catalog';
import './shipment-tracking-legacy.scss';

interface ShipmentResponse {
  id: number;
  orderId: number;
  userId: number;
  detail: string;
  totalAmount: number;
  status: 'pendiente' | 'enviado' | 'recibido';
  address: string;
  apartment: string;
  details: string;
  updatedAt: string;
}

interface ShipmentTrackingLegacyProps {
  envioId?: number;
}

const STATUS_STEPS: Array<ShipmentResponse['status']> = ['pendiente', 'enviado', 'recibido'];

export function ShipmentTrackingLegacy({ envioId }: ShipmentTrackingLegacyProps) {
  const { user } = useAuth();
  const params = useParams<{ envioId?: string }>();
  const resolvedEnvioId = useMemo(() => {
    if (Number.isInteger(envioId) && envioId > 0) {
      return envioId;
    }

    const parsed = Number(params.envioId);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }, [envioId, params.envioId]);

  const [envios, setEnvios] = useState<ShipmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const requestHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      'x-user-id': String(user?.id ?? ''),
      'x-user-role': user?.role ?? '',
    }),
    [user?.id, user?.role],
  );

  const statusLabel = (status: ShipmentResponse['status']) => {
    if (status === 'pendiente') {
      return 'Pendiente de despacho';
    }

    if (status === 'enviado') {
      return 'Enviado';
    }

    return 'Recibido';
  };

  const statusStepIndex = (status: ShipmentResponse['status']) => STATUS_STEPS.indexOf(status);

  const statusProgress = (status: ShipmentResponse['status']) => {
    const step = statusStepIndex(status);
    return Math.round(((step + 1) / STATUS_STEPS.length) * 100);
  };

  const refreshShipments = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/shipments`, {
        headers: requestHeaders,
      });

      const payload = (await response.json()) as {
        message?: string;
        shipments?: ShipmentResponse[];
      };

      if (!response.ok) {
        throw new Error(payload.message ?? 'No se pudo consultar el seguimiento.');
      }

      const allShipments = payload.shipments ?? [];
      const filtered = resolvedEnvioId
        ? allShipments.filter((shipment) => shipment.id === resolvedEnvioId)
        : allShipments;

      setEnvios(filtered);
    } catch (requestError) {
      setEnvios([]);
      setError(requestError instanceof Error ? requestError.message : 'No se pudo cargar envios.');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (shipmentId: number, status: 'enviado' | 'recibido') => {
    setFeedback('');
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/shipments/${shipmentId}/status`, {
        method: 'PATCH',
        headers: requestHeaders,
        body: JSON.stringify({ status }),
      });

      const payload = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(payload.message ?? 'No se pudo actualizar el estado.');
      }

      setFeedback(payload.message ?? 'Estado actualizado correctamente.');
      await refreshShipments();
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'No se pudo actualizar envio.',
      );
    }
  };

  useEffect(() => {
    void refreshShipments();
  }, [requestHeaders, resolvedEnvioId]);

  if (loading) {
    return (
      <section className="envio-container envio-container--loading">
        <p>Cargando datos del envio...</p>
      </section>
    );
  }

  if (error) {
    return <Alert variant="error">{error}</Alert>;
  }

  if (!envios.length) {
    return (
      <Alert variant="info" title="Sin envios">
        No hay envios registrados para mostrar.
      </Alert>
    );
  }

  return (
    <section className="envio-container">
      <header className="envio-container__header">
        <h2>Seguimiento de envios</h2>
        <p>Gestiona cada pedido por etapas: pendiente, enviado y recibido.</p>
      </header>

      {feedback ? <Alert variant="success">{feedback}</Alert> : null}

      <div className="envio-lista">
        {envios.map((envio) => (
          <article
            key={envio.id}
            className={`detalle-caja detalle-caja--${envio.status}`}
            style={{ '--progress-width': `${statusProgress(envio.status)}%` } as CSSProperties}
          >
            <header className="detalle-caja__header">
              <h3>Envio #{envio.id}</h3>
              <span className={`estado-badge estado-badge--${envio.status}`}>
                {statusLabel(envio.status)}
              </span>
            </header>

            <div className="detalle-caja__grid">
              <section className="detalle-caja__group">
                <h4>Resumen del pedido</h4>
                <p>
                  <strong>Pedido:</strong> #{envio.orderId}
                </p>
                <p>
                  <strong>Detalle:</strong> {envio.detail}
                </p>
                <p>
                  <strong>Total:</strong> {formatCurrency(envio.totalAmount)}
                </p>
              </section>

              <section className="detalle-caja__group">
                <h4>Entrega a domicilio</h4>
                <p>
                  <strong>Direccion:</strong> {envio.address}
                </p>
                <p>
                  <strong>Depto:</strong> {envio.apartment}
                </p>
                <p>
                  <strong>Indicaciones:</strong> {envio.details}
                </p>
              </section>
            </div>

            <div className="linea-tiempo" aria-label="Progreso del envio">
              {STATUS_STEPS.map((step, index) => (
                <div
                  key={step}
                  className={`nodo ${index <= statusStepIndex(envio.status) ? 'completado' : ''} ${
                    step === envio.status ? 'activo' : ''
                  }`}
                >
                  {statusLabel(step)}
                </div>
              ))}

              <div className="linea-tiempo__track" aria-hidden="true">
                <span className="linea-tiempo__fill" />
              </div>
            </div>

            <div className="envio-acciones">
              {user?.role === 'admin' && envio.status === 'pendiente' ? (
                <button type="button" onClick={() => void updateStatus(envio.id, 'enviado')}>
                  Marcar enviado
                </button>
              ) : null}

              {envio.status === 'enviado' ? (
                <button
                  type="button"
                  className="is-secondary"
                  onClick={() => void updateStatus(envio.id, 'recibido')}
                >
                  Confirmar recibido
                </button>
              ) : null}
            </div>

            <p className="actualizacion">
              Ultima actualizacion: {new Date(envio.updatedAt).toLocaleString('es-AR')}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
