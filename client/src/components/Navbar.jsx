import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search, ShoppingBag, UserRound, Menu, X, ArrowUpRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { parseContentRows, fillTemplate } from '../../../shared/content.js';
import toast from 'react-hot-toast';

export function Wordmark({ light = false }) {
  const { c } = useContent();
  return <span className={`inline-flex items-center gap-2.5 sm:gap-3 ${light ? 'text-[#fffdfa]' : 'text-plum-900'}`} aria-label="Cee Hairs Premium Wigs, home">
    <img src="/images/logo.png" alt="Cee Hairs Premium Wigs" className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl object-cover bg-black shrink-0 border border-gold-400/35 shadow-sm" />
    <span className="flex flex-col leading-none">
      <span className="font-display text-[24px] sm:text-[30px] leading-[.95] italic tracking-[-.02em]">{c('brand.name')}</span>
      <span className={`text-[8px] sm:text-[9px] font-semibold tracking-[.24em] sm:tracking-[.28em] uppercase mt-1 ${light ? 'text-gold-300' : 'text-plum-600'}`}>{c('brand.tagline')}</span>
    </span>
  </span>;
}

export default function Navbar() {
  const { count, setDrawer } = useCart();
  const { user, signOut } = useAuth();
  const { c } = useContent();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const links = parseContentRows(c('nav.links')).map(([label, to]) => ({ label, to: to || '/shop', dot: (to || '').includes('bestSeller=true') })).filter(link => link.label);
  const left = c('announcement.left');
  const right = c('announcement.right');
  useEffect(() => { const close = e => { if (e.key === 'Escape') { setOpen(false); setSearchOpen(false); } }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close); }, []);
  const submitSearch = e => { e.preventDefault(); nav(`/shop${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`); setSearchOpen(false); setOpen(false); };
  const logout = async () => { try { await signOut(); toast.success('You have been signed out.'); setOpen(false); nav('/'); } catch (err) { toast.error(err.message); } };
  const bagLabel = fillTemplate(c('nav.bagCount'), { count });
  return <header className="sticky top-0 z-40 border-b border-plum-900/[.08] bg-[#faf8f4]/95 backdrop-blur-xl">
    {(left || right) && <div className="bg-plum-700 text-[#f5eadf] text-[9px] sm:text-[10px] tracking-[.12em] sm:tracking-[.14em] py-1.5 sm:py-2 px-3">
      <div className="wrap flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-3 text-center">
        {left && <span>{left}</span>}
        {left && right && <span className="hidden sm:inline opacity-30">/</span>}
        {right && <span>{right}</span>}
      </div>
    </div>}
    <div className="wrap relative flex items-center justify-between min-h-[62px] sm:min-h-[78px] gap-3">
      <Link to="/" className="link-focus shrink-0 min-h-[44px] flex items-center" aria-label="Cee Hairs Premium Wigs home"><Wordmark /></Link>
      <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 xl:gap-9 absolute left-1/2 -translate-x-1/2">
        {links.map((link, idx) => <NavLink key={`${link.to}-${idx}`} to={link.to} end={link.to === '/'} className={({ isActive }) => `relative text-xs py-2 tracking-wide transition-colors hover:text-plum-600 ${isActive ? 'text-plum-700 font-medium' : 'text-plum-900/75'}`}>{link.label}{link.dot && <i className="absolute w-1.5 h-1.5 bg-[#ac715d] rounded-full -right-2 top-2.5" aria-hidden="true" />}</NavLink>)}
      </nav>
      <div className="flex items-center gap-0.5 sm:gap-2 ml-auto">
        <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search the shop" aria-expanded={searchOpen} className="p-2.5 hover:bg-plum-100 rounded-full"><Search strokeWidth={1.6} size={20} /></button>
        <Link to={user ? '/account' : '/account?mode=login'} aria-label={user ? 'Your account' : 'Sign in'} className="p-2.5 hover:bg-plum-100 rounded-full"><UserRound strokeWidth={1.6} size={20} /></Link>
        <button onClick={() => setDrawer(true)} aria-label={`Your bag, ${count} ${count === 1 ? 'item' : 'items'}`} className="relative p-2.5 hover:bg-plum-100 rounded-full"><ShoppingBag strokeWidth={1.6} size={20} />{count > 0 && <span className="absolute right-1 top-1 min-w-[16px] h-[16px] px-[3px] flex items-center justify-center text-[9px] font-medium leading-none bg-plum-700 text-white rounded-full">{count}</span>}</button>
        <button onClick={() => setOpen(!open)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} className="lg:hidden p-2.5 -mr-1.5">{open ? <X size={23} strokeWidth={1.5} /> : <Menu size={23} strokeWidth={1.5} />}</button>
      </div>
      {searchOpen && <form onSubmit={submitSearch} className="absolute z-30 top-[100%] left-0 right-0 sm:left-auto sm:right-4 sm:w-[400px] rounded-b-2xl sm:rounded-2xl bg-[#fffdfa] sm:paper p-3 flex gap-2 shadow-xl border border-plum-900/10">
        <label htmlFor="site-search" className="sr-only">Search wigs</label>
        <input id="site-search" className="field" placeholder={c('nav.searchPlaceholder')} value={search} onChange={e => setSearch(e.target.value)} autoFocus />
        <button className="btn-dark px-4 shrink-0" type="submit">{c('nav.searchButton')}</button>
      </form>}
    </div>
    {open && <div className="lg:hidden border-t border-plum-900/10 bg-[#faf8f4]">
      <div className="wrap pt-2 pb-5">
        <nav aria-label="Mobile navigation" className="grid gap-0.5">
          {links.map((link, idx) => <NavLink key={`${link.to}-${idx}`} to={link.to} onClick={() => setOpen(false)} className="flex justify-between items-center text-[21px] font-display py-2.5 border-b border-plum-900/[.06] last:border-0">{link.label}<ArrowUpRight size={18} strokeWidth={1.4} /></NavLink>)}
        </nav>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-plum-900/10 mt-3 pt-4 text-xs">
          {user ? <>
            <Link to="/orders" className="min-h-[36px] inline-flex items-center" onClick={() => setOpen(false)}>{c('nav.orders')}</Link>
            <Link to="/account" className="min-h-[36px] inline-flex items-center" onClick={() => setOpen(false)}>{c('nav.account')}</Link>
            <button onClick={logout} className="min-h-[36px] inline-flex items-center">{c('nav.signOut')}</button>
          </> : <Link to="/account?mode=login" className="min-h-[36px] inline-flex items-center" onClick={() => setOpen(false)}>{c('nav.signIn')}</Link>}
          <span className="ml-auto text-plum-600">{bagLabel}</span>
        </div>
      </div>
    </div>}
  </header>;
}
