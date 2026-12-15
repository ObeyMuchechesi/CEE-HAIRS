import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useContent } from '../context/ContentContext';
import { ProductImage } from '../components/ShopOverlays';
import { fillTemplate } from '../../../shared/content.js';

export default function Cart() {
  const { items, updateQty, remove, total, count } = useCart();
  const { c, fill } = useContent();

  if (items.length === 0) return <div className="wrap py-16 sm:py-24 text-center max-w-lg mx-auto">
    <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-plum-100"><ShoppingBag size={28} strokeWidth={1.4} /></span>
    <h1 className="font-display text-4xl mt-6">{c('bag.emptyTitle')}</h1>
    <p className="mt-3 text-sm text-plum-600">{c('bag.emptyText')}</p>
    <Link to="/shop" className="btn-dark mt-7">{c('bag.emptyCta')}</Link>
  </div>;

  return <div className="wrap py-8 sm:py-14">
    <p className="eyebrow">{c('bag.title')}</p>
    <h1 className="mt-2 font-display text-[40px] sm:text-[54px] leading-[1.03] tracking-[-.03em]">{c('bag.title')} <sup className="font-sans text-sm tracking-normal align-super font-normal ml-2">{count}</sup></h1>
    <div className="mt-7 sm:mt-9 grid lg:grid-cols-[1.2fr_1fr] gap-7 lg:gap-14 items-start">
      <ul className="paper divide-y divide-plum-900/[.07] overflow-hidden">
        {items.map(item => {
          const key = `${item._id}:${item.variant.length}:${item.variant.texture}`;
          return <li key={key} className="flex gap-3.5 sm:gap-4 p-4 sm:p-5">
            <Link to={`/product/${item.slug}`} className="w-20 h-24 sm:w-24 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-plum-100"><ProductImage product={item} className="w-full h-full object-cover" /></Link>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium leading-5">{item.name}</h2>
                  <p className="text-[11px] text-plum-600 mt-1">{item.variant.length}" · {item.variant.texture}</p>
                </div>
                <button onClick={() => remove(key)} aria-label={`Remove ${item.name}`} className="text-plum-600 hover:text-[#8c4a3c] self-start p-1.5"><Trash2 size={15} strokeWidth={1.6} /></button>
              </div>
              <div className="flex items-center justify-between gap-2 mt-3">
                <div className="flex items-center gap-1 border border-plum-900/15 rounded-full">
                  <button aria-label={`Decrease quantity of ${item.name}`} onClick={() => updateQty(key, item.qty - 1)} className="p-2.5 disabled:opacity-30" disabled={item.qty <= 1}><Minus size={12} /></button>
                  <span className="text-xs min-w-4 text-center">{item.qty}</span>
                  <button aria-label={`Increase quantity of ${item.name}`} onClick={() => updateQty(key, item.qty + 1)} className="p-2.5 disabled:opacity-30" disabled={item.qty >= Math.min(10, item.stock ?? 10)}><Plus size={12} /></button>
                </div>
                <span className="text-sm font-medium">${(item.price * item.qty).toFixed(2)}</span>
              </div>
            </div>
          </li>;
        })}
      </ul>
      <aside className="paper p-5 sm:p-6 lg:sticky lg:top-28 w-full">
        <div className="flex justify-between items-baseline"><span className="text-sm">{c('bag.subtotal')}</span><span className="font-display text-3xl">${total.toFixed(2)}</span></div>
        <p className="text-[12px] text-plum-600 mt-2">{total >= 150 ? c('bag.freeShippingUnlocked') : fillTemplate(c('bag.freeShippingNote'), { amount: (150 - total).toFixed(2) })}</p>
        <Link to="/checkout" className="btn-dark w-full mt-5">{c('bag.checkout')} <ArrowRight size={15} /></Link>
        <Link to="/shop" className="btn-light w-full mt-3">{c('bag.continue')}</Link>
      </aside>
    </div>
  </div>;
}
