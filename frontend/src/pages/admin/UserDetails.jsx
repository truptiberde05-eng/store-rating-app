import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import Layout from '../../components/Layout';
import Alert from '../../components/Alert';
import { RatingValue } from '../../components/StarRating';

export default function UserDetails() {
  const { id } = useParams(); // the :id part of /admin/users/:id
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/admin/users/${id}`)
      .then((res) => setUser(res.data.user))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  return (
    <Layout title="User details">
      <p>
        <Link to="/admin/users">&larr; Back to users</Link>
      </p>
      <Alert>{error}</Alert>
      {user && (
        <div className="card">
          <dl className="detail-grid">
            <dt>Name</dt>
            <dd>{user.name}</dd>
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Address</dt>
            <dd>{user.address || '-'}</dd>
            <dt>Role</dt>
            <dd>{user.role.replace('_', ' ')}</dd>
            {user.role === 'STORE_OWNER' && (
              <>
                <dt>Rating</dt>
                <dd>
                  <RatingValue value={user.rating} />
                </dd>
              </>
            )}
          </dl>

          {user.role === 'STORE_OWNER' && (
            <>
              <h2 className="section-title">Stores owned</h2>
              {user.stores.length === 0 && <p className="muted">This owner has no store yet.</p>}
              <ul>
                {user.stores.map((s) => (
                  <li key={s.id}>
                    {s.name} - <RatingValue value={s.rating} /> <span className="muted">({s.rating_count} ratings)</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </Layout>
  );
}
