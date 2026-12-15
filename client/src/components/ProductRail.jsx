import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProducts } from '../hooks';
import { useContent } from '../context/ContentContext';
import ProductCard from './ProductCard';

export default function ProductRail({ title, query, viewAllLink }) {
  const { c } = useContent();
  const { products } = useProducts(`${query}${query ? '&' : ''}limit=5`);

  if (products.length === 0) return null;

  return (
    <section className="wrap py-10 sm:py-16">
      <div className="flex items-end justify-between gap-4 mb-5 sm:mb-8">
        <h2 className="font-display text-[29px] sm:text-[42px] leading-[1.05] tracking-[-.02em]">{title}</h2>
        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="flex shrink-0 items-center gap-1 text-xs sm:text-sm text-plum-700 font-medium hover:underline underline-offset-4"
          >
            {c('common.viewAll')} <ArrowRight size={14} />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
        {products.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </section>
  );
}
