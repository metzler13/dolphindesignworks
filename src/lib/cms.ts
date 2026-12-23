// Reads site content from EmDash. Every value falls back to src/data/site.ts, so the site still
// renders before EmDash is set up and on prerendered pages (404, thanks) that have no database.
import { getEmDashCollection, getEmDashEntry } from 'emdash';
import type { AstroGlobal } from 'astro';
import { site, heroPoints, services, process, testimonials, whyChoose } from '../data/site';

type Row = Record<string, unknown>;
type CacheHint = Parameters<NonNullable<AstroGlobal['cache']>['set']>[0];
/** Astro, or an API route's context: anything with the request cache. */
type Ctx = { cache?: AstroGlobal['cache']; isPrerendered?: boolean };

const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() !== '' ? v : fallback);
const rows = (v: unknown): Row[] | undefined => (Array.isArray(v) && v.length > 0 ? (v as Row[]) : undefined);

/** Register a query's cache hint so publishing in the admin refreshes the cached page. */
export function useHint(astro: Ctx, hint: CacheHint | undefined) {
  if (hint && astro.cache?.enabled) astro.cache.set(hint);
}

async function homepageEntry(astro?: Ctx): Promise<Row> {
  if (astro && astro.isPrerendered) return {};
  try {
    const { entry, cacheHint } = await getEmDashEntry('homepage', 'home');
    if (astro) useHint(astro, cacheHint);
    return (entry?.data as Row | undefined) ?? {};
  } catch {
    return {};
  }
}

/** Contact details (header, footer, contact section, structured data). */
export async function getContact(astro?: Ctx) {
  const d = await homepageEntry(astro);
  const phone = str(d.phone, site.phone);
  return {
    phone,
    phoneHref: `tel:+1${phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')}`,
    email: str(d.email, site.email),
    location: str(d.location, site.location),
    serviceArea: str(d.service_area, site.serviceArea),
    facebook: str(d.facebook_url, site.facebook),
    facebookHandle: `@${str(d.facebook_url, site.facebook).replace(/\/+$/, '').split('/').pop()}`,
  };
}
export type Contact = Awaited<ReturnType<typeof getContact>>;

/** All homepage text. */
export async function getHomepage(astro: Ctx) {
  const d = await homepageEntry(astro);
  return {
    heroEyebrow: str(d.hero_eyebrow, '20+ years of web design'),
    heroHighlight: str(d.hero_highlight, 'Affordable'),
    heroTitle: str(d.hero_title, 'Web Design'),
    heroSubtitle: str(d.hero_subtitle, 'for Central Ohio Small Businesses'),
    heroIntro: str(d.hero_intro, 'We craft beautiful, professional websites tailored for small businesses, churches, and nonprofits in Columbus and across Central Ohio. Get online with a stunning website that fits your budget and goals perfectly.'),
    heroPoints: rows(d.hero_points)?.map((r) => String(r.label ?? '')).filter(Boolean) ?? heroPoints,
    aboutHeading: str(d.about_heading, "Hi, I'm Rick Metzler"),
    aboutParagraphs: str(d.about_text, [
      "I'm a Pickerington, Ohio resident where I've lived with my wife and 4 children for over 30 years. With more than 35 years experience as a computer programmer in Central Ohio's IT community, I've built a solid foundation in technology.",
      'Back in the mid-2000s, I picked up website building as a hobby—a side interest that grew into something much bigger. Soon, I was crafting professional sites for local churches, nonprofits, and small businesses throughout Ohio.',
      "If you're a small business owner, church leader, or nonprofit looking for a website but unsure where to begin, I'd love to chat and explore how I can help bring your vision to life.",
    ].join('\n\n')).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    servicesHeading: str(d.services_heading, 'Web design & hosting services in Central Ohio'),
    servicesIntro: str(d.services_intro, 'From first design to hosting and upkeep, we help Columbus-area small businesses, churches, and nonprofits look great online. Explore our full range of services designed to elevate your brand, enhance user experience, and drive measurable growth.'),
    services: rows(d.services)?.map((r) => ({ icon: String(r.icon ?? 'code'), title: String(r.title ?? ''), text: String(r.text ?? '') })) ?? services,
    processHeading: str(d.process_heading, 'How we work together'),
    processIntro: str(d.process_intro, "We've streamlined our process to be simple, transparent, and focused on delivering exceptional results that exceed your expectations."),
    process: rows(d.process)?.map((r) => ({
      icon: String(r.icon ?? 'pencil'),
      title: String(r.title ?? ''),
      text: String(r.text ?? ''),
      points: String(r.points ?? '').split('\n').map((p) => p.trim()).filter(Boolean),
    })) ?? process,
    projectsHeading: str(d.projects_heading, "Work we're proud of"),
    projectsIntro: str(d.projects_intro, 'Take a look at some of our recent work for small businesses, churches, and nonprofits throughout Central Ohio and beyond.'),
    testimonialsHeading: str(d.testimonials_heading, 'What our clients say'),
    testimonialsIntro: str(d.testimonials_intro, "Don't just take our word for it. Here's what small businesses, churches, and nonprofits say about working with Dolphin Design Works."),
    contactHeading: str(d.contact_heading, 'Ready to start your project?'),
    contactIntro: str(d.contact_intro, "Let's discuss how we can help bring your vision to life. Get in touch for a free consultation and detailed project estimate."),
    whyChoose: rows(d.why_choose)?.map((r) => String(r.label ?? '')).filter(Boolean) ?? whyChoose,
  };
}

/** Published entries of a collection sorted by their "Order" field (projects, testimonials). */
async function ordered(astro: Ctx, collection: 'projects' | 'testimonials') {
  try {
    const { entries, cacheHint } = await getEmDashCollection(collection, { limit: 100 });
    useHint(astro, cacheHint);
    return [...entries].sort((a, b) => Number((a.data as Row).sort_order ?? 9999) - Number((b.data as Row).sort_order ?? 9999));
  } catch {
    return [];
  }
}

export async function getProjects(astro: Ctx) {
  return (await ordered(astro, 'projects')).map((e) => {
    const d = e.data as Row;
    return { name: String(d.name ?? ''), domain: String(d.domain ?? '').replace(/^https?:\/\//, '').replace(/\/+$/, ''), screenshot: d.screenshot as { id: string; src?: string; alt?: string; width?: number; height?: number } | undefined };
  });
}

export async function getTestimonials(astro: Ctx) {
  const list = (await ordered(astro, 'testimonials')).map((e) => {
    const d = e.data as Row;
    return { name: String(d.name ?? ''), role: String(d.role ?? ''), quote: String(d.quote ?? '') };
  });
  return list.length > 0 ? list : testimonials;
}

/** Blog posts, newest first. */
export async function getPosts(astro: Ctx, limit = 100) {
  try {
    const { entries, cacheHint } = await getEmDashCollection('posts', { limit, orderBy: { post_date: 'desc' } });
    useHint(astro, cacheHint);
    return entries;
  } catch {
    return [];
  }
}

export type PostEntry = Awaited<ReturnType<typeof getPosts>>[number];

/** The date shown on a post: its "Publish date" field, else when it was published. */
export function postDate(post: PostEntry): Date {
  const d = post.data as Row & { publishedAt?: Date | null; createdAt?: Date };
  const v = typeof d.post_date === 'string' && d.post_date ? new Date(d.post_date) : (d.publishedAt ?? d.createdAt);
  return v instanceof Date && !Number.isNaN(v.valueOf()) ? v : new Date();
}

/** Category labels of a post. */
export function postCategories(post: PostEntry): string[] {
  const terms = (post.data as Row & { terms?: Record<string, { label: string }[]> }).terms;
  return terms?.category?.map((t) => t.label) ?? [];
}

/** URL-safe slug for a category label (used by the blog filter's ?category= links). */
export function categorySlug(label: string): string {
  return label.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** True when a post was published within the last `days` days (drives the "New" badges). */
export function isRecent(post: PostEntry, days = 30): boolean {
  return Date.now() - postDate(post).getTime() <= days * 24 * 60 * 60 * 1000;
}
