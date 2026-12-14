import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth, ROLE_HOME } from '../context/AuthContext';

// Links shown for each role
const LINKS = {
  ADMIN: [
    ['/admin', 'Dashboard'],
    ['/admin/users', 'Users'],
    ['/admin/stores', 'Stores'],
    ['/admin/users/new', 'Add User'],
    ['/admin/stores/new', 'Add Store'],
  ],
  USER: [['/stores', 'Stores']],
  STORE_OWNER: [['/owner', 'My Store']],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <span className="brand">Store Rating</span>
        <nav className="nav-links">
          {LINKS[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === ROLE_HOME[user.role]}>
              {label}
            </NavLink>
          ))}
          <NavLink to="/change-password">Change Password</NavLink>
        </nav>
        <div className="nav-user">
          <span className="role-badge">{user.role.replace('_', ' ')}</span>
          <button className="btn btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
