import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Minus, Plus, Trash2, Store, Truck, MessageCircle, CheckCircle2 } from 'lucide-react';
import api, { apiMessage } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { notifyLive } from '../live';
import { ProductImage } from '../components/ShopOverlays';
import { whatsappUrl, buildReservationMessage, orderNumber } from '../../../shared/whatsapp.js';
import toast from 'react-hot-toast';

function InputField({ id, label, value, onChange, error, span = '', placeholder = '', type = 'text', autoComplete }) {
  return <div className={span}>
    <label htmlFor={`co-${id}`} className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">{label}</label>
    <input id={`co-${id}`} name={id} type={type} autoComplete={autoComplete} placeholder={placeholder} value={value} onChange={e => onChange(id, e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `err-${id}` : undefined} className={`field ${error ? 'border-[#b4644f]' : ''}`} />
    {error && <p id={`err-${id}`} className="mt-1.5 text-[11px] text-[#8c4a3c]">{error}</p>}
  </div>;
}

export default function Checkout() {
  const { items, total, count, remove, updateQty, clear } = useCart();
  const { user } = useAuth();
  const { c } = useContent();
  const [form, setForm] = useState({
    name: user?.name || '', phone: '', method: 'Pickup',
    street: '', city: '', state: '', zip: '', country: '', note: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);
  const [waBusy, setWaBusy] = useState(false);

  useEffect(() => {
    if (!form.country) setForm(prev => (prev.country ? prev : { ...prev, country: c('checkout.countryDefault') || 'Zambia' }));
  }, [c, form.country]);

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    const phone = form.phone.trim();
    const digits = phone.replace(/\D/g, '');
    if (!/^[+()\d\s-]{7,25}$/.test(phone) || digits.length < 7 || digits.length > 15) next.phone = 'Enter a valid WhatsApp phone number.';
    if (form.method === 'Delivery') {
      if (form.street.trim().length < 5) next.street = 'Enter your street or area.';
      if (form.city.trim().length < 2) next.city = 'Enter your city or town.';
      if (form.country.trim().length < 2) next.country = 'Enter your country.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const reserve = async e => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        orderItems: items.map(item => ({ product: item._id, qty: item.qty, variant: item.variant })),
        fulfillmentMethod: form.method,
        contactPhone: form.phone.trim(),
        note: form.note.trim(),
        shippingAddress: form.method === 'Delivery'
          ? { street: form.street.trim(), city: form.city.trim(), state: form.state.trim(), zip: form.zip.trim(), country: form.country.trim() }
          : { street: '', city: '', state: '', zip: '', country: '' },
      };
      const { data } = await api.post('/orders', payload);
      notifyLive('orders');
      const customerName = form.name.trim();
      const wa = whatsappUrl(c('contact.whatsapp'), buildReservationMessage(data, customerName));
      clear();
      setPlaced({ order: data, wa, name: customerName });
      toast.success('Wig reserved. Send it on WhatsApp to confirm.');
      try { if (wa) window.open(wa, '_blank', 'noopener'); } catch { /* The button on this screen opens WhatsApp. */ }
    } catch (err) {
      setError(apiMessage(err, 'We could not reserve your wig. Your bag is safe — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (placed) return <div className="wrap py-12 sm:py-20 max-w-2xl">
    <div className="paper p-6 sm:p-9 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-plum-100 text-plum-700"><CheckCircle2 size={28} strokeWidth={1.5} /></span>
      <p className="eyebrow mt-5">#{orderNumber(placed.order)}</p>
      <h1 className="mt-2 font-display text-[36px] sm:text-[46px] leading-tight">{c('checkout.placedTitle')}</h1>
      <p className="mt-3 text-sm leading-6 text-plum-600">{c('checkout.placedText')}</p>
      <div className="mt-5 text-left rounded-2xl bg-plum-50 border border-plum-100 p-4 text-[12px] text-plum-800 space-y-1.5">
        <p><span className="text-plum-600">{c('orders.methodLabel')}:</span> {placed.order.fulfillmentMethod === 'Pickup' ? c('orders.pickupLabel') : c('orders.deliveryLabel')}</p>
        <p><span className="text-plum-600">{c('orders.phoneLabel')}:</span> {placed.order.contactPhone}</p>
        {placed.name && <p><span className="text-plum-600">{c('checkout.nameLabel')}:</span> {placed.name}</p>}
        <p className="font-medium pt-1">{c('checkout.total')}: ${Number(placed.order.totalPrice).toFixed(2)}</p>
      </div>
      {placed.wa && <a href={placed.wa} target="_blank" rel="noreferrer" onClick={() => setWaBusy(true)} className="w-full mt-6 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] text-[#0b3d20] px-5 py-3.5 text-sm font-medium hover:brightness-95 transition"><MessageCircle size={18} /> {waBusy ? c('checkout.whatsappOpening') : c('checkout.whatsappButton')}</a>}
      <p className="mt-3 text-[11px] text-plum-600">{c('orders.whatsappHelp')}</p>
      <Link to="/orders" className="btn-light w-full mt-4">{c('checkout.placedCta')}</Link>
    </div>
  </div>;

  if (items.length === 0) return <div className="wrap py-16 sm:py-24 text-center max-w-lg mx-auto">
    <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-plum-100 font-display italic text-6xl text-plum-600">c</span>
    <h1 className="font-display text-4xl mt-6">{c('checkout.emptyTitle')}</h1>
    <p className="mt-3 text-sm text-plum-600">{c('checkout.emptyText')}</p>
    <Link to="/shop" className="btn-dark mt-7">{c('checkout.emptyCta')}</Link>
  </div>;

  const methodOptions = [
    ['Pickup', c('checkout.pickupTitle'), c('checkout.pickupText'), Store],
    ['Delivery', c('checkout.deliveryTitle'), c('checkout.deliveryText'), Truck],
  ];

  return <div className="wrap py-7 sm:py-14">
    <p className="eyebrow">{c('checkout.eyebrow')}</p>
    <h1 className="mt-2.5 font-display text-[38px] sm:text-[54px] leading-[1.03] tracking-[-.03em]">{c('checkout.title')}</h1>
    <div className="mt-7 sm:mt-9 grid lg:grid-cols-[1.15fr_1fr] gap-7 lg:gap-14 items-start">
      <form onSubmit={reserve} className="space-y-5 sm:space-y-6" noValidate>
        <section className="paper p-5 sm:p-7">
          <h2 className="font-display text-[26px] sm:text-[28px]">{c('checkout.fulfillmentTitle')}</h2>
          <div className="mt-5 grid sm:grid-cols-2 gap-3">
            {methodOptions.map(([value, title, text, Icon]) => {
              const active = form.method === value;
              return <button type="button" key={value} onClick={() => setField('method', value)} aria-pressed={active} className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors ${active ? 'border-plum-700 bg-plum-50' : 'border-plum-900/12 hover:border-plum-600'}`}>
                <span className={`w-10 h-10 shrink-0 rounded-full grid place-items-center ${active ? 'bg-plum-700 text-[#fdf8f0]' : 'bg-plum-100'}`}><Icon size={17} strokeWidth={1.5} /></span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="block text-[14px] font-medium">{title}</span>
                    {active && <span className="w-5 h-5 rounded-full bg-plum-700 text-[#fdf8f0] grid place-items-center text-[10px] shrink-0">✓</span>}
                  </span>
                  <span className="block text-[12px] text-plum-600 mt-1 leading-5">{text}</span>
                </span>
              </button>;
            })}
          </div>
        </section>

        {form.method === 'Delivery' && <section className="paper p-5 sm:p-7">
          <h2 className="font-display text-[26px] sm:text-[28px]">{c('checkout.addressTitle')}</h2>
          <div className="mt-5 grid sm:grid-cols-2 gap-4">
            <InputField id="street" label={c('checkout.streetLabel')} span="sm:col-span-2" value={form.street} onChange={setField} error={errors.street} autoComplete="street-address" />
            <InputField id="city" label={c('checkout.cityLabel')} value={form.city} onChange={setField} error={errors.city} autoComplete="address-level2" />
            <InputField id="state" label={c('checkout.stateLabel')} value={form.state} onChange={setField} error={errors.state} autoComplete="address-level1" />
            <InputField id="zip" label={c('checkout.zipLabel')} value={form.zip} onChange={setField} error={errors.zip} autoComplete="postal-code" />
            <InputField id="country" label={c('checkout.countryLabel')} value={form.country} onChange={setField} error={errors.country} autoComplete="country-name" />
          </div>
        </section>}

        <section className="paper p-5 sm:p-7">
          <h2 className="font-display text-[26px] sm:text-[28px]">{c('checkout.contactTitle')}</h2>
          <div className="mt-5 grid sm:grid-cols-2 gap-4">
            <InputField id="name" label={c('checkout.nameLabel')} span="sm:col-span-2" value={form.name} onChange={setField} error={errors.name} autoComplete="name" />
            <InputField id="phone" label={c('checkout.phoneLabel')} span="sm:col-span-2" placeholder={c('checkout.phonePlaceholder')} value={form.phone} onChange={setField} error={errors.phone} type="tel" autoComplete="tel" />
            <div className="sm:col-span-2">
              <label htmlFor="co-note" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">{c('checkout.noteLabel')}</label>
              <textarea id="co-note" name="note" rows={3} maxLength={500} placeholder={c('checkout.notePlaceholder')} value={form.note} onChange={e => setField('note', e.target.value)} className="field resize-y" />
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-plum-100 text-[12px] text-plum-800 px-4 py-3 leading-5">{c('checkout.noPaymentNote')}</p>
          {error && <div role="alert" className="mt-4 rounded-xl bg-[#f6e3dc] text-[12px] text-[#8c4a3c] px-4 py-3 leading-5">{error}</div>}
          <button type="submit" disabled={busy} className="btn-dark w-full mt-5">{busy ? c('checkout.placing') : <>{c('checkout.placeOrder')} <MessageCircle size={16} /></>}</button>
          <p className="mt-3 text-[11px] text-plum-600 text-center leading-5">{c('checkout.whatsappNote')}</p>
        </section>
      </form>

      <aside className="lg:sticky lg:top-28 space-y-5 w-full">
        <div className="paper p-5 sm:p-6">
          <h2 className="font-display text-[26px]">{c('checkout.orderTitle')}</h2>
          <ul className="mt-5 space-y-4">{items.map(item => {
            const key = `${item._id}:${item.variant.length}:${item.variant.texture}`;
            return <li key={key} className="flex gap-3.5">
              <div className="relative w-16 h-20 rounded-xl overflow-hidden bg-plum-100 shrink-0"><ProductImage product={item} className="w-full h-full object-cover" /><span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-plum-700 text-[#fdf8f0] text-[10px] grid place-items-center">{item.qty}</span></div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium leading-5">{item.name}</p>
                <p className="text-[11px] text-plum-600 mt-0.5">{item.variant.length}" · {item.variant.texture}</p>
                <div className="flex items-center gap-2 mt-2">
                  <button aria-label={`Decrease quantity of ${item.name}`} onClick={() => updateQty(key, item.qty - 1)} className="w-8 h-8 rounded-full border border-plum-900/15 grid place-items-center hover:bg-plum-100"><Minus size={10} /></button>
                  <span className="text-[12px]">{item.qty}</span>
                  <button aria-label={`Increase quantity of ${item.name}`} onClick={() => updateQty(key, item.qty + 1)} className="w-8 h-8 rounded-full border border-plum-900/15 grid place-items-center hover:bg-plum-100"><Plus size={10} /></button>
                  <button aria-label={`Remove ${item.name}`} onClick={() => remove(key)} className="ml-auto text-plum-600 hover:text-[#8c4a3c] p-1"><Trash2 size={13} /></button>
                </div>
              </div>
              <span className="text-[13px] font-medium">${(item.price * item.qty).toFixed(2)}</span>
            </li>;
          })}</ul>
          <div className="mt-6 pt-5 border-t border-plum-900/10 space-y-2.5 text-[13px]">
            <div className="flex justify-between"><span className="text-plum-600">{c('checkout.subtotal')} ({count} items)</span><span>${total.toFixed(2)}</span></div>
            <div className="flex justify-between items-baseline pt-3 mt-1 border-t border-plum-900/10"><span className="font-medium">{c('checkout.total')}</span><span className="font-display text-[30px]">${total.toFixed(2)}</span></div>
          </div>
        </div>
        <div className="paper p-5 sm:p-6 text-[12px] leading-6 text-plum-800/85"><p className="flex items-center gap-2 font-medium text-plum-900"><ShieldCheck size={14} /> {c('checkout.promiseTitle')}</p><p className="mt-2">{c('checkout.promiseText')}</p></div>
      </aside>
    </div>
  </div>;
}
