import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ContentProvider } from './context/ContentContext.jsx';
import './index.css';

// An installed PWA updates itself when a new version is deployed.
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });
  const checkForUpdate = () => {
    if (document.visibilityState !== 'visible') return;
    navigator.serviceWorker.getRegistration().then(registration => registration?.update()).catch(() => {});
  };
  window.setInterval(checkForUpdate, 60000);
  window.addEventListener('focus', checkForUpdate);
  window.addEventListener('online', checkForUpdate);
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ContentProvider>
          <CartProvider>
            <App />
            <Toaster position="top-center" toastOptions={{ style: { borderRadius: '16px', fontSize: '13px', background: '#fffdfa', color: '#30212a' } }} />
          </CartProvider>
        </ContentProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
