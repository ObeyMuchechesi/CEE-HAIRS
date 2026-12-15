import { Link, useLocation } from 'react-router-dom';
import { House, LayoutGrid, ShoppingBag, UserRound } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';

export default function MobileNav() {
  const { pathname } = useLocation();
  const { count, setDrawer } = useCart();
  const { user } = useAuth();
  const { c } = useContent();
  if (pathname.startsWith('/admin')) return null;

  const shopActive = pathname.startsWith('/shop') || pathname.startsWith('/product') || pathname === '/cart';
  const accountActive = pathname.startsWith('/account') || pathname.startsWith('/orders') || pathname === '/login' || pathname === '/register';
  const tabClass = active => `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium tracking-wide transition-colors ${active ? 'text-plum-700' : 'text-plum-600'}`;

  return <nav aria-label="Phone navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-plum-900/10 bg-[#fffdfa]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(48,33,42,.08)] lg:hidden">
    <div className="mx-auto flex max-w-md items-stretch px-2">
      <Link to="/" className={tabClass(pathname === '/')} aria-current={pathname === '/' ? 'page' : undefined}>
        <House size={21} strokeWidth={pathname === '/' ? 2 : 1.6} />
        <span>{c('mobile.home')}</span>
      </Link>
      <Link to="/shop" className={tabClass(shopActive)} aria-current={shopActive ? 'page' : undefined}>
        <LayoutGrid size={21} strokeWidth={shopActive ? 2 : 1.6} />
        <span>{c('mobile.shop')}</span>
      </Link>
      <button type="button" onClick={() => setDrawer(true)} className={tabClass(false)} aria-label={`${c('mobile.bag')}, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <span className="relative">
          <ShoppingBag size={21} strokeWidth={1.6} />
          {count > 0 && <span className="absolute -right-2.5 -top-1.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full bg-plum-700 text-white text-[9px] font-semibold leading-none">{count}</span>}
        </span>
        <span>{c('mobile.bag')}</span>
      </button>
      <Link to={user ? '/account' : '/account?mode=login'} className={tabClass(accountActive)} aria-current={accountActive ? 'page' : undefined}>
        <UserRound size={21} strokeWidth={accountActive ? 2 : 1.6} />
        <span>{c('mobile.account')}</span>
      </Link>
    </div>
  </nav>;
}
