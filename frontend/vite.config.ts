import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  cacheDir: mode === 'vendor' ? 'node_modules/.vite-vendor' : 'node_modules/.vite',
  plugins: [react(), tailwindcss(), mode === 'vendor' && {
    name: 'vendor-html',
    transformIndexHtml(html: string) {
      return html.replace(/<title>.*?<meta name="theme-color"/s,
        '<title>Vendor portal | Care &amp; Back</title><meta name="robots" content="noindex, nofollow, noarchive" /><meta name="theme-color"');
    },
  }],
  server: {
    fs: {
      allow: [
        fileURLToPath(new URL('./', import.meta.url)),
        fileURLToPath(new URL('../shared', import.meta.url)),
      ],
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      ...(mode === 'vendor' ? {
        '@/routes/AppRoutes': fileURLToPath(new URL('./src/routes/VendorRoutes.tsx', import.meta.url)),
      } : {}),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          motion: ['motion/react'],
          icons: ['lucide-react'],
        },
      },
    },
  },
}));
