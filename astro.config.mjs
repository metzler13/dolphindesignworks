// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import emdash from 'emdash/astro';
import { d1, r2 } from '@emdash-cms/cloudflare';

// Content (posts, pages, homepage text, projects, testimonials) lives in EmDash:
// edit it at /_emdash/admin/. Pages are rendered by a Cloudflare Worker from the D1 database,
// with Cloudflare's edge cache in front so visitors still get cached pages.
const publicPage = { maxAge: 300, swr: 86400 };

export default defineConfig({
  site: 'https://dolphindesignworks.com',
  // WordPress served every URL with a trailing slash. EmDash's admin API doesn't use them, so Astro
  // accepts both and src/middleware.ts redirects public pages to the trailing-slash URL.
  trailingSlash: 'ignore',
  output: 'server',
  adapter: cloudflare(),
  cache: { provider: cacheCloudflare() },
  // Public routes only. Never add a rule that matches /_emdash/ (the admin and its API).
  routeRules: {
    '/': publicPage,
    '/blog-articles': publicPage,
    '/rss.xml': publicPage,
    '/sitemap.xml': publicPage,
    '/llms.txt': publicPage,
    '/[slug]': publicPage,
  },
  integrations: [
    react(), // EmDash's admin is a React app
    mdx(),
    emdash({
      database: d1({ binding: 'DB', session: 'auto', coalesce: true }),
      storage: r2({ binding: 'MEDIA' }),
      // Editor toolbar loads in the browser, so it still works on cached pages.
      toolbar: 'client',
      // Pins passkeys to the apex domain so the admin works the same however it is reached.
      siteUrl: 'https://dolphindesignworks.com',
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
