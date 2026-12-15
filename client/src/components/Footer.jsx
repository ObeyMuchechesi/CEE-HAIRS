import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, Mail, MessageCircle } from 'lucide-react';
import { Wordmark } from './Navbar';
import { useContent } from '../context/ContentContext';
import { parseContentRows, fillTemplate } from '../../../shared/content.js';
import { whatsappUrl } from '../../../shared/whatsapp.js';

function FooterLink({ to, children }) {
  if (/^https?:\/\//i.test(to)) return <a className="hover:text-white" href={to} target="_blank" rel="noreferrer">{children}</a>;
  return <Link className="hover:text-white" to={to}>{children}</Link>;
}

export default function Footer() {
  const { c } = useContent();
  const discover = parseContentRows(c('footer.discoverLinks')).map(([label, to]) => ({ label, to: to || '/shop' })).filter(l => l.label && l.to);
  const help = parseContentRows(c('footer.helpLinks')).map(([label, to]) => ({ label, to: to || '/shop' })).filter(l => l.label && l.to);
  const email = c('footer.email').trim();
  const instagram = c('footer.instagram').trim() || '/shop';
  const whatsapp = whatsappUrl(c('contact.whatsapp'), c('contact.whatsappGreeting'));
  return <footer className="bg-plum-700 text-[#f4eee7] mt-12 sm:mt-24">
    <div className="wrap pt-12 sm:pt-14 pb-9 grid gap-9 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr_1.2fr] md:gap-12">
      <div><Wordmark light /><p className="mt-5 max-w-[235px] font-display text-[28px] leading-[1.1]">{c('footer.tagline')}<br /><em className="text-gold-300">{c('footer.taglineAccent')}</em></p><span className="mt-5 inline-flex h-9 w-9 rounded-full bg-gold-300 text-plum-800 items-center justify-center italic font-display text-3xl">c</span></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">{c('footer.discoverTitle')}</h2><div className="mt-4 flex flex-col gap-3 items-start text-xs text-[#f4eee7]/75">{discover.map((link, i) => <FooterLink key={`${link.to}-${i}`} to={link.to}>{link.label}</FooterLink>)}</div></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">{c('footer.helpTitle')}</h2><div className="mt-4 flex flex-col gap-3 items-start text-xs text-[#f4eee7]/75">{help.map((link, i) => <FooterLink key={`${link.to}-${i}`} to={link.to}>{link.label}</FooterLink>)}</div></div>
      <div><h2 className="text-[10px] font-medium uppercase tracking-[.2em] text-gold-300">{c('footer.stayTitle')}</h2><p className="text-xs text-[#f4eee7]/75 py-1 my-4 max-w-[235px] leading-6">{c('footer.stayText')}</p><Link to="/#newsletter" className="text-xs border-b border-[#f4eee7]/35 pb-1 inline-flex items-center gap-2 hover:border-white">{c('footer.joinLabel')} <ArrowUpRight size={13} /></Link><div className="flex gap-2 mt-6">{whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" aria-label={c('footer.whatsappLabel')} title={c('footer.whatsappLabel')} className="w-10 h-10 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><MessageCircle size={15} /></a>}{/^https?:\/\//i.test(instagram) ? <a href={instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="w-10 h-10 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><Instagram size={15} /></a> : <Link to={instagram} aria-label="Instagram" className="w-10 h-10 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><Instagram size={15} /></Link>}{email && <a href={`mailto:${email}`} aria-label="Email Cee Hairs" className="w-10 h-10 border border-white/15 rounded-full flex items-center justify-center hover:bg-white/10"><Mail size={15} /></a>}</div></div>
    </div>
    <div className="wrap pt-5 pb-[calc(94px+env(safe-area-inset-bottom))] lg:pb-5 border-t border-white/15 flex flex-wrap justify-between gap-3 text-[10px] tracking-wide text-[#f4eee7]/60">
      <span>{fillTemplate(c('footer.copyright'), { year: new Date().getFullYear() })}</span>
      <span>{c('footer.legal')}</span>
    </div>
  </footer>;
}
