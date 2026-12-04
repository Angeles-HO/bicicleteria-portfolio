import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../shared/layout/AppLayout';
import { HomePage } from '../modules/home/home';
import { LoginPage } from '../modules/login/LoginPage';
import { InventoryPage } from '../modules/inventory/InventoryPage';
import { ReportsPage } from '../modules/reports/ReportsPage';
import { AdminPage } from '../modules/admin/AdminPage';
import { ProductDetailPage } from '../modules/product/ProductDetailPage';
import { CartPage } from '../modules/cart/CartPage';
import { ServicePage } from '../modules/service/ServicePage';
import { ShipmentTrackingLegacy } from '../modules/checkout/legacy/ShipmentTrackingLegacy';
import { ProtectedRoute } from '../shared/auth/ProtectedRoute';

interface AppRoutesProps {
  apiStatus: string;
}

export function AppRoutes({ apiStatus }: AppRoutesProps) {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage apiStatus={apiStatus} />} />
        <Route path="login" element={<LoginPage />} />
        <Route
          path="tienda"
          element={
            <ProtectedRoute>
              <InventoryPage />
            </ProtectedRoute>
          }
        />
        <Route path="inventario" element={<Navigate to="/tienda" replace />} />
        <Route
          path="servicio-tecnico"
          element={
            <ProtectedRoute>
              <ServicePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="reportes"
          element={
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="producto/:itemType/:itemId"
          element={
            <ProtectedRoute>
              <ProductDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="carrito"
          element={
            <ProtectedRoute>
              <CartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="seguimiento"
          element={
            <ProtectedRoute>
              <ShipmentTrackingLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="seguimiento/:envioId"
          element={
            <ProtectedRoute>
              <ShipmentTrackingLegacy />
            </ProtectedRoute>
          }
        />
        <Route
          path="administracion"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
