import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import useSort from '../../hooks/useSort';
import useDebounce from '../../hooks/useDebounce';
import Layout from '../../components/Layout';
import SortableTable from '../../components/SortableTable';
import { RatingValue } from '../../components/StarRating';
import Alert from '../../components/Alert';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [error, setError] = useState('');
  const { sortBy, order, onSort } = useSort('name');
  const debouncedFilters = useDebounce(filters);

  // Re-fetch whenever filters (after typing stops) or sorting change
  useEffect(() => {
    api
      .get('/admin/users', { params: { ...debouncedFilters, sortBy, order } })
      .then((res) => {
        setUsers(res.data.users);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [debouncedFilters, sortBy, order]);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (u) => <Link to={`/admin/users/${u.id}`}>{u.name}</Link> },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    { key: 'role', label: 'Role', sortable: true, render: (u) => u.role.replace('_', ' ') },
    // Rating is only meaningful for store owners
    { key: 'rating', label: 'Rating', sortable: true, render: (u) => (u.role === 'STORE_OWNER' ? <RatingValue value={u.rating} /> : '-') },
  ];

  return (
    <Layout title="Users" subtitle="Admins, store owners and normal users. Click a name for details.">
      <Alert>{error}</Alert>
      <div className="filters">
        <input className="input" name="name" placeholder="Filter by name" value={filters.name} onChange={handleFilter} />
        <input className="input" name="email" placeholder="Filter by email" value={filters.email} onChange={handleFilter} />
        <input className="input" name="address" placeholder="Filter by address" value={filters.address} onChange={handleFilter} />
        <select className="input" name="role" value={filters.role} onChange={handleFilter}>
          <option value="">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="USER">Normal user</option>
          <option value="STORE_OWNER">Store owner</option>
        </select>
      </div>
      <SortableTable columns={columns} rows={users} sortBy={sortBy} order={order} onSort={onSort} emptyText="No users match these filters" />
    </Layout>
  );
}
