import { useEffect, useState } from 'react';
import api from './api.js';

/** Plain fetch helper - safe to call from effects or event handlers. */
export async function fetchProducts(query = '', signal) {
  const { data } = await api.get(`/products${query ? `?${query}` : ''}`, { signal });
  return data;
}

/** React hook wrapper around fetchProducts for pages that render a product grid. */
export function useProducts(query = '', autoLoad = true) {
  const [state, setState] = useState({ products: [], count: 0, pages: 0, priceRange: { min: 0, max: 0 }, loading: autoLoad, error: '' });
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!autoLoad) { setState(prev => ({ ...prev, loading: false })); return; }
    const controller = new AbortController();
    setState(prev => ({ ...prev, loading: true, error: '' }));
    api.get(`/products${query ? `?${query}` : ''}`, { signal: controller.signal })
      .then(({ data }) => setState({ ...data, loading: false, error: '' }))
      .catch((err) => { if (err.code !== 'ERR_CANCELED') setState(prev => ({ ...prev, loading: false, error: err.friendly || err.response?.data?.message || 'We could not load the collection. Please try again.' })); });
    return () => controller.abort();
  }, [query, autoLoad, reload]);
  return { ...state, retry: () => setReload(value => value + 1) };
}
