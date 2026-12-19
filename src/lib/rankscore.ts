// RankScore → EmDash import helpers (server only).
// RankScore's API is read-only: https://help.rankscore.co/article/15-rankscore-api
// The screen at /rankscore-import/ uses these to list finished articles and turn one into an
// EmDash draft. Only signed-in EmDash editors and admins can reach them.
import type { APIContext, AstroGlobal } from 'astro';
import { markdownToPortableText } from 'emdash/client';

const API_BASE = 'https://dashboard.rankscore.co/api/integrations/v1';
const EDITOR_ROLE = 40; // EmDash roles: 40 editor, 50 admin

export type RankScoreSummary = { id: string; title: string; slug?: string; keyword?: string };
export type RankScoreArticle = RankScoreSummary & {
  content_markdown?: string;
  content_html?: string;
  meta_description?: string;
  hero_image_url?: string;
  keywords?: string[];
};

type Ctx = APIContext | AstroGlobal;

const ROLE_NAMES: Record<string, number> = { SUBSCRIBER: 10, CONTRIBUTOR: 20, AUTHOR: 30, EDITOR: 40, ADMIN: 50 };
const toLevel = (role: unknown) =>
  typeof role === 'number' ? role : typeof role === 'string' ? (ROLE_NAMES[role.toUpperCase()] ?? Number(role)) : NaN;

export type AccessCheck = { ok: boolean; reason: string };

/**
 * Editors and admins only. Uses the user EmDash's middleware put on locals when it's there;
 * otherwise reads the signed-in user from the Astro session and checks their role in the
 * database, the same way EmDash does for its admin.
 */
export async function checkAccess(ctx: Ctx): Promise<AccessCheck> {
  const localUser = ctx.locals.user as { role?: unknown; disabled?: boolean } | undefined;
  if (localUser) {
    return toLevel(localUser.role) >= EDITOR_ROLE && !localUser.disabled
      ? { ok: true, reason: 'signed in' }
      : { ok: false, reason: 'Your account needs the Editor or Admin role.' };
  }
  let sessionUser: { id?: string } | undefined;
  try {
    sessionUser = (await ctx.session?.get('user')) as { id?: string } | undefined;
  } catch {
    sessionUser = undefined;
  }
  if (!sessionUser?.id) return { ok: false, reason: 'No signed-in session found.' };
  const db = (ctx.locals as { emdash?: { db?: any } }).emdash?.db;
  if (!db) return { ok: false, reason: 'Signed in, but the database was not available.' };
  try {
    const row = await db.selectFrom('users').select(['role', 'disabled']).where('id', '=', sessionUser.id).executeTakeFirst();
    if (!row) return { ok: false, reason: 'Signed-in user not found.' };
    if (row.disabled === 1 || row.disabled === true) return { ok: false, reason: 'This account is disabled.' };
    return toLevel(row.role) >= EDITOR_ROLE
      ? { ok: true, reason: 'signed in (session)' }
      : { ok: false, reason: 'Your account needs the Editor or Admin role.' };
  } catch {
    return { ok: false, reason: 'Could not check your account.' };
  }
}

export async function canImport(ctx: Ctx): Promise<boolean> {
  return (await checkAccess(ctx)).ok;
}

/** JSON or plain error response that is never cached. */
export function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
  });
}

/**
 * The RankScore key: a Cloudflare secret named RANKSCORE_API_KEY if one is set, otherwise the key
 * the import screen keeps in the editor's browser and sends with each request.
 */
async function apiKey(ctx: Ctx): Promise<string | null> {
  try {
    const { env } = await import('cloudflare:workers');
    const fromEnv = (env as Record<string, unknown>).RANKSCORE_API_KEY;
    if (typeof fromEnv === 'string' && fromEnv.trim()) return fromEnv.trim();
  } catch {
    // Not running on Cloudflare (e.g. local dev without the binding).
  }
  const fromHeader = ctx.request.headers.get('X-RankScore-Key');
  return fromHeader?.trim() || null;
}

export async function hasServerKey(): Promise<boolean> {
  try {
    const { env } = await import('cloudflare:workers');
    const v = (env as Record<string, unknown>).RANKSCORE_API_KEY;
    return typeof v === 'string' && v.trim() !== '';
  } catch {
    return false;
  }
}

export class RankScoreError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function rankscore<T>(ctx: Ctx, path: string): Promise<T> {
  const key = await apiKey(ctx);
  if (!key) throw new RankScoreError('No RankScore API key yet. Paste it on this screen first.', 401);
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'X-API-Key': key, Accept: 'application/json' },
  });
  if (res.status === 401) throw new RankScoreError('RankScore rejected the API key. Check it, or generate a new one in RankScore → Integrations → API.', 401);
  if (res.status === 404) throw new RankScoreError('RankScore says this article is still being written or is not in this project.', 404);
  if (res.status === 429) throw new RankScoreError('RankScore is rate limiting requests. Wait a minute and try again.', 429);
  if (!res.ok) throw new RankScoreError(`RankScore returned an error (${res.status}).`, 502);
  return (await res.json()) as T;
}

/** RankScore wraps results in different shapes; accept an array, { data }, { articles } or { article }. */
function unwrap<T>(json: unknown, keys: string[]): T {
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    for (const k of keys) {
      const v = (json as Record<string, unknown>)[k];
      if (v !== undefined) return unwrap<T>(v, keys);
    }
  }
  return json as T;
}

export async function listArticles(ctx: Ctx): Promise<RankScoreSummary[]> {
  const all: RankScoreSummary[] = [];
  const limit = 100;
  for (let offset = 0; offset < 2000; offset += limit) {
    const json = await rankscore<unknown>(ctx, `/articles?limit=${limit}&offset=${offset}`);
    const batch = unwrap<RankScoreSummary[]>(json, ['data', 'articles', 'items']);
    if (!Array.isArray(batch)) break;
    all.push(...batch.map((a) => ({ id: String(a.id), title: a.title || 'Untitled article', slug: a.slug, keyword: a.keyword })));
    if (batch.length < limit) break;
  }
  return all;
}

export async function getArticle(ctx: Ctx, id: string): Promise<RankScoreArticle> {
  const json = await rankscore<unknown>(ctx, `/articles/${encodeURIComponent(id)}`);
  return unwrap<RankScoreArticle>(json, ['data', 'article', 'item']);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
    .replace(/-+$/g, '');
}

/** Very small HTML → Markdown fallback for articles that only come with HTML. */
function htmlToMarkdown(html: string): string {
  return html
    .replace(/\r/g, '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, n, t) => `\n\n${'#'.repeat(Number(n))} ${t.trim()}\n\n`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, t) => `\n- ${t.trim()}`)
    .replace(/<\/(ul|ol)>/gi, '\n\n')
    .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Turns a RankScore article into the fields of an EmDash blog post draft. */
export function toDraft(article: RankScoreArticle) {
  const title = (article.title || 'Untitled article').trim();
  let md = article.content_markdown?.trim() || (article.content_html ? htmlToMarkdown(article.content_html) : '');
  // The post template prints the title as the page's H1, so drop a leading H1 that repeats it.
  md = md.replace(/^\s*#\s+[^\n]+\n+/, (line) => (line.replace(/^\s*#\s+/, '').trim().toLowerCase() === title.toLowerCase() ? '' : line));
  // Turn any remaining H1s into H2s so each post keeps a single H1.
  md = md.replace(/^#\s+/gm, '## ');
  const content = md ? markdownToPortableText(md) : [];

  const description = (article.meta_description || '').replace(/\s+/g, ' ').trim();
  return {
    title,
    slug: slugify(article.slug || title),
    description,
    content,
    keyword: article.keyword || article.keywords?.[0] || '',
    hasImage: typeof article.hero_image_url === 'string' && /^https:\/\//.test(article.hero_image_url),
    blocks: content.length,
  };
}
