import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts, getSite } from '../lib/content';

export async function GET(context: APIContext) {
  const [posts, site] = await Promise.all([getPosts(), getSite()]);
  return rss({
    title: site.name,
    description: 'Web design and website maintenance advice for Ohio small businesses.',
    site: context.site!,
    trailingSlash: true,
    items: posts.map((p) => ({ title: p.title, description: p.description, pubDate: p.pubDate, link: `/${p.slug}/`, categories: p.categories })),
  });
}
