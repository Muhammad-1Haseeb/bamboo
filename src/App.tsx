import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SettingsProvider } from './context/SettingsContext';
import { Navbar } from './components/common/Navbar';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { LandingHome } from './components/home/LandingHome';
import { HutMenu } from './components/customer/HutMenu';
import { OrderTracker } from './components/customer/OrderTracker';
import { HutAvailability } from './components/customer/HutAvailability';
import { CustomerReservation } from './components/customer/CustomerReservation';
import { TrackOrder } from './components/customer/TrackOrder';

import { AdminLogin } from './components/admin/AdminLogin';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import { LiveOrdersBoard } from './components/admin/LiveOrdersBoard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { TableManagement } from './components/admin/TableManagement';
import { HutManagement } from './components/admin/HutManagement';
import { MenuManagement } from './components/admin/MenuManagement';
import { ReservationManagement } from './components/admin/ReservationManagement';
import { BillsManagement } from './components/admin/BillsManagement';
import { DashboardAnalytics } from './components/admin/DashboardAnalytics';
import { CustomerManagement } from './components/admin/CustomerManagement';
import { StaffManagement } from './components/admin/StaffManagement';
import { SettingsPage } from './components/admin/SettingsPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
    <LanguageProvider>
      <AuthProvider>
        <SettingsProvider>
          <CartProvider>
            <BrowserRouter>
            <OfflineIndicator />
            <Routes>
              {/* Customer Routes (Completely separate, zero admin links) */}
              <Route
                path="/"
                element={
                  <>
                    <Navbar />
                    <LandingHome />
                  </>
                }
              />
              <Route
                path="/reserve"
                element={
                  <>
                    <Navbar />
                    <CustomerReservation />
                  </>
                }
              />
              <Route
                path="/t/:tableCode"
                element={
                  <>
                    <Navbar />
                    <HutMenu />
                  </>
                }
              />
              <Route
                path="/order/:token"
                element={
                  <>
                    <Navbar />
                    <OrderTracker />
                  </>
                }
              />
              <Route
                path="/track"
                element={
                  <>
                    <Navbar />
                    <TrackOrder />
                  </>
                }
              />
              <Route
                path="/availability"
                element={
                  <>
                    <Navbar />
                    <HutAvailability />
                  </>
                }
              />

              {/* Admin Auth Route (Dedicated login page) */}
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Protected Admin & Operations Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <AdminDashboard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <LiveOrdersBoard />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tables"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <TableManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/huts"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <HutManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/menu"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <MenuManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reservations"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <ReservationManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/bills"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <BillsManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <DashboardAnalytics />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <CustomerManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/staff"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <StaffManagement />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute>
                    <AdminLayout>
                      <SettingsPage />
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          </CartProvider>
        </SettingsProvider>
      </AuthProvider>
    </LanguageProvider>
    </ErrorBoundary>
  );
}
