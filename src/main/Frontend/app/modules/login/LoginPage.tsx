import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthContext';
import './login.scss';

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticating, login, register, forgotPassword, resetPassword } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage('');
    setInfoMessage('');

    if (mode === 'forgot') {
      const result = await forgotPassword(username.trim());

      if (!result.ok) {
        setErrorMessage(result.message ?? 'No se pudo generar recuperacion de contraseña.');
        return;
      }

      if (result.resetToken) {
        setResetToken(result.resetToken);
      }

      setInfoMessage(result.message ?? 'Token generado. Continua con el cambio de contraseña.');
      setMode('reset');
      return;
    }

    if (mode === 'reset') {
      const result = await resetPassword(username.trim(), resetToken.trim(), newPassword);

      if (!result.ok) {
        setErrorMessage(result.message ?? 'No se pudo restablecer la contraseña.');
        return;
      }

      setInfoMessage(result.message ?? 'Contraseña actualizada. Inicia sesion con la nueva clave.');
      setPassword('');
      setConfirmPassword('');
      setNewPassword('');
      setMode('login');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    const result =
      mode === 'login'
        ? await login(username.trim(), password)
        : await register(username.trim(), password);

    if (!result.ok) {
      setErrorMessage(
        result.message ??
          (mode === 'login' ? 'No se pudo iniciar sesion.' : 'No se pudo crear la cuenta.'),
      );
      return;
    }

    navigate('/tienda');
  };

  const submitLabel =
    mode === 'login'
      ? isAuthenticating
        ? 'Ingresando...'
        : 'Entrar'
      : mode === 'register'
        ? isAuthenticating
          ? 'Creando cuenta...'
          : 'Crear cuenta'
        : mode === 'forgot'
          ? isAuthenticating
            ? 'Generando token...'
            : 'Generar token'
          : isAuthenticating
            ? 'Actualizando contraseña...'
            : 'Actualizar contraseña';

  return (
    <section className="login-page">
      <section className="login-card card">
        <div className="login-card__header">
          <span className="login-card__brand">Velostore</span>
          <h1>
            {mode === 'login'
              ? 'Iniciar sesion'
              : mode === 'register'
                ? 'Crear cuenta'
                : mode === 'forgot'
                  ? 'Recuperar contraseña'
                  : 'Restablecer contraseña'}
          </h1>
        </div>

        <div className="login-switch" role="tablist" aria-label="Opciones de acceso">
          <button
            type="button"
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => {
              setMode('login');
              setErrorMessage('');
              setInfoMessage('');
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'is-active' : ''}
            onClick={() => {
              setMode('register');
              setErrorMessage('');
              setInfoMessage('');
            }}
          >
            Crear cuenta
          </button>
          <button
            type="button"
            className={mode === 'forgot' || mode === 'reset' ? 'is-active' : ''}
            onClick={() => {
              setMode('forgot');
              setErrorMessage('');
              setInfoMessage('');
            }}
          >
            Recuperar
          </button>
        </div>

        <form className="form-grid login-form" onSubmit={handleSubmit}>
          <label>
            Usuario
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
            />
          </label>

          {mode === 'login' || mode === 'register' ? (
            <label>
              Contraseña
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
          ) : null}

          {mode === 'register' ? (
            <label>
              Confirmar contraseña
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
              />
            </label>
          ) : null}

          {mode === 'reset' ? (
            <>
              <label>
                Token de recuperacion
                <input
                  value={resetToken}
                  onChange={(event) => setResetToken(event.target.value)}
                  placeholder="Pega el token generado"
                />
              </label>
              <label>
                Nueva contraseña
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                />
              </label>
            </>
          ) : null}

          {errorMessage ? <p className="login-form__error">{errorMessage}</p> : null}
          {infoMessage ? <p className="login-form__success">{infoMessage}</p> : null}
          <button type="submit" disabled={isAuthenticating}>
            {submitLabel}
          </button>
        </form>
      </section>
    </section>
  );
}
