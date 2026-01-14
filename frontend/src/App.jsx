import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AllCases from './pages/AllCases';
import NewCase from './pages/NewCase';
import CaseDetails from './pages/CaseDetails';
import Notifications from './pages/Notifications';
import Analytics from './pages/Analytics';
import UserManagement from './pages/UserManagement';
import Profile from './pages/Profile';
import Layout from './components/Layout';
import Records from './pages/Record';
function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <Layout>
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/cases" element={<AllCases />} />
                      <Route path="/cases/new" element={<NewCase />} />
                      <Route path="/cases/:id" element={<CaseDetails />} />
                      <Route path="/notifications" element={<Notifications />} />
                      <Route path="/analytics" element={<Analytics />} />
                      <Route path="/users" element={<UserManagement />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/records" element={<Records />} />

                    </Routes>
                  </Layout>
                </PrivateRoute>
              }
            />
          </Routes>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;

