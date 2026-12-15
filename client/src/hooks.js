import { useEffect, useState } from 'react';
import api from './api.js';
import { subscribeLive } from './live.js';

/** Plain fetch helper - safe to call from effects or event handlers. */
export async function fetchProducts(query = '', signal) {
  const { data } = await api.get(`/products${query ? `?${query}` : ''}`, { signal });
  return data;
}

/** Product list that stays live: polls while visible and refreshes on admin changes. */
export function useProducts(query = '', autoLoad = true) {
  const [state, setState] = useState({ products: [], count: 0, pages: 0, priceRange: { min: 0, max: 0 }, loading: autoLoad, error: '' });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!autoLoad) { setState(prev => ({ ...prev, loading: false })); return undefined; }
    let active = true;
    let seq = 0;
    let hasData = false;
    const load = async (showLoading) => {
      const mine = ++seq;
      if (showLoading) setState(prev => ({ ...prev, loading: prev.products.length === 0, error: '' }));
      try {
        const { data } = await api.get(`/products${query ? `?${query}` : ''}`);
        if (!active || mine !== seq) return;
        hasData = Array.isArray(data.products) && data.products.length > 0;
        setState({ products: data.products || [], count: data.count || 0, pages: data.pages || 0, priceRange: data.priceRange || { min: 0, max: 0 }, loading: false, error: '' });
      } catch (err) {
        if (!active || mine !== seq || err.code === 'ERR_CANCELED') return;
        if (showLoading || !hasData) {
          setState(prev => ({
            ...prev,
            loading: false,
            error: prev.products.length ? '' : (err.friendly || err.response?.data?.message || 'We could not load the collection. Please try again.'),
          }));
        }
      }
    };
    setState(prev => ({ ...prev, loading: true, error: '' }));
    load(true);
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') load(false); }, 12000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(false); };
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    const off = subscribeLive(['products'], () => load(false));
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onVisible);
      off();
    };
  }, [query, autoLoad, reload]);

  return { ...state, retry: () => setReload(value => value + 1) };
}

export { useLivePolling } from './live.js';
