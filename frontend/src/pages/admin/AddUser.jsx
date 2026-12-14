import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import { rules, validate } from '../../utils/validators';
import Layout from '../../components/Layout';
import FormField from '../../components/FormField';
import Alert from '../../components/Alert';

const fieldRules = { name: rules.name, email: rules.email, address: rules.address, password: rules.password };

export default function AddUser() {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '', role: 'USER' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validate(form, fieldRules);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await api.post('/admin/users', form);
      navigate('/admin/users');
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Add user" subtitle="Create a normal user, a store owner or another admin.">
      <div className="card form-narrow">
        <Alert>{serverError}</Alert>
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Full name (20-60 characters)" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <FormField label="Address (max 400 characters)" name="address" as="textarea" value={form.address} onChange={handleChange} error={errors.address} />
          <FormField label="Password (8-16 chars, 1 uppercase, 1 special)" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />
          <FormField label="Role" name="role" as="select" value={form.role} onChange={handleChange} error={errors.role}>
            <option value="USER">Normal user</option>
            <option value="STORE_OWNER">Store owner</option>
            <option value="ADMIN">Admin</option>
          </FormField>
          <button className="btn" disabled={loading}>
            {loading ? 'Creating...' : 'Create user'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
