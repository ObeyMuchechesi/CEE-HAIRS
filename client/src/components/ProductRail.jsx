import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../api';
import ProductCard from './ProductCard';

export default function ProductRail({ title, query, viewAllLink }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api.get(`/products?${query}&limit=5`)
      .then((r) => setProducts(r.data.products || []))
      .catch(() => {});
  }, [query]);

  if (products.length === 0) return null;

  return (
    <section className="wrap py-12 sm:py-16">
      <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
        <h2 className="font-display text-[32px] sm:text-[42px] leading-[1.05] tracking-[-.02em]">{title}</h2>
        {viewAllLink && (
          <Link
            to={viewAllLink}
            className="hidden sm:flex items-center gap-1 text-sm text-plum-700 font-medium hover:underline underline-offset-4"
          >
            View all <ArrowRight size={14} />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
        {products.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </section>
  );
}
