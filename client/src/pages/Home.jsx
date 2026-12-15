import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, HeartHandshake, ArrowDown } from 'lucide-react';
import { fetchProducts, useProducts } from '../hooks';
import ProductCard from '../components/ProductCard';
import ProductRail from '../components/ProductRail';
import { SectionHeading, ProductImage } from '../components/ShopOverlays';

const promises = [
  { icon: Sparkles, title: 'Thoughtfully made', body: 'Lightweight caps, honest density, and hair that behaves like real hair.' },
  { icon: Truck, title: 'Free shipping over $79', body: 'Tracked delivery and a delivery window you can trust.' },
  { icon: ShieldCheck, title: '14-day easy returns', body: 'Not quite right? Send it back unworn within 14 days.' },
  { icon: HeartHandshake, title: 'Real people, real advice', body: 'Our fit team helps you match length, texture and cap — over chat.' },
];

export default function Home() {
  const [latest, setLatest] = useState([]);
  const [best, setBest] = useState({ products: [] });
  const { products: hero } = useProducts('limit=6');

  useEffect(() => {
    let alive = true;
    fetchProducts('tag=latest-fashion&limit=5').then(data => { if (alive) setLatest(data.products || []); }).catch(() => {});
    fetchProducts('bestSeller=true&limit=3').then(data => { if (alive) setBest(data); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const heroProduct = hero[0];

  const categoryCards = [
    { label: 'Lace front', title: 'The most natural\nyou can get', to: '/shop?category=Lace Front' },
    { label: 'Curls & waves', title: 'Texture that\nmoves with you', to: '/shop?category=Curly Wigs' },
    { label: 'Bobs', title: 'Sharp, easy\nand modern', to: '/shop?category=Bob Wigs' },
    { label: 'Men\'s systems', title: 'Realistic,\nundetectable', to: '/shop?audience=Men' },
  ];

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="wrap pt-8 sm:pt-12">
        <div className="relative overflow-hidden rounded-[26px] bg-[#efe3d6] grid md:grid-cols-2 min-h-[560px] md:min-h-[620px]">
          <div className="relative z-10 flex flex-col justify-center px-7 sm:px-12 lg:px-16 py-14 order-2 md:order-1">
            <span className="inline-block bg-plum-700 text-[#fdf8f0] text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4">
              Extra 15% OFF — Warehouse Prices
            </span>
            <h1 className="font-display text-[52px] leading-[.98] sm:text-[68px] lg:text-[76px] tracking-[-.03em]">
              Premium Wigs.<br /><em className="font-normal text-plum-600">Warehouse Prices.</em>
            </h1>
            <p className="mt-6 max-w-[34ch] text-[15px] leading-7 text-plum-800/85">
              100% authentic human hair wigs for women and men. Trusted since 2002 — real savings on every order.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-dark">Shop All Wigs <ArrowRight size={15} /></Link>
              <Link to="/shop?category=Lace Front" className="btn-light">Lace Fronts</Link>
            </div>
            <div className="mt-10 flex items-center gap-6 text-[11px] text-plum-800/70">
              <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ac715d]" /> Free shipping $79+</span>
              <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ac715d]" /> Warehouse prices</span>
            </div>
          </div>

          <div className="relative order-1 md:order-2 min-h-[320px] md:min-h-0 bg-plum-200">
            {heroProduct && (
              <ProductImage product={heroProduct} className="absolute inset-0 w-full h-full object-cover" eager />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-plum-900/35 via-transparent to-transparent md:bg-gradient-to-r md:from-[#efe3d6] md:via-[#efe3d6]/15 md:to-transparent" />
            {/* Warehouse price callout */}
            <div className="absolute bottom-6 right-6 left-6 md:left-auto md:w-[220px] bg-[#fdf8f0] rounded-2xl p-4">
              <p className="text-[10px] text-plum-600 uppercase tracking-widest">Warehouse Price from</p>
              <p className="font-display text-2xl font-bold text-plum-700 mt-0.5">$119</p>
              <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">Includes EXTRA 15% OFF</p>
            </div>
          </div>

          <a href="#collection" className="absolute bottom-6 left-1/2 -translate-x-1/2 md:left-[26%] z-10 flex flex-col items-center gap-1 text-[10px] uppercase tracking-[.2em] text-plum-800/60 hover:text-plum-900 transition-colors">
            <span>Scroll</span><ArrowDown size={15} />
          </a>
        </div>
      </section>

      {/* ── Category cards ───────────────────────────────────────────────── */}
      <section className="wrap py-16 sm:py-24" id="collection">
        <SectionHeading overline="Browse by mood" title="Start where you are." link={{ to: '/shop', label: 'View all styles' }} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {categoryCards.map((card, i) => (
            <Link key={card.to} to={card.to} className="group relative rounded-[20px] overflow-hidden bg-plum-200 aspect-[3/4]">
              {hero[i] && (
                <ProductImage
                  product={hero[i]}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-plum-900/70 via-plum-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#fdf8f0]">
                <p className="text-[10px] uppercase tracking-[.2em] opacity-80">{card.label}</p>
                <p className="font-display text-[26px] sm:text-[30px] leading-[1.05] mt-1 whitespace-pre-line">{card.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Latest Fashion Wigs rail ─────────────────────────────────────── */}
      {latest.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between mb-6">
            <h2 className="font-display text-2xl md:text-3xl font-bold text-plum-900">Latest Fashion Wigs</h2>
            <Link to="/shop" className="hidden sm:flex items-center gap-1 text-sm text-plum-700 font-medium hover:underline underline-offset-4">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
            {latest.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      {/* ── New & Trending for Black Women ───────────────────────────────── */}
      <ProductRail
        title="New & Trending Wigs for Black Women"
        query="tag=trending-black-women"
        viewAllLink="/shop?tag=trending-black-women"
      />

      {/* ── Why Cee Hairs ────────────────────────────────────────────────── */}
      <section className="wrap py-16 sm:py-24">
        <div className="grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-16 items-center">
          <div className="relative">
            <div className="rounded-[24px] overflow-hidden bg-plum-100 aspect-[4/5] max-h-[560px]">
              {best.products[0] && <ProductImage product={best.products[0]} className="w-full h-full object-cover" />}
            </div>
            <div className="absolute -bottom-5 -right-3 sm:right-8 bg-plum-700 text-[#fdf8f0] rounded-2xl px-6 py-5 max-w-[230px]">
              <p className="font-display text-[26px] leading-tight">"It looks like my hair, only better."</p>
              <p className="text-[10px] uppercase tracking-[.2em] opacity-70 mt-2">Amara, verified buyer</p>
            </div>
          </div>
          <div>
            <p className="eyebrow">Why Cee Hairs</p>
            <h2 className="mt-3 font-display text-[42px] sm:text-[56px] leading-[1.02] tracking-[-.025em]">
              Hair that behaves<br /><em className="font-normal text-plum-600">like hair.</em>
            </h2>
            <p className="mt-6 text-[15px] leading-7 text-plum-800/85 max-w-[52ch]">
              We obsess over the parts nobody photographs: how the lace lays, how the density sits at the crown, how the hair feels after a wash.
            </p>
            <ul className="mt-8 grid sm:grid-cols-2 gap-x-8 gap-y-4">
              {promises.map(item => (
                <li key={item.title} className="flex gap-3">
                  <item.icon size={17} strokeWidth={1.5} className="text-plum-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[13px] font-medium">{item.title}</p>
                    <p className="text-[12px] text-plum-600 mt-1 leading-5">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/shop" className="btn-dark mt-9">Find your style <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* ── Realistic Wigs for Men ───────────────────────────────────────── */}
      <ProductRail
        title="Realistic Wigs for Men"
        query="tag=men"
        viewAllLink="/shop?audience=Men"
      />

      {/* ── Customers also Purchased ─────────────────────────────────────── */}
      <ProductRail
        title="Customers also Purchased"
        query="bestSeller=true"
        viewAllLink="/shop?bestSeller=true"
      />

      {/* ── Value props strip ────────────────────────────────────────────── */}
      <section className="bg-plum-900 text-[#fdf8f0] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { icon: '🚚', t: 'FREE SHIPPING', s: 'Orders $79+' },
            { icon: '✨', t: '100% AUTHENTIC', s: 'Genuine Brands' },
            { icon: '💰', t: 'WAREHOUSE PRICES', s: 'Extra 15% OFF' },
            { icon: '🛡️', t: 'TRUSTED SINCE 2002', s: 'The Online Wig Store' },
          ].map((f) => (
            <div key={f.t}>
              <div className="text-3xl mb-1">{f.icon}</div>
              <p className="text-[11px] font-bold tracking-widest uppercase">{f.t}</p>
              <p className="text-[10px] text-plum-300 mt-0.5">{f.s}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Newsletter ───────────────────────────────────────────────────── */}
      <section id="newsletter" className="wrap pb-16 sm:pb-24 pt-10">
        <div className="rounded-[26px] bg-[#efe3d6] px-7 py-12 sm:px-14 sm:py-16 grid md:grid-cols-2 gap-9 items-center">
          <div>
            <p className="eyebrow">Stay close</p>
            <h2 className="mt-3 font-display text-[38px] sm:text-[48px] leading-[1.05] tracking-[-.02em]">
              Hair notes, style ideas,<br />first dibs on new drops.
            </h2>
            <p className="mt-4 text-[14px] text-plum-800/80 max-w-[42ch] leading-6">
              One thoughtful email a month. Unsubscribe whenever you like.
            </p>
          </div>
          <form
            onSubmit={e => {
              e.preventDefault();
              const form = e.currentTarget;
              form.reset();
              form.querySelector('input').placeholder = 'Thank you — you are on the list ✳';
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input id="newsletter-email" type="email" required placeholder="you@example.com" className="field flex-1 bg-[#fffdfa]" />
            <button type="submit" className="btn-dark">Join the list</button>
          </form>
        </div>
      </section>
    </>
  );
}
