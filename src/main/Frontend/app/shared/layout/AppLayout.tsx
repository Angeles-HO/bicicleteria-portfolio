import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { RouteLoading } from '../ui/route-loading/RouteLoading';

export function AppLayout() {
  const location = useLocation();
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  useEffect(() => {
    setIsRouteLoading(true);

    const timeoutId = window.setTimeout(() => {
      setIsRouteLoading(false);
    }, 280);

    return () => window.clearTimeout(timeoutId);
  }, [location.pathname, location.search]);

  return (
    <div className="app-shell">
      <RouteLoading isVisible={isRouteLoading} />
      <main className="page-content">
        <div className="page-stack">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
