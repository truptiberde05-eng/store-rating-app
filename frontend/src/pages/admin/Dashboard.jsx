import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import Alert from '../../components/Alert';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setStats(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const cards = stats
    ? [
        ['Total users', stats.totalUsers],
        ['Total stores', stats.totalStores],
        ['Total ratings submitted', stats.totalRatings],
      ]
    : [];

  return (
    <Layout title="Admin dashboard" subtitle="A quick look at the whole platform.">
      <Alert>{error}</Alert>
      {!stats && !error && <p className="muted">Loading...</p>}
      <div className="stats">
        {cards.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <div className="num">{value}</div>
            <div className="label">{label}</div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
