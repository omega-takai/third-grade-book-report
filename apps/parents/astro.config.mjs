import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const defaultHost = ['third-grade-book-report-parents', 'omega-playground', 'workers', 'dev'].join(
  '.'
);
const siteUrl = process.env.SITE_URL ?? `https://${defaultHost}`;

export default defineConfig({
  site: siteUrl,
  trailingSlash: 'always',
  integrations: [svelte(), sitemap()],
  markdown: {
    syntaxHighlight: false,
  },
  vite: {
    plugins: [tailwindcss()],
  },
  security: {
    csp: true,
  },
});
