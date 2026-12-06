// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';

// Last-modified dates for the sitemap: Markdown pages use their frontmatter date, other pages the build date.
const postDates = Object.fromEntries(
  ['blog', 'pages'].flatMap((dir) =>
    fs.readdirSync(`./src/content/${dir}`).filter((f) => /\.mdx?$/.test(f)).map((f) => {
      const src = fs.readFileSync(`./src/content/${dir}/${f}`, 'utf8');
      const date = src.match(/^updatedDate:\s*(\S+)/m)?.[1] ?? src.match(/^pubDate:\s*(\S+)/m)?.[1];
      return [`/${f.replace(/\.mdx?$/, '')}/`, date];
    }),
  ),
);
const buildDate = new Date().toISOString();

export default defineConfig({
  site: 'https://dolphindesignworks.com',
  // WordPress served every URL with a trailing slash; keep them identical.
  trailingSlash: 'always',
  integrations: [mdx(), sitemap({
      filter: (page) => !page.includes('/thanks/'),
      serialize(item) {
        const date = postDates[new URL(item.url).pathname];
        item.lastmod = date ? new Date(date).toISOString() : buildDate;
        return item;
      },
    })],
  vite: { plugins: [tailwindcss()] },
});
