import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ShopOverlays';

export default function ProductCard({ product, index = 0 }) {
  const { add } = useCart();
  const discount = product.comparePrice ? Math.round((1 - product.price / product.comparePrice) * 100) : 0;
  const soldOut = product.stock <= 0;
  const variant = { length: product.length, texture: `${product.density} ${product.texture}` };
  return <article className="group relative flex flex-col">
    <Link to={`/product/${product.slug}`} className="relative block overflow-hidden rounded-[18px] bg-plum-100 aspect-[4/5]">
      <ProductImage product={product} className="w-full h-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" eager={index < 4} />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-plum-900/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="absolute top-3 left-3 flex flex-col gap-1.5">
        {discount > 0 && <span className="rounded-full bg-[#fdf8f0]/95 px-2.5 py-1 text-[10px] font-medium tracking-wide text-plum-800">-{discount}%</span>}
        {product.bestSeller && <span className="rounded-full bg-plum-700/95 px-2.5 py-1 text-[10px] font-medium tracking-wide text-[#f4eee7]">Best seller</span>}
        {product.newArrival && !product.bestSeller && <span className="rounded-full bg-[#fdf8f0]/95 px-2.5 py-1 text-[10px] font-medium tracking-wide text-plum-800">New</span>}
      </div>
      {soldOut && <span className="absolute inset-0 grid place-items-center bg-[#faf8f4]/75 text-xs uppercase tracking-[.2em] text-plum-800">Sold out</span>}
    </Link>
    <div className="pt-3.5 flex-1 flex flex-col">
      <p className="text-[10px] uppercase tracking-[.18em] text-plum-600">{product.category}</p>
      <h3 className="mt-1.5 text-[15px] font-medium leading-snug"><Link to={`/product/${product.slug}`} className="hover:text-plum-600 transition-colors">{product.name}</Link></h3>
      <p className="mt-1 text-[11px] text-plum-600">{product.length}" <span className="mx-1">/</span> {product.texture} <span className="mx-1">/</span> {product.color}</p>
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[15px] font-medium">${product.price.toFixed(2)}</span>
        {product.comparePrice && <span className="text-[12px] text-plum-600 line-through">${product.comparePrice.toFixed(2)}</span>}
        {product.numReviews > 0 && <span className="ml-auto flex items-center gap-1 text-[11px] text-plum-600"><Star size={11} className="fill-gold-400 text-gold-400" />{product.rating.toFixed(1)}</span>}
      </div>
      <button onClick={() => add({ ...product, variant })} disabled={soldOut} className="mt-3.5 w-full min-h-[44px] rounded-full border border-plum-900/20 text-[11px] tracking-[.12em] uppercase transition-colors hover:bg-plum-700 hover:text-white hover:border-plum-700 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-plum-900">Add to bag</button>
    </div>
  </article>;
}

export function ProductCardLink({ product, to, label, className = '' }) {
  return <Link to={to} className={`group relative block overflow-hidden rounded-[18px] bg-plum-100 ${className}`}>
    <ProductImage product={product} className="w-full h-full object-cover transition-transform duration-[900ms] group-hover:scale-[1.05]" />
    <div className="absolute inset-0 bg-gradient-to-t from-plum-900/55 via-plum-900/5 to-transparent" />
    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 text-[#fdf8f0]"><div><p className="text-[10px] uppercase tracking-[.2em] opacity-80">{label}</p><p className="font-display text-2xl leading-tight mt-0.5">{product.name}</p></div><ArrowRight size={18} strokeWidth={1.4} className="shrink-0" /></div>
  </Link>;
}
