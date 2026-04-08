import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TeamProvider } from './context/TeamContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import StandupPage from './pages/StandupPage';
import TasksPage from './pages/TasksPage';
import AnalyticsPage from './pages/AnalyticsPage';
import TeamSettingsPage from './pages/TeamSettingsPage';
import ProfilePage from './pages/ProfilePage';
import Layout from './components/ui/Layout';
import Spinner from './components/ui/Spinner';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullPage />;
  return user ? children : <Navigate to="/login" replace />;
};

const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullPage />;
  return !user ? children : <Navigate to="/dashboard" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
    <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
    <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
      <Route path="dashboard" element={<DashboardPage />} />
      <Route path="standup" element={<StandupPage />} />
      <Route path="tasks" element={<TasksPage />} />
      <Route path="analytics" element={<AnalyticsPage />} />
      <Route path="team/settings" element={<TeamSettingsPage />} />
      <Route path="profile" element={<ProfilePage />} />
    </Route>
  </Routes>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TeamProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1e1e28',
                color: '#f0eeff',
                border: '1px solid #2a2a38',
                borderRadius: '10px',
                fontSize: '14px',
              },
            }}
          />
        </TeamProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
