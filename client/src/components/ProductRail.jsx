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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-end justify-between mb-6">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-plum-900">{title}</h2>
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
