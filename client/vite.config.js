import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'script-defer',
    includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'images/logo.png'],
    manifest: {
      name: 'Cee Hairs — Premium Wigs', short_name: 'Cee Hairs',
      description: 'Cee Hairs Premium Wigs — 100% authentic human hair wigs for women and men at warehouse prices.',
      theme_color: '#503344', background_color: '#faf8f4', display: 'standalone', orientation: 'portrait', start_url: '/', scope: '/',
      icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
    workbox: {
      cleanupOutdatedCaches: true, clientsClaim: true, skipWaiting: true,
      navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/api\//, /^\/download\//],
      globPatterns: ['**/*.{js,css,html,svg,woff2,webp}'],
      globIgnores: ['**/model-*.jpg', '**/icons/*.png'],
      runtimeCaching: [
        { urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/api/products'), handler: 'NetworkFirst', options: { cacheName: 'products-api', networkTimeoutSeconds: 4, expiration: { maxEntries: 40, maxAgeSeconds: 86400 }, cacheableResponse: { statuses: [200] } } },
        { urlPattern: ({ url, request }) => request.method === 'GET' && (url.origin === self.location.origin && (url.pathname.startsWith('/images/') || url.pathname.startsWith('/assets/model-')) || /\.(?:png|jpg|jpeg|svg|webp)$/i.test(url.pathname)), handler: 'CacheFirst', options: { cacheName: 'photos', expiration: { maxEntries: 40, maxAgeSeconds: 2592000 }, cacheableResponse: { statuses: [200] } } },
      ],
    },
  })],
  server: { host: '127.0.0.1', port: 5173, proxy: { '/api': 'http://127.0.0.1:5000' } },
  preview: { host: '127.0.0.1', port: 4173, proxy: { '/api': 'http://127.0.0.1:5000' } },
  build: { assetsInlineLimit: 0 },
});
