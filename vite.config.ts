import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'disable-preview-hmr-client',
        enforce: 'post',
        transformIndexHtml(html: string) {
          return html
            .replace(/<script[^>]+src=["']\/@vite\/client["'][^>]*><\/script>\s*/g, '')
            .replace(/<script[^>]+type=["']module["'][^>]*>\s*import\s+\{\s*injectIntoGlobalHook[\s\S]*?<\/script>\s*/g, '');
        },
      },
      {
        name: 'strip-protected-downloads-from-dist',
        closeBundle() {
          const protectedDistDir = path.resolve(__dirname, 'dist', 'downloads');
          if (fs.existsSync(protectedDistDir)) {
            fs.rmSync(protectedDistDir, { recursive: true, force: true });
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          maximumFileSizeToCacheInBytes: 5000000,
          navigateFallbackDenylist: [/^\/api\//, /^\/downloads\//, /^\/pi-app-validation\.txt$/, /^\/validation-key\.txt$/],
        },
        devOptions: {
          enabled: false,
        },
        manifest: {
          id: '/',
          name: 'Sirwise AI WEB3 Academy - GOYE Store Global',
          short_name: 'Sirwise AI',
          description: 'GOYE Store Global and Sirwise AI WEB3 Academy — digital products, AI education, Web3 and Pi checkout.',
          theme_color: '#FFD700',
          background_color: '#0B0E14',
          display: 'standalone',
          scope: '/',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: false,
      watch: null,
    },
  };
});
