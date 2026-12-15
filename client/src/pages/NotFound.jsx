import { Link } from 'react-router-dom';
import { useContent } from '../context/ContentContext';

export default function NotFound() {
  const { c } = useContent();
  return <div className="wrap py-20 sm:py-24 text-center max-w-lg mx-auto">
    <p className="eyebrow">{c('notFound.eyebrow')}</p>
    <h1 className="mt-3 font-display text-[64px] leading-none tracking-[-.03em]">{c('notFound.title')}</h1>
    <p className="mt-4 text-sm text-plum-600 leading-6">{c('notFound.text')}</p>
    <div className="mt-8 flex flex-wrap gap-3 justify-center"><Link to="/shop" className="btn-dark">{c('notFound.cta')}</Link><Link to="/" className="btn-light">{c('notFound.homeCta')}</Link></div>
  </div>;
}
