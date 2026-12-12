// Reads all editable content from Sanity at build time. Pages never talk to Sanity directly.
import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { toHTML, escapeHTML, uriLooksSafe, type PortableTextComponents } from '@portabletext/to-html';
import { apiVersion, dataset, projectId } from '../sanity/env';
import { siteConfig, type IconName } from '../data/site';

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  // The CDN can serve content a minute or so old; a publish should show up in the very next build.
  useCdn: false,
  perspective: 'published',
});

const builder = createImageUrlBuilder({ projectId, dataset });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const urlFor = (source: any) => builder.image(source);

// ---------- Types ----------
export interface SanityImage {
  asset?: { _ref?: string; _id?: string };
  hotspot?: unknown;
  crop?: unknown;
  alt?: string;
  dimensions?: { width: number; height: number };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
export interface Entry {
  kind: 'post' | 'page';
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  pubDate?: Date;
  updatedDate?: Date;
  categories: string[];
  heroImage?: SanityImage;
  wpId?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any[];
}
export type PostSummary = Omit<Entry, 'body' | 'pubDate'> & { pubDate: Date };

// ---------- Helpers ----------
const IMG = `{ ..., "dimensions": asset->metadata.dimensions }`;
const dateOrUndefined = (v?: string | null) => (v ? new Date(v) : undefined);

async function fetchOrThrow<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  try {
    return await client.fetch<T>(query, params);
  } catch (err) {
    throw new Error(`Could not read content from Sanity (project ${projectId}, dataset ${dataset}): ${(err as Error).message}`);
  }
}

function toEntry(kind: Entry['kind'], doc: Record<string, any>): Entry {
  return {
    kind,
    slug: doc.slug,
    title: doc.title,
    seoTitle: doc.seoTitle ?? undefined,
    description: doc.description ?? '',
    pubDate: dateOrUndefined(doc.pubDate),
    updatedDate: dateOrUndefined(doc.updatedDate),
    categories: doc.categories ?? [],
    heroImage: doc.heroImage ?? undefined,
    wpId: doc.wpId ?? undefined,
    body: doc.body ?? [],
  };
}

// ---------- Site settings (business details + homepage copy) ----------
export interface Site {
  url: string;
  name: string;
  owner: string;
  email: string;
  phone: string;
  phoneHref: string;
  phoneIntl: string;
  location: string;
  serviceArea: string;
  areaServed: string[];
  facebook: string;
  facebookHandle: string;
  title: string;
  description: string;
  web3formsKey: string;
  analytics: { ga4: string; metaPixel: string };
}
export interface Copy {
  heroEyebrow: string; heroAccent: string; heroTitle: string; heroSubtitle: string; heroText: string; heroPoints: string[];
  aboutHeading: string; aboutParagraphs: string[]; aboutBadgeNumber: string; aboutBadgeLabel: string;
  servicesHeading: string; servicesText: string;
  processHeading: string; processText: string; processSteps: { title: string; icon: IconName; text: string; points: string[] }[];
  projectsHeading: string; projectsText: string;
  testimonialsHeading: string; testimonialsText: string;
  contactHeading: string; contactText: string;
  whyChooseHeading: string; whyChoose: string[];
}
export interface Service { title: string; text: string; icon: IconName }
export interface Project { name: string; domain: string; image: SanityImage }
export interface Testimonial { quote: string; name: string; role: string }

let siteDataPromise: Promise<{ site: Site; copy: Copy; services: Service[]; projects: Project[]; testimonials: Testimonial[] }> | undefined;

/** One query for everything the homepage, header, footer and structured data need, cached for the whole build. */
export function getSiteData() {
  siteDataPromise ??= (async () => {
    const data = await fetchOrThrow<{
      settings: Record<string, any> | null;
      services: Service[];
      projects: Project[];
      testimonials: Testimonial[];
    }>(`{
      "settings": *[_id == "siteSettings"][0],
      "services": *[_type == "service"] | order(order asc, _createdAt asc){ title, text, icon },
      "projects": *[_type == "project"] | order(order asc, _createdAt asc){ name, domain, "image": image${IMG} },
      "testimonials": *[_type == "testimonial"] | order(order asc, _createdAt asc){ quote, name, role }
    }`);
    const s = data.settings;
    if (!s) {
      // Failing the build keeps the last good deployment live instead of publishing an empty site.
      throw new Error('No published "Site settings" document in Sanity. Open /admin/, fill in Site settings and click Publish (or run the import script).');
    }
    const digits = String(s.phone ?? '').replace(/\D/g, '');
    const site: Site = {
      url: siteConfig.url,
      name: s.name,
      owner: s.owner ?? '',
      email: s.email,
      phone: s.phone,
      phoneHref: `tel:+1${digits}`,
      phoneIntl: `+1-${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`,
      location: s.location ?? '',
      serviceArea: s.serviceArea ?? '',
      areaServed: s.areaServed ?? [],
      facebook: s.facebook ?? '',
      facebookHandle: s.facebookHandle ?? '',
      title: s.seoTitle ?? s.name,
      description: s.seoDescription ?? '',
      web3formsKey: siteConfig.web3formsKey,
      analytics: siteConfig.analytics,
    };
    const copy: Copy = {
      heroEyebrow: s.heroEyebrow ?? '', heroAccent: s.heroAccent ?? '', heroTitle: s.heroTitle ?? '', heroSubtitle: s.heroSubtitle ?? '', heroText: s.heroText ?? '', heroPoints: s.heroPoints ?? [],
      aboutHeading: s.aboutHeading ?? '', aboutParagraphs: s.aboutParagraphs ?? [], aboutBadgeNumber: s.aboutBadgeNumber ?? '', aboutBadgeLabel: s.aboutBadgeLabel ?? '',
      servicesHeading: s.servicesHeading ?? '', servicesText: s.servicesText ?? '',
      processHeading: s.processHeading ?? '', processText: s.processText ?? '',
      processSteps: (s.processSteps ?? []).map((p: any) => ({ title: p.title, icon: p.icon ?? 'pencil', text: p.text ?? '', points: p.points ?? [] })),
      projectsHeading: s.projectsHeading ?? '', projectsText: s.projectsText ?? '',
      testimonialsHeading: s.testimonialsHeading ?? '', testimonialsText: s.testimonialsText ?? '',
      contactHeading: s.contactHeading ?? '', contactText: s.contactText ?? '',
      whyChooseHeading: s.whyChooseHeading ?? '', whyChoose: s.whyChoose ?? [],
    };
    return { site, copy, services: data.services, projects: data.projects, testimonials: data.testimonials };
  })();
  return siteDataPromise;
}

export async function getSite() {
  return (await getSiteData()).site;
}

// ---------- Posts and pages ----------
const POST_FIELDS = `"slug": slug.current, title, description, pubDate, updatedDate, categories, wpId, "heroImage": heroImage${IMG}`;

let postsPromise: Promise<PostSummary[]> | undefined;
/** All published posts, newest first, without their bodies. */
export function getPosts() {
  postsPromise ??= fetchOrThrow<Record<string, any>[]>(`*[_type == "post" && defined(slug.current) && defined(pubDate)] | order(pubDate desc){ ${POST_FIELDS} }`).then(
    (docs) => docs.map((d) => toEntry('post', d) as PostSummary),
  );
  return postsPromise;
}

/** Every post and standalone page with its body, for generating the individual pages. */
export async function getAllEntries(): Promise<Entry[]> {
  const [posts, pages] = await Promise.all([
    fetchOrThrow<Record<string, any>[]>(`*[_type == "post" && defined(slug.current) && defined(pubDate)]{ ${POST_FIELDS}, body }`),
    fetchOrThrow<Record<string, any>[]>(`*[_type == "legalPage" && defined(slug.current)]{ "slug": slug.current, title, seoTitle, description, updatedDate, wpId, body }`),
  ]);
  const entries = [...posts.map((d) => toEntry('post', d)), ...pages.map((d) => toEntry('page', d))];
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.slug)) throw new Error(`Two documents share the URL slug "${e.slug}". Slugs must be unique across posts and pages.`);
    seen.add(e.slug);
  }
  return entries;
}

/** Old WordPress short links (/?p=123, /?page_id=123) -> new URLs. */
export async function getLegacyIds() {
  const docs = await fetchOrThrow<{ wpId: number; slug: string }[]>(`*[_type in ["post", "legalPage"] && defined(wpId) && defined(slug.current)]{ wpId, "slug": slug.current }`);
  const ids: Record<string, string> = { 373131: '/blog-articles/' };
  for (const d of docs) ids[d.wpId] = `/${d.slug}/`;
  return ids;
}

// ---------- Images ----------
export interface ImageAttrs { src: string; srcset: string; width: number; height: number }

/** Resized, auto-format (WebP/AVIF where supported) image URLs served from Sanity's image CDN. */
export function imageAttrs(image: SanityImage, widths: number[], ratio?: number): ImageAttrs {
  const build = (w: number) => {
    let b = urlFor(image).width(w).auto('format').quality(80);
    if (ratio) b = b.height(Math.round(w / ratio)).fit('crop'); // crops around the editor's hotspot
    return b.url();
  };
  const sorted = [...widths].sort((a, b) => a - b);
  const largest = sorted[sorted.length - 1];
  const dims = image.dimensions;
  const height = ratio ? Math.round(largest / ratio) : dims ? Math.round((largest * dims.height) / dims.width) : Math.round(largest * 0.625);
  return { src: build(largest), srcset: sorted.map((w) => `${build(w)} ${w}w`).join(', '), width: largest, height };
}

/** A 1200x630 crop for link previews. */
export const ogImageUrl = (image: SanityImage) => urlFor(image).width(1200).height(630).fit('crop').format('jpg').quality(80).url();

// ---------- Rich text ----------
const components: PortableTextComponents = {
  marks: {
    link: ({ children, value }) => {
      const href = value?.href ?? '';
      if (!uriLooksSafe(href)) return String(children);
      const extra = value?.blank ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHTML(href)}"${extra}>${children}</a>`;
    },
  },
  types: {
    image: ({ value }) => {
      if (!value?.asset) return '';
      const a = imageAttrs(value, [640, 960, 1400]);
      const alt = escapeHTML(value.alt ?? '');
      const img = `<img src="${a.src}" srcset="${a.srcset}" sizes="(min-width: 768px) 720px, 92vw" width="${a.width}" height="${a.height}" alt="${alt}" loading="lazy" decoding="async">`;
      return value.caption ? `<figure>${img}<figcaption>${escapeHTML(value.caption)}</figcaption></figure>` : `<figure>${img}</figure>`;
    },
    callout: ({ value }) => `<aside class="callout callout-${escapeHTML(value?.tone ?? 'tip')}"><p>${escapeHTML(value?.text ?? '').replace(/\n/g, '<br>')}</p></aside>`,
    ctaButton: ({ value }) => `<p class="not-prose"><a class="btn-primary" href="${escapeHTML(value?.url ?? '#')}">${escapeHTML(value?.label ?? '')}</a></p>`,
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const bodyToHtml = (blocks: any[]) => toHTML(blocks ?? [], { components, onMissingComponent: false });
