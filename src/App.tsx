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

import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Suspense, lazy } from 'react';
const AdminLogin = lazy(() => import('./components/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })));
const ProtectedRoute = lazy(() => import('./components/admin/ProtectedRoute').then((m) => ({ default: m.ProtectedRoute })));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const LiveOrdersBoard = lazy(() => import('./components/admin/LiveOrdersBoard').then((m) => ({ default: m.LiveOrdersBoard })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const TableManagement = lazy(() => import('./components/admin/TableManagement').then((m) => ({ default: m.TableManagement })));
const HutManagement = lazy(() => import('./components/admin/HutManagement').then((m) => ({ default: m.HutManagement })));
const MenuManagement = lazy(() => import('./components/admin/MenuManagement').then((m) => ({ default: m.MenuManagement })));
const ReservationManagement = lazy(() => import('./components/admin/ReservationManagement').then((m) => ({ default: m.ReservationManagement })));
const BillsManagement = lazy(() => import('./components/admin/BillsManagement').then((m) => ({ default: m.BillsManagement })));
const DashboardAnalytics = lazy(() => import('./components/admin/DashboardAnalytics').then((m) => ({ default: m.DashboardAnalytics })));
const CustomerManagement = lazy(() => import('./components/admin/CustomerManagement').then((m) => ({ default: m.CustomerManagement })));
const StaffManagement = lazy(() => import('./components/admin/StaffManagement').then((m) => ({ default: m.StaffManagement })));
const SettingsPage = lazy(() => import('./components/admin/SettingsPage').then((m) => ({ default: m.SettingsPage })));

export default function App() {
  return (
    <ErrorBoundary>
    <LanguageProvider>
      <AuthProvider>
        <SettingsProvider>
          <CartProvider>
            <BrowserRouter>
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading...</div>}>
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
          </Suspense>
          </BrowserRouter>
          </CartProvider>
        </SettingsProvider>
      </AuthProvider>
    </LanguageProvider>
    </ErrorBoundary>
  );
}
