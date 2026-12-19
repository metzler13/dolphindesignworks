// Passes a RankScore article's hero image to the import screen so it can be uploaded to the
// EmDash media library. Only that article's own image can be fetched. Editors and admins only.
import type { APIContext } from 'astro';
import { canImport, getArticle, RankScoreError, reply } from '../../lib/rankscore';

const MAX_BYTES = 15 * 1024 * 1024;

export async function GET(context: APIContext) {
  if (!(await canImport(context))) return reply({ error: 'Sign in to the EmDash admin first.' }, 401);
  const id = context.url.searchParams.get('id');
  if (!id) return reply({ error: 'Missing article id.' }, 400);
  try {
    const article = await getArticle(context, id);
    const src = article.hero_image_url;
    if (!src || !/^https:\/\//.test(src)) return reply({ error: 'This article has no hero image.' }, 404);
    const res = await fetch(src);
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.startsWith('image/')) return reply({ error: 'Could not download the hero image.' }, 502);
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) return reply({ error: 'The hero image is larger than 15 MB.' }, 413);
    const ext = (type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '');
    return new Response(bytes, {
      headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Filename': `${id}.${ext}` },
    });
  } catch (e) {
    const status = e instanceof RankScoreError ? e.status : 500;
    return reply({ error: e instanceof Error ? e.message : 'Could not reach RankScore.' }, status);
  }
}
