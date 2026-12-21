import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import SpatialCanvas from "./components/spatial/SpatialCanvas";
import DesignSystemPage from "./pages/DesignSystemPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import ExploreEventsPage from "./pages/events/ExploreEventsPage";
import EventDetailPage from "./pages/events/EventDetailPage";
import OrganizerStudioPage from "./pages/organizer/OrganizerStudioPage";
import CreateEventPage from "./pages/organizer/CreateEventPage";
import EventPromosPage from "./pages/organizer/EventPromosPage";
import EventCheckinPage from "./pages/organizer/EventCheckinPage";
import CheckoutPage from "./pages/checkout/CheckoutPage";
import MyPassesPage from "./pages/passes/MyPassesPage";
import AdminStudioPage from "./pages/admin/AdminStudioPage";

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) return null;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function OrganizerRoute({ children }) {
  const { user, isAuthenticated, authLoading } = useAuth();
  if (authLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== "ORGANIZER" && user?.role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SpatialCanvas>
            <Routes>
              <Route path="/" element={<Navigate to="/explore" replace />} />
              <Route path="/explore" element={<ExploreEventsPage />} />
              <Route path="/events/:slug" element={<EventDetailPage />} />
              <Route path="/design-system" element={<DesignSystemPage />} />
              <Route path="/studio" element={<AdminStudioPage />} />

              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/reset-password/:token"
                element={<ResetPasswordPage />}
              />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/passes"
                element={
                  <ProtectedRoute>
                    <MyPassesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/checkout/:bookingId"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/organizer/studio"
                element={
                  <OrganizerRoute>
                    <OrganizerStudioPage />
                  </OrganizerRoute>
                }
              />
              <Route
                path="/organizer/events/new"
                element={
                  <OrganizerRoute>
                    <CreateEventPage />
                  </OrganizerRoute>
                }
              />
              <Route
                path="/organizer/events/:eventId/promos"
                element={
                  <OrganizerRoute>
                    <EventPromosPage />
                  </OrganizerRoute>
                }
              />
              <Route
                path="/organizer/events/:eventId/checkin"
                element={
                  <OrganizerRoute>
                    <EventCheckinPage />
                  </OrganizerRoute>
                }
              />
              <Route path="*" element={<Navigate to="/explore" replace />} />
            </Routes>
          </SpatialCanvas>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}