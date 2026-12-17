import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// PWA via vite-plugin-pwa (Workbox generateSW): precaches the app shell so
// Spendora opens offline, runtime-caches API GETs (NetworkFirst) so the last
// seen data shows without network, and auto-updates the SW on new deploys
// (registerType autoUpdate: new version takes over silently on next load —
// right for a personal app, no stale-version trap).
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registered manually in main.jsx (production only)
      manifest: {
        name: 'Spendora - Personal Expense Tracker',
        short_name: 'Spendora',
        description:
          'Track your income and expenses, see charts, and save towards goals. Works offline.',
        theme_color: '#00a8e8',
        background_color: '#0c1821',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // API reads: fresh when online, last-seen data when offline.
            urlPattern: /\/api\/(income|expenses|goals|summary)(\/|\?|$)/,
            method: 'GET',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'spendora-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 50, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'spendora-images',
              expiration: { maxEntries: 60, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  server:{
    host: true,
    port: 5173,
  }
})
