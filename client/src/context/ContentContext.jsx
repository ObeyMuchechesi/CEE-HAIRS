import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api';
import { DEFAULT_CONTENT, fillTemplate, parseContentRows } from '../../../shared/content.js';
import { notifyLive, useLivePolling } from '../live.js';

const ContentContext = createContext(null);

const fallback = {
  values: DEFAULT_CONTENT,
  c: key => DEFAULT_CONTENT[key] ?? '',
  lines: key => parseContentRows(DEFAULT_CONTENT[key] ?? ''),
  fill: (key, vars) => fillTemplate(DEFAULT_CONTENT[key] ?? '', vars),
  refresh: async () => {},
  notifyChange: () => {},
};

export const useContent = () => useContext(ContentContext) || fallback;

export function ContentProvider({ children }) {
  const [values, setValues] = useState(DEFAULT_CONTENT);
  const valuesRef = useRef(DEFAULT_CONTENT);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/content', { params: { t: Date.now() } });
      if (!data?.values) return;
      const next = { ...DEFAULT_CONTENT, ...data.values };
      if (JSON.stringify(next) !== JSON.stringify(valuesRef.current)) {
        valuesRef.current = next;
        setValues(next);
      }
    } catch { /* Keep the last known text while offline. */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useLivePolling(load, { types: 'content', intervalMs: 8000 });

  const c = useCallback(key => values[key] ?? DEFAULT_CONTENT[key] ?? '', [values]);
  const lines = useCallback(key => parseContentRows(values[key] ?? DEFAULT_CONTENT[key] ?? ''), [values]);
  const fill = useCallback((key, vars) => fillTemplate(values[key] ?? DEFAULT_CONTENT[key] ?? '', vars), [values]);
  const notifyChange = useCallback(() => notifyLive('content'), []);

  const value = useMemo(() => ({ values, c, lines, fill, refresh: load, notifyChange }), [values, c, lines, fill, load, notifyChange]);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}
