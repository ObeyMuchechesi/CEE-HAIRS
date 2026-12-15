import { MessageCircle } from 'lucide-react';
import { useContent } from '../context/ContentContext';
import { whatsappUrl } from '../../../shared/whatsapp.js';

export default function WhatsAppButton() {
  const { c } = useContent();
  const url = whatsappUrl(c('contact.whatsapp'), c('contact.whatsappGreeting'));
  if (!url) return null;
  const label = c('contact.floatingLabel');
  return <a href={url} target="_blank" rel="noreferrer" aria-label={label} title={label} className="fixed z-40 right-4 sm:right-5 bottom-[calc(84px+env(safe-area-inset-bottom))] lg:bottom-5 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#0b3d20] px-4 py-3.5 shadow-xl text-xs font-medium hover:brightness-95 transition">
    <MessageCircle size={19} strokeWidth={1.9} />
    <span className="hidden sm:inline">{label}</span>
  </a>;
}
