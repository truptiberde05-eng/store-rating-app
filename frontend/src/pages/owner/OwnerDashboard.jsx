import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import useSort from '../../hooks/useSort';
import Layout from '../../components/Layout';
import SortableTable from '../../components/SortableTable';
import { RatingValue } from '../../components/StarRating';
import Alert from '../../components/Alert';

export default function OwnerDashboard() {
  const [data, setData] = useState({ stores: [], raters: [] });
  const [error, setError] = useState('');
  const { sortBy, order, onSort } = useSort('date', 'desc');

  useEffect(() => {
    api
      .get('/owner/dashboard', { params: { sortBy, order } })
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [sortBy, order]);

  const columns = [
    { key: 'name', label: 'User name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'store', label: 'Store', sortable: true, render: (r) => r.store_name },
    { key: 'rating', label: 'Rating', sortable: true, render: (r) => <RatingValue value={r.rating} /> },
    { key: 'date', label: 'Date', sortable: true, render: (r) => new Date(r.date).toLocaleDateString() },
  ];

  return (
    <Layout title="My store dashboard" subtitle="See your average rating and who rated your store.">
      <Alert>{error}</Alert>

      {data.stores.length === 0 && !error && (
        <div className="card">No store is linked to your account yet. Ask the admin to assign one.</div>
      )}

      <div className="stats">
        {data.stores.map((s) => (
          <div className="stat-card" key={s.id}>
            <div className="label">{s.name}</div>
            <div className="num">{s.average_rating ?? '-'}</div>
            <div className="label">
              average rating from {s.rating_count} {s.rating_count === 1 ? 'user' : 'users'}
            </div>
          </div>
        ))}
      </div>

      <h2 className="section-title">Users who rated your store</h2>
      <SortableTable
        columns={columns}
        rows={data.raters}
        sortBy={sortBy}
        order={order}
        onSort={onSort}
        emptyText="No one has rated your store yet"
      />
    </Layout>
  );
}
