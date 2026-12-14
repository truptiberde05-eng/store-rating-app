import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, ROLE_HOME } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Signup from './pages/Signup';
import ChangePassword from './pages/ChangePassword';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminStores from './pages/admin/Stores';
import AddUser from './pages/admin/AddUser';
import AddStore from './pages/admin/AddStore';
import UserDetails from './pages/admin/UserDetails';
import StoreList from './pages/user/StoreList';
import OwnerDashboard from './pages/owner/OwnerDashboard';

// "/" sends you to the right home page for your role
function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
}

// Logged-in users should not see login/signup again
function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to={ROLE_HOME[user.role]} replace /> : children;
}

export default function App() {
  const admin = ['ADMIN'];

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />

      {/* any logged-in role */}
      <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />

      {/* ADMIN */}
      <Route path="/admin" element={<ProtectedRoute roles={admin}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={admin}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/users/new" element={<ProtectedRoute roles={admin}><AddUser /></ProtectedRoute>} />
      <Route path="/admin/users/:id" element={<ProtectedRoute roles={admin}><UserDetails /></ProtectedRoute>} />
      <Route path="/admin/stores" element={<ProtectedRoute roles={admin}><AdminStores /></ProtectedRoute>} />
      <Route path="/admin/stores/new" element={<ProtectedRoute roles={admin}><AddStore /></ProtectedRoute>} />

      {/* NORMAL USER */}
      <Route path="/stores" element={<ProtectedRoute roles={['USER']}><StoreList /></ProtectedRoute>} />

      {/* STORE OWNER */}
      <Route path="/owner" element={<ProtectedRoute roles={['STORE_OWNER']}><OwnerDashboard /></ProtectedRoute>} />

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
