import { useState } from 'react';
import api, { getErrorMessage } from '../api/axios';
import { rules, validate } from '../utils/validators';
import Layout from '../components/Layout';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

export default function ChangePassword() {
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    const found = validate(form, {
      currentPassword: (v) => (v ? '' : 'Enter your current password'),
      newPassword: rules.password,
      confirmPassword: (v) => (v !== form.newPassword ? 'Passwords do not match' : ''),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const { data } = await api.patch('/auth/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setMessage({ type: 'success', text: data.message });
      setForm(empty);
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Change password" subtitle="Use 8-16 characters with one uppercase letter and one special character.">
      <div className="card form-narrow">
        <Alert type={message.type || 'error'}>{message.text}</Alert>
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Current password" name="currentPassword" type="password" value={form.currentPassword} onChange={handleChange} error={errors.currentPassword} />
          <FormField label="New password" name="newPassword" type="password" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
          <FormField label="Confirm new password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
          <button className="btn" disabled={loading}>
            {loading ? 'Saving...' : 'Update password'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
