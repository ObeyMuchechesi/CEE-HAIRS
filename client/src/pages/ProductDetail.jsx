import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Star, Ruler, Sparkles, PackageCheck, Truck, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { apiMessage } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { useLivePolling } from '../hooks';
import { ProductImage } from '../components/ShopOverlays';
import { fillTemplate } from '../../../shared/content.js';
import toast from 'react-hot-toast';

const LENGTHS = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
const DENSITIES = ['150%', '180%', '200%', '250%'];
const SERVICE_ICONS = [Truck, RotateCcw, PackageCheck];

export default function ProductDetail() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { add, setDrawer } = useCart();
  const { user } = useAuth();
  const { c, lines, fill } = useContent();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [image, setImage] = useState(0);
  const [length, setLength] = useState(null);
  const [density, setDensity] = useState(null);
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const loadedRef = useRef(false);
  const latestSlug = useRef(slug);
  latestSlug.current = slug;

  const loadProduct = useCallback(async (initial = false) => {
    const requested = slug;
    try {
      const { data } = await api.get(`/products/${requested}`);
      if (latestSlug.current !== requested) return;
      if (initial || !loadedRef.current) {
        setLength(data.length);
        setDensity(data.density);
        loadedRef.current = true;
      }
      setProduct(data);
      setError('');
    } catch (err) {
      if (latestSlug.current !== requested) return;
      if (err.response?.status === 404) {
        loadedRef.current = false;
        setProduct(null);
        setError(apiMessage(err, 'We could not load this style.'));
      } else if (initial || !loadedRef.current) {
        setError(apiMessage(err, 'We could not load this style.'));
      }
    } finally {
      if (initial && latestSlug.current === requested) setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setLoading(true); setError(''); setImage(0); setLength(null); setDensity(null); setProduct(null);
    loadedRef.current = false;
    loadProduct(true);
  }, [loadProduct]);

  useLivePolling(() => loadProduct(false), { types: ['products', 'all'], intervalMs: 9000 });

  if (loading) return <div className="wrap py-10 sm:py-16"><div className="grid md:grid-cols-2 gap-8 md:gap-10"><div className="skeleton aspect-[4/5] rounded-[22px]" /><div className="space-y-4"><div className="skeleton h-4 w-24 rounded" /><div className="skeleton h-12 w-3/4 rounded" /><div className="skeleton h-24 w-full rounded" /></div></div></div>;
  if (error || !product) return <div className="wrap py-20 sm:py-24 text-center max-w-lg mx-auto"><h1 className="font-display text-4xl">{c('product.missingTitle')}</h1><p className="mt-3 text-sm text-plum-600">{error}</p><Link to="/shop" className="btn-dark mt-7">{c('product.missingCta')}</Link></div>;
  const discount = product.comparePrice ? Math.round((1 - product.price / product.comparePrice) * 100) : 0;
  const soldOut = product.stock <= 0;
  const lengthOptions = [...new Set([...(product.audience === 'Men' ? [4, 5, 6, 8] : []), ...LENGTHS, product.length])].filter(Number.isInteger).sort((a, b) => a - b);
  const densityOptions = [...new Set([...DENSITIES, product.density].filter(Boolean))];
  const variant = { length, texture: `${density} ${product.texture}` };
  const serviceCards = lines('product.serviceCards').map(([title, body]) => ({ title: title || '', body: body || '' })).filter(card => card.title || card.body);
  const detailPoints = lines('product.detailsPoints').map(row => row[0]).filter(Boolean);

  const submitReview = async e => {
    e.preventDefault();
    if (!user) return nav('/account?mode=login');
    setReviewBusy(true); setReviewError('');
    try { const { data } = await api.post(`/products/${product._id}/reviews`, review); setProduct(data); setReview({ rating: 5, comment: '' }); toast.success('Thank you — your review is live.'); }
    catch (err) { setReviewError(apiMessage(err, 'We could not post that review.')); }
    finally { setReviewBusy(false); }
  };
  const specs = [['Length', `${length}"`], ['Texture', product.texture], ['Density', density], ['Hair type', product.hairType], ['Cap size', product.capSize], ['Colour', product.color], ['Lace', product.category], ['Stock', soldOut ? c('common.soldOut') : fillTemplate(c('product.stockNote'), { count: product.stock })]];
  return <div className="wrap py-6 sm:py-12">
    <nav aria-label="Breadcrumb" className="text-[11px] text-plum-600 flex flex-wrap items-center gap-2 mb-5 sm:mb-6"><Link to="/shop" className="hover:text-plum-900">{c('product.breadcrumbHome')}</Link><span>/</span><Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-plum-900">{product.category}</Link><span>/</span><span className="text-plum-900">{product.name}</span></nav>
    <div className="grid lg:grid-cols-[1.05fr_1fr] gap-7 lg:gap-14 items-start">
      <div className="lg:sticky lg:top-28">
        <div className="relative overflow-hidden rounded-[20px] sm:rounded-[22px] bg-plum-100 aspect-[4/5] max-h-[620px]">
          <ProductImage product={product} index={image} className="w-full h-full object-cover" eager />
          {discount > 0 && <span className="absolute top-4 left-4 rounded-full bg-[#fdf8f0]/95 px-3 py-1.5 text-[11px] font-medium">-{discount}% off</span>}
          {product.images?.length > 1 && <div className="absolute bottom-4 right-4 flex gap-2"><button aria-label="Previous image" onClick={() => setImage(i => (i - 1 + product.images.length) % product.images.length)} className="w-10 h-10 rounded-full bg-[#fdf8f0]/90 grid place-items-center"><ChevronLeft size={16} /></button><button aria-label="Next image" onClick={() => setImage(i => (i + 1) % product.images.length)} className="w-10 h-10 rounded-full bg-[#fdf8f0]/90 grid place-items-center"><ChevronRight size={16} /></button></div>}
        </div>
        {product.images?.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto no-scrollbar">{product.images.map((src, i) => <button key={src} onClick={() => setImage(i)} aria-label={`View image ${i + 1}`} className={`w-16 h-20 rounded-xl overflow-hidden border-2 shrink-0 ${image === i ? 'border-plum-700' : 'border-transparent'}`}><ProductImage product={product} index={i} className="w-full h-full object-cover" /></button>)}</div>}
      </div>
      <div>
        <p className="eyebrow">{product.category} · {product.hairType}</p>
        <h1 className="mt-2.5 font-display text-[36px] sm:text-[54px] leading-[1.03] tracking-[-.03em]">{product.name}</h1>
        <div className="mt-4 flex items-center gap-3 text-[13px]"><span className="flex items-center gap-1 text-gold-500">{[1, 2, 3, 4, 5].map(n => <Star key={n} size={13} className={n <= Math.round(product.rating || 0) ? 'fill-gold-400 text-gold-400' : 'text-plum-200'} />)}</span>          <span className="text-plum-800">{product.numReviews ? `${product.rating.toFixed(1)} · ${product.numReviews} review${product.numReviews > 1 ? 's' : ''}` : c('product.noReviewsShort')}</span></div>
        <div className="mt-4 sm:mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-[28px] sm:text-[30px] font-medium">${product.price.toFixed(2)}</span>{product.comparePrice && <><span className="text-[17px] text-plum-600 line-through">${product.comparePrice.toFixed(2)}</span><span className="text-[11px] uppercase tracking-wide text-[#8c4a3c]">Save ${(product.comparePrice - product.price).toFixed(0)}</span></>}</div>
        <div className="mt-3 p-4 bg-plum-50 rounded-2xl border border-plum-100">
          <p className="text-plum-700 font-semibold text-[14px]">{c('product.warehouseLabel')} ${Number((product.price * 0.85).toFixed(2)).toFixed(2)}</p>
          {product.includesExtraDiscount && <p className="text-[12px] text-emerald-700 font-medium mt-0.5">{c('common.extraDiscount')}</p>}
        </div>
        <p className="mt-5 text-[14px] leading-7 text-plum-800/85">{product.description}</p>
        <div className="mt-6 sm:mt-7 space-y-5 sm:space-y-6">
          <div><div className="flex items-center gap-2 text-[12px] font-medium mb-2.5"><Ruler size={14} className="text-plum-600" /> Length <span className="text-plum-600 font-normal ml-auto">{length}"</span></div><div className="flex flex-wrap gap-2">{lengthOptions.map(value => <button key={value} onClick={() => setLength(value)} className={`min-w-[48px] sm:min-w-[52px] rounded-full border px-3 py-2 text-[12px] transition-colors ${length === value ? 'bg-plum-700 border-plum-700 text-[#fdf8f0]' : 'border-plum-900/15 hover:border-plum-900/40'}`}>{value}"</button>)}</div></div>
          <div><div className="flex items-center gap-2 text-[12px] font-medium mb-2.5"><Sparkles size={14} className="text-plum-600" /> Density <span className="text-plum-600 font-normal ml-auto">{density}</span></div><div className="flex flex-wrap gap-2">{densityOptions.map(value => <button key={value} onClick={() => setDensity(value)} className={`rounded-full border px-4 py-2 text-[12px] transition-colors ${density === value ? 'bg-plum-700 border-plum-700 text-[#fdf8f0]' : 'border-plum-900/15 hover:border-plum-900/40'}`}>{value}</button>)}</div></div>
        </div>
        <div className="mt-7 sm:mt-8 flex flex-wrap gap-3"><button onClick={() => { if (add({ ...product, variant })) setDrawer(true); }} disabled={soldOut} className="btn-dark flex-1 min-w-[180px]">{soldOut ? c('common.soldOut') : c('common.addToBag')} <ArrowRight size={15} /></button><button onClick={() => { if (add({ ...product, variant })) nav('/checkout'); }} disabled={soldOut} className="btn-light">{c('product.buyNow')}</button></div>
        <p className="mt-3 text-[12px] text-plum-600 flex items-center gap-2">{soldOut ? c('product.soldOutNote') : <><span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600" /> {fillTemplate(c('product.stockNote'), { count: product.stock })}</>}</p>
        {serviceCards.length > 0 && <div className="mt-7 sm:mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">{serviceCards.map((card, i) => { const Icon = SERVICE_ICONS[i % SERVICE_ICONS.length] || PackageCheck; return <div key={`${card.title}-${i}`} className="rounded-2xl bg-[#f1ece3] p-4"><Icon size={16} strokeWidth={1.5} className="text-plum-600" /><p className="mt-2.5 text-[12px] font-medium">{card.title}</p><p className="mt-1 text-[11px] text-plum-600 leading-4">{card.body}</p></div>; })}</div>}
        <dl className="mt-7 sm:mt-8 border-t border-plum-900/10 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 sm:gap-y-3.5 text-[13px]">{specs.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-plum-900/[.07] pb-2.5"><dt className="text-plum-600">{label}</dt><dd className="text-plum-900 text-right">{value}</dd></div>)}</dl>
      </div>
    </div>
    <section className="mt-14 sm:mt-28 border-t border-plum-900/10 pt-10 sm:pt-12 grid lg:grid-cols-[1fr_1fr] gap-10 lg:gap-12">
      <div><p className="eyebrow">{c('product.detailsEyebrow')}</p><h2 className="mt-2 font-display text-[32px] sm:text-[36px] leading-tight">{c('product.detailsTitle')}</h2>{detailPoints.length > 0 && <ul className="mt-6 space-y-3.5 text-[14px] leading-6 text-plum-800/85">{detailPoints.map((point, i) => <li key={`${point}-${i}`} className="flex gap-3"><Check size={15} className="text-plum-600 mt-1 shrink-0" />{point}</li>)}</ul>}</div>
      <div>
        <p className="eyebrow">{c('product.reviewsEyebrow')}</p>
        {product.reviews?.length ? <ul className="mt-5 space-y-5">{product.reviews.map(reviewItem => <li key={reviewItem._id} className="border-b border-plum-900/[.08] pb-5"><div className="flex items-center gap-2 text-[12px]"><span className="flex items-center gap-0.5">{[1, 2, 3, 4, 5].map(n => <Star key={n} size={11} className={n <= reviewItem.rating ? 'fill-gold-400 text-gold-400' : 'text-plum-200'} />)}</span><span className="font-medium">{reviewItem.name}</span><span className="text-plum-600 ml-auto">{new Date(reviewItem.createdAt).toLocaleDateString()}</span></div><p className="mt-2 text-[13px] leading-6 text-plum-800/85">{reviewItem.comment}</p></li>)}</ul> : <p className="mt-4 text-[13px] text-plum-600">{c('product.noReviews')}</p>}
        <form onSubmit={submitReview} className="mt-7 rounded-[18px] bg-[#f1ece3] p-5">
          <p className="text-[13px] font-medium">{c('product.reviewTitle')}</p>
          <div className="mt-3 flex items-center gap-1">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setReview(r => ({ ...r, rating: n }))}><Star size={19} className={n <= review.rating ? 'fill-gold-400 text-gold-400' : 'text-plum-200'} /></button>)}</div>
          <textarea value={review.comment} onChange={e => setReview(r => ({ ...r, comment: e.target.value }))} rows={3} placeholder={user ? c('product.reviewPlaceholder') : c('product.reviewSignedOutPlaceholder')} className="field mt-3 resize-none" />
          {reviewError && <p className="mt-2 text-[12px] text-[#8c4a3c]">{reviewError}</p>}
          <button disabled={reviewBusy} className="btn-dark mt-3">{reviewBusy ? 'Posting…' : user ? c('product.reviewButton') : c('product.reviewSignInButton')}</button>
        </form>
      </div>
    </section>
  </div>;
}
