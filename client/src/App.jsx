import { useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileNav from './components/MobileNav';
import WhatsAppButton from './components/WhatsAppButton';
import { BagDrawer, InstallPrompt, ServiceStatus } from './components/ShopOverlays';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Cart from './pages/Cart';
import ProductDetail from './pages/ProductDetail';
import Checkout from './pages/Checkout';
import Account from './pages/Account';
import Orders from './pages/Orders';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import { useAuth } from './context/AuthContext';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="wrap py-24 text-center text-sm text-plum-600">Checking your session…</div>;
  if (!user) return <section className="wrap py-24 max-w-lg text-center"><div className="eyebrow">Your space</div><h1 className="mt-3 font-display text-5xl">Good things are waiting.</h1><p className="mt-4 text-sm leading-7 text-plum-600">Sign in to see your orders and keep your details in one place.</p><Link to="/account?mode=login" state={{ returnTo: location.pathname }} className="btn-dark mt-7">Sign in to continue</Link></section>;
  return children;
}

export default function App() {
  const { pathname, hash } = useLocation();
  const isAdminPage = pathname.startsWith('/admin');
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) { target.scrollIntoView({ behavior: 'smooth' }); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return <div className="flex flex-col min-h-[100dvh] overflow-x-clip">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:px-4 focus:py-3 focus:bg-white focus:rounded-lg">Skip to content</a>
    <ServiceStatus />{!isAdminPage && <Navbar />}
    <main id="main" className="flex-1" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/login" element={<Account />} />
        <Route path="/register" element={<Account />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
    {!isAdminPage && <Footer />}{!isAdminPage && <BagDrawer />}{!isAdminPage && <WhatsAppButton />}{!isAdminPage && <InstallPrompt />}<MobileNav />
  </div>;
}
