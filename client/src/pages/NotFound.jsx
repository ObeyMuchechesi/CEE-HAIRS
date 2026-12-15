import { Link } from 'react-router-dom';
export default function NotFound() {
  return <div className="wrap py-24 text-center max-w-lg mx-auto">
    <p className="eyebrow">Page not found</p>
    <h1 className="mt-3 font-display text-[64px] leading-none tracking-[-.03em]">404</h1>
    <p className="mt-4 text-sm text-plum-600 leading-6">This page has left the building. The collection, however, is exactly where you left it.</p>
    <div className="mt-8 flex flex-wrap gap-3 justify-center"><Link to="/shop" className="btn-dark">Browse the collection</Link><Link to="/" className="btn-light">Back home</Link></div>
  </div>;
}
