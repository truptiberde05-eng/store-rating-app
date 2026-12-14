import { useEffect, useState } from 'react';

// Waits until the user stops typing for `delay` ms before updating the value.
// Stops us from calling the API on every single key press.
export default function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
