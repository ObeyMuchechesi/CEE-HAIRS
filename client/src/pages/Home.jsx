import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, HeartHandshake, ArrowDown } from 'lucide-react';
import { fetchProducts, useProducts } from '../hooks';
import ProductCard from '../components/ProductCard';
import { SectionHeading, ProductImage } from '../components/ShopOverlays';

const promises = [
  { icon: Sparkles, title: 'Thoughtfully made', body: 'Lightweight caps, honest density, and hair that behaves like real hair.' },
  { icon: Truck, title: 'Free shipping over $150', body: 'Tracked delivery, carbon-aware where we can, and a delivery window you can trust.' },
  { icon: ShieldCheck, title: '14-day easy returns', body: 'Not quite right? Send it back unworn within 14 days. No awkward questions.' },
  { icon: HeartHandshake, title: 'Real people, real advice', body: 'Our fit team helps you match length, texture and cap to your hair — over chat.' },
];

export default function Home() {
  const [featured, setFeatured] = useState({ products: [] });
  const [best, setBest] = useState({ products: [] });
  const [newIn, setNewIn] = useState({ products: [] });
  const { products: hero } = useProducts('limit=6');
  useEffect(() => {
    let alive = true;
    const load = (query, setter) => fetchProducts(query).then(data => { if (alive) setter(data); }).catch(() => {});
    load('featured=true&limit=3', setFeatured);
    load('bestSeller=true&limit=3', setBest);
    load('newArrival=true&limit=3', setNewIn);
    return () => { alive = false; };
  }, []);
  const heroProduct = hero[0];
  const categoryCards = [
    { label: 'Lace front', title: 'The most natural\nyou can get', to: '/shop?category=Lace Front' },
    { label: 'Curls & waves', title: 'Texture that\nmoves with you', to: '/shop?category=Curly Wigs' },
    { label: 'Bobs', title: 'Sharp, easy\nand modern', to: '/shop?category=Bob Wigs' },
    { label: 'Headband', title: 'Five minutes\nto brilliant', to: '/shop?category=Headband' },
  ];
  return <>
    <section className="wrap pt-8 sm:pt-12">
      <div className="relative overflow-hidden rounded-[26px] bg-[#efe3d6] grid md:grid-cols-2 min-h-[560px] md:min-h-[620px]">
        <div className="relative z-10 flex flex-col justify-center px-7 sm:px-12 lg:px-16 py-14 order-2 md:order-1">
          <p className="eyebrow">The Noticeably You edit</p>
          <h1 className="mt-4 font-display text-[52px] leading-[.98] sm:text-[68px] lg:text-[76px] tracking-[-.03em]">A new<br /><em className="font-normal text-plum-600">perspective</em><br />on beauty.</h1>
          <p className="mt-6 max-w-[34ch] text-[15px] leading-7 text-plum-800/85">Expressive styles that look like you — your texture, your length, your rules. Ready when you are, gone by morning if you want.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/shop" className="btn-dark">Shop the collection <ArrowRight size={15} /></Link><Link to="/shop?bestSeller=true" className="btn-light">The edit</Link></div>
          <div className="mt-10 flex items-center gap-6 text-[11px] text-plum-800/70"><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ac715d]" /> 30-day returns</span><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#ac715d]" /> Free shipping $150+</span></div>
        </div>
        <div className="relative order-1 md:order-2 min-h-[320px] md:min-h-0 bg-plum-200">
          {heroProduct && <ProductImage product={heroProduct} className="absolute inset-0 w-full h-full object-cover" eager />}
          <div className="absolute inset-0 bg-gradient-to-t from-plum-900/35 via-transparent to-transparent md:bg-gradient-to-r md:from-[#efe3d6] md:via-[#efe3d6]/15 md:to-transparent" />
          <Link to={`/product/${heroProduct?.slug || ''}`} className="absolute bottom-6 right-6 left-6 md:left-auto md:w-[248px] bg-[#fdf8f0] rounded-2xl p-4 flex gap-3 items-center hover:bg-white transition-colors">
            <div className="w-12 h-14 rounded-lg overflow-hidden bg-plum-100 shrink-0">{heroProduct && <ProductImage product={heroProduct} className="w-full h-full object-cover" />}</div>
            <div className="min-w-0"><p className="text-[10px] uppercase tracking-[.18em] text-plum-600">Featured</p><p className="text-[13px] font-medium mt-0.5 truncate">{heroProduct?.name}</p><p className="text-[12px] text-plum-600 mt-0.5">${heroProduct?.price?.toFixed(2)}</p></div>
          </Link>
        </div>
        <a href="#collection" className="absolute bottom-6 left-1/2 -translate-x-1/2 md:left-[26%] z-10 flex flex-col items-center gap-1 text-[10px] uppercase tracking-[.2em] text-plum-800/60 hover:text-plum-900 transition-colors"><span>Scroll</span><ArrowDown size={15} /></a>
      </div>
    </section>

    <section className="wrap py-16 sm:py-24" id="collection">
      <SectionHeading overline="Browse by mood" title="Start where you are." link={{ to: '/shop', label: 'View all styles' }} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {categoryCards.map((card, i) => <Link key={card.to} to={card.to} className="group relative rounded-[20px] overflow-hidden bg-plum-200 aspect-[3/4]">
          {hero[i] && <ProductImage product={hero[i]} index={i % Math.max(1, hero[i].images?.length || 1)} className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] group-hover:scale-105" />}
          <div className="absolute inset-0 bg-gradient-to-t from-plum-900/70 via-plum-900/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#fdf8f0]"><p className="text-[10px] uppercase tracking-[.2em] opacity-80">{card.label}</p><p className="font-display text-[26px] sm:text-[30px] leading-[1.05] mt-1 whitespace-pre-line">{card.title}</p></div>
        </Link>)}
      </div>
    </section>

    {featured.products.length > 0 && <section className="bg-[#f1ece3] py-16 sm:py-24">
      <div className="wrap"><SectionHeading overline="The edit" title="Most loved, this month." link={{ to: '/shop?featured=true', label: 'Shop the edit' }} />
        <div className="grid gap-6 sm:gap-7 grid-cols-2 lg:grid-cols-3">{featured.products.map((product, i) => <ProductCard key={product._id} product={product} index={i} />)}</div></div>
    </section>}

    <section className="wrap py-16 sm:py-24">
      <div className="grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-16 items-center">
        <div className="relative">
          <div className="rounded-[24px] overflow-hidden bg-plum-100 aspect-[4/5] max-h-[560px]">{best.products[0] && <ProductImage product={best.products[0]} className="w-full h-full object-cover" />}</div>
          <div className="absolute -bottom-5 -right-3 sm:right-8 bg-plum-700 text-[#fdf8f0] rounded-2xl px-6 py-5 max-w-[230px]"><p className="font-display text-[26px] leading-tight">“It looks like my hair, only better.”</p><p className="text-[10px] uppercase tracking-[.2em] opacity-70 mt-2">Amara, verified buyer</p></div>
        </div>
        <div>
          <p className="eyebrow">Why Cee Hairs</p>
          <h2 className="mt-3 font-display text-[42px] sm:text-[56px] leading-[1.02] tracking-[-.025em]">Hair that behaves<br /><em className="font-normal text-plum-600">like hair.</em></h2>
          <p className="mt-6 text-[15px] leading-7 text-plum-800/85 max-w-[52ch]">We obsess over the parts nobody photographs: how the lace lays, how the density sits at the crown, how the hair feels after a wash. It is why our wigs get worn every week instead of every occasion.</p>
          <ul className="mt-8 grid sm:grid-cols-2 gap-x-8 gap-y-4">{promises.map(item => <li key={item.title} className="flex gap-3"><item.icon size={17} strokeWidth={1.5} className="text-plum-600 mt-0.5 shrink-0" /><div><p className="text-[13px] font-medium">{item.title}</p><p className="text-[12px] text-plum-600 mt-1 leading-5">{item.body}</p></div></li>)}</ul>
          <Link to="/shop" className="btn-dark mt-9">Find your style <ArrowRight size={15} /></Link>
        </div>
      </div>
    </section>

    {newIn.products.length > 0 && <section className="wrap pb-16 sm:pb-24">
      <SectionHeading overline="Just landed" title="New this season." link={{ to: '/shop?newArrival=true', label: 'See everything new' }} />
      <div className="grid gap-6 sm:gap-7 grid-cols-2 lg:grid-cols-3">{newIn.products.map((product, i) => <ProductCard key={product._id} product={product} index={i} />)}</div>
    </section>}

    <section id="newsletter" className="wrap pb-16 sm:pb-24">
      <div className="rounded-[26px] bg-[#efe3d6] px-7 py-12 sm:px-14 sm:py-16 grid md:grid-cols-2 gap-9 items-center">
        <div><p className="eyebrow">Stay close</p><h2 className="mt-3 font-display text-[38px] sm:text-[48px] leading-[1.05] tracking-[-.02em]">Hair notes, style ideas,<br />first dibs on new drops.</h2><p className="mt-4 text-[14px] text-plum-800/80 max-w-[42ch] leading-6">One thoughtful email a month. Unsubscribe whenever you like.</p></div>
        <form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; form.reset(); form.querySelector('input').placeholder = 'Thank you — you are on the list ✳'; }} className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <input id="newsletter-email" type="email" required placeholder="you@example.com" className="field flex-1 bg-[#fffdfa]" />
          <button type="submit" className="btn-dark">Join the list</button>
        </form>
      </div>
    </section>
  </>;
}
