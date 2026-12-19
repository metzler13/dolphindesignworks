// Lists finished RankScore articles for the import screen. Editors and admins only.
import type { APIContext } from 'astro';
import { canImport, listArticles, RankScoreError, reply } from '../../lib/rankscore';

export async function GET(context: APIContext) {
  if (!(await canImport(context))) return reply({ error: 'Sign in to the EmDash admin first.' }, 401);
  try {
    return reply({ articles: await listArticles(context) });
  } catch (e) {
    const status = e instanceof RankScoreError ? e.status : 500;
    return reply({ error: e instanceof Error ? e.message : 'Could not reach RankScore.' }, status);
  }
}
