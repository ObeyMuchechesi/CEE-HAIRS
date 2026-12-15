import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useProducts } from '../hooks';
import { useCart } from '../context/CartContext';
import { useContent } from '../context/ContentContext';
import ProductCard from '../components/ProductCard';
import { fillTemplate } from '../../../shared/content.js';

const CATEGORIES = ['Lace Front', 'Full Lace', '360 Lace', 'Headband', 'U-Part', 'Closure Wigs', 'Bob Wigs', 'Curly Wigs', 'Men Wigs'];
const AUDIENCES = ['Women', 'Men', 'Unisex'];
const TEXTURES = ['Straight', 'Body Wave', 'Deep Wave', 'Curly', 'Kinky Curly', 'Yaki'];
const SORTS = [{ value: 'newest', label: 'Newest first' }, { value: 'price-asc', label: 'Price, low to high' }, { value: 'price-desc', label: 'Price, high to low' }, { value: 'rating', label: 'Top rated' }];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const { refresh } = useCart();
  const { c, lines } = useContent();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const page = Math.max(1, Number(params.get('page') || 1));
  const query = useMemo(() => {
    const next = new URLSearchParams();
    for (const [key, value] of params) if (key !== 'page' && value) next.set(key, value);
    next.set('page', String(page)); next.set('limit', '12');
    return next.toString();
  }, [params, page]);
  const { products, count, pages, loading, error, priceRange, retry } = useProducts(query);
  useEffect(() => { if (products.length) refresh(products); }, [products, refresh]);
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setParams(next, { replace: true });
  };
  const toggle = (key, value) => update(key, params.get(key) === value ? '' : value);
  const activeFilters = ['category', 'audience', 'tag', 'texture', 'bestSeller', 'featured', 'newArrival', 'min', 'max'].filter(key => params.get(key));
  const goPage = next => { const copy = new URLSearchParams(params); copy.set('page', String(next)); setParams(copy); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const careItems = lines('shop.careItems').filter(row => row.some(Boolean));
  const filterPanel = <>
    <div><h3 className="eyebrow mb-3">{c('shop.categoriesLabel')}</h3><div className="flex flex-col gap-1.5">{CATEGORIES.map(category => <button key={category} onClick={() => toggle('category', category)} className={`text-left text-[13px] py-2 flex items-center justify-between gap-3 rounded-lg px-2 -mx-2 transition-colors ${params.get('category') === category ? 'text-plum-900 font-medium bg-plum-100' : 'text-plum-800/75 hover:text-plum-900'}`}><span>{category}</span>{params.get('category') === category && <Check size={13} />}</button>)}</div></div>
    <div className="h-px bg-plum-900/10" />
    <div><h3 className="eyebrow mb-3">{c('shop.audienceLabel')}</h3><div className="flex flex-col gap-1.5">{AUDIENCES.map(audience => <button key={audience} onClick={() => toggle('audience', audience)} className={`text-left text-[13px] py-2 flex items-center justify-between gap-3 rounded-lg px-2 -mx-2 transition-colors ${params.get('audience') === audience ? 'text-plum-900 font-medium bg-plum-100' : 'text-plum-800/75 hover:text-plum-900'}`}><span>{audience}</span>{params.get('audience') === audience && <Check size={13} />}</button>)}</div></div>
    <div className="h-px bg-plum-900/10" />
    <div><h3 className="eyebrow mb-3">{c('shop.textureLabel')}</h3><div className="flex flex-wrap gap-2">{TEXTURES.map(texture => <button key={texture} onClick={() => toggle('texture', texture)} className={`rounded-full border px-3 py-2 text-[11px] transition-colors ${params.get('texture') === texture ? 'bg-plum-700 border-plum-700 text-[#fdf8f0]' : 'border-plum-900/15 text-plum-800/80 hover:border-plum-900/40'}`}>{texture}</button>)}</div></div>
    <div className="h-px bg-plum-900/10" />
    <div><h3 className="eyebrow mb-3">{c('shop.priceLabel')}{priceRange.max ? <span className="ml-2 font-normal normal-case tracking-normal text-plum-600">${Math.round(priceRange.min)}–${Math.round(priceRange.max)}</span> : null}</h3><div className="flex items-center gap-2"><input key={`min-${params.get('min') || ''}`} type="number" min="0" placeholder="Min" defaultValue={params.get('min') || ''} onBlur={e => update('min', e.target.value)} onKeyDown={e => { if (e.key === 'Enter') update('min', e.currentTarget.value); }} aria-label="Minimum price" className="field text-[13px] px-3 py-2 min-h-[40px]" /><span className="text-plum-600 text-xs">to</span><input key={`max-${params.get('max') || ''}`} type="number" min="0" placeholder="Max" defaultValue={params.get('max') || ''} onBlur={e => update('max', e.target.value)} onKeyDown={e => { if (e.key === 'Enter') update('max', e.currentTarget.value); }} aria-label="Maximum price" className="field text-[13px] px-3 py-2 min-h-[40px]" /></div></div>
    <div className="h-px bg-plum-900/10" />
    <div><h3 className="eyebrow mb-3">{c('shop.collectionsLabel')}</h3><div className="flex flex-col gap-2.5">{[['bestSeller', c('shop.bestSellersLabel')], ['featured', c('shop.featuredLabel')], ['newArrival', c('shop.newArrivalsLabel')]].map(([key, label]) => <label key={key} className="flex items-center gap-2.5 text-[13px] text-plum-800/80 cursor-pointer py-0.5"><input type="checkbox" checked={params.get(key) === 'true'} onChange={() => toggle(key, 'true')} className="w-4 h-4 accent-[#503344]" />{label}</label>)}</div></div>
    {(activeFilters.length > 0 || params.get('search')) && <button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="text-[12px] underline underline-offset-4 text-plum-700">{c('shop.clearAll')}</button>}
  </>;
  return <div className="wrap py-7 sm:py-14">
    <header className="max-w-[62ch]">
      <p className="eyebrow">{c('shop.overline')}</p>
      <h1 className="mt-2.5 font-display text-[38px] sm:text-[60px] leading-[1.02] tracking-[-.03em]">{c('shop.title')} <em className="font-normal text-plum-600">{c('shop.titleAccent')}</em></h1>
      <p className="mt-3.5 text-[14px] leading-6 text-plum-800/80">{c('shop.text')}</p>
    </header>
    <div className="mt-7 sm:mt-9 flex flex-wrap items-center gap-3 border-y border-plum-900/10 py-3.5">
      <button onClick={() => setFiltersOpen(true)} className="btn-light min-h-[42px] py-2 px-4 lg:hidden"><SlidersHorizontal size={14} /> {c('shop.filtersLabel')}</button>
      <div className="flex flex-1 flex-wrap items-center gap-2 text-[12px] text-plum-600">{activeFilters.map(key => <button key={key} onClick={() => update(key, '')} className="inline-flex items-center gap-1.5 rounded-full bg-plum-100 px-3 py-1.5 text-plum-800 hover:bg-plum-200">{key === 'min' ? `From $${params.get(key)}` : key === 'max' ? `Up to $${params.get(key)}` : params.get(key)}<X size={12} /></button>)}{params.get('search') && <button onClick={() => update('search', '')} className="inline-flex items-center gap-1.5 rounded-full bg-plum-100 px-3 py-1.5 text-plum-800">“{params.get('search')}”<X size={12} /></button>}</div>
      <p className="text-[12px] text-plum-600 ml-auto">{loading ? 'Loading…' : `${count} ${count === 1 ? 'style' : 'styles'}`}</p>
      <label className="flex items-center gap-2 text-[12px]"><span className="text-plum-600">{c('shop.sortLabel')}</span><select value={params.get('sort') || 'newest'} onChange={e => update('sort', e.target.value === 'newest' ? '' : e.target.value)} className="rounded-full border border-plum-900/15 bg-[#fffdfa] px-3 py-2 text-[12px] focus:outline-none focus:border-plum-600">{SORTS.map(sort => <option key={sort.value} value={sort.value}>{sort.label}</option>)}</select></label>
    </div>
    <div className="mt-7 sm:mt-8 grid lg:grid-cols-[236px_1fr] gap-9">
      <aside className="hidden lg:block space-y-7 lg:sticky lg:top-28 lg:self-start">{filterPanel}</aside>
      <div>
        {error && <div className="paper p-8 sm:p-10 text-center"><p className="font-display text-3xl">{c('shop.errorTitle')}</p><p className="mt-2 text-sm text-plum-600">{error}</p><button onClick={retry} className="btn-dark mt-6">Try again</button></div>}
        {loading && <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-7">{[...Array(6)].map((_, i) => <div key={i}><div className="skeleton aspect-[4/5] rounded-[18px]" /><div className="skeleton h-3 w-2/3 mt-4 rounded" /><div className="skeleton h-3 w-1/3 mt-2 rounded" /></div>)}</div>}
        {!loading && !error && products.length === 0 && <div className="paper p-10 sm:p-12 text-center"><p className="font-display text-3xl">{c('shop.nothingTitle')}</p><p className="mt-2 text-sm text-plum-600">{c('shop.nothingText')}</p><button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="btn-dark mt-6">{c('shop.reset')}</button></div>}
        {!loading && !error && products.length > 0 && <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-7">{products.map((product, i) => <ProductCard key={product._id} product={product} index={i} />)}</div>
          {pages > 1 && <nav aria-label="Pagination" className="mt-10 sm:mt-12 flex items-center justify-center gap-2"><button onClick={() => goPage(page - 1)} disabled={page === 1} aria-label="Previous page" className="w-10 h-10 rounded-full border border-plum-900/15 grid place-items-center disabled:opacity-30 hover:bg-plum-100"><ChevronLeft size={16} /></button>{[...Array(pages)].slice(0, 7).map((_, i) => <button key={i} onClick={() => goPage(i + 1)} className={`w-10 h-10 rounded-full text-[13px] transition-colors ${page === i + 1 ? 'bg-plum-700 text-[#fdf8f0]' : 'border border-plum-900/15 hover:bg-plum-100'}`}>{i + 1}</button>)}<button onClick={() => goPage(page + 1)} disabled={page === pages} aria-label="Next page" className="w-10 h-10 rounded-full border border-plum-900/15 grid place-items-center disabled:opacity-30 hover:bg-plum-100"><ChevronRight size={16} /></button></nav>}
        </>}
      </div>
    </div>
    <section id="care" className="mt-14 sm:mt-28 rounded-[22px] sm:rounded-[24px] bg-[#f1ece3] p-6 sm:p-12 grid md:grid-cols-3 gap-7 sm:gap-8">
      <div><p className="eyebrow">{c('shop.careEyebrow')}</p><h2 className="mt-2 font-display text-[29px] sm:text-[32px] leading-tight">{c('shop.careTitle')}</h2></div>
      <ol className="space-y-3 text-[13px] leading-6 text-plum-800/85">{careItems.map(([title, body], i) => <li key={`${title}-${i}`}>{title && <b className="text-plum-900">{title}</b>}{title && body ? ' ' : ''}{body}</li>)}</ol>
      <div id="shipping"><p className="eyebrow">{c('shop.shippingEyebrow')}</p><h2 className="mt-2 font-display text-[29px] sm:text-[32px] leading-tight">{c('shop.shippingTitle')}</h2><p className="mt-3 text-[13px] leading-6 text-plum-800/85">{c('shop.shippingText')}</p><Link to="/orders" className="underline-link mt-4 inline-block">{c('shop.trackLabel')}</Link></div>
    </section>
    {filtersOpen && <div className="fixed inset-0 z-[57] lg:hidden"><button aria-label="Close filters" onClick={() => setFiltersOpen(false)} className="absolute inset-0 bg-plum-900/40" /><div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-y-0 left-0 w-[86%] max-w-[340px] bg-[#faf8f4] p-5 sm:p-6 flex flex-col pb-[calc(1.25rem+env(safe-area-inset-bottom))]"><div className="flex items-center justify-between"><h2 className="font-display text-3xl">{c('shop.filtersLabel')}</h2><button onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="p-2 -mr-2"><X size={20} strokeWidth={1.5} /></button></div><div className="mt-6 flex-1 overflow-y-auto space-y-7">{filterPanel}</div><button onClick={() => setFiltersOpen(false)} className="btn-dark w-full mt-5">{fillTemplate(c('shop.showStyles'), { count })}</button></div></div>}
  </div>;
}
