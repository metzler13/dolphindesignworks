// One RankScore article, converted to EmDash blog post fields. Editors and admins only.
import type { APIContext } from 'astro';
import { canImport, getArticle, RankScoreError, reply, toDraft } from '../../lib/rankscore';

export async function GET(context: APIContext) {
  if (!(await canImport(context))) return reply({ error: 'Sign in to the EmDash admin first.' }, 401);
  const id = context.url.searchParams.get('id');
  if (!id) return reply({ error: 'Missing article id.' }, 400);
  try {
    const draft = toDraft(await getArticle(context, id));
    if (draft.content.length === 0) return reply({ error: 'This RankScore article has no content yet.' }, 422);
    return reply({ draft });
  } catch (e) {
    const status = e instanceof RankScoreError ? e.status : 500;
    return reply({ error: e instanceof Error ? e.message : 'Could not reach RankScore.' }, status);
  }
}
