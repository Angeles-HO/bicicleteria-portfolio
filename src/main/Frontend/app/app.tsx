import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { API_BASE_URL } from './configs/app.constants';
import { AppRoutes } from './configs/routes';
import { AuthProvider } from './shared/auth/AuthContext';
import { CartProvider } from './shared/cart/CartContext';
import Footer from './shared/layout/footer/footer';
import Header from './shared/layout/header/header';
import './app.scss';

function App() {
  const [apiStatus, setApiStatus] = useState<string>('consultando');

  useEffect(() => {
    fetch(`${API_BASE_URL}/health`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: { status?: string }) => setApiStatus(data.status ?? 'ok'))
      .catch(() => setApiStatus('backend no disponible'));
  }, []);

  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Header />
          <AppRoutes apiStatus={apiStatus} />
          <Footer />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
