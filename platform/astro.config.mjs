import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

const site = process.env.URL ?? process.env.SITE_URL ?? 'http://localhost:4321';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never' },
  integrations: [sitemap({ filter: (page) => !page.endsWith('/404/') })],
  markdown: { syntaxHighlight: 'shiki' },
  vite: {
    build: { assetsInlineLimit: 0 },
    server: { allowedHosts: true },
  },
});
