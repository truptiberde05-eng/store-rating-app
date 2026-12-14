import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop the page from reloading
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.token, data.user); // save token + user
      navigate(ROLE_HOME[data.user.role]); // send each role to its own page
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>Welcome back</h1>
        <p className="page-sub">Log in to rate and manage stores.</p>
        <Alert>{error}</Alert>
        <form onSubmit={handleSubmit}>
          <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
          <FormField label="Password" name="password" type="password" value={form.password} onChange={handleChange} required />
          <button className="btn" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Log in'}
          </button>
        </form>
        <p className="link-row">
          New here? <Link to="/signup">Create an account</Link>
        </p>
        <div className="demo-box">
          Demo logins (after seeding): <br />
          Admin <code>admin@storerating.com</code> / <code>Admin@123</code> <br />
          Owner <code>owner1@storerating.com</code> / <code>Owner@123</code> <br />
          User <code>user1@storerating.com</code> / <code>User@123</code>
        </div>
      </div>
    </div>
  );
}
