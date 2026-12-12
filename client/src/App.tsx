import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, getDefaultRouteForRole } from './context/AuthContext';
import Navbar from './Components/Navbar';
import ProtectedRoute from './Components/ProtectedRoute';
import './App.css';

// Lazy-load pages for fast initial load
const Login = lazy(() => import('./Pages/Login'));
const Register = lazy(() => import('./Pages/Register'));
const AdminLogin = lazy(() => import('./Pages/AdminLogin'));
const OfficerLogin = lazy(() => import('./Pages/OfficerLogin'));
const NammaOorFixLayout = lazy(() => import('./Components/NammaOorFixLayout'));
const OfficerDashboard = lazy(() => import('./Pages/OfficerDashboard'));
const AdminDashboard = lazy(() => import('./Pages/AdminDashboard'));
const ReportIssue = lazy(() => import('./Pages/ReportIssue'));
const MyIssues = lazy(() => import('./Pages/MyIssues'));
const IssueDetail = lazy(() => import('./Pages/IssueDetail'));
const PublicFeed = lazy(() => import('./Pages/PublicFeed'));
const Profile = lazy(() => import('./Pages/Profile'));

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-sm font-medium text-gray-500 animate-pulse">Loading view...</div>
    </div>
  );
}

function AppRoutes() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-500 to-yellow-400 flex items-center justify-center">
        <div className="text-white text-xl font-semibold">Loading NammaOorFix...</div>
      </div>
    );
  }

  const defaultRoute = getDefaultRouteForRole(user);

  return (
    <div className="min-h-screen bg-gray-50">
      {isAuthenticated && <Navbar />}
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to={isAuthenticated ? defaultRoute : '/login'} replace />} />
          <Route path="/login" element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <Login />} />
          <Route path="/register" element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <Register />} />
          <Route path="/officer" element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <OfficerLogin />} />
          <Route path="/admin" element={isAuthenticated && user?.role === 'admin' ? <Navigate to="/admin/dashboard" replace /> : <AdminLogin />} />

          {/* Citizen & Authenticated Views */}
          <Route
            path="/user-view"
            element={
              <ProtectedRoute>
                <NammaOorFixLayout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Navigate to={defaultRoute} replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/report"
            element={
              <ProtectedRoute>
                <ReportIssue />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-issues"
            element={
              <ProtectedRoute>
                <MyIssues />
              </ProtectedRoute>
            }
          />
          <Route
            path="/feed"
            element={
              <ProtectedRoute>
                <PublicFeed />
              </ProtectedRoute>
            }
          />
          <Route
            path="/issue/:id"
            element={
              <ProtectedRoute>
                <IssueDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Officer Dashboard (Verified Officers & Admins) */}
          <Route
            path="/official-view"
            element={
              <ProtectedRoute allowedRoles={['official', 'admin']}>
                <OfficerDashboard />
              </ProtectedRoute>
            }
          />

          {/* Admin Dashboard (Admins only) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']} redirectTo="/admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to={isAuthenticated ? defaultRoute : '/login'} replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
