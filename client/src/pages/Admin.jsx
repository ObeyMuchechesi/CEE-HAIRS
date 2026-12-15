import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Lock, KeyRound, Plus, Pencil, Trash2, LogOut, Package, ShoppingBag,
  DollarSign, TrendingUp, AlertTriangle, X, RefreshCw, LayoutDashboard, FileText,
  Save, RotateCcw, ChevronDown, ChevronUp, Clock, CheckCircle2, Truck, Users, BarChart3, Store, MessageCircle,
} from 'lucide-react';
import api, { apiMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { useLivePolling } from '../hooks';
import { notifyLive } from '../live';
import { ProductImage } from '../components/ShopOverlays';
import { CONTENT_SCHEMA, DEFAULT_CONTENT } from '../../../shared/content.js';
import { whatsappUrl, fulfillmentOf, formatAddress } from '../../../shared/whatsapp.js';
import toast from 'react-hot-toast';

const CATEGORIES = ['Lace Front', 'Full Lace', '360 Lace', 'Headband', 'U-Part', 'Closure Wigs', 'Bob Wigs', 'Curly Wigs', 'Men Wigs'];
const AUDIENCES = ['Women', 'Men', 'Unisex'];
const HAIR_TYPES = ['Virgin Hair', 'Human Hair', 'Synthetic Blend'];
const TEXTURES = ['Straight', 'Body Wave', 'Deep Wave', 'Curly', 'Kinky Curly', 'Yaki'];
const STATUSES = ['Pending', 'Confirmed', 'Ready', 'Completed', 'Cancelled'];

const EMPTY_FORM = {
  name: '', slug: '', description: '', category: 'Lace Front', audience: 'Women',
  hairType: 'Virgin Hair', texture: 'Body Wave', length: '18', color: '#1B',
  density: '180%', capSize: 'Medium 22.5"', price: '', comparePrice: '', costPrice: '', stock: '10',
  images: '/images/wig-1.jpg', tags: 'latest-fashion',
  fromPrice: false, includesExtraDiscount: true, featured: false, bestSeller: false, newArrival: true,
};

const toSlug = text => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const money = value => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const compactMoney = value => `$${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

function KpiCard({ label, value, note, icon: Icon, tone = 'plum' }) {
  return <div className="paper p-4 sm:p-5">
    <div className="flex items-center justify-between gap-2 text-plum-600 text-[10px] sm:text-[11px] uppercase tracking-wider">
      <span>{label}</span>
      <Icon size={16} className="shrink-0" />
    </div>
    <p className={`mt-2 font-display text-[28px] sm:text-[32px] leading-none ${tone === 'green' ? 'text-emerald-800' : tone === 'red' ? 'text-[#a45a45]' : 'text-plum-900'}`}>{value}</p>
    {note && <p className="mt-1.5 text-[10px] sm:text-[11px] text-plum-600 leading-4">{note}</p>}
  </div>;
}

function OrderStatusBadge({ status }) {
  const styles = {
    Pending: 'bg-[#f3e8d8] text-[#7a5a32]',
    Confirmed: 'bg-[#e8e3f1] text-[#57416e]',
    Ready: 'bg-[#e1edf0] text-[#355d68]',
    Completed: 'bg-[#e2efe4] text-[#2f6140]',
    Cancelled: 'bg-[#f6e3dc] text-[#8c4a3c]',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide ${styles[status] || 'bg-plum-100 text-plum-800'}`}>{status}</span>;
}

export default function Admin() {
  const { user, adminLogin, signOut, changePassword } = useAuth();
  const { values: liveValues, refresh: refreshContent } = useContent();
  const [creds, setCreds] = useState({ email: '', password: '' });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');

  const [tab, setTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saveBusy, setSaveBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const [contentDraft, setContentDraft] = useState({ ...DEFAULT_CONTENT });
  const [contentDirty, setContentDirty] = useState(false);
  const [contentBusy, setContentBusy] = useState(false);
  const [contentError, setContentError] = useState('');
  const [openSections, setOpenSections] = useState({ brand: true });

  const isAdmin = Boolean(user?.isAdmin);

  const loadAll = useCallback(async ({ initial = false } = {}) => {
    if (!isAdmin) return;
    if (initial) setLoadingData(true);
    try {
      const [prodRes, orderRes, statsRes] = await Promise.allSettled([
        api.get('/products?limit=48'),
        api.get('/orders'),
        api.get(`/orders/stats?t=${Date.now()}`),
      ]);
      const failures = [];
      if (prodRes.status === 'fulfilled') setProducts(prodRes.value.data.products || []); else failures.push(prodRes.reason);
      if (orderRes.status === 'fulfilled') setOrders(Array.isArray(orderRes.value.data) ? orderRes.value.data : []); else failures.push(orderRes.reason);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || null); else failures.push(statsRes.reason);
      setDataError(initial && failures.length ? apiMessage(failures[0], 'Could not load admin data.') : '');
    } finally {
      if (initial) setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => { if (isAdmin) loadAll({ initial: true }); }, [isAdmin, loadAll]);
  useLivePolling(() => loadAll({}), { types: ['products', 'orders', 'all'], intervalMs: 10000, enabled: isAdmin });

  useEffect(() => {
    if (!contentDirty) setContentDraft(liveValues);
  }, [liveValues, contentDirty]);

  const totals = stats?.totals || {
    sales: 0, profit: 0, orders: 0, activeOrders: 0, unitsSold: 0, averageOrderValue: 0,
    products: products.length, lowStock: products.filter(p => p.stock <= 5).length, outOfStock: 0,
    pending: 0, confirmed: 0, ready: 0, completed: 0, cancelled: 0, pickups: 0, deliveries: 0,
  };
  const last7Days = stats?.last7Days || [];
  const chartMax = Math.max(1, ...last7Days.map(day => Math.max(day.sales || 0, day.profit || 0)));
  const topProducts = stats?.topProducts || [];
  const lowStock = stats?.lowStock || [];

  const submitLogin = async e => {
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

  const submitPassword = async e => {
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

  const openEdit = p => {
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
      costPrice: typeof p.costPrice === 'number' ? String(p.costPrice) : '',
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

  const saveProduct = async e => {
    e.preventDefault();
    setFormError('');
    const price = Number(form.price);
    const comparePrice = form.comparePrice.trim() ? Number(form.comparePrice) : undefined;
    const costPrice = form.costPrice.trim() ? Number(form.costPrice) : null;
    const length = Number(form.length);
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price < 0) return setFormError('Enter a valid sale price.');
    if (comparePrice !== undefined && (!Number.isFinite(comparePrice) || comparePrice < price)) {
      return setFormError('Regular price must be greater than or equal to the sale price.');
    }
    if (costPrice !== null && (!Number.isFinite(costPrice) || costPrice < 0)) return setFormError('Enter a valid cost price or leave it blank.');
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
      ...(costPrice !== null ? { costPrice } : (editingId ? { costPrice: null } : {})),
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
      notifyLive('products');
      loadAll({});
    } catch (err) {
      setFormError(apiMessage(err, 'Could not save product.'));
    } finally {
      setSaveBusy(false);
    }
  };

  const deleteProduct = async p => {
    if (!window.confirm(`Delete "${p.name}" from the catalogue?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      setProducts(prev => prev.filter(item => item._id !== p._id));
      toast.success('Product deleted.');
      notifyLive('products');
      loadAll({});
    } catch (err) {
      toast.error(apiMessage(err, 'Could not delete product.'));
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status });
      setOrders(prev => prev.map(o => (o._id === orderId ? { ...o, status: data.status, isDelivered: data.isDelivered } : o)));
      toast.success(`Order updated to ${status}.`);
      notifyLive('orders');
      loadAll({});
    } catch (err) {
      toast.error(apiMessage(err, 'Could not update order status.'));
    }
  };

  const saveContent = async () => {
    setContentBusy(true);
    setContentError('');
    try {
      await api.put('/content', { values: contentDraft });
      setContentDirty(false);
      await refreshContent();
      notifyLive('content');
      toast.success('Site text saved. Open storefront pages update live.');
    } catch (err) {
      setContentError(apiMessage(err, 'Could not save the site text.'));
    } finally {
      setContentBusy(false);
    }
  };

  const resetContent = () => {
    if (!window.confirm('Load the original site text into the form? Press Save changes to publish it.')) return;
    setContentDraft({ ...DEFAULT_CONTENT });
    setContentDirty(true);
    setContentError('');
    toast.success('Original text loaded. Press Save changes to publish.');
  };

  const discardContent = () => {
    setContentDraft(liveValues);
    setContentDirty(false);
    setContentError('');
  };

  const changeContentField = (key, value) => {
    setContentDraft(prev => ({ ...prev, [key]: value }));
    setContentDirty(true);
    if (contentError) setContentError('');
  };

  const toggleSection = id => setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));

  const tabs = useMemo(() => [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
    { key: 'orders', label: `Orders (${orders.length})`, icon: Package },
    { key: 'content', label: 'Site content', icon: FileText },
  ], [products.length, orders.length]);

  if (!isAdmin) {
    return (
      <div className="wrap py-12 sm:py-20">
        <div className="mx-auto max-w-[440px]">
          <div className="text-center">
            <img src="/images/logo.png" alt="Cee Hairs Premium Wigs" className="mx-auto h-16 w-16 rounded-2xl object-cover bg-black border border-gold-400/40 shadow-md" />
            <p className="eyebrow mt-5">Admin Portal</p>
            <h1 className="mt-2 font-display text-[36px] sm:text-[38px] leading-tight">Admin Login</h1>
            <p className="mt-2 text-sm text-plum-600">
              {user ? `Logged in as ${user.email} (customer account). Log in with an admin account to manage the store.` : 'Log in with your admin account to manage the store.'}
            </p>
          </div>
          <p className="text-center text-xs mt-6"><Link to="/" className="text-plum-700 underline underline-offset-4">← Back to store</Link></p>
          <form onSubmit={submitLogin} className="paper p-5 sm:p-7 mt-4 space-y-4" autoComplete="on">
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
    <div className="wrap py-5 sm:py-10">
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link to="/" className="flex items-center gap-2.5 min-h-[40px]" aria-label="Back to the storefront">
          <img src="/images/logo.png" alt="Cee Hairs" className="h-9 w-9 rounded-xl object-cover bg-black border border-gold-400/35" />
          <span className="font-display italic text-[22px] sm:text-[26px] leading-none text-plum-900">{liveValues['brand.name'] || 'Cee Hairs'}</span>
        </Link>
        <Link to="/" className="text-[11px] sm:text-xs text-plum-700 hover:underline whitespace-nowrap">View storefront →</Link>
      </div>
      <div className="flex flex-col gap-4 border-b border-plum-900/10 pb-5 sm:pb-6">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><ShieldCheck size={13} /> Cee Hairs Admin</p>
          <h1 className="mt-1.5 font-display text-[32px] sm:text-[44px] leading-tight">Store Management</h1>
          <p className="text-[11px] sm:text-xs text-plum-600 mt-1">Signed in as <span className="font-medium text-plum-900">{user.email}</span></p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
          <button onClick={() => loadAll({ initial: true })} disabled={loadingData} className="btn-light min-h-[42px] px-3.5 py-2 text-[11px] sm:text-xs"><RefreshCw size={14} className={loadingData ? 'animate-spin' : ''} /> Refresh</button>
          <button onClick={openPassword} className="btn-light min-h-[42px] px-3.5 py-2 text-[11px] sm:text-xs"><KeyRound size={14} /> Change password</button>
          <button onClick={openCreate} className="btn-dark min-h-[42px] px-3.5 py-2 text-[11px] sm:text-xs"><Plus size={15} /> Add wig</button>
          <button onClick={() => signOut().catch(e => toast.error(e.message))} className="btn-light min-h-[42px] px-3.5 py-2 text-[11px] sm:text-xs"><LogOut size={14} /> Sign out</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 mt-5 sm:flex sm:items-center sm:gap-1 sm:border-b sm:border-plum-900/10 sm:overflow-x-auto no-scrollbar">
        {tabs.map(item => {
          const Icon = item.icon;
          return <button key={item.key} onClick={() => setTab(item.key)} className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[11px] sm:text-xs uppercase tracking-[.08em] sm:tracking-[.15em] font-semibold transition-colors sm:shrink-0 sm:rounded-none sm:border-0 sm:border-b-2 sm:px-5 sm:py-3 ${tab === item.key ? 'bg-plum-700 border-plum-700 text-white sm:bg-transparent sm:text-plum-900 sm:border-plum-700' : 'bg-[#fffdfa] border-plum-900/10 text-plum-600 hover:text-plum-900 sm:bg-transparent sm:border-transparent'}`}>
            <Icon size={14} /> {item.label}
          </button>;
        })}
      </div>

      {dataError && <div role="alert" className="mt-5 rounded-xl bg-[#f6e3dc] text-xs text-[#8c4a3c] px-4 py-3">{dataError}</div>}

      {tab === 'dashboard' && (
        <div className="mt-5 sm:mt-7 space-y-5 sm:space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <KpiCard label="Sales" value={money(totals.sales)} note={`${totals.activeOrders} active order${totals.activeOrders === 1 ? '' : 's'}`} icon={DollarSign} />
            <KpiCard label="Profit" value={money(totals.profit)} note={stats?.usingEstimatedCost ? 'Uses cost price; 60% assumed where no cost is set.' : 'Based on product cost prices.'} icon={TrendingUp} tone="green" />
            <KpiCard label="Orders" value={totals.orders} note={`${totals.completed} completed · ${totals.pickups} pickup · ${totals.deliveries} delivery`} icon={Package} />
            <KpiCard label="Units sold" value={totals.unitsSold} note="Wigs sold in active orders" icon={ShoppingBag} />
            <KpiCard label="Average order" value={money(totals.averageOrderValue)} note="Sales divided by active orders" icon={BarChart3} />
            <KpiCard label="To process" value={totals.pending + totals.confirmed} note={`${totals.pending} pending · ${totals.confirmed} confirmed`} icon={Clock} />
            <KpiCard label="Low stock" value={totals.lowStock} note={`${totals.outOfStock} sold out (stock 5 or less)`} icon={AlertTriangle} tone={totals.lowStock > 0 ? 'red' : 'plum'} />
            <KpiCard label="Catalogue" value={totals.products} note="Styles in the store" icon={Users} />
          </div>

          <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5 sm:gap-6">
            <section className="paper p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-[26px] sm:text-[30px] leading-tight">Sales & profit</h2>
                  <p className="text-[11px] sm:text-xs text-plum-600 mt-0.5">Last 7 days</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] sm:text-[11px] text-plum-600">
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-plum-700 inline-block" /> Sales</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-600 inline-block" /> Profit</span>
                </div>
              </div>
              <div className="mt-5 flex items-end gap-2 sm:gap-4 h-40 sm:h-48">
                {last7Days.map(day => {
                  const salesHeight = day.sales > 0 ? Math.max(4, (day.sales / chartMax) * 100) : 0;
                  const profitHeight = day.profit > 0 ? Math.max(4, (day.profit / chartMax) * 100) : 0;
                  const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short' });
                  return <div key={day.date} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
                    <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-full" title={`${day.date}: ${money(day.sales)} sales, ${money(day.profit)} profit, ${day.orders} order(s)`}>
                      <div className="w-1/2 max-w-[18px] rounded-t-md bg-plum-700/90 transition-all" style={{ height: `${salesHeight}%` }} />
                      <div className="w-1/2 max-w-[18px] rounded-t-md bg-emerald-600/90 transition-all" style={{ height: `${profitHeight}%` }} />
                    </div>
                    <span className="mt-2 text-[9px] sm:text-[10px] text-plum-600">{label}</span>
                  </div>;
                })}
              </div>
              {last7Days.every(day => !day.sales && !day.profit) && <p className="mt-3 text-[11px] sm:text-xs text-plum-600">No sales in the last 7 days yet.</p>}
            </section>

            <section className="paper p-5 sm:p-6">
              <h2 className="font-display text-[26px] sm:text-[30px] leading-tight">Top sellers</h2>
              {topProducts.length === 0 ? <p className="mt-3 text-xs text-plum-600">Sales will show here after your first order.</p> : <ul className="mt-4 space-y-3">
                {topProducts.map((item, i) => <li key={item._id} className="flex items-center gap-3 border-b border-plum-900/[.07] last:border-0 pb-3 last:pb-0">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-plum-100 text-plum-700 grid place-items-center text-[11px] font-semibold">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium truncate">{item.name}</p>
                    <p className="text-[10px] text-plum-600 mt-0.5">{item.units} sold · {money(item.sales)} sales</p>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-800 whitespace-nowrap">{money(item.profit)}</span>
                </li>)}
              </ul>}
            </section>
          </div>

          <div className="grid lg:grid-cols-[1fr_1.2fr] gap-5 sm:gap-6">
            <section className="paper p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[26px] sm:text-[30px] leading-tight">Low stock</h2>
                <button onClick={() => setTab('products')} className="text-[11px] text-plum-700 hover:underline whitespace-nowrap">Manage products</button>
              </div>
              {lowStock.length === 0 ? <p className="mt-3 text-xs text-plum-600">All styles have healthy stock.</p> : <ul className="mt-4 space-y-3">
                {lowStock.map(p => <li key={p._id} className="flex items-center gap-3 border-b border-plum-900/[.07] last:border-0 pb-3 last:pb-0">
                  <div className="w-10 h-12 rounded-lg overflow-hidden bg-plum-100 shrink-0"><ProductImage product={p} className="w-full h-full object-cover" /></div>
                  <div className="flex-1 min-w-0"><p className="text-[12px] font-medium truncate">{p.name}</p><p className="text-[10px] text-plum-600 mt-0.5">{money(p.price)}</p></div>
                  <span className={`text-[11px] font-medium rounded-full px-2.5 py-1 whitespace-nowrap ${p.stock <= 0 ? 'bg-[#f6e3dc] text-[#8c4a3c]' : 'bg-[#f3e8d8] text-[#7a5a32]'}`}>{p.stock <= 0 ? 'Sold out' : `${p.stock} left`}</span>
                </li>)}
              </ul>}
            </section>

            <section className="paper p-5 sm:p-6">
              <h2 className="font-display text-[26px] sm:text-[30px] leading-tight">Recent orders</h2>
              {orders.length === 0 ? <p className="mt-3 text-xs text-plum-600">No orders placed yet.</p> : <ul className="mt-4 space-y-3">
                {orders.slice(0, 5).map(o => <li key={o._id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-plum-900/[.07] last:border-0 pb-3 last:pb-0">
                  <div className="flex-1 min-w-[140px]">
                    <p className="text-[12px] font-medium">#{String(o._id).slice(-8).toUpperCase()}</p>
                    <p className="text-[10px] text-plum-600 mt-0.5">{o.user?.name || 'Customer'} · {new Date(o.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="text-[12px] font-semibold">{money(o.totalPrice)}</span>
                  <OrderStatusBadge status={o.status} />
                </li>)}
              </ul>}
            </section>
          </div>

          <div className="paper p-5 sm:p-6">
            <h2 className="font-display text-[24px] sm:text-[28px] leading-tight">Order pipeline</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
              {[['Pending', totals.pending, Clock], ['Confirmed', totals.confirmed, Package], ['Ready', totals.ready, Truck], ['Completed', totals.completed, CheckCircle2], ['Cancelled', totals.cancelled, X]].map(([label, count, Icon]) => <div key={label} className="rounded-xl bg-plum-50 border border-plum-100 px-3.5 py-3 flex items-center gap-2.5">
                <Icon size={16} className="text-plum-600 shrink-0" />
                <div><p className="text-[10px] uppercase tracking-wide text-plum-600">{label}</p><p className="font-display text-2xl leading-none mt-0.5">{count}</p></div>
              </div>)}
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="mt-5 sm:mt-6">
          {/* Phone cards */}
          <div className="md:hidden space-y-3">
            {products.map(p => (
              <article key={p._id} className="paper p-4">
                <div className="flex gap-3">
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-plum-100 shrink-0"><ProductImage product={p} className="w-full h-full object-cover" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-plum-900 text-[14px] leading-snug">{p.name}</p>
                    <p className="text-[11px] text-plum-600 mt-0.5 truncate">{p.category} · {p.audience || 'Women'}</p>
                    <p className="text-[12px] mt-1.5"><span className="font-semibold">{money(p.price)}</span> <span className="text-plum-600">· WH {money(p.price * 0.85)}</span></p>
                    <p className="text-[10px] text-plum-600 mt-0.5">{typeof p.costPrice === 'number' ? `Cost ${money(p.costPrice)}` : 'Cost not set (60% assumed)'}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-plum-900/[.07]">
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium ${p.stock <= 0 ? 'bg-[#f6e3dc] text-[#8c4a3c]' : p.stock <= 5 ? 'bg-[#f3e8d8] text-[#7a5a32]' : 'bg-plum-100 text-plum-800'}`}>{p.stock <= 0 ? 'Sold out' : `${p.stock} left`}</span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => openEdit(p)} className="btn-light min-h-[36px] px-3 py-1.5 text-[11px]"><Pencil size={13} /> Edit</button>
                    <button onClick={() => deleteProduct(p)} aria-label={`Delete ${p.name}`} className="p-2.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 size={15} /></button>
                  </div>
                </div>
              </article>
            ))}
            {!loadingData && products.length === 0 && <div className="paper p-10 text-center text-sm text-plum-600">No products in catalogue.</div>}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block paper overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-plum-900/10 text-[10px] uppercase tracking-[.16em] text-plum-600 bg-plum-50/70">
                <tr>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Audience</th>
                  <th className="py-3.5 px-4">Sale / Warehouse / Cost</th>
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
                      <span className="font-semibold text-plum-900">{money(p.price)}</span>
                      <span className="block text-[11px] text-emerald-700">WH: {money(p.price * 0.85)}</span>
                      <span className="block text-[10px] text-plum-600">{typeof p.costPrice === 'number' ? `Cost: ${money(p.costPrice)}` : 'Cost not set'}</span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium ${p.stock <= 0 ? 'bg-[#f6e3dc] text-[#8c4a3c]' : p.stock <= 5 ? 'bg-red-100 text-red-700' : 'bg-plum-100 text-plum-800'}`}>{p.stock} left</span>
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
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-5 sm:mt-6">
          {/* Phone cards */}
          <div className="md:hidden space-y-3">
            {orders.map(o => (
              <article key={o._id} className="paper p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[13px]">#{String(o._id).slice(-8).toUpperCase()}</p>
                    <p className="text-[11px] text-plum-600 mt-0.5">{new Date(o.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="font-display text-2xl leading-none">{money(o.totalPrice)}</span>
                </div>
                <div className="mt-3 text-[12px]">
                  <p className="font-medium">{o.user?.name || 'Customer'}</p>
                  <p className="text-[11px] text-plum-600">{o.user?.email || ''}</p>
                </div>
                <ul className="mt-2.5 space-y-1 text-[12px] text-plum-800/85">
                  {o.orderItems?.map((it, idx) => <li key={idx} className="flex justify-between gap-3"><span>{it.qty}× {it.name}</span><span className="text-plum-600 whitespace-nowrap">{it.variant?.length}" · {it.variant?.texture}</span></li>)}
                </ul>
                <div className="mt-3 space-y-1.5 text-[11px] text-plum-700">
                  <p className="flex items-center gap-1.5 font-medium">{fulfillmentOf(o) === 'Pickup' ? <Store size={13} /> : <Truck size={13} />} {fulfillmentOf(o) === 'Pickup' ? 'Pickup' : 'Delivery'}</p>
                  {o.contactPhone && <p className="text-plum-600">Phone: <a href={`tel:${o.contactPhone}`} className="underline">{o.contactPhone}</a></p>}
                  {fulfillmentOf(o) === 'Delivery' && formatAddress(o.shippingAddress) && <p className="text-plum-600">Address: {formatAddress(o.shippingAddress)}</p>}
                  {o.note && <p className="text-plum-600">Note: {o.note}</p>}
                </div>
                <div className="mt-3 pt-3 border-t border-plum-900/[.07] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {o.contactPhone && <a href={whatsappUrl(o.contactPhone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-emerald-800 font-medium underline"><MessageCircle size={13} /> WhatsApp</a>}
                    <span className={`font-medium ${o.isPaid ? 'text-emerald-700' : 'text-plum-600'}`}>{o.isPaid ? 'Paid' : 'Pay on handover'}</span>
                  </div>
                  <select value={o.status} onChange={e => updateOrderStatus(o._id, e.target.value)} aria-label={`Order status for ${String(o._id).slice(-8)}`} className="rounded-lg border border-plum-900/15 bg-[#fffdfa] px-3 py-2 text-xs min-h-[40px]">
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </article>
            ))}
            {!loadingData && orders.length === 0 && <div className="paper p-10 text-center text-sm text-plum-600">No orders placed yet.</div>}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block paper overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-plum-900/10 text-[10px] uppercase tracking-[.16em] text-plum-600 bg-plum-50/70">
                <tr>
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Getting it / contact</th>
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
                    <td className="py-3.5 px-4 text-xs font-semibold">{money(o.totalPrice)}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium">{fulfillmentOf(o) === 'Pickup' ? <Store size={12} /> : <Truck size={12} />} {fulfillmentOf(o) === 'Pickup' ? 'Pickup' : 'Delivery'}</span>
                      {o.contactPhone && <p className="text-[11px] text-plum-600 mt-0.5">{o.contactPhone}</p>}
                      {fulfillmentOf(o) === 'Delivery' && formatAddress(o.shippingAddress) && <p className="text-[10px] text-plum-600 mt-0.5 max-w-[180px]">{formatAddress(o.shippingAddress)}</p>}
                      {o.note && <p className="text-[10px] text-plum-600 mt-0.5 max-w-[180px]">Note: {o.note}</p>}
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {o.contactPhone && <a href={whatsappUrl(o.contactPhone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-emerald-800 font-medium underline"><MessageCircle size={11} /> WhatsApp</a>}
                        <span className={`text-[10px] font-medium ${o.isPaid ? 'text-emerald-700' : 'text-plum-600'}`}>{o.isPaid ? 'Paid' : 'Pay on handover'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select value={o.status} onChange={e => updateOrderStatus(o._id, e.target.value)} aria-label={`Order status for ${String(o._id).slice(-8)}`} className="rounded-lg border border-plum-900/15 bg-[#fffdfa] px-2.5 py-1.5 text-xs min-h-[36px]">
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
        </div>
      )}

      {tab === 'content' && (
        <div className="mt-5 sm:mt-6 space-y-4 sm:space-y-5">
          <div className="paper p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
            <div>
              <h2 className="font-display text-[27px] sm:text-[32px] leading-tight">Edit site text</h2>
              <p className="text-[11px] sm:text-xs text-plum-600 mt-1 max-w-2xl">Change the words shown on the storefront. Save once, and open storefront pages update automatically without a refresh. Product names, prices, descriptions, images, and stock are edited in the Products tab.</p>
              <p className={`text-[11px] mt-2 font-medium ${contentDirty ? 'text-[#a45a45]' : 'text-emerald-700'}`}>{contentDirty ? 'You have unsaved changes.' : 'All site text is saved.'}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {contentDirty && <button type="button" onClick={discardContent} disabled={contentBusy} className="btn-light min-h-[42px] px-4 py-2 text-[11px]">Discard</button>}
              <button type="button" onClick={resetContent} disabled={contentBusy} className="btn-light min-h-[42px] px-4 py-2 text-[11px]"><RotateCcw size={14} /> Reset defaults</button>
              <button type="button" onClick={saveContent} disabled={contentBusy || !contentDirty} className="btn-dark min-h-[42px] px-5 py-2 text-[11px]"><Save size={14} /> {contentBusy ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
          {contentError && <div role="alert" className="rounded-xl bg-[#f6e3dc] text-xs text-[#8c4a3c] px-4 py-3">{contentError}</div>}

          <div className="space-y-3">
            {CONTENT_SCHEMA.map(section => {
              const open = Boolean(openSections[section.id]);
              return <section key={section.id} className="paper overflow-hidden">
                <button type="button" onClick={() => toggleSection(section.id)} aria-expanded={open} className="w-full flex items-center justify-between gap-3 text-left p-4 sm:p-5 hover:bg-plum-50/50 transition-colors">
                  <div>
                    <h3 className="font-display text-[25px] sm:text-[28px] leading-tight">{section.title}</h3>
                    <p className="text-[11px] text-plum-600 mt-0.5">{section.description} · {section.fields.length} fields</p>
                  </div>
                  <span className="shrink-0 w-9 h-9 rounded-full border border-plum-900/10 grid place-items-center text-plum-700">{open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</span>
                </button>
                {open && <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-plum-900/[.07] grid sm:grid-cols-2 gap-4">
                  {section.fields.map(field => {
                    const value = contentDraft[field.key] ?? DEFAULT_CONTENT[field.key] ?? '';
                    const isList = field.type === 'list';
                    const isArea = field.type === 'textarea' || isList;
                    return <div key={field.key} className={isList || field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                      <label htmlFor={`content-${field.key}`} className="block text-[10px] uppercase tracking-[.12em] text-plum-600 mb-1.5">{field.label}</label>
                      {isArea
                        ? <textarea id={`content-${field.key}`} rows={isList ? 4 : 3} value={value} onChange={e => changeContentField(field.key, e.target.value)} className={`field resize-y ${isList ? 'font-mono text-[12px] leading-5' : ''}`} />
                        : <input id={`content-${field.key}`} type="text" value={value} onChange={e => changeContentField(field.key, e.target.value)} className="field" />}
                      {field.hint && <p className="mt-1 text-[10px] text-plum-600">{field.hint}</p>}
                    </div>;
                  })}
                </div>}
              </section>;
            })}
          </div>
          <div className="flex flex-wrap gap-2 justify-end pb-2">
            {contentDirty && <button type="button" onClick={discardContent} disabled={contentBusy} className="btn-light min-h-[42px] px-4 py-2 text-[11px]">Discard</button>}
            <button type="button" onClick={resetContent} disabled={contentBusy} className="btn-light min-h-[42px] px-4 py-2 text-[11px]"><RotateCcw size={14} /> Reset defaults</button>
            <button type="button" onClick={saveContent} disabled={contentBusy || !contentDirty} className="btn-dark min-h-[42px] px-5 py-2 text-[11px]"><Save size={14} /> {contentBusy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
      )}

      {pwOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-plum-900/45 p-4">
          <div role="dialog" aria-modal="true" aria-label="Change password" className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-[22px] bg-[#faf8f4] p-5 sm:p-8 shadow-2xl">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-plum-900/45 p-3 sm:p-4">
          <div role="dialog" aria-modal="true" aria-label={editingId ? 'Edit product' : 'Add product'} className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-[22px] bg-[#faf8f4] p-5 sm:p-8 shadow-2xl">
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
                <label className="block text-[11px] uppercase tracking-wider text-plum-600 mb-1">Cost per unit ($)</label>
                <input type="number" step="0.01" min="0" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} placeholder="Optional — used for profit" className="field" />
                <p className="mt-1 text-[10px] text-plum-600">Leave blank to estimate profit at 60% of the sale price.</p>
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
              <div className="sm:col-span-2 flex flex-wrap gap-x-5 gap-y-3 pt-1 text-xs">
                {[['featured', 'Featured'], ['bestSeller', 'Best seller'], ['newArrival', 'New arrival'], ['fromPrice', 'Show "From $X"'], ['includesExtraDiscount', 'Extra 15% off badge']].map(([k, label]) => (
                  <label key={k} className="inline-flex items-center gap-2 cursor-pointer py-1">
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
