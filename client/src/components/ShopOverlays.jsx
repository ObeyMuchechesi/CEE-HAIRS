import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, ArrowRight, Minus, Plus, Trash2, WifiOff, Download, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { useContent } from '../context/ContentContext';
import { fillTemplate } from '../../../shared/content.js';

export function ProductImage({ product, index = 0, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product?.images?.[index]]);
  if (!product?.images?.[index] || failed) return <div role="img" aria-label={`${product?.name || 'Wig'} image coming soon`} className={`${className} grid place-items-center bg-gradient-to-br from-plum-100 via-[#e9ddcf] to-plum-200`}><div className="text-center text-plum-700"><span className="block font-display italic text-6xl">Cee</span><span className="text-[9px] uppercase tracking-[.27em]">Hairs / collection</span></div></div>;
  return <img src={product.images[index]} alt={index === 0 ? product.name : `${product.name}, view ${index + 1}`} className={className} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />;
}

export function BagDrawer() {
  const { items, drawer, setDrawer, remove, updateQty, total, count, notice, setNotice } = useCart();
  const { c, fill } = useContent();
  const location = useLocation();
  useEffect(() => { setDrawer(false); setNotice(''); }, [location.pathname, location.search, setDrawer, setNotice]);
  useEffect(() => { if (!drawer) return; const key = e => { if (e.key === 'Escape') setDrawer(false); }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [drawer, setDrawer]);
  return <>
    {drawer && <button aria-label="Close shopping bag" onClick={() => setDrawer(false)} className="fixed inset-0 z-[55] bg-plum-900/30 backdrop-blur-[2px] cursor-default" tabIndex={-1} />}
    {drawer && <aside role="dialog" aria-modal="true" aria-label="Shopping bag" className="fixed z-[56] right-0 top-0 h-[100dvh] w-full sm:w-[440px] bg-[#faf8f4] flex flex-col shadow-2xl p-5 sm:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-8">
      <div className="flex items-center justify-between"><h2 className="font-display text-4xl">{c('bag.title')} <sup className="font-sans text-xs tracking-normal align-super font-normal ml-1">{count}</sup></h2><button onClick={() => setDrawer(false)} aria-label="Close bag" className="p-2.5 -mr-2 hover:bg-plum-100 rounded-full"><X size={22} strokeWidth={1.5} /></button></div>
      <div className="h-px bg-plum-900/10 my-5" />
      {notice && <div role="status" className="mb-4 flex justify-between items-center rounded-xl bg-[#eee9df] text-xs px-3 py-2.5"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={14} /></button></div>}
      {items.length === 0 ? <div className="py-14 text-center my-auto"><span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-plum-100 font-display italic text-6xl text-plum-600">c</span><h3 className="font-display text-3xl mt-6">{c('bag.emptyTitle')}</h3><p className="text-sm text-plum-600 mt-2 mb-6">{c('bag.emptyText')}</p><Link to="/shop" className="btn-dark" onClick={() => setDrawer(false)}>{c('bag.emptyCta')}</Link></div> : <>
        <div className="flex-1 overflow-y-auto space-y-5 pr-1 -mr-1">{items.map(item => <div key={`${item._id}:${item.variant.length}:${item.variant.texture}`} className="flex gap-4"><Link to={`/product/${item.slug}`} className="w-24 h-28 shrink-0 bg-plum-100 overflow-hidden rounded-xl"><ProductImage product={item} className="w-full h-full object-cover" /></Link><div className="flex-1 flex flex-col min-w-0"><div className="flex justify-between gap-2"><h3 className="text-sm font-medium leading-5">{item.name}</h3><button aria-label={`Remove ${item.name}`} onClick={() => remove(`${item._id}:${item.variant.length}:${item.variant.texture}`)} className="text-plum-600 hover:text-plum-900 self-start p-1"><Trash2 size={15} strokeWidth={1.6} /></button></div><p className="text-[11px] text-plum-600 mt-1">{item.variant.length}" <span className="mx-1">/</span> {item.variant.texture}</p><div className="flex items-center justify-between mt-auto"><div className="flex items-center gap-1 border border-plum-900/15 rounded-full"><button aria-label={`Decrease quantity of ${item.name}`} className="p-2 disabled:opacity-30" disabled={item.qty <= 1} onClick={() => updateQty(`${item._id}:${item.variant.length}:${item.variant.texture}`, item.qty - 1)}><Minus size={12} /></button><span className="text-xs min-w-3 text-center">{item.qty}</span><button aria-label={`Increase quantity of ${item.name}`} className="p-2 disabled:opacity-30" disabled={item.qty >= Math.min(10, item.stock ?? 10)} onClick={() => updateQty(`${item._id}:${item.variant.length}:${item.variant.texture}`, item.qty + 1)}><Plus size={12} /></button></div><span className="text-xs font-medium">${(item.price * item.qty).toFixed(2)}</span></div></div></div>)}</div>
        <div className="border-t border-plum-900/10 mt-6 pt-5"><div className="flex justify-between items-baseline"><span className="text-sm">{c('bag.subtotal')}</span><span className="font-display text-3xl">${total.toFixed(2)}</span></div><p className="text-[11px] text-plum-600 mt-1.5">{total >= 150 ? c('bag.freeShippingUnlocked') : fill('bag.freeShippingNote', { amount: (150 - total).toFixed(2) })}</p><Link to="/checkout" className="btn-dark w-full mt-5" onClick={() => setDrawer(false)}>{c('bag.checkout')} <ArrowRight size={15} /></Link><Link to="/cart" onClick={() => setDrawer(false)} className="mt-4 block text-center underline-link">{c('bag.review')}</Link></div>
      </>}
    </aside>}
  </>;
}

export function InstallPrompt() {
  const { c } = useContent();
  const [prompt, setPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('cee_pwa_dismissed') === '1');
  useEffect(() => { const handler = e => { e.preventDefault(); setPrompt(e); }; const installed = () => setPrompt(null); window.addEventListener('beforeinstallprompt', handler); window.addEventListener('appinstalled', installed); return () => { window.removeEventListener('beforeinstallprompt', handler); window.removeEventListener('appinstalled', installed); }; }, []);
  if (!prompt || dismissed) return null;
  const install = async () => { await prompt.prompt(); await prompt.userChoice; setPrompt(null); };
  return <div role="region" aria-label="Install the Cee Hairs Premium Wigs app" className="fixed z-40 bottom-[calc(82px+env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-5 sm:w-[380px] lg:bottom-5 flex items-center gap-3 rounded-2xl bg-plum-900 text-[#fdf8f0] p-4 shadow-xl"><img src="/images/logo.png" alt="Cee Hairs Premium Wigs" className="h-10 w-10 shrink-0 rounded-full object-cover bg-black border border-gold-400/35" /><div className="flex-1 text-xs"><p className="font-medium">{c('install.title')}</p><p className="mt-1 text-[11px] opacity-65">{c('install.text')}</p></div><button onClick={install} className="p-2.5 shrink-0 rounded-full bg-gold-300 text-plum-900" aria-label="Install Cee Hairs Premium Wigs"><Download size={16} /></button><button onClick={() => { localStorage.setItem('cee_pwa_dismissed', '1'); setDismissed(true); }} className="opacity-60 hover:opacity-100 p-2 flex items-center" aria-label="Dismiss app install"><X size={16} /></button></div>;
}

export function ServiceStatus() {
  const { c } = useContent();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => { const update = () => setOnline(navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); }; }, []);
  return online ? null : <div role="status" className="bg-plum-900 text-white text-xs text-center py-2 px-4 flex justify-center gap-2 items-center"><WifiOff size={14} /> {c('bag.offline')}</div>;
}

export function SectionHeading({ overline, title, link, center = false }) {
  return <div className={`mb-7 sm:mb-9 flex items-end justify-between gap-4 ${center ? 'flex-col items-center text-center' : ''}`}><div>{overline && <div className="eyebrow">{overline}</div>}<h2 className="mt-2 text-[34px] sm:text-[49px] leading-[1.04] font-display tracking-[-.025em]">{title}</h2></div>{link && <Link to={link.to} className="underline-link hidden sm:inline-flex items-center gap-2 whitespace-nowrap">{link.label} <ArrowRight size={13} /></Link>}</div>;
}

export function EmptyState({ title, description, children }) {
  return <div className="paper p-10 text-center rounded-[28px]"><span className="inline-grid place-items-center w-14 h-14 rounded-full bg-plum-100"><Check size={22} strokeWidth={1.4} /></span><h2 className="font-display text-3xl mt-5">{title}</h2><p className="text-sm text-plum-600 mt-2 max-w-sm mx-auto leading-6">{description}</p><div className="mt-6">{children}</div></div>;
}

export const notify = (message, type = 'success') => toast[type](message);
