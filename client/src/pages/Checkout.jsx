import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, ShieldCheck, Minus, Plus, Trash2, Tag, CreditCard } from 'lucide-react';
import api, { apiMessage } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { ProductImage } from '../components/ShopOverlays';
import { fillTemplate } from '../../../shared/content.js';
import toast from 'react-hot-toast';

const FREE_SHIPPING_AT = 150;
const SHIPPING_FEE = 12.99;
const TAX_RATE = 0.08;

export default function Checkout() {
  const { items, total, count, remove, updateQty, clear } = useCart();
  const { user } = useAuth();
  const { c, fill } = useContent();
  const nav = useNavigate();
  const [form, setForm] = useState({ street: '', city: '', state: '', zip: '', country: 'United States', phone: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [cardBusy, setCardBusy] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const shipping = total === 0 || total >= FREE_SHIPPING_AT ? 0 : SHIPPING_FEE;
  const tax = Math.round(total * TAX_RATE * 100) / 100;
  const grand = Math.round((total + shipping + tax) * 100) / 100;
  const validate = () => {
    const next = {};
    if (form.street.trim().length < 5) next.street = 'Enter your street address.';
    if (form.city.trim().length < 2) next.city = 'Enter your city.';
    if (form.country.trim().length < 2) next.country = 'Enter your country.';
    if (form.phone && !/^[+()\d\s-]{7,20}$/.test(form.phone)) next.phone = 'Enter a valid phone number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };
  const payload = () => ({
    orderItems: items.map(item => ({ product: item._id, qty: item.qty, variant: item.variant })),
    shippingAddress: { street: form.street.trim(), city: form.city.trim(), state: form.state.trim(), zip: form.zip.trim(), country: form.country.trim() },
  });
  const placeOrder = async e => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true); setPaymentError('');
    try {
      await api.post('/orders', payload());
      clear();
      toast.success('Order placed. We are getting it ready now.');
      nav('/orders');
    } catch (err) { setPaymentError(apiMessage(err, 'We could not place your order. Your bag is safe — please try again.')); }
    finally { setBusy(false); }
  };
  const payByCard = async () => {
    if (!validate()) return;
    setCardBusy(true); setPaymentError('');
    try {
      const { data } = await api.post('/payments/checkout', payload());
      clear();
      window.location.href = data.url;
    } catch (err) {
      const message = apiMessage(err, 'Card checkout is not available right now. No payment was taken.');
      setPaymentError(message);
      if (err.response?.status === 503) toast.error(message, { duration: 5000 });
      setCardBusy(false);
    }
  };
  if (items.length === 0) return <div className="wrap py-16 sm:py-24 text-center max-w-lg mx-auto"><span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-plum-100 font-display italic text-6xl text-plum-600">c</span><h1 className="font-display text-4xl mt-6">{c('checkout.emptyTitle')}</h1><p className="mt-3 text-sm text-plum-600">{c('checkout.emptyText')}</p><Link to="/shop" className="btn-dark mt-7">{c('checkout.emptyCta')}</Link></div>;
  return <div className="wrap py-7 sm:py-14">
    <p className="eyebrow">{c('checkout.eyebrow')}</p>
    <h1 className="mt-2.5 font-display text-[38px] sm:text-[54px] leading-[1.03] tracking-[-.03em]">{c('checkout.title')}</h1>
    <div className="mt-7 sm:mt-9 grid lg:grid-cols-[1.15fr_1fr] gap-7 lg:gap-14 items-start">
      <form onSubmit={placeOrder} className="space-y-5 sm:space-y-6" noValidate>
        <section className="paper p-5 sm:p-7">
          <h2 className="font-display text-[26px] sm:text-[28px]">{c('checkout.addressTitle')}</h2>
          <div className="mt-5 grid sm:grid-cols-2 gap-4">
            {[['street', 'Street address', 'sm:col-span-2'], ['city', 'City'], ['state', 'State / province'], ['zip', 'Postal code'], ['country', 'Country'], ['phone', 'Phone (optional)']].map(([key, label, span]) => <div key={key} className={span || ''}><label htmlFor={`co-${key}`} className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">{label}</label><input id={`co-${key}`} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `err-${key}` : undefined} className={`field ${errors[key] ? 'border-[#b4644f]' : ''}`} />{errors[key] && <p id={`err-${key}`} className="mt-1.5 text-[11px] text-[#8c4a3c]">{errors[key]}</p>}</div>)}
          </div>
        </section>
        <section className="paper p-5 sm:p-7">
          <h2 className="font-display text-[26px] sm:text-[28px]">{c('checkout.payTitle')}</h2>
          <div className="mt-5 space-y-3">
            <button type="button" onClick={payByCard} disabled={cardBusy} className="w-full flex items-center gap-3 sm:gap-4 rounded-2xl border border-plum-900/15 p-3.5 sm:p-4 text-left hover:border-plum-600 transition-colors disabled:opacity-60"><span className="w-10 h-10 shrink-0 rounded-full bg-plum-100 grid place-items-center"><CreditCard size={17} strokeWidth={1.5} /></span><span className="flex-1 min-w-0"><span className="block text-[14px] font-medium">{c('checkout.cardTitle')}</span><span className="block text-[12px] text-plum-600 mt-0.5">{c('checkout.cardText')}</span></span><span className="text-[12px] text-plum-600 whitespace-nowrap">{cardBusy ? c('checkout.opening') : c('checkout.payNow')} <ArrowRight size={13} className="inline" /></span></button>
            <div className="flex items-center gap-3 sm:gap-4 rounded-2xl border-2 border-plum-700 bg-plum-50 p-3.5 sm:p-4"><span className="w-10 h-10 shrink-0 rounded-full bg-plum-700 text-[#fdf8f0] grid place-items-center"><Tag size={17} strokeWidth={1.5} /></span><span className="flex-1 min-w-0"><span className="block text-[14px] font-medium">{c('checkout.codTitle')}</span><span className="block text-[12px] text-plum-600 mt-0.5">{c('checkout.codText')}</span></span><span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wide text-plum-700 shrink-0"><CheckIcon /></span></div>
          </div>
          {paymentError && <div role="alert" className="mt-4 rounded-xl bg-[#f6e3dc] text-[12px] text-[#8c4a3c] px-4 py-3 leading-5">{paymentError}</div>}
          <button type="submit" disabled={busy || cardBusy} className="btn-dark w-full mt-6">{busy ? c('checkout.placing') : c('checkout.placeOrder')}</button>
          <p className="mt-3 flex items-center justify-center gap-2 text-[11px] text-plum-600 text-center"><Lock size={12} className="shrink-0" /> {c('checkout.secureNote')}</p>
        </section>
      </form>
      <aside className="lg:sticky lg:top-28 space-y-5 w-full">
        <div className="paper p-5 sm:p-6">
          <h2 className="font-display text-[26px]">{c('checkout.orderTitle')}</h2>
          <ul className="mt-5 space-y-4">{items.map(item => { const key = `${item._id}:${item.variant.length}:${item.variant.texture}`; return <li key={key} className="flex gap-3.5"><div className="relative w-16 h-20 rounded-xl overflow-hidden bg-plum-100 shrink-0"><ProductImage product={item} className="w-full h-full object-cover" /><span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-plum-700 text-[#fdf8f0] text-[10px] grid place-items-center">{item.qty}</span></div><div className="flex-1 min-w-0"><p className="text-[13px] font-medium leading-5">{item.name}</p><p className="text-[11px] text-plum-600 mt-0.5">{item.variant.length}" · {item.variant.texture}</p><div className="flex items-center gap-2 mt-2"><button aria-label={`Decrease quantity of ${item.name}`} onClick={() => updateQty(key, item.qty - 1)} className="w-8 h-8 rounded-full border border-plum-900/15 grid place-items-center hover:bg-plum-100"><Minus size={10} /></button><span className="text-[12px]">{item.qty}</span><button aria-label={`Increase quantity of ${item.name}`} onClick={() => updateQty(key, item.qty + 1)} className="w-8 h-8 rounded-full border border-plum-900/15 grid place-items-center hover:bg-plum-100"><Plus size={10} /></button><button aria-label={`Remove ${item.name}`} onClick={() => remove(key)} className="ml-auto text-plum-600 hover:text-[#8c4a3c] p-1"><Trash2 size={13} /></button></div></div><span className="text-[13px] font-medium">${(item.price * item.qty).toFixed(2)}</span></li>; })}</ul>
          <div className="mt-6 pt-5 border-t border-plum-900/10 space-y-2.5 text-[13px]"><div className="flex justify-between"><span className="text-plum-600">{c('checkout.subtotal')} ({count} items)</span><span>${total.toFixed(2)}</span></div><div className="flex justify-between"><span className="text-plum-600">{c('checkout.shipping')}</span><span>{shipping === 0 ? c('common.free') : `$${shipping.toFixed(2)}`}</span></div><div className="flex justify-between"><span className="text-plum-600">{c('checkout.tax')}</span><span>${tax.toFixed(2)}</span></div><div className="flex justify-between items-baseline pt-3 mt-1 border-t border-plum-900/10"><span className="font-medium">{c('checkout.total')}</span><span className="font-display text-[30px]">${grand.toFixed(2)}</span></div></div>
          {total < FREE_SHIPPING_AT && <p className="mt-4 rounded-xl bg-plum-100 text-[12px] text-plum-800 px-4 py-3">{fill('checkout.freeShippingNote', { amount: (FREE_SHIPPING_AT - total).toFixed(2) })}</p>}
        </div>
        <div className="paper p-5 sm:p-6 text-[12px] leading-6 text-plum-800/85"><p className="flex items-center gap-2 font-medium text-plum-900"><ShieldCheck size={14} /> {c('checkout.promiseTitle')}</p><p className="mt-2">{c('checkout.promiseText')}</p></div>
      </aside>
    </div>
  </div>;
}

function CheckIcon() { return <span className="w-5 h-5 rounded-full bg-plum-700 text-[#fdf8f0] grid place-items-center text-[10px]">✓</span>; }
