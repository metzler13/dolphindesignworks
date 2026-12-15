// Sitemap: the homepage and blog list, plus every published post and page from EmDash.
// (Replaces EmDash's built-in sitemap so the homepage and /blog-articles/ are listed too.)
import type { APIContext } from 'astro';
import { getEmDashCollection } from 'emdash';
import { site } from '../data/site';
import { useHint } from '../lib/cms';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export async function GET(context: APIContext) {
  const urls: { loc: string; lastmod?: Date }[] = [{ loc: '/' }, { loc: '/blog-articles/' }];
  for (const collection of ['posts', 'pages'] as const) {
    const { entries, cacheHint } = await getEmDashCollection(collection, { limit: 1000 });
    useHint(context, cacheHint);
    for (const e of entries) {
      const data = e.data as { updatedAt?: Date; seo?: { noIndex?: boolean } };
      if (data.seo?.noIndex) continue;
      urls.push({ loc: `/${e.id}/`, lastmod: data.updatedAt });
    }
  }
  const body = urls
    .map((u) => `  <url><loc>${esc(new URL(u.loc, site.url).toString())}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString()}</lastmod>` : ''}</url>`)
    .join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
