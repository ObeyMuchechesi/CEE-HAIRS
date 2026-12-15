import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, Check, Clock, MapPin, ShoppingBag } from 'lucide-react';
import api, { apiMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { ProductImage } from '../components/ShopOverlays';

const STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered'];
const icons = { Pending: Clock, Processing: Package, Shipped: Truck, Delivered: Check };

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/orders/mine').then(({ data }) => { if (active) setOrders(data); }).catch(err => { if (active) setError(apiMessage(err, 'We could not load your orders.')); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);
  return <div className="wrap py-9 sm:py-14">
    <p className="eyebrow">Your space</p>
    <h1 className="mt-3 font-display text-[42px] sm:text-[54px] leading-[1.03] tracking-[-.03em]">Your orders.</h1>
    {loading && <div className="mt-9 space-y-4">{[...Array(2)].map((_, i) => <div key={i} className="skeleton h-44 rounded-[22px]" />)}</div>}
    {error && <div className="mt-8 paper p-10 text-center"><p className="font-display text-3xl">We hit a snag.</p><p className="mt-2 text-sm text-plum-600">{error}</p></div>}
    {!loading && !error && orders.length === 0 && <div className="mt-9 paper p-12 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-plum-100"><ShoppingBag size={22} strokeWidth={1.5} /></span><h2 className="font-display text-3xl mt-5">Nothing here yet.</h2><p className="mt-2 text-sm text-plum-600">When you order, you can follow it from our door to yours.</p><Link to="/shop" className="btn-dark mt-6">Browse the collection</Link></div>}
    {!loading && !error && orders.length > 0 && <div className="mt-9 space-y-5">{orders.map(order => {
      const stage = STEPS.indexOf(order.status);
      const Icon = icons[order.status] || Clock;
      return <article key={order._id} className="paper overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 sm:px-7 py-5 border-b border-plum-900/10">
          <div><p className="text-[13px] font-medium">Order #{String(order._id).slice(-8).toUpperCase()}</p><p className="text-[11px] text-plum-600 mt-0.5">Placed {new Date(order.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-plum-100 px-3 py-1.5 text-[11px] font-medium text-plum-800"><Icon size={12} />{order.status}</span>
        </div>
        <div className="px-6 sm:px-7 py-5 grid md:grid-cols-[1.4fr_1fr] gap-6">
          <ul className="space-y-3">{order.orderItems.map((item, i) => <li key={i} className="flex items-center gap-3.5"><div className="w-12 h-14 rounded-lg overflow-hidden bg-plum-100 shrink-0"><ProductImage product={{ name: item.name, images: item.image ? [item.image] : [] }} className="w-full h-full object-cover" /></div><div className="flex-1 min-w-0"><p className="text-[13px] font-medium truncate">{item.name}</p><p className="text-[11px] text-plum-600">{item.variant?.length}" · {item.variant?.texture} · Qty {item.qty}</p></div><span className="text-[13px]">${(item.price * item.qty).toFixed(2)}</span></li>)}</ul>
          <div className="space-y-2.5 text-[12px]"><div className="flex justify-between"><span className="text-plum-600">Subtotal</span><span>${order.itemsPrice.toFixed(2)}</span></div><div className="flex justify-between"><span className="text-plum-600">Shipping</span><span>{order.shippingPrice === 0 ? 'Free' : `$${order.shippingPrice.toFixed(2)}`}</span></div><div className="flex justify-between"><span className="text-plum-600">Tax</span><span>${order.taxPrice.toFixed(2)}</span></div><div className="flex justify-between items-baseline pt-2 border-t border-plum-900/10"><span className="font-medium">Total</span><span className="font-display text-2xl">${order.totalPrice.toFixed(2)}</span></div><div className="flex items-center gap-1.5 text-plum-600 pt-1"><MapPin size={12} />{order.shippingAddress.city}, {order.shippingAddress.country}</div></div>
        </div>
        {order.status !== 'Cancelled' && <div className="px-6 sm:px-7 pb-6"><div className="flex items-center">{STEPS.map((step, i) => { const done = i <= stage; return <div key={step} className="flex-1 flex items-center last:flex-none"><div className="flex flex-col items-center gap-1.5"><span className={`w-6 h-6 rounded-full grid place-items-center text-[10px] border ${done ? 'bg-plum-700 border-plum-700 text-[#fdf8f0]' : 'border-plum-900/20 text-plum-600'}`}>{done ? <Check size={11} /> : i + 1}</span><span className={`text-[9px] uppercase tracking-wide ${done ? 'text-plum-900' : 'text-plum-600'}`}>{step}</span></div>{i < STEPS.length - 1 && <span className={`h-px flex-1 mx-1 -mt-4 ${i < stage ? 'bg-plum-700' : 'bg-plum-900/15'}`} />}</div>; })}</div></div>}
      </article>;
    })}</div>}
  </div>;
}
