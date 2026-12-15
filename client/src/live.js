import { useEffect, useRef } from 'react';

const CHANNEL_NAME = 'cee-hairs-live';
const STORAGE_KEY = 'cee_live_event';
let channel = null;

function getChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

/** Tell every open tab/app on this device that store data changed. */
export function notifyLive(type = 'all') {
  const payload = { type, at: Date.now() };
  try { getChannel()?.postMessage(payload); } catch { /* Broadcast is optional. */ }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch { /* Storage can be blocked. */ }
}

/** Run handler when another tab or the admin panel changes matching data. */
export function subscribeLive(types, handler) {
  const list = Array.isArray(types) ? types : String(types).split(',');
  const matches = data => Boolean(data) && (list.includes(data.type) || list.includes('all') || data.type === 'all');
  const onMessage = event => { if (matches(event.data)) handler(event.data); };
  const ch = getChannel();
  if (ch) ch.addEventListener('message', onMessage);
  const onStorage = event => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try { const data = JSON.parse(event.newValue); if (matches(data)) handler(data); } catch { /* Ignore bad local events. */ }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    if (ch) ch.removeEventListener('message', onMessage);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * Keep data fresh without a manual refresh: poll while visible, refetch on focus/reconnect,
 * and react at once to admin changes made in the same browser or another tab.
 */
export function useLivePolling(load, { types = 'all', intervalMs = 10000, enabled = true } = {}) {
  const loadRef = useRef(load);
  loadRef.current = load;
  const typeKey = Array.isArray(types) ? types.join(',') : String(types);
  useEffect(() => {
    if (!enabled) return undefined;
    const run = () => { if (document.visibilityState === 'visible') loadRef.current?.(); };
    const timer = window.setInterval(run, intervalMs);
    const onVisible = () => run();
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    const off = subscribeLive(typeKey.split(','), () => loadRef.current?.());
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
      off();
    };
  }, [enabled, intervalMs, typeKey]);
}
