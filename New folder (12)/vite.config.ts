import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'assets/aistudio/favicon-32_b7efd445.png',
          'assets/aistudio/apple-touch-icon_99705d94.png',
          'assets/aistudio/icon-192_9f9ec22e.png',
          'assets/aistudio/icon-512_ed911b41.png',
          'assets/aistudio/icon-maskable-512_ed911b41.png',
        ],
        manifest: {
          id: './',
          name: 'توزيعة الصندوق — مستشفى سوهاج العام',
          short_name: 'الصندوق',
          description: 'نظام توزيع صندوق تحسين الخدمة ومستحقات الأطباء والعاملين — مستشفى سوهاج العام',
          lang: 'ar',
          dir: 'rtl',
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'any',
          theme_color: '#0d2a28',
          background_color: '#0e1b1a',
          categories: ['finance', 'productivity', 'medical'],
          icons: [
            {
              src: 'assets/aistudio/icon-192_9f9ec22e.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/aistudio/icon-512_ed911b41.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/aistudio/icon-maskable-512_ed911b41.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'إدخال الصباحية',
              short_name: 'صباحى',
              url: './?sheet=receiptEntryMorning',
              icons: [{src: 'assets/aistudio/icon-192_9f9ec22e.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'إدخال المسائية',
              short_name: 'مسائى',
              url: './?sheet=receiptEntryEvening',
              icons: [{src: 'assets/aistudio/icon-192_9f9ec22e.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'الإيرادات وصافى التوزيع',
              short_name: 'الإيرادات',
              url: './?sheet=xrevenue',
              icons: [{src: 'assets/aistudio/icon-192_9f9ec22e.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'إيرادات الخزنة',
              short_name: 'الخزنة',
              url: './?sheet=treasuryRevenues',
              icons: [{src: 'assets/aistudio/icon-192_9f9ec22e.png', sizes: '192x192', type: 'image/png'}],
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/index_*.html', '**/assets/aistudio/404_*.html'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
