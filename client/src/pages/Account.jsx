import { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Account() {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'login' ? 'login' : 'register');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  if (user) return <section className="wrap py-16 max-w-lg text-center"><div className="paper p-10"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-plum-100 font-display italic text-5xl text-plum-600">c</span><h1 className="font-display text-4xl mt-6">Hello, {user.name.split(' ')[0]}.</h1><p className="mt-3 text-sm text-plum-600">Your account is ready. Track orders, keep your details, and check out faster next time.</p><div className="mt-7 flex flex-col gap-3">{user.isAdmin && <Link to="/admin" className="btn-dark w-full">Open Admin Backend</Link>}<Link to="/orders" className={user.isAdmin ? 'btn-light w-full' : 'btn-dark w-full'}>View my orders</Link><Link to="/shop" className="btn-light w-full">Continue shopping</Link></div></div></section>;
  const validate = () => {
    const next = {};
    if (mode === 'register' && form.name.trim().length < 2) next.name = 'Tell us your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };
  const submit = async e => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'login') { await login(form.email, form.password); toast.success('Welcome back.'); }
      else { await register(form.name, form.email, form.password); toast.success('Your account is ready. Welcome to Cee Hairs.'); }
      nav(location.state?.returnTo || '/orders');
    } catch (err) { setError(err.response?.data?.message || err.friendly || 'We could not complete that. Please try again.'); }
    finally { setBusy(false); }
  };
  return <div className="wrap py-12 sm:py-20">
    <div className="mx-auto max-w-[440px]">
      <div className="text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-plum-100 font-display italic text-5xl text-plum-600">c</span><h1 className="mt-5 font-display text-[40px] leading-tight">{mode === 'login' ? 'Welcome back.' : 'Create your space.'}</h1><p className="mt-2 text-sm text-plum-600">{mode === 'login' ? 'Sign in to see your orders and saved details.' : 'Save your details, track orders, and check out faster.'}</p></div>
      <form onSubmit={submit} className="paper p-7 mt-8 space-y-4" noValidate>
        {mode === 'register' && <div><label htmlFor="acc-name" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">Full name</label><input id="acc-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={`field ${fieldErrors.name ? 'border-[#b4644f]' : ''}`} autoComplete="name" />{fieldErrors.name && <p className="mt-1.5 text-[11px] text-[#8c4a3c]">{fieldErrors.name}</p>}</div>}
        <div><label htmlFor="acc-email" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">Email</label><input id="acc-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={`field ${fieldErrors.email ? 'border-[#b4644f]' : ''}`} autoComplete="email" />{fieldErrors.email && <p className="mt-1.5 text-[11px] text-[#8c4a3c]">{fieldErrors.email}</p>}</div>
        <div><label htmlFor="acc-password" className="block text-[11px] uppercase tracking-[.14em] text-plum-600 mb-1.5">Password</label><input id="acc-password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className={`field ${fieldErrors.password ? 'border-[#b4644f]' : ''}`} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />{fieldErrors.password && <p className="mt-1.5 text-[11px] text-[#8c4a3c]">{fieldErrors.password}</p>}</div>
        {error && <div role="alert" className="rounded-xl bg-[#f6e3dc] text-[12px] text-[#8c4a3c] px-4 py-3">{error}</div>}
        <button disabled={busy} className="btn-dark w-full">{busy ? 'One moment…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={15} /></button>
        <p className="text-[11px] text-plum-600 flex items-center justify-center gap-1.5"><Lock size={11} /> Your information stays private.</p>
      </form>
      <p className="text-center text-[13px] mt-6 text-plum-700">{mode === 'login' ? 'New to Cee Hairs?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setFieldErrors({}); setError(''); }} className="underline underline-offset-4 text-plum-900">{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
    </div>
  </div>;
}
