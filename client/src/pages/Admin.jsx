import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, KeyRound, Plus, Pencil, Trash2, LogOut, Package, ShoppingBag, DollarSign, AlertTriangle, X, RefreshCw } from 'lucide-react';
import api, { apiMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { ProductImage } from '../components/ShopOverlays';
import toast from 'react-hot-toast';

const CATEGORIES = ['Lace Front', 'Full Lace', '360 Lace', 'Headband', 'U-Part', 'Closure Wigs', 'Bob Wigs', 'Curly Wigs', 'Men Wigs'];
const AUDIENCES = ['Women', 'Men', 'Unisex'];
const HAIR_TYPES = ['Virgin Hair', 'Human Hair', 'Synthetic Blend'];
const TEXTURES = ['Straight', 'Body Wave', 'Deep Wave', 'Curly', 'Kinky Curly', 'Yaki'];
const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const EMPTY_FORM = {
  name: '', slug: '', description: '', category: 'Lace Front', audience: 'Women',
  hairType: 'Virgin Hair', texture: 'Body Wave', length: '18', color: '#1B',
  density: '180%', capSize: 'Medium 22.5"', price: '', comparePrice: '', stock: '10',
  images: '/images/wig-1.jpg', tags: 'latest-fashion',
  fromPrice: false, includesExtraDiscount: true, featured: false, bestSeller: false, newArrival: true,
};

const toSlug = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Admin() {
  const { user, adminLogin, signOut, changePassword } = useAuth();
  const [creds, setCreds] = useState({ email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');

  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saveBusy, setSaveBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const isAdmin = Boolean(user?.isAdmin);

  const loadAll = async () => {
    setLoadingData(true);
    setDataError('');
    try {
      const [prodRes, orderRes] = await Promise.all([
        api.get('/products?limit=48'),
        api.get('/orders'),
      ]);
      setProducts(prodRes.data.products || []);
      setOrders(orderRes.data || []);
    } catch (err) {
      setDataError(apiMessage(err, 'Could not load admin data.'));
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  const stats = useMemo(() => {
    const lowStock = products.filter(p => p.stock <= 5).length;
    const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    return { products: products.length, lowStock, orders: orders.length, revenue };
  }, [products, orders]);

  const submitLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await adminLogin(creds.email, creds.password);
      toast.success('Logged in to Cee Hairs Admin.');
    } catch (err) {
      const fallback = err?.response?.status === 404
        ? 'Admin login is unavailable because the backend is not connected.'
        : 'Invalid admin email or password.';
      setAuthError(apiMessage(err, fallback));
    } finally {
      setAuthBusy(false);
    }
  };

  const openPassword = () => {
    setPwForm({ current: '', next: '', confirm: '' });
    setPwError('');
    setPwOpen(true);
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pwForm.current) return setPwError('Enter your current password.');
    if (pwForm.next.length < 8) return setPwError('Use a new password with at least 8 characters.');
    if (new TextEncoder().encode(pwForm.next).length > 72) return setPwError('Use a new password with at most 72 characters.');
    if (pwForm.next !== pwForm.confirm) return setPwError('The new passwords do not match.');
    if (pwForm.next === pwForm.current) return setPwError('Choose a new password that is different from your current password.');
    setPwBusy(true);
    try {
      await changePassword(pwForm.current, pwForm.next);
      setPwOpen(false);
      toast.success('Password updated. Other sessions were signed out.');
    } catch (err) {
      setPwError(apiMessage(err, 'Could not change your password. Please try again.'));
    } finally {
      setPwBusy(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      slug: p.slug || '',
      description: p.description || '',
      category: p.category || 'Lace Front',
      audience: p.audience || 'Women',
      hairType: p.hairType || 'Virgin Hair',
      texture: p.texture || 'Body Wave',
      length: String(p.length ?? 18),
      color: p.color || '#1B',
      density: p.density || '180%',
      capSize: p.capSize || 'Medium 22.5"',
      price: String(p.price ?? ''),
      comparePrice: p.comparePrice ? String(p.comparePrice) : '',
      stock: String(p.stock ?? 10),
      images: (p.images || []).join(', '),
      tags: (p.tags || []).join(', '),
      fromPrice: Boolean(p.fromPrice),
      includesExtraDiscount: p.includesExtraDiscount !== false,
      featured: Boolean(p.featured),
      bestSeller: Boolean(p.bestSeller),
      newArrival: Boolean(p.newArrival),
    });
    setFormError('');
    setModalOpen(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    const price = Number(form.price);
    const comparePrice = form.comparePrice.trim() ? Number(form.comparePrice) : undefined;
    const length = Number(form.length);
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price < 0) return setFormError('Enter a valid sale price.');
    if (comparePrice !== undefined && (!Number.isFinite(comparePrice) || comparePrice < price)) {
      return setFormError('Regular price must be greater than or equal to the sale price.');
    }
    const payload = {
      name: form.name.trim(),
      slug: (form.slug.trim() || toSlug(form.name)).toLowerCase(),
      description: form.description.trim(),
      category: form.category,
      audience: form.audience,
      hairType: form.hairType,
      texture: form.texture,
      length: Number.isFinite(length) ? length : 18,
      color: form.color.trim() || '#1B',
      density: form.density.trim() || '180%',
      capSize: form.capSize.trim() || 'Medium 22.5"',
      price,
      ...(comparePrice !== undefined ? { comparePrice } : {}),
      stock: Number.isFinite(stock) ? stock : 10,
      images: form.images.split(',').map(s => s.trim()).filter(Boolean),
      tags: form.tags.split(',').map(s => s.trim()).filter(Boolean),
      fromPrice: form.fromPrice,
      includesExtraDiscount: form.includesExtraDiscount,
      featured: form.featured,
      bestSeller: form.bestSeller,
      newArrival: form.newArrival,
    };
    setSaveBusy(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/products/${editingId}`, payload);
        setProducts(prev => prev.map(item => (item._id === editingId ? data : item)));
        toast.success('Product updated.');
      } else {
        const { data } = await api.post('/products', payload);
        setProducts(prev => [data, ...prev]);
        toast.success('Product added to catalogue.');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(apiMessage(err, 'Could not save product.'));
    } finally {
      setSaveBusy(false);
    }
  };

  const deleteProduct = async (p) => {
    if (!window.confirm(`Delete "${p.name}" from the catalogue?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      setProducts(prev => prev.filter(item => item._id !== p._id));
      toast.success('Product deleted.');
    } catch (err) {
      toast.error(apiMessage(err, 'Could not delete product.'));
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status });
      setOrders(prev => prev.map(o => (o._id === orderId ? { ...o, status: data.status, isDelivered: data.isDelivered } : o)));
      toast.success(`Order updated to ${status}.`);
    } catch (err) {
      toast.error(apiMessage(err, 'Could not update order status.'));
    }
  };

  if (!isAdmin) {
    return (
      <div className="wrap py-14 sm:py-20">
        <div className="mx-auto max-w-[440px]">
          <div className="text-center">
            <img src="/images/logo.png" alt="Cee Hairs Premium Wigs" className="mx-auto h-16 w-16 rounded-2xl object-cover bg-black border border-gold-400/40 shadow-md" />
            <p className="eyebrow mt-5">Admin Portal</p>
            <h1 className="mt-2 font-display text-[38px] leading-tight">Admin Login</h1>
            <p className="mt-2 text-sm text-plum-600">
              {user ? `Logged in as ${user.email} (customer account). Log in with an admin account to manage products and orders.` : 'Log in with your admin account to manage the catalogue and orders.'}
            </p>
          </div>
          <form onSubmit={submitLogin} className="paper p-7 mt-8 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">Admin Email</label>
              <input id="admin-email" type="email" required value={creds.email} onChange={e => setCreds({ ...creds, email: e.target.value })} placeholder="admin@ceehairs.com" className="field" autoComplete="username" />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">Password</label>
              <input id="admin-password" type="password" required value={creds.password} onChange={e => setCreds({ ...creds, password: e.target.value })} className="field" autoComplete="current-password" />
            </div>
            {authError && <div role="alert" className="rounded-xl bg-[#f6e3dc] text-[12px] text-[#8c4a3c] px-4 py-3">{authError}</div>}
            <button disabled={authBusy} className="btn-dark w-full">
              <ShieldCheck size={16} /> {authBusy ? 'Logging in…' : 'Login to Admin'}
            </button>
            <p className="text-[11px] text-plum-600 flex items-center justify-center gap-1.5"><Lock size={11} /> Restricted to Cee Hairs administrators.</p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap py-9 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-plum-900/10 pb-6">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><ShieldCheck size={13} /> Cee Hairs Admin</p>
          <h1 className="mt-2 font-display text-[36px] sm:text-[44px] leading-tight">Store Management</h1>
          <p className="text-xs text-plum-600 mt-1">Signed in as <span className="font-medium text-plum-900">{user.email}</span></p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={loadAll} disabled={loadingData} className="btn-light min-h-[40px] px-4 py-2"><RefreshCw size={14} className={loadingData ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={openPassword} className="btn-light min-h-[40px] px-4 py-2"><KeyRound size={14} /> Change password</button>
          <button onClick={openCreate} className="btn-dark min-h-[40px] px-5 py-2"><Plus size={15} /> Add wig</button>
          <button onClick={() => signOut().catch(e => toast.error(e.message))} className="btn-light min-h-[40px] px-4 py-2"><LogOut size={14} /> Sign out</button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
        <div className="paper p-5"><div className="flex items-center justify-between text-plum-600 text-xs uppercase tracking-wider"><span>Catalogue</span><ShoppingBag size={15} /></div><p className="mt-2 font-display text-3xl">{stats.products}</p></div>
        <div className="paper p-5"><div className="flex items-center justify-between text-plum-600 text-xs uppercase tracking-wider"><span>Low Stock</span><AlertTriangle size={15} /></div><p className="mt-2 font-display text-3xl">{stats.lowStock}</p></div>
        <div className="paper p-5"><div className="flex items-center justify-between text-plum-600 text-xs uppercase tracking-wider"><span>Orders</span><Package size={15} /></div><p className="mt-2 font-display text-3xl">{stats.orders}</p></div>
        <div className="paper p-5"><div className="flex items-center justify-between text-plum-600 text-xs uppercase tracking-wider"><span>Revenue</span><DollarSign size={15} /></div><p className="mt-2 font-display text-3xl">${stats.revenue.toFixed(2)}</p></div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mt-8 border-b border-plum-900/10">
        {[['products', `Products (${products.length})`], ['orders', `Orders (${orders.length})`]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-5 py-3 text-xs uppercase tracking-[.15em] font-semibold border-b-2 transition-colors ${tab === key ? 'border-plum-700 text-plum-900' : 'border-transparent text-plum-600 hover:text-plum-900'}`}>
            {label}
          </button>
        ))}
        <Link to="/shop" className="ml-auto text-xs text-plum-700 hover:underline pb-2">View live storefront →</Link>
      </div>

      {dataError && <div role="alert" className="mt-6 rounded-xl bg-[#f6e3dc] text-xs text-[#8c4a3c] px-4 py-3">{dataError}</div>}

      {tab === 'products' ? (
        <div className="mt-6 paper overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-plum-900/10 text-[10px] uppercase tracking-[.16em] text-plum-600 bg-plum-50/70">
              <tr>
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Audience</th>
                <th className="py-3.5 px-4">Sale / Warehouse</th>
                <th className="py-3.5 px-4">Stock</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-plum-900/[.07]">
              {products.map(p => (
                <tr key={p._id} className="hover:bg-plum-50/40">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-14 rounded-lg overflow-hidden bg-plum-100 shrink-0"><ProductImage product={p} className="w-full h-full object-cover" /></div>
                      <div>
                        <p className="font-medium text-plum-900">{p.name}</p>
                        <p className="text-[11px] text-plum-600">{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">{p.category}</td>
                  <td className="py-3 px-4 text-xs">{p.audience || 'Women'}</td>
                  <td className="py-3 px-4 text-xs">
                    <span className="font-semibold text-plum-900">${p.price.toFixed(2)}</span>
                    <span className="block text-[11px] text-emerald-700">WH: ${(p.price * 0.85).toFixed(2)}</span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium ${p.stock <= 5 ? 'bg-red-100 text-red-700' : 'bg-plum-100 text-plum-800'}`}>{p.stock} left</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} className="p-2 rounded-lg hover:bg-plum-100 text-plum-700"><Pencil size={15} /></button>
                      <button onClick={() => deleteProduct(p)} aria-label={`Delete ${p.name}`} className="p-2 rounded-lg hover:bg-red-50 text-red-600"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loadingData && products.length === 0 && (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-plum-600">No products in catalogue.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 paper overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-plum-900/10 text-[10px] uppercase tracking-[.16em] text-plum-600 bg-plum-50/70">
              <tr>
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-plum-900/[.07]">
              {orders.map(o => (
                <tr key={o._id} className="hover:bg-plum-50/40">
                  <td className="py-3.5 px-4 text-xs">
                    <p className="font-semibold">#{String(o._id).slice(-8).toUpperCase()}</p>
                    <p className="text-[11px] text-plum-600">{new Date(o.createdAt).toLocaleDateString()}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <p className="font-medium">{o.user?.name || 'Customer'}</p>
                    <p className="text-[11px] text-plum-600">{o.user?.email || ''}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {o.orderItems?.map((it, idx) => <p key={idx}>{it.qty}× {it.name}</p>)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold">${(o.totalPrice || 0).toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-xs">
                    <span>{o.paymentMethod}</span>
                    <span className={`block text-[10px] font-medium ${o.isPaid ? 'text-emerald-700' : 'text-plum-600'}`}>{o.isPaid ? 'Paid' : 'Unpaid'}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <select value={o.status} onChange={e => updateOrderStatus(o._id, e.target.value)} className="rounded-lg border border-plum-900/15 bg-[#fffdfa] px-2.5 py-1.5 text-xs min-h-[36px]">
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {!loadingData && orders.length === 0 && (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-plum-600">No orders placed yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {pwOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-plum-900/45 p-4">
          <div role="dialog" aria-modal="true" aria-label="Change password" className="w-full max-w-md rounded-[22px] bg-[#faf8f4] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-plum-900/10">
              <h2 className="font-display text-3xl">Change password</h2>
              <button onClick={() => setPwOpen(false)} aria-label="Close password form" className="p-2 hover:bg-plum-100 rounded-full"><X size={20} /></button>
            </div>
            <p className="mt-4 text-xs text-plum-600">Signed in as <span className="font-medium text-plum-900">{user.email}</span>. Changing your password signs out every other session.</p>
            <form onSubmit={submitPassword} className="mt-5 space-y-4 text-sm">
              <div>
                <label htmlFor="pw-current" className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Current password</label>
                <input id="pw-current" type="password" required autoComplete="current-password" value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} className="field" />
              </div>
              <div>
                <label htmlFor="pw-next" className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">New password</label>
                <input id="pw-next" type="password" required autoComplete="new-password" minLength={8} value={pwForm.next} onChange={e => setPwForm({ ...pwForm, next: e.target.value })} className="field" />
                <p className="mt-1.5 text-[11px] text-plum-600">Use at least 8 characters.</p>
              </div>
              <div>
                <label htmlFor="pw-confirm" className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Confirm new password</label>
                <input id="pw-confirm" type="password" required autoComplete="new-password" value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} className="field" />
              </div>
              {pwError && <div role="alert" className="rounded-xl bg-[#f6e3dc] text-xs text-[#8c4a3c] px-4 py-3">{pwError}</div>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setPwOpen(false)} className="btn-light">Cancel</button>
                <button disabled={pwBusy} className="btn-dark">{pwBusy ? 'Saving…' : 'Update password'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-plum-900/45 p-4">
          <div role="dialog" aria-modal="true" aria-label={editingId ? 'Edit product' : 'Add product'} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[22px] bg-[#faf8f4] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-plum-900/10">
              <h2 className="font-display text-3xl">{editingId ? 'Edit wig' : 'Add new wig'}</h2>
              <button onClick={() => setModalOpen(false)} aria-label="Close modal" className="p-2 hover:bg-plum-100 rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={saveProduct} className="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Name</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value, ...(editingId ? {} : { slug: toSlug(e.target.value) }) })} className="field" />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Slug</label>
                <input required value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} className="field" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Description</label>
                <textarea required rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="field resize-none" />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="field">{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Audience</label>
                <select value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })} className="field">{AUDIENCES.map(a => <option key={a}>{a}</option>)}</select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Hair Type</label>
                <select value={form.hairType} onChange={e => setForm({ ...form, hairType: e.target.value })} className="field">{HAIR_TYPES.map(h => <option key={h}>{h}</option>)}</select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Texture</label>
                <select value={form.texture} onChange={e => setForm({ ...form, texture: e.target.value })} className="field">{TEXTURES.map(t => <option key={t}>{t}</option>)}</select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Sale Price ($)</label>
                <input type="number" step="0.01" min="0" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="field" />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Regular Price ($)</label>
                <input type="number" step="0.01" min="0" value={form.comparePrice} onChange={e => setForm({ ...form, comparePrice: e.target.value })} className="field" />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Length (inches)</label>
                <input type="number" min="4" max="36" required value={form.length} onChange={e => setForm({ ...form, length: e.target.value })} className="field" />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Stock</label>
                <input type="number" min="0" required value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} className="field" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Images (comma-separated URLs or /images/...)</label>
                <input value={form.images} onChange={e => setForm({ ...form, images: e.target.value })} className="field" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Tags (comma-separated: latest-fashion, trending-black-women, men)</label>
                <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="field" />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1 text-xs">
                {[['featured', 'Featured'], ['bestSeller', 'Best seller'], ['newArrival', 'New arrival'], ['fromPrice', 'Show "From $X"'], ['includesExtraDiscount', 'Extra 15% off badge']].map(([k, label]) => (
                  <label key={k} className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form[k]} onChange={e => setForm({ ...form, [k]: e.target.checked })} className="w-4 h-4 accent-[#503344]" />
                    {label}
                  </label>
                ))}
              </div>
              {formError && <div role="alert" className="sm:col-span-2 rounded-xl bg-[#f6e3dc] text-xs text-[#8c4a3c] px-4 py-3">{formError}</div>}
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-light">Cancel</button>
                <button disabled={saveBusy} className="btn-dark">{saveBusy ? 'Saving…' : editingId ? 'Save changes' : 'Create product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
