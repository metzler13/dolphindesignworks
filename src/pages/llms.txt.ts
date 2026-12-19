// llms.txt (https://llmstxt.org): a plain-text summary of the site for AI tools and assistants.
// Built from EmDash content, so new posts, pages and contact or service changes appear automatically.
import type { APIContext } from 'astro';
import { getEmDashCollection } from 'emdash';
import { site } from '../data/site';
import { getContact, getHomepage, getPosts, useHint } from '../lib/cms';

const oneLine = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
const abs = (path: string) => new URL(path, site.url).toString();

export async function GET(context: APIContext) {
  const [home, contact, posts] = await Promise.all([getHomepage(context), getContact(context), getPosts(context)]);

  let pages: { id: string; data: Record<string, unknown> }[] = [];
  try {
    const { entries, cacheHint } = await getEmDashCollection('pages', { limit: 100 });
    useHint(context, cacheHint);
    pages = entries as typeof pages;
  } catch {
    pages = [];
  }

  const visible = <T extends { data: Record<string, unknown> }>(list: T[]) =>
    list.filter((e) => !(e.data.seo as { noIndex?: boolean } | undefined)?.noIndex);

  const lines: string[] = [
    `# ${site.name}`,
    '',
    `> ${site.name} is a web design business in ${contact.location}, run by ${site.owner}. It builds affordable, professional websites for small businesses, churches, and nonprofits in Columbus and across Central Ohio, and provides web hosting, daily backups, and ongoing website maintenance.`,
    '',
    `- Owner: ${site.owner}, with more than 35 years of experience as a computer programmer in Central Ohio`,
    `- Based in: ${contact.location}`,
    `- Service area: ${site.areaServed.join(', ')}`,
    `- Clients: small businesses, churches, and nonprofits`,
    `- Phone: ${contact.phone}`,
    `- Email: ${contact.email}`,
    `- Free consultation: ${abs('/#contact')}`,
    '',
    '## Services',
    '',
    ...home.services.map((s) => `- ${oneLine(s.title)}: ${oneLine(s.text)}`),
    '',
    '## How we work',
    '',
    ...home.process.map((p) => `- ${oneLine(p.title)}: ${oneLine(p.text)}`),
    '',
    '## Main pages',
    '',
    `- [Home](${abs('/')}): services, recent client work, testimonials, and contact form`,
    `- [About ${site.owner}](${abs('/#who')})`,
    `- [Client work](${abs('/#projects')}): websites built for Central Ohio businesses, churches, and nonprofits`,
    `- [Blog articles](${abs('/blog-articles/')}): practical web design and website maintenance advice`,
  ];

  const articles = visible(posts);
  if (articles.length) {
    lines.push('', '## Articles', '');
    for (const p of articles) {
      const d = p.data as Record<string, unknown>;
      const desc = oneLine(d.description);
      lines.push(`- [${oneLine(d.title)}](${abs(`/${p.id}/`)})${desc ? `: ${desc}` : ''}`);
    }
  }

  const extra = visible(pages);
  if (extra.length) {
    lines.push('', '## Optional', '');
    for (const p of extra) lines.push(`- [${oneLine(p.data.title)}](${abs(`/${p.id}/`)})`);
  }

  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
