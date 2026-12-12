// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { createClient } from '@sanity/client';
import { apiVersion, dataset, projectId } from './src/sanity/env.ts';

// Last-modified dates for the sitemap: posts and pages use their updated (or published) date, other pages the build date.
const client = createClient({ projectId, dataset, apiVersion, useCdn: false, perspective: 'published' });
/** @type {{ slug: string, date?: string }[]} */
let docs = [];
try {
  docs = await client.fetch(`*[_type in ["post", "legalPage"] && defined(slug.current)]{ "slug": slug.current, "date": coalesce(updatedDate, pubDate) }`);
} catch (err) {
  console.warn(`[sitemap] Could not read dates from Sanity, using the build date: ${err.message}`);
}
const postDates = Object.fromEntries(docs.map((d) => [`/${d.slug}/`, d.date]));
const buildDate = new Date().toISOString();

export default defineConfig({
  site: 'https://dolphindesignworks.com',
  // WordPress served every URL with a trailing slash; keep them identical.
  trailingSlash: 'always',
  // React is used only by the Sanity Studio admin portal at /admin/ (the public pages ship no React).
  integrations: [react(), mdx(), sitemap({
      filter: (page) => !page.includes('/thanks/') && !page.includes('/admin/'),
      serialize(item) {
        const date = postDates[new URL(item.url).pathname];
        item.lastmod = date ? new Date(date).toISOString() : buildDate;
        return item;
      },
    })],
  vite: { plugins: [tailwindcss()] },
});
