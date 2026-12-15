import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, Mail } from 'lucide-react';
import { Wordmark } from './Navbar';

export default function Footer() {
  return <footer className="bg-plum-700 text-[#f4eee7] mt-16 sm:mt-24">
    <div className="wrap pt-14 pb-9 grid gap-12 md:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
      <div><Wordmark light /><p className="mt-6 max-w-[235px] font-display text-[28px] leading-[1.1]">A fresh perspective<br /><em className="text-gold-300">on everyday beauty.</em></p><span className="mt-5 inline-flex h-9 w-9 rounded-full bg-gold-300 text-plum-800 items-center justify-center italic font-display text-3xl">c</span></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">Discover</h2><div className="mt-5 flex flex-col gap-3 items-start text-xs text-[#f4eee7]/75"><Link className="hover:text-white" to="/shop">The collection</Link><Link className="hover:text-white" to="/shop?bestSeller=true">The edit</Link><Link className="hover:text-white" to="/shop?newArrival=true">The new drop</Link><Link className="hover:text-white" to="/shop?category=Bob Wigs">Short and sweet</Link></div></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">Here for you</h2><div className="mt-5 flex flex-col gap-3 items-start text-xs text-[#f4eee7]/75"><Link className="hover:text-white" to="/orders">Track an order</Link><Link className="hover:text-white" to="/cart">Your shopping bag</Link><Link className="hover:text-white" to="/shop#care">Wig care, simplified</Link><Link className="hover:text-white" to="/shop#shipping">Shipping & returns</Link><Link className="hover:text-white" to="/account">My account</Link></div></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">Stay close</h2><p className="text-xs text-[#f4eee7]/75 py-1 my-4 max-w-[235px] leading-6">A little hair inspiration, straight to your inbox. New looks, thoughtful tips, no noise.</p><Link to="/#newsletter" className="text-xs border-b border-[#f4eee7]/35 pb-1 inline-flex items-center gap-2 hover:border-white">Join the list <ArrowUpRight size={13} /></Link><div className="flex gap-2 mt-6"><Link to="/shop" aria-label="Browse styles" className="w-9 h-9 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><Instagram size={15} /></Link><a href="mailto:hello@ceehairs.com" aria-label="Email Cee Hairs" className="w-9 h-9 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><Mail size={15} /></a></div></div>
    </div>
    <div className="wrap py-5 border-t border-white/15 flex flex-wrap justify-between gap-3 text-[10px] tracking-wide text-[#f4eee7]/60"><span>© {new Date().getFullYear()} CE HAIRS. Made for your kind of beautiful.</span><span>PRIVACY <span className="mx-3 opacity-40">·</span> TERMS <span className="mx-3 opacity-40">·</span> YOUR PRIVACY CHOICES</span></div>
  </footer>;
}
