import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { getPosts, postCategories, postDate } from '../lib/cms';

export async function GET(context: APIContext) {
  const posts = await getPosts(context, 50);
  return rss({
    title: site.name,
    description: 'Web design and website maintenance advice for Ohio small businesses.',
    site: context.site!,
    trailingSlash: true,
    items: posts.map((p) => {
      const d = p.data as unknown as { title: string; description?: string };
      return { title: d.title, description: d.description, pubDate: postDate(p), link: `/${p.id}/`, categories: postCategories(p) };
    }),
  });
}
