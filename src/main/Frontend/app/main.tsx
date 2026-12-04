import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import App from './app';
import ErrorBoundary from './shared/error/error-boundary';
import './index.scss';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontro el elemento root');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <div className="app-container">
        <App />
      </div>
    </ErrorBoundary>
  </StrictMode>,
);
