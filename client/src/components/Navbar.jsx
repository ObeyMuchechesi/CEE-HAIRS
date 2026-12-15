import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search, ShoppingBag, UserRound, Menu, X, ArrowUpRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export function Wordmark({ light = false }) {
  return <span className={`inline-flex items-center gap-3 ${light ? 'text-[#fffdfa]' : 'text-plum-900'}`} aria-label="Cee Hairs Premium Wigs, home">
    <img src="/images/logo.png" alt="Cee Hairs Premium Wigs" className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-cover bg-black shrink-0 border border-gold-400/35 shadow-sm" />
    <span className="flex flex-col leading-none">
      <span className="font-display text-[26px] sm:text-[30px] leading-[.95] italic tracking-[-.02em]">Cee Hairs</span>
      <span className={`text-[9px] font-semibold tracking-[.28em] uppercase mt-1 ${light ? 'text-gold-300' : 'text-plum-600'}`}>PREMIUM WIGS</span>
    </span>
  </span>;
}

export default function Navbar() {
  const { count, setDrawer } = useCart();
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const links = [{ to: '/shop', label: 'Shop all' }, { to: '/shop?texture=Body Wave', label: 'Waves' }, { to: '/shop?category=Bob Wigs', label: 'Bobs' }, { to: '/shop?category=Curly Wigs', label: 'Curls' }, { to: '/shop?bestSeller=true', label: 'The edit', dot: true }];
  useEffect(() => { const close = e => { if (e.key === 'Escape') { setOpen(false); setSearchOpen(false); } }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close); }, []);
  const submitSearch = e => { e.preventDefault(); nav(`/shop${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`); setSearchOpen(false); setOpen(false); };
  const logout = async () => { try { await signOut(); toast.success('You have been signed out.'); nav('/'); } catch (err) { toast.error(err.message); } };
  return <header className="sticky top-0 z-40 border-b border-plum-900/[.08] bg-[#faf8f4]/95 backdrop-blur">
    <div className="bg-plum-700 text-[#f5eadf] text-[10px] tracking-[.14em] py-2 px-4 text-center">THE NOTICEABLY YOU EDIT <span className="mx-3 opacity-30">/</span> COMPLIMENTARY SHIPPING ON ORDERS $150+</div>
    <div className="wrap relative flex items-center justify-between min-h-[78px] gap-5">
      <Link to="/" className="link-focus shrink-0" aria-label="Cee Hairs Premium Wigs home"><Wordmark /></Link>
      <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 xl:gap-9 absolute left-1/2 -translate-x-1/2">
        {links.map(link => <NavLink key={link.to} to={link.to} className={({ isActive }) => `relative text-xs py-2 tracking-wide transition-colors hover:text-plum-600 ${isActive ? 'text-plum-700 font-medium' : 'text-plum-900/75'}`}>{link.label}{link.dot && <i className="absolute w-1.5 h-1.5 bg-[#ac715d] rounded-full -right-2 top-2.5" aria-hidden="true" />}</NavLink>)}
      </nav>
      <div className="flex items-center gap-1 sm:gap-3 ml-auto">
        <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search the shop" aria-expanded={searchOpen} className="p-2 hover:bg-plum-100 rounded-full"><Search strokeWidth={1.6} size={19} /></button>
        <Link to={user ? '/account' : '/account?mode=login'} aria-label={user ? 'Your account' : 'Sign in'} className="p-2 hover:bg-plum-100 rounded-full"><UserRound strokeWidth={1.6} size={19} /></Link>
        <button onClick={() => setDrawer(true)} aria-label={`Your bag, ${count} ${count === 1 ? 'item' : 'items'}`} className="relative p-2 hover:bg-plum-100 rounded-full"><ShoppingBag strokeWidth={1.6} size={19} />{count > 0 && <span className="absolute -right-0.5 top-0 min-w-[15px] h-[15px] px-[3px] flex items-center justify-center text-[9px] font-medium leading-none bg-plum-700 text-white rounded-full">{count}</span>}</button>
        <button onClick={() => setOpen(!open)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} className="lg:hidden p-2 ml-1">{open ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}</button>
      </div>
      {searchOpen && <form onSubmit={submitSearch} className="absolute z-30 top-[100%] right-5 w-[calc(100%-40px)] sm:w-[400px] rounded-2xl bg-[#fffdfa] paper p-3 flex gap-2 shadow-lg">
        <label htmlFor="site-search" className="sr-only">Search wigs</label><input id="site-search" className="field" placeholder="Search a style, texture or length…" value={search} onChange={e => setSearch(e.target.value)} autoFocus /><button className="btn-dark px-4" type="submit">Search</button>
      </form>}
    </div>
    {open && <div className="lg:hidden wrap border-t border-plum-900/10 pt-4 pb-6"><nav aria-label="Mobile navigation" className="grid gap-1">{links.map(link => <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)} className="flex justify-between items-center text-lg font-display py-2">{link.label}<ArrowUpRight size={17} strokeWidth={1.4} /></NavLink>)}</nav><div className="flex items-center gap-5 border-t border-plum-900/10 mt-4 pt-4 text-xs">{user ? <><Link to="/orders" onClick={() => setOpen(false)}>My orders</Link><Link to="/account" onClick={() => setOpen(false)}>My account</Link><button onClick={logout}>Sign out</button></> : <Link to="/account?mode=login" onClick={() => setOpen(false)}>Sign in / Create account</Link>}<span className="ml-auto text-plum-600">{count} in bag</span></div></div>}
  </header>;
}
