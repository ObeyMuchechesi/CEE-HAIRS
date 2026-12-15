import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

const CartContext = createContext();
export const useCart = () => useContext(CartContext);
const readBag = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('cee_cart_v2') || '[]');
    return Array.isArray(parsed) ? parsed.filter(i => i?._id && i.slug && Number.isFinite(i.price) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 10 && i.images?.[0] && i.variant?.length && i.variant?.texture).slice(0, 30) : [];
  } catch { return []; }
};
export function CartProvider({ children }) {
  const [items, setItems] = useState(readBag);
  const [drawer, setDrawer] = useState(false);
  const [notice, setNotice] = useState('');
  const keyOf = ({ _id, variant }) => `${_id}:${variant.length}:${variant.texture}`;
  useEffect(() => {
    try { localStorage.setItem('cee_cart_v2', JSON.stringify(items)); }
    catch { setNotice('Your browser could not save your bag. Keep this tab open while shopping.'); }
  }, [items]);
  useEffect(() => { const sync = e => { if (e.key === 'cee_cart_v2') setItems(readBag()); }; window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, []);
  const add = useCallback(product => {
    const variant = { length: product.variant?.length || product.length, texture: product.variant?.texture || `${product.density || '180%'} ${product.texture}` };
    const key = keyOf({ _id: product._id, variant });
    let added = false;
    setItems(prev => {
      const previous = prev.find(item => keyOf(item) === key);
      const max = Math.min(10, product.stock ?? 10);
      if ((previous?.qty || 0) + 1 > max) { setNotice(max === 10 ? 'Each style is limited to 10 per order.' : 'You have reached the available quantity for this style.'); return prev; }
      added = true;
      return previous ? prev.map(item => keyOf(item) === key ? { ...item, qty: item.qty + 1, price: product.price, stock: product.stock ?? item.stock } : item) : [...prev, { ...product, variant, qty: 1 }];
    });
    if (added) { setNotice(`${product.name} added to your bag.`); setDrawer(true); }
    return added;
  }, []);
  const remove = useCallback((key) => setItems(prev => prev.filter(item => keyOf(item) !== key)), []);
  const updateQty = useCallback((key, qty) => {
    setItems(prev => prev.map(item => keyOf(item) === key ? { ...item, qty: Math.min(Number.isInteger(qty) ? qty : 0, 10, item.stock ?? 10) } : item).filter(item => item.qty > 0));
  }, []);
  const clear = useCallback(() => setItems([]), []);
  const refresh = useCallback(products => setItems(prev => prev.filter(item => products.some(p => p._id === item._id && p.stock > 0)).map(item => {
    const p = products.find(p => p._id === item._id); return { ...item, stock: p.stock, price: p.price, qty: Math.min(item.qty, p.stock) };
  })), []);
  const { count, total } = useMemo(() => items.reduce((acc, item) => ({ count: acc.count + item.qty, total: acc.total + item.price * item.qty }), { count: 0, total: 0 }), [items]);
  return <CartContext.Provider value={{ items, add, remove, updateQty, clear, refresh, total, count, drawer, setDrawer, notice, setNotice }}>{children}</CartContext.Provider>;
}
