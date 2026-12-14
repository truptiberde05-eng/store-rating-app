import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import { rules, validate } from '../../utils/validators';
import Layout from '../../components/Layout';
import FormField from '../../components/FormField';
import Alert from '../../components/Alert';

const fieldRules = { name: rules.storeName, email: rules.email, address: rules.address };

export default function AddStore() {
  const [form, setForm] = useState({ name: '', email: '', address: '', ownerId: '' });
  const [owners, setOwners] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Fill the "owner" dropdown with users that have the STORE_OWNER role
  useEffect(() => {
    api
      .get('/admin/users', { params: { role: 'STORE_OWNER', sortBy: 'name' } })
      .then((res) => setOwners(res.data.users))
      .catch(() => setOwners([]));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validate(form, fieldRules);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await api.post('/admin/stores', { ...form, ownerId: form.ownerId || null });
      navigate('/admin/stores');
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Add store" subtitle="Register a new store and (optionally) assign its owner.">
      <div className="card form-narrow">
        <Alert>{serverError}</Alert>
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Store name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <FormField label="Store email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <FormField label="Address (max 400 characters)" name="address" as="textarea" value={form.address} onChange={handleChange} error={errors.address} />
          <FormField label="Store owner (optional)" name="ownerId" as="select" value={form.ownerId} onChange={handleChange} error={errors.ownerId}>
            <option value="">No owner yet</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.email})
              </option>
            ))}
          </FormField>
          {owners.length === 0 && <p className="muted">No store owners exist yet. Add a user with the Store owner role first.</p>}
          <button className="btn" disabled={loading}>
            {loading ? 'Creating...' : 'Create store'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
