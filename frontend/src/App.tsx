import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';
import { AppLayout } from './components/AppLayout';
import { ModuleRoute } from './components/ModuleRoute';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CashRegisterPage } from './pages/CashRegisterPage';
import { ClinicalRecordsPage } from './pages/ClinicalRecordsPage';
import { CustomFieldsPage } from './pages/CustomFieldsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PetsPage } from './pages/PetsPage';
import { PrivacyRequestsPage } from './pages/PrivacyRequestsPage';
import { ProductsInventoryPage } from './pages/ProductsInventoryPage';
import { QuotesPage } from './pages/QuotesPage';
import { RemindersPage } from './pages/RemindersPage';
import { SalesPage } from './pages/SalesPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TutorsPage } from './pages/TutorsPage';
import { UsersPage } from './pages/UsersPage';
import { WorkSessionsPage } from './pages/WorkSessionsPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tutors"
        element={
          <ProtectedRoute>
            <AppLayout>
              <TutorsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/pets"
        element={
          <ProtectedRoute>
            <AppLayout>
              <PetsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="agenda" title="Agenda">
                <AppointmentsPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/work-sessions"
        element={
          <ProtectedRoute>
            <AppLayout>
              <WorkSessionsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/services"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ServicesPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/clinical-records"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ClinicalRecordsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reminders"
        element={
          <ProtectedRoute>
            <AppLayout>
              <RemindersPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/custom-fields"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="customFields" title="Campos personalizados">
                <CustomFieldsPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/documents"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="documents" title="Documentos">
                <DocumentsPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/quotes"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="quotes" title="Cotizaciones">
                <QuotesPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="inventory" title="Inventario">
                <ProductsInventoryPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/sales"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="sales" title="Ventas">
                <SalesPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/cash-register"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ModuleRoute module="sales" title="Caja">
                <CashRegisterPage />
              </ModuleRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AdminRoute>
                <UsersPage />
              </AdminRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/privacy-requests"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AdminRoute
                title="Privacidad requiere rol ADMIN"
                description="La gestion de solicitudes de titulares es solo para administradores. El backend conserva el bloqueo final de seguridad."
              >
                <PrivacyRequestsPage />
              </AdminRoute>
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <AppLayout>
              <SettingsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
