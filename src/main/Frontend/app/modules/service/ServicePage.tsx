import { useMemo, useState } from 'react';
import { Alert } from '../../shared/ui/alert/Alert';
import './service.scss';

type ServiceType = 'mantenimiento' | 'frenos' | 'transmision' | 'suspension' | 'otro';

const SERVICE_LABELS: Record<ServiceType, string> = {
  mantenimiento: 'Mantenimiento general',
  frenos: 'Ajuste de frenos',
  transmision: 'Revision de transmision',
  suspension: 'Servicio de suspension',
  otro: 'Otro',
};

function buildHourOptions() {
  return Array.from({ length: 13 }, (_, index) => {
    const hour = index + 7;
    return `${String(hour).padStart(2, '0')}:00`;
  });
}

function isReservationAllowed(hourText: string) {
  const hour = Number(hourText.split(':')[0]);
  return Number.isInteger(hour) && hour >= 10;
}

export function ServicePage() {
  const hourOptions = useMemo(() => buildHourOptions(), []);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('mantenimiento');
  const [date, setDate] = useState('');
  const [hour, setHour] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!fullName.trim() || !phone.trim() || !date || !hour) {
      setErrorMessage('Completa nombre, telefono, fecha y horario para reservar.');
      return;
    }

    if (!isReservationAllowed(hour)) {
      setErrorMessage(
        'De 07:00 a 09:59 atendemos solo por orden de llegada (sin reserva). Reserva desde las 10:00 en adelante.',
      );
      return;
    }

    setSuccessMessage(
      `Turno confirmado para ${fullName.trim()} el ${date} a las ${hour}. Servicio: ${SERVICE_LABELS[serviceType]}.`,
    );

    setNotes('');
  };

  return (
    <section className="service-page">
      <header className="service-page__header card">
        <p className="service-page__eyebrow">Servicio tecnico</p>
        <h1>Reserva tu turno en el local fisico</h1>
        <p>
          Horarios de atencion: de 07:00 a 09:59 atendemos solo sin reserva. Desde las 10:00 en
          adelante, la atencion es exclusivamente con turno reservado.
        </p>
      </header>

      <div className="service-page__layout">
        <aside className="card service-rules">
          <h2>Reglas de turnos</h2>
          <ul>
            <li>07:00 - 09:59: solo atencion por orden de llegada.</li>
            <li>Desde las 10:00: atencion con reserva previa.</li>
            <li>Presentarse 10 minutos antes para confirmar recepcion.</li>
            <li>Si no puedes asistir, avisa para liberar el turno.</li>
          </ul>
        </aside>

        <article className="card service-booking">
          <h2>Reservar turno</h2>

          <form className="form-grid service-booking__form" onSubmit={handleSubmit}>
            <label>
              Nombre y apellido
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Ej: Ana Perez"
              />
            </label>

            <label>
              Telefono
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                placeholder="Ej: +54 9 11 5555 5555"
              />
            </label>

            <label>
              Tipo de servicio
              <select
                value={serviceType}
                onChange={(event) => setServiceType(event.target.value as ServiceType)}
              >
                {Object.entries(SERVICE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Fecha
              <input
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>

            <label>
              Horario
              <select value={hour} onChange={(event) => setHour(event.target.value)}>
                {hourOptions.map((timeValue) => (
                  <option key={timeValue} value={timeValue}>
                    {timeValue}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Observaciones
              <textarea
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Describe brevemente el problema o trabajo requerido"
              />
            </label>

            <button type="submit">Confirmar reserva</button>
          </form>

          {errorMessage ? (
            <Alert variant="warning" title="No se pudo reservar">
              {errorMessage}
            </Alert>
          ) : null}

          {successMessage ? (
            <Alert variant="success" title="Reserva confirmada">
              {successMessage}
            </Alert>
          ) : null}
        </article>
      </div>
    </section>
  );
}
