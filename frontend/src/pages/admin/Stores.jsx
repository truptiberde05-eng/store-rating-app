import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import useSort from '../../hooks/useSort';
import useDebounce from '../../hooks/useDebounce';
import Layout from '../../components/Layout';
import SortableTable from '../../components/SortableTable';
import { RatingValue } from '../../components/StarRating';
import Alert from '../../components/Alert';

export default function Stores() {
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [error, setError] = useState('');
  const { sortBy, order, onSort } = useSort('name');
  const debouncedFilters = useDebounce(filters);

  useEffect(() => {
    api
      .get('/admin/stores', { params: { ...debouncedFilters, sortBy, order } })
      .then((res) => {
        setStores(res.data.stores);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [debouncedFilters, sortBy, order]);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    { key: 'rating', label: 'Rating', sortable: true, render: (s) => <RatingValue value={s.rating} /> },
  ];

  return (
    <Layout title="Stores" subtitle="All stores on the platform with their average rating.">
      <Alert>{error}</Alert>
      <div className="filters">
        <input className="input" name="name" placeholder="Filter by name" value={filters.name} onChange={handleFilter} />
        <input className="input" name="email" placeholder="Filter by email" value={filters.email} onChange={handleFilter} />
        <input className="input" name="address" placeholder="Filter by address" value={filters.address} onChange={handleFilter} />
      </div>
      <SortableTable columns={columns} rows={stores} sortBy={sortBy} order={order} onSort={onSort} emptyText="No stores match these filters" />
    </Layout>
  );
}
