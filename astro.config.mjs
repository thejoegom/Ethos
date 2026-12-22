// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { SITE_URL } from './src/config/site.ts';

// https://astro.build/config
export default defineConfig({
  // Dominio provisional único (ver src/config/site.ts -> SITE_URL)
  site: SITE_URL,
  output: 'static',
  // Fidelidad de espacios inline del HTML original (el baseline depende de ellos)
  compressHTML: false,
  build: {
    // CSP estricta: cero <style> inline; todo el CSS sale como archivo externo
    inlineStylesheets: 'never',
  },
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // CSP estricta: nunca incrustar el JS del bundle en <script> inline
      assetsInlineLimit: 0,
    },
  },
});
