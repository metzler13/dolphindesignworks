// Builds seed/seed.json: EmDash's content model plus the site's current content, so the first
// setup can import everything (choose "sample content" in the setup wizard).
//
// Run:  npm run seed:build
// Images are compressed to seed/media/*.webp. The seed refers to them by URL, because a Worker
// has no filesystem; by default the public GitHub copy on the main branch. Override with
// SEED_MEDIA_BASE=https://.../seed/media/ (e.g. to test from another branch).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { markdownToPortableText } from 'emdash/client';

const root = path.resolve(import.meta.dirname, '..');
const mediaDir = path.join(root, 'seed/media');
const mediaBase =
  process.env.SEED_MEDIA_BASE ?? 'https://raw.githubusercontent.com/metzler13/dolphindesignworks/main/seed/media/';

// --- Load src/data/site.ts without a TypeScript toolchain: strip types, turn image imports into paths.
async function loadSiteData() {
  let src = fs.readFileSync(path.join(root, 'src/data/site.ts'), 'utf8');
  src = src
    .replace(/^import type .*$/gm, '')
    .replace(/^export type .*$/gm, '')
    .replace(/^import (\w+) from '\.\.\/(assets\/[^']+)';$/gm, "const $1 = 'src/$2';")
    .replace(/^export const (\w+):[^=]*=/gm, 'export const $1 =');
  const tmp = path.join(root, 'node_modules/.cache/site-data.mjs');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, src);
  return import(pathToFileURL(tmp).href + `?t=${Date.now()}`);
}

// --- Frontmatter + body from a Markdown file (simple YAML: key: value, arrays in [..]).
function readMarkdown(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[')) v = JSON.parse(v);
    else if (v.startsWith('"')) v = JSON.parse(v);
    data[kv[1]] = v;
  }
  return { data, body: m[2].trim() };
}

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// --- Compress an image to webp in seed/media and return a $media reference.
const usedMedia = new Set();
async function media(srcPath, alt, name) {
  const file = `${name}.webp`;
  usedMedia.add(file);
  const out = path.join(mediaDir, file);
  if (!fs.existsSync(out)) {
    await sharp(path.join(root, srcPath)).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  }
  // SEED_MEDIA_LOCAL=1: read images from disk instead (local testing only; never commit that seed,
  // it would bundle every image into the Worker).
  if (process.env.SEED_MEDIA_LOCAL) return { $media: { file: `media/${file}`, alt, filename: file } };
  return { $media: { url: mediaBase + file, alt, filename: file } };
}

const text = (s) => s; // plain text fields
const site = await loadSiteData();
fs.mkdirSync(mediaDir, { recursive: true });

const iconOptions = ['code', 'layout', 'gem', 'cart', 'cloud', 'chart', 'pencil', 'network', 'rocket'];

// ---------------- Content model ----------------
const collections = [
  {
    slug: 'homepage',
    label: 'Homepage & contact',
    labelSingular: 'Homepage',
    description: 'All homepage text and your contact details. There is one entry: edit it, then Publish.',
    icon: 'house',
    sortOrder: 0,
    routable: false,
    supports: ['drafts', 'revisions', 'no-scheduling'],
    titleField: 'title',
    admin: { quickCreate: false },
    fields: [
      { slug: 'title', label: 'Internal name', type: 'string', required: true },
      { slug: 'hero_eyebrow', label: 'Hero: small line above the headline', type: 'string' },
      { slug: 'hero_highlight', label: 'Hero: orange word', type: 'string' },
      { slug: 'hero_title', label: 'Hero: headline', type: 'string' },
      { slug: 'hero_subtitle', label: 'Hero: headline second line', type: 'string' },
      { slug: 'hero_intro', label: 'Hero: intro paragraph', type: 'text' },
      { slug: 'hero_points', label: 'Hero: check-mark points', type: 'repeater', validation: { maxItems: 6, subFields: [{ slug: 'label', label: 'Point', type: 'string', required: true }] } },
      { slug: 'about_heading', label: 'About: heading', type: 'string' },
      { slug: 'about_text', label: 'About: text (blank line between paragraphs)', type: 'text' },
      { slug: 'services_heading', label: 'Services: heading', type: 'string' },
      { slug: 'services_intro', label: 'Services: intro', type: 'text' },
      {
        slug: 'services', label: 'Services', type: 'repeater',
        validation: { maxItems: 12, subFields: [
          { slug: 'icon', label: 'Icon', type: 'select', required: true, options: iconOptions },
          { slug: 'title', label: 'Title', type: 'string', required: true },
          { slug: 'text', label: 'Description', type: 'text', required: true },
        ] },
      },
      { slug: 'process_heading', label: 'Process: heading', type: 'string' },
      { slug: 'process_intro', label: 'Process: intro', type: 'text' },
      {
        slug: 'process', label: 'Process steps', type: 'repeater',
        validation: { maxItems: 6, subFields: [
          { slug: 'icon', label: 'Icon', type: 'select', required: true, options: iconOptions },
          { slug: 'title', label: 'Title', type: 'string', required: true },
          { slug: 'text', label: 'Description', type: 'text', required: true },
          { slug: 'points', label: 'Check-mark points (one per line)', type: 'text' },
        ] },
      },
      { slug: 'projects_heading', label: 'Projects: heading', type: 'string' },
      { slug: 'projects_intro', label: 'Projects: intro', type: 'text' },
      { slug: 'testimonials_heading', label: 'Testimonials: heading', type: 'string' },
      { slug: 'testimonials_intro', label: 'Testimonials: intro', type: 'text' },
      { slug: 'contact_heading', label: 'Contact: heading', type: 'string' },
      { slug: 'contact_intro', label: 'Contact: intro', type: 'text' },
      { slug: 'why_choose', label: 'Contact: "Why choose us" points', type: 'repeater', validation: { maxItems: 8, subFields: [{ slug: 'label', label: 'Point', type: 'string', required: true }] } },
      { slug: 'phone', label: 'Phone', type: 'string' },
      { slug: 'email', label: 'Email', type: 'string' },
      { slug: 'location', label: 'Location', type: 'string' },
      { slug: 'service_area', label: 'Service area line', type: 'string' },
      { slug: 'facebook_url', label: 'Facebook page URL', type: 'url' },
    ],
  },
  {
    slug: 'projects',
    label: 'Projects',
    labelSingular: 'Project',
    description: 'Portfolio items shown in "Work we\'re proud of". Lower order numbers show first.',
    icon: 'briefcase',
    sortOrder: 1,
    routable: false,
    supports: ['drafts', 'no-scheduling'],
    titleField: 'name',
    admin: { listColumns: ['domain', 'sort_order'] },
    fields: [
      { slug: 'name', label: 'Name', type: 'string', required: true },
      { slug: 'domain', label: 'Website address (no https://)', type: 'string', required: true },
      { slug: 'screenshot', label: 'Screenshot', type: 'image' },
      { slug: 'sort_order', label: 'Order', type: 'integer', indexed: true },
    ],
  },
  {
    slug: 'testimonials',
    label: 'Testimonials',
    labelSingular: 'Testimonial',
    description: 'Client quotes shown on the homepage. Lower order numbers show first.',
    icon: 'quotes',
    sortOrder: 2,
    routable: false,
    supports: ['drafts', 'no-scheduling'],
    titleField: 'name',
    admin: { listColumns: ['role', 'sort_order'] },
    fields: [
      { slug: 'name', label: 'Name', type: 'string', required: true },
      { slug: 'role', label: 'Role / business', type: 'string' },
      { slug: 'quote', label: 'Quote', type: 'text', required: true },
      { slug: 'sort_order', label: 'Order', type: 'integer', indexed: true },
    ],
  },
  {
    slug: 'posts',
    label: 'Blog posts',
    labelSingular: 'Post',
    icon: 'article',
    sortOrder: 3,
    supports: ['drafts', 'revisions', 'preview', 'search', 'seo'],
    urlPattern: '/{slug}/',
    titleField: 'title',
    dateField: 'post_date',
    fields: [
      { slug: 'title', label: 'Title', type: 'string', required: true, searchable: true },
      { slug: 'description', label: 'Summary (shown on cards and in search results)', type: 'text', required: true, searchable: true },
      { slug: 'post_date', label: 'Publish date', type: 'datetime', indexed: true },
      { slug: 'featured_image', label: 'Featured image', type: 'image' },
      { slug: 'content', label: 'Content', type: 'portableText', searchable: true },
    ],
  },
  {
    slug: 'pages',
    label: 'Pages',
    labelSingular: 'Page',
    icon: 'file-text',
    sortOrder: 4,
    supports: ['drafts', 'revisions', 'preview', 'search', 'seo'],
    urlPattern: '/{slug}/',
    titleField: 'title',
    fields: [
      { slug: 'title', label: 'Title', type: 'string', required: true, searchable: true },
      { slug: 'seo_title', label: 'Browser / Google title (optional)', type: 'string' },
      { slug: 'description', label: 'Summary (for search results)', type: 'text', searchable: true },
      { slug: 'content', label: 'Content', type: 'portableText', searchable: true },
    ],
  },
];

// ---------------- Current content ----------------
const blogDir = path.join(root, 'seed/source/blog');
const pagesDir = path.join(root, 'seed/source/pages');
const categories = new Map();
const posts = [];
for (const f of fs.readdirSync(blogDir).filter((f) => f.endsWith('.md')).sort()) {
  const { data, body } = readMarkdown(path.join(blogDir, f));
  const slug = f.replace(/\.md$/, '');
  for (const c of data.categories ?? []) categories.set(slugify(c), c);
  posts.push({
    id: `post-${slug}`,
    slug,
    status: data.draft === 'true' ? 'draft' : 'published',
    data: {
      title: data.title,
      description: data.description,
      post_date: new Date(data.pubDate).toISOString(),
      ...(data.heroImage
        ? { featured_image: await media(path.join('src/content/blog', data.heroImage), data.heroAlt ?? '', `post-${slug}`) }
        : {}),
      content: markdownToPortableText(body),
    },
    taxonomies: { category: (data.categories ?? []).map(slugify) },
  });
}

const pages = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.md')).sort().map((f) => {
  const { data, body } = readMarkdown(path.join(pagesDir, f));
  const slug = f.replace(/\.md$/, '');
  return {
    id: `page-${slug}`,
    slug,
    status: 'published',
    data: { title: data.title, ...(data.seoTitle ? { seo_title: data.seoTitle } : {}), description: data.description, content: markdownToPortableText(body) },
  };
});

const projects = [];
for (const [i, p] of site.projects.entries()) {
  projects.push({
    id: `project-${slugify(p.domain)}`,
    slug: slugify(p.name),
    status: 'published',
    data: {
      name: p.name,
      domain: p.domain,
      screenshot: await media(p.image, `Homepage of the ${p.name} website`, `project-${slugify(p.domain)}`),
      sort_order: (i + 1) * 10,
    },
  });
}

const testimonials = site.testimonials.map((t, i) => ({
  id: `testimonial-${slugify(t.name)}`,
  slug: slugify(t.name),
  status: 'published',
  data: { name: t.name, role: t.role, quote: t.quote, sort_order: (i + 1) * 10 },
}));

const homepage = [{
  id: 'homepage',
  slug: 'home',
  status: 'published',
  data: {
    title: 'Homepage',
    hero_eyebrow: 'More than 20 years of experience',
    hero_highlight: 'Affordable',
    hero_title: 'Web Design',
    hero_subtitle: 'for Central Ohio Small Businesses',
    hero_intro: text('We craft beautiful, professional websites tailored for small businesses, churches, and nonprofits in Columbus and across Central Ohio. Get online with a stunning website that fits your budget and goals perfectly.'),
    hero_points: site.heroPoints.map((label) => ({ label })),
    about_heading: "Hi, I'm Rick Metzler",
    about_text: [
      "I'm a Pickerington, Ohio resident where I've lived with my wife and 4 children for over 30 years. With more than 35 years experience as a computer programmer in Central Ohio's IT community, I've built a solid foundation in technology.",
      'Back in the mid-2000s, I picked up website building as a hobby—a side interest that grew into something much bigger. Soon, I was crafting professional sites for local churches, nonprofits, and small businesses throughout Ohio.',
      "If you're a small business owner, church leader, or nonprofit looking for a website but unsure where to begin, I'd love to chat and explore how I can help bring your vision to life.",
    ].join('\n\n'),
    services_heading: 'Web design & hosting services in Central Ohio',
    services_intro: 'From first design to hosting and upkeep, we help Columbus-area small businesses, churches, and nonprofits look great online. Explore our full range of services designed to elevate your brand, enhance user experience, and drive measurable growth.',
    services: site.services.map(({ icon, title, text }) => ({ icon, title, text })),
    process_heading: 'How we work together',
    process_intro: "We've streamlined our process to be simple, transparent, and focused on delivering exceptional results that exceed your expectations.",
    process: site.process.map(({ icon, title, text, points }) => ({ icon, title, text, points: points.join('\n') })),
    projects_heading: "Work we're proud of",
    projects_intro: 'Take a look at some of our recent work for small businesses, churches, and nonprofits throughout Central Ohio and beyond.',
    testimonials_heading: 'What our clients say',
    testimonials_intro: "Don't just take our word for it. Here's what small businesses, churches, and nonprofits say about working with Dolphin Design Works.",
    contact_heading: 'Ready to start your project?',
    contact_intro: "Let's discuss how we can help bring your vision to life. Get in touch for a free consultation and detailed project estimate.",
    why_choose: site.whyChoose.map((label) => ({ label })),
    phone: site.site.phone,
    email: site.site.email,
    location: site.site.location,
    service_area: site.site.serviceArea,
    facebook_url: site.site.facebook,
  },
}];

const seed = {
  $schema: 'https://emdashcms.com/seed.schema.json',
  version: '1',
  defaultLocale: 'en',
  meta: {
    name: 'Dolphin Design Works',
    description: 'Homepage text, projects, testimonials, blog posts and pages from the current dolphindesignworks.com.',
    author: 'Dolphin Design Works',
  },
  settings: {
    title: site.site.name,
    tagline: 'Affordable web design for Central Ohio small businesses',
    url: site.site.url,
    timezone: 'America/New_York',
    dateFormat: 'MMMM d, yyyy',
    social: { facebook: 'dolphindesign' },
  },
  collections,
  taxonomies: [{
    name: 'category',
    label: 'Categories',
    labelSingular: 'Category',
    hierarchical: true,
    collections: ['posts'],
    terms: [...categories].map(([slug, label]) => ({ slug, label })),
  }],
  content: { homepage, projects, testimonials, posts, pages },
};

fs.mkdirSync(path.join(root, 'seed'), { recursive: true });
fs.writeFileSync(path.join(root, 'seed/seed.json'), JSON.stringify(seed, null, 2) + '\n');
for (const f of fs.readdirSync(mediaDir)) if (!usedMedia.has(f)) fs.rmSync(path.join(mediaDir, f));
console.log(`seed/seed.json: ${posts.length} posts, ${pages.length} pages, ${projects.length} projects, ${testimonials.length} testimonials; ${usedMedia.size} images (base ${mediaBase})`);
