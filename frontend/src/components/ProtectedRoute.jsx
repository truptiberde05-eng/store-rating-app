import { Navigate } from 'react-router-dom';
import { useAuth, ROLE_HOME } from '../context/AuthContext';

// Wrap a page with this to protect it.
//   <ProtectedRoute roles={['ADMIN']}> <AdminPage/> </ProtectedRoute>
// roles omitted = any logged-in user is fine.
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return children;
}
