import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Dashboard from './pages/Dashboard';
import FindBuyers from './pages/FindBuyers';
import BuyersList from './pages/BuyersList';
import AddBuyer from './pages/AddBuyer';
import EditBuyer from './pages/EditBuyer';
import BuyerDetails from './pages/BuyerDetails';
import ExportData from './pages/ExportData';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

/**
 * Protected app layout: sidebar + topbar + routed page content.
 */
function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // AuthAction buttons used by visitors (delete/save/export) emit this event.
  useEffect(() => {
    const redirectToLogin = (event) => {
      navigate('/login', {
        state: event.detail || {
          from: location,
          authMessage: 'Please sign in to continue.',
        },
      });
    };
    window.addEventListener('bf:auth-required', redirectToLogin);
    return () => window.removeEventListener('bf:auth-required', redirectToLogin);
  }, [navigate, location]);

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenuClick={() => setSidebarOpen(true)} />

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <Routes>
                {/* Public routes: anyone can explore the dashboard and discovery demo. */}
                <Route path="/" element={<Dashboard />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/find-buyers" element={<FindBuyers />} />

                {/* Private buyer records: viewing them requires an account. */}
                <Route
                  path="/buyers"
                  element={
                    <ProtectedRoute>
                      <BuyersList />
                    </ProtectedRoute>
                  }
                />

                {/* Canonical authenticated routes from the project specification. */}
                <Route
                  path="/buyers/add"
                  element={
                    <ProtectedRoute>
                      <AddBuyer />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/buyers/edit/:id"
                  element={
                    <ProtectedRoute>
                      <EditBuyer />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/export"
                  element={
                    <ProtectedRoute>
                      <ExportData />
                    </ProtectedRoute>
                  }
                />

                {/* Keep the original links working. */}
                <Route
                  path="/buyers/new"
                  element={
                    <ProtectedRoute>
                      <AddBuyer />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/buyers/:id"
                  element={
                    <ProtectedRoute>
                      <BuyerDetails />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/buyers/:id/edit"
                  element={
                    <ProtectedRoute>
                      <EditBuyer />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />}
      />

      {/* Protected app routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
