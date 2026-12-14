import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { rules, validate } from '../utils/validators';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

const fieldRules = { name: rules.name, email: rules.email, address: rules.address, password: rules.password };

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    // 1) check in the browser first
    const found = validate(form, fieldRules);
    setErrors(found);
    if (Object.keys(found).length) return;

    // 2) then ask the server (it validates again)
    setLoading(true);
    try {
      await api.post('/auth/signup', form);
      navigate('/login');
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>Create account</h1>
        <p className="page-sub">Sign up as a normal user to rate stores.</p>
        <Alert>{serverError}</Alert>
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Full name (20-60 characters)" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <FormField label="Address (max 400 characters)" name="address" as="textarea" value={form.address} onChange={handleChange} error={errors.address} />
          <FormField label="Password (8-16 chars, 1 uppercase, 1 special)" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />
          <button className="btn" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating...' : 'Sign up'}
          </button>
        </form>
        <p className="link-row">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
