// One-time import of the existing site content into Sanity.
//
//   SANITY_WRITE_TOKEN=<editor token> npm run import:sanity            (adds anything missing, never overwrites edits)
//   SANITY_WRITE_TOKEN=<editor token> npm run import:sanity -- --overwrite   (replaces documents with the originals)
//   npm run import:sanity -- --dry-run                                  (converts everything, uploads nothing, needs no token)
//
// The token needs the Editor role (sanity.io/manage -> your project -> API -> Tokens).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@sanity/client';
import { Schema } from '@sanity/schema';
import { htmlToBlocks } from '@portabletext/block-tools';
import { JSDOM } from 'jsdom';
import { marked } from 'marked';
import { markedSmartypants } from 'marked-smartypants';
import YAML from 'yaml';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const overwrite = args.has('--overwrite');
const projectId = 'czzrr1nb';
const dataset = 'production';

const token = process.env.SANITY_WRITE_TOKEN;
if (!dryRun && !token) {
  console.error('Set SANITY_WRITE_TOKEN to an Editor token first (or add --dry-run to test without one).');
  process.exit(1);
}
const client = createClient({ projectId, dataset, apiVersion: '2025-01-01', useCdn: false, token });

// ---------- Markdown -> Portable Text ----------
const bodySchema = Schema.compile({
  name: 'import',
  types: [{
    name: 'body',
    type: 'array',
    of: [
      {
        type: 'block',
        styles: [{ title: 'Normal', value: 'normal' }, { title: 'Heading 2', value: 'h2' }, { title: 'Heading 3', value: 'h3' }, { title: 'Heading 4', value: 'h4' }, { title: 'Quote', value: 'blockquote' }],
        lists: [{ title: 'Bulleted list', value: 'bullet' }, { title: 'Numbered list', value: 'number' }],
        marks: {
          decorators: [{ title: 'Bold', value: 'strong' }, { title: 'Italic', value: 'em' }, { title: 'Underline', value: 'underline' }, { title: 'Code', value: 'code' }],
          annotations: [{ name: 'link', type: 'object', fields: [{ name: 'href', type: 'url' }, { name: 'blank', type: 'boolean' }] }],
        },
      },
    ],
  }],
}).get('body');

// Astro turned straight quotes into curly ones when it rendered the Markdown; do the same so the text stays identical.
marked.use(markedSmartypants());

function markdownToBlocks(markdown) {
  // Several posts came over from WordPress with escaped bold markers (\*\*text\*\*) that show as literal asterisks.
  const fixed = markdown.replace(/\\\*\\\*(.+?)\\\*\\\*/g, '**$1**');
  const html = marked.parse(fixed, { async: false });
  return htmlToBlocks(html, bodySchema, { parseHtml: (h) => new JSDOM(h).window.document });
}

function readMarkdown(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`No frontmatter in ${file}`);
  // Keep bare dates as text so they are not turned into local-time Date objects.
  const data = YAML.parse(m[1], { schema: 'core' });
  return { data, body: m[2] };
}
const isoDate = (v) => (v ? new Date(`${String(v).slice(0, 10)}T00:00:00.000Z`).toISOString() : undefined);
const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- Images ----------
const uploads = path.join(root, 'src/assets/uploads');
const assetCache = new Map();
const fakeHash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(40, '0');
async function imageField(file, alt) {
  const full = path.resolve(file.startsWith('/') ? file : path.join(uploads, file));
  if (!fs.existsSync(full)) throw new Error(`Image not found: ${full}`);
  let ref;
  if (dryRun) {
    ref = `image-${fakeHash(full)}-1600x1000-png`; // well-formed placeholder so previews can be rendered offline
  } else {
    if (!assetCache.has(full)) {
      const asset = await client.assets.upload('image', fs.createReadStream(full), { filename: path.basename(full) });
      assetCache.set(full, asset._id);
      console.log(`  uploaded ${path.basename(full)}`);
    }
    ref = assetCache.get(full);
  }
  return { _type: 'image', asset: { _type: 'reference', _ref: ref }, ...(alt ? { alt } : {}) };
}

// ---------- Build the documents ----------
const seed = JSON.parse(fs.readFileSync(path.join(here, 'seed-data.json'), 'utf8'));
const docs = [];

docs.push({
  _id: 'siteSettings',
  _type: 'siteSettings',
  name: seed.business.name,
  owner: seed.business.owner,
  email: seed.business.email,
  phone: seed.business.phone,
  location: seed.business.location,
  serviceArea: seed.business.serviceArea,
  areaServed: seed.business.areaServed,
  facebook: seed.business.facebook,
  facebookHandle: seed.business.facebookHandle,
  heroEyebrow: 'More than 20 years of experience',
  heroAccent: 'Affordable',
  heroTitle: 'Web Design',
  heroSubtitle: 'for Central Ohio Small Businesses',
  heroText: 'We craft beautiful, professional websites tailored for small businesses, churches, and nonprofits in Columbus and across Central Ohio. Get online with a stunning website that fits your budget and goals perfectly.',
  heroPoints: seed.heroPoints,
  aboutHeading: "Hi, I'm Rick Metzler",
  aboutParagraphs: [
    "I'm a Pickerington, Ohio resident where I've lived with my wife and 4 children for over 30 years. With more than 35 years experience as a computer programmer in Central Ohio's IT community, I've built a solid foundation in technology.",
    "Back in the mid-2000s, I picked up website building as a hobby—a side interest that grew into something much bigger. Soon, I was crafting professional sites for local churches, nonprofits, and small businesses throughout Ohio.",
    "If you're a small business owner, church leader, or nonprofit looking for a website but unsure where to begin, I'd love to chat and explore how I can help bring your vision to life.",
  ],
  aboutBadgeNumber: '35+',
  aboutBadgeLabel: 'years in IT',
  servicesHeading: 'Web design & hosting services in Central Ohio',
  servicesText: 'From first design to hosting and upkeep, we help Columbus-area small businesses, churches, and nonprofits look great online. Explore our full range of services designed to elevate your brand, enhance user experience, and drive measurable growth.',
  processHeading: 'How we work together',
  processText: "We've streamlined our process to be simple, transparent, and focused on delivering exceptional results that exceed your expectations.",
  projectsHeading: "Work we're proud of",
  projectsText: 'Take a look at some of our recent work for small businesses, churches, and nonprofits throughout Central Ohio and beyond.',
  testimonialsHeading: 'What our clients say',
  testimonialsText: "Don't just take our word for it. Here's what small businesses, churches, and nonprofits say about working with Dolphin Design Works.",
  contactHeading: 'Ready to start your project?',
  contactText: "Let's discuss how we can help bring your vision to life. Get in touch for a free consultation and detailed project estimate.",
  whyChooseHeading: 'Why choose Dolphin Design Works?',
  whyChoose: seed.whyChoose,
  processSteps: seed.processSteps.map((p, i) => ({ _key: `step${i + 1}`, _type: 'processStep', ...p })),
  seoTitle: seed.business.seoTitle,
  seoDescription: seed.business.seoDescription,
});

seed.services.forEach((s, i) => docs.push({ _id: `service-${slugify(s.title)}`, _type: 'service', title: s.title, text: s.text, icon: s.icon, order: (i + 1) * 10 }));
seed.testimonials.forEach((t, i) => docs.push({ _id: `testimonial-${slugify(t.name)}`, _type: 'testimonial', quote: t.quote, name: t.name, role: t.role, order: (i + 1) * 10 }));
for (const [i, p] of seed.projects.entries()) {
  docs.push({ _id: `project-${slugify(p.domain)}`, _type: 'project', name: p.name, domain: p.domain, order: (i + 1) * 10, image: await imageField(p.imageFile, `Homepage of the ${p.name} website`) });
}

const content = path.join(here, 'legacy-content');
for (const file of fs.readdirSync(path.join(content, 'blog')).filter((f) => /\.mdx?$/.test(f))) {
  const slug = file.replace(/\.mdx?$/, '');
  const { data, body } = readMarkdown(path.join(content, 'blog', file));
  const heroFile = data.heroImage ? path.basename(data.heroImage) : undefined; // file name inside src/assets/uploads
  docs.push({
    _id: `post-${slug}`,
    _type: 'post',
    title: data.title,
    slug: { _type: 'slug', current: slug },
    description: data.description,
    pubDate: isoDate(data.pubDate),
    ...(data.updatedDate ? { updatedDate: isoDate(data.updatedDate) } : {}),
    ...(heroFile ? { heroImage: await imageField(heroFile, data.heroAlt) } : {}),
    categories: data.categories ?? [],
    ...(data.wpId ? { wpId: data.wpId } : {}),
    body: markdownToBlocks(body),
  });
}
const pageIds = { 'privacy-policy': 3, 'terms-of-service': 373040 };
for (const file of fs.readdirSync(path.join(content, 'pages')).filter((f) => /\.mdx?$/.test(f))) {
  const slug = file.replace(/\.mdx?$/, '');
  const { data, body } = readMarkdown(path.join(content, 'pages', file));
  docs.push({
    _id: `page-${slug}`,
    _type: 'legalPage',
    title: data.title,
    slug: { _type: 'slug', current: slug },
    ...(data.seoTitle ? { seoTitle: data.seoTitle } : {}),
    description: data.description,
    ...(data.updatedDate ? { updatedDate: isoDate(data.updatedDate) } : {}),
    ...(pageIds[slug] ? { wpId: pageIds[slug] } : {}),
    body: markdownToBlocks(body),
  });
}

// ---------- Write ----------
if (dryRun) {
  const out = path.join(root, 'scripts', 'import-preview.ndjson');
  fs.writeFileSync(out, docs.map((d) => JSON.stringify(d)).join('\n') + '\n');
  const counts = docs.reduce((acc, d) => ((acc[d._type] = (acc[d._type] ?? 0) + 1), acc), {});
  console.log('Dry run complete. Nothing was uploaded.', counts);
  console.log(`Preview written to ${path.relative(root, out)}`);
} else {
  const tx = client.transaction();
  for (const d of docs) overwrite ? tx.createOrReplace(d) : tx.createIfNotExists(d);
  const result = await tx.commit();
  console.log(`${overwrite ? 'Created or replaced' : 'Created (skipping any that already exist)'} ${docs.length} documents.`);
  console.log('They are saved as published, so the site can read them straight away.');
  void result;
}
