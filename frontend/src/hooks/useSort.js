import { useState } from 'react';

// Keeps track of which column is sorted and in which direction.
// Clicking the same column flips asc <-> desc.
export default function useSort(defaultKey, defaultOrder = 'asc') {
  const [sortBy, setSortBy] = useState(defaultKey);
  const [order, setOrder] = useState(defaultOrder);

  const onSort = (key) => {
    if (key === sortBy) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setOrder('asc');
    }
  };

  return { sortBy, order, onSort };
}
