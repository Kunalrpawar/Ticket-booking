import { Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';

const ExploreEventsPage = lazy(() =>
  import('./pages/ExploreEventsPage').then((m) => ({ default: m.ExploreEventsPage })),
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const EventDetailsPage = lazy(() =>
  import('./pages/EventDetailsPage').then((m) => ({ default: m.EventDetailsPage })),
);
const TicketBookingPage = lazy(() =>
  import('./pages/TicketBookingPage').then((m) => ({ default: m.TicketBookingPage })),
);
const MyBookingsPage = lazy(() =>
  import('./pages/MyBookingsPage').then((m) => ({ default: m.MyBookingsPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const CreateEventPage = lazy(() =>
  import('./pages/CreateEventPage').then((m) => ({ default: m.CreateEventPage })),
);
const EditEventPage = lazy(() =>
  import('./pages/EditEventPage').then((m) => ({ default: m.EditEventPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 flex justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<ExploreEventsPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/events/:id" element={<EventDetailsPage />} />

                  <Route element={<ProtectedRoute />}>
                    <Route path="/events/:id/book" element={<TicketBookingPage />} />
                    <Route path="/my-bookings" element={<MyBookingsPage />} />
                  </Route>

                  <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/events/new" element={<CreateEventPage />} />
                    <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
