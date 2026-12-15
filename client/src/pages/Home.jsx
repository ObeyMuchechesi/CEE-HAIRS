import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, HeartHandshake, ArrowDown } from 'lucide-react';
import { useProducts } from '../hooks';
import { useContent } from '../context/ContentContext';
import ProductCard from '../components/ProductCard';
import ProductRail from '../components/ProductRail';
import { SectionHeading, ProductImage } from '../components/ShopOverlays';

const PROMISE_ICONS = [Sparkles, Truck, ShieldCheck, HeartHandshake];

function pickCategoryImage(link, products) {
  if (!link) return products[0];
  try {
    const url = new URL(link, 'https://cee.hairs');
    const category = url.searchParams.get('category');
    if (category) {
      const found = products.find(p => p.category === category);
      if (found) return found;
      if (/curl/i.test(category)) return products.find(p => ['Curly', 'Kinky Curly', 'Deep Wave'].includes(p.texture)) || products[0];
      return products.find(p => p.category.toLowerCase().includes(category.split(' ')[0].toLowerCase())) || products[0];
    }
    const audience = url.searchParams.get('audience');
    if (audience) return products.find(p => p.audience === audience) || products[0];
  } catch { /* Use the first product image for unusual links. */ }
  return products[0];
}

export default function Home() {
  const { c, lines, fill } = useContent();
  const [joined, setJoined] = useState(false);
  const { products: hero } = useProducts('limit=24');
  const { products: latest } = useProducts('tag=latest-fashion&limit=5');
  const { products: best } = useProducts('bestSeller=true&limit=3');

  const heroProduct = hero.find(p => p.slug === 'signature-luxe-lace-front') || hero.find(p => p.category === 'Lace Front') || hero[0];
  const warehouseFrom = hero.length ? Math.min(...hero.map(p => p.price * 0.85)) : null;
  const heroBullets = lines('home.heroBullets').map(row => row[0]).filter(Boolean);
  const promises = lines('home.promises').map(([title, body]) => ({ title: title || '', body: body || '' })).filter(item => item.title || item.body);
  const categoryCards = lines('home.categories')
    .map(([label, title, to]) => ({ label: label || '', title: title || '', to: to || '/shop' }))
    .filter(card => card.label || card.title)
    .map(card => ({ ...card, image: pickCategoryImage(card.to, hero) }));

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="wrap pt-5 sm:pt-12">
        <div className="relative overflow-hidden rounded-[24px] sm:rounded-[26px] bg-[#efe3d6] grid md:grid-cols-2 min-h-[540px] md:min-h-[620px]">
          <div className="relative z-10 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-10 sm:py-14 order-2 md:order-1">
            <span className="self-start inline-block bg-plum-700 text-[#fdf8f0] text-[9px] sm:text-[10px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-[.16em] sm:tracking-widest mb-4">
              {c('home.heroBadge')}
            </span>
            <h1 className="font-display text-[42px] leading-[.98] sm:text-[68px] lg:text-[76px] tracking-[-.03em]">
              {c('home.heroTitle')}<br /><em className="font-normal text-plum-600">{c('home.heroAccent')}</em>
            </h1>
            <p className="mt-5 sm:mt-6 max-w-[34ch] text-[14px] sm:text-[15px] leading-7 text-plum-800/85">
              {c('home.heroText')}
            </p>
            <div className="mt-7 sm:mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-dark">{c('home.heroPrimary')} <ArrowRight size={15} /></Link>
              <Link to="/shop?category=Lace Front" className="btn-light">{c('home.heroSecondary')}</Link>
            </div>
            {heroBullets.length > 0 && <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-plum-800/70">
              {heroBullets.map((bullet, i) => <span key={`${bullet}-${i}`} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ac715d]" /> {bullet}</span>)}
            </div>}
          </div>

          <div className="relative order-1 md:order-2 min-h-[300px] sm:min-h-[380px] md:min-h-0 bg-plum-200">
            {heroProduct && (
              <ProductImage product={heroProduct} className="absolute inset-0 w-full h-full object-cover" eager />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-plum-900/35 via-transparent to-transparent md:bg-gradient-to-r md:from-[#efe3d6] md:via-[#efe3d6]/15 md:to-transparent" />
            <div className="absolute bottom-5 right-5 left-5 md:left-auto md:w-[220px] bg-[#fdf8f0] rounded-2xl p-4 shadow-sm">
              <p className="text-[10px] text-plum-600 uppercase tracking-widest">{c('home.priceLabel')}</p>
              <p className="font-display text-2xl font-bold text-plum-700 mt-0.5">{warehouseFrom ? `$${Math.floor(warehouseFrom)}` : '—'}</p>
              <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">{c('home.priceNote')}</p>
            </div>
          </div>

          <a href="#collection" className="hidden md:flex absolute bottom-6 md:left-[26%] z-10 flex-col items-center gap-1 text-[10px] uppercase tracking-[.2em] text-plum-800/60 hover:text-plum-900 transition-colors">
            <span>{c('home.scrollLabel')}</span><ArrowDown size={15} />
          </a>
        </div>
      </section>

      {/* ── Category cards ───────────────────────────────────────────────── */}
      <section className="wrap py-12 sm:py-24" id="collection">
        <SectionHeading overline={c('home.categoriesOverline')} title={c('home.categoriesTitle')} link={{ to: '/shop', label: c('home.categoriesLink') }} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {categoryCards.map((card, i) => (
            <Link key={`${card.to}-${i}`} to={card.to} className="group relative rounded-[18px] sm:rounded-[20px] overflow-hidden bg-plum-200 aspect-[3/4]">
              {card.image && (
                <ProductImage
                  product={card.image}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-plum-900/70 via-plum-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#fdf8f0]">
                <p className="text-[9px] sm:text-[10px] uppercase tracking-[.18em] sm:tracking-[.2em] opacity-80">{card.label}</p>
                <p className="font-display text-[22px] sm:text-[30px] leading-[1.08] mt-1">{card.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Latest Fashion Wigs rail ─────────────────────────────────────── */}
      {latest.length > 0 && (
        <section className="wrap py-8 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-5 sm:mb-8">
            <div><p className="eyebrow">{c('home.latestOverline')}</p><h2 className="mt-1.5 font-display text-[29px] sm:text-[42px] leading-[1.05] tracking-[-.02em]">{c('home.latestTitle')}</h2></div>
            <Link to="/shop" className="flex shrink-0 items-center gap-1 text-xs sm:text-sm text-plum-700 font-medium hover:underline underline-offset-4">
              {c('common.viewAll')} <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {latest.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      {/* ── New & Trending for Black Women ───────────────────────────────── */}
      <ProductRail
        title={c('home.trendingTitle')}
        query="tag=trending-black-women"
        viewAllLink="/shop?tag=trending-black-women"
      />

      {/* ── Why Cee Hairs ────────────────────────────────────────────────── */}
      <section className="wrap py-12 sm:py-24">
        <div className="grid lg:grid-cols-[1fr_1.15fr] gap-9 lg:gap-16 items-center">
          <div className="relative">
            <div className="rounded-[22px] sm:rounded-[24px] overflow-hidden bg-plum-100 aspect-[4/5] max-h-[560px]">
              {best[0] && <ProductImage product={best[0]} className="w-full h-full object-cover" />}
            </div>
            <div className="relative mt-4 sm:absolute sm:-bottom-5 sm:right-8 sm:mt-0 bg-plum-700 text-[#fdf8f0] rounded-2xl px-5 sm:px-6 py-4 sm:py-5 sm:max-w-[230px]">
              <p className="font-display text-[23px] sm:text-[26px] leading-tight">{c('home.whyQuote')}</p>
              <p className="text-[10px] uppercase tracking-[.2em] opacity-70 mt-2">{c('home.whyQuoteBy')}</p>
            </div>
          </div>
          <div>
            <p className="eyebrow">{c('home.whyOverline')}</p>
            <h2 className="mt-3 font-display text-[36px] sm:text-[56px] leading-[1.02] tracking-[-.025em]">
              {c('home.whyTitle')}<br /><em className="font-normal text-plum-600">{c('home.whyAccent')}</em>
            </h2>
            <p className="mt-5 sm:mt-6 text-[14px] sm:text-[15px] leading-7 text-plum-800/85 max-w-[52ch]">
              {c('home.whyText')}
            </p>
            {promises.length > 0 && <ul className="mt-7 sm:mt-8 grid sm:grid-cols-2 gap-x-8 gap-y-4">
              {promises.map((item, i) => {
                const Icon = PROMISE_ICONS[i % PROMISE_ICONS.length];
                return <li key={`${item.title}-${i}`} className="flex gap-3">
                  <Icon size={17} strokeWidth={1.5} className="text-plum-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[13px] font-medium">{item.title}</p>
                    <p className="text-[12px] text-plum-600 mt-1 leading-5">{item.body}</p>
                  </div>
                </li>;
              })}
            </ul>}
            <Link to="/shop" className="btn-dark mt-8 sm:mt-9">{c('home.whyCta')} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* ── Realistic Wigs for Men ───────────────────────────────────────── */}
      <ProductRail
        title={c('home.menTitle')}
        query="tag=men"
        viewAllLink="/shop?audience=Men"
      />

      {/* ── Customers also Purchased ─────────────────────────────────────── */}
      <ProductRail
        title={c('home.alsoTitle')}
        query="bestSeller=true"
        viewAllLink="/shop?bestSeller=true"
      />

      {/* ── Newsletter ───────────────────────────────────────────────────── */}
      <section id="newsletter" className="wrap pb-12 sm:pb-24 pt-8 sm:pt-10">
        <div className="rounded-[24px] sm:rounded-[26px] bg-[#efe3d6] px-6 py-10 sm:px-14 sm:py-16 grid md:grid-cols-2 gap-7 sm:gap-9 items-center">
          <div>
            <p className="eyebrow">{c('home.newsletterEyebrow')}</p>
            <h2 className="mt-3 font-display text-[32px] sm:text-[48px] leading-[1.05] tracking-[-.02em] whitespace-pre-line">
              {c('home.newsletterTitle')}
            </h2>
            <p className="mt-4 text-[14px] text-plum-800/80 max-w-[42ch] leading-6">
              {c('home.newsletterText')}
            </p>
          </div>
          <form
            onSubmit={e => { e.preventDefault(); e.currentTarget.reset(); setJoined(true); }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input id="newsletter-email" type="email" required placeholder={joined ? c('home.newsletterThanks') : c('home.newsletterPlaceholder')} className="field flex-1 bg-[#fffdfa]" />
            <button type="submit" className="btn-dark">{c('home.newsletterButton')}</button>
          </form>
        </div>
      </section>
    </>
  );
}
