import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import useSort from '../../hooks/useSort';
import useDebounce from '../../hooks/useDebounce';
import Layout from '../../components/Layout';
import SortableTable from '../../components/SortableTable';
import StarRating, { RatingValue } from '../../components/StarRating';
import Alert from '../../components/Alert';

// The "submit / modify rating" part of one table row
function RatingCell({ store, onSaved, onMessage }) {
  const [value, setValue] = useState(store.my_rating || 0);
  const [saving, setSaving] = useState(false);

  // If the list reloads with a new saved rating, show it
  useEffect(() => setValue(store.my_rating || 0), [store.my_rating]);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.post(`/stores/${store.id}/rating`, { rating: value });
      onMessage({ type: 'success', text: `${data.message} for ${store.name}` });
      onSaved(); // reload list so overall rating updates
    } catch (err) {
      onMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const hasRated = Boolean(store.my_rating);
  return (
    <div className="rating-cell">
      <StarRating value={value} onChange={setValue} />
      <button className="btn btn-small" onClick={save} disabled={saving || value === 0 || value === store.my_rating}>
        {saving ? 'Saving...' : hasRated ? 'Modify' : 'Submit'}
      </button>
    </div>
  );
}

export default function StoreList() {
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const { sortBy, order, onSort } = useSort('name');
  const debouncedSearch = useDebounce(search);

  const load = useCallback(() => {
    api
      .get('/stores', { params: { search: debouncedSearch, sortBy, order } })
      .then((res) => setStores(res.data.stores))
      .catch((err) => setMessage({ type: 'error', text: getErrorMessage(err) }));
  }, [debouncedSearch, sortBy, order]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { key: 'name', label: 'Store name', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'overall_rating',
      label: 'Overall rating',
      sortable: true,
      render: (s) => (
        <>
          <RatingValue value={s.overall_rating} /> {s.rating_count > 0 && <span className="muted">({s.rating_count})</span>}
        </>
      ),
    },
    {
      key: 'my_rating',
      label: 'Your rating',
      sortable: true,
      render: (s) => (s.my_rating ? <strong>{s.my_rating} / 5</strong> : <span className="muted">Not rated</span>),
    },
    {
      key: 'action',
      label: 'Rate this store',
      render: (s) => <RatingCell store={s} onSaved={load} onMessage={setMessage} />,
    },
  ];

  return (
    <Layout title="Stores" subtitle="Find a store and give it 1 to 5 stars. You can change your rating any time.">
      <Alert type={message.type || 'error'}>{message.text}</Alert>
      <div className="filters">
        <input
          className="input"
          placeholder="Search by store name or address"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <SortableTable columns={columns} rows={stores} sortBy={sortBy} order={order} onSort={onSort} emptyText="No stores found" />
    </Layout>
  );
}
