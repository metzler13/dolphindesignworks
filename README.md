# Dolphin Design Works website (Astro + EmDash)

dolphindesignworks.com, migrated from WordPress/Divi. Built with [Astro](https://astro.build) and
[EmDash](https://emdashcms.com), and hosted on a Cloudflare Worker with a D1 database and R2 for images.

## Editing content: the admin

Sign in at **https://dolphindesignworks.com/_emdash/admin/** with your passkey (Face ID, Touch ID or Windows Hello).

| In the admin | Changes |
| --- | --- |
| **Homepage & contact** | All homepage text: hero, about, services, process steps, section intros, "Why choose us", plus phone, email, location and Facebook (used in the header, footer and search-engine data) |
| **Projects** | "Work we're proud of": name, web address, screenshot, order |
| **Testimonials** | Client quotes and their order |
| **Blog posts** | Articles at `/<slug>/`, with a featured image, categories and an SEO panel |
| **Pages** | Privacy Policy, Terms of Service, and any new page (served at `/<slug>/`) |

Edit, then **Publish**. Changes appear on the site within seconds, because publishing clears the cached page.
The post list is at `/blog-articles/`, linked as **Blog** in the header menu.

## Changing code

Design, layout, new features and SEO markup are code. Change them in this repo and push to `main`,
and Cloudflare rebuilds and deploys. Content lives in the database, so editing files no longer changes
live text, posts or pages.

## Where things live

- `src/pages/index.astro`: homepage layout (text comes from EmDash).
- `src/pages/[slug].astro`: blog posts and pages. `src/pages/blog-articles/`: article list.
- `src/lib/cms.ts`: reads EmDash content. Falls back to `src/data/site.ts` if the database is empty.
- `src/data/site.ts`: site name, SEO defaults, Web3Forms key, analytics IDs, menu, and the fallback content.
- `src/middleware.ts`: old WordPress URL redirects, trailing slashes, security headers.
- `src/pages/sitemap.xml.ts`, `src/pages/rss.xml.ts`: sitemap and feed, built from EmDash content.
- `astro.config.mjs`: Astro + EmDash setup. `cloudflare.config.ts`: Worker, D1, R2 and cron settings.
- `seed/seed.json`: the content model and the starting content imported at first setup.
  `scripts/build-seed.mjs` generates it from `seed/source/` (the old Markdown) and `src/data/site.ts`.
  The seed only applies once, to a new database.

## Commands (Node 22.23+)

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local site and admin at http://localhost:4321 (local database in `.cloudflare/state`) |
| `npm run build` | Build the Worker |
| `npm run deploy` | Build and deploy with the Cloudflare CLI (`npx cf auth login` first) |
| `npm run seed:build` | Regenerate `seed/seed.json` |

Locally, open `http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin` to skip passkey
setup and load the starting content. That only works in `npm run dev`.

## Cloudflare settings

- Worker name `dolphindesignworks`. Build command `npm run build`. Deploy command `npx cf deploy --prebuilt`.
- The first deploy creates the D1 database `dolphindesignworks` and the R2 bucket `dolphindesignworks-media`.
- Secret `EMDASH_ENCRYPTION_KEY` (Worker > Settings > Variables and Secrets). Keep a private copy: losing
  it makes stored plugin secrets unreadable.
- Size: the Worker is about 2.6 MB compressed, under the free plan's 3 MB limit. Site import/export in the
  admin needs Workers Paid ($5/month).
- Backups: EmDash writes automatic JSON backups to the R2 bucket (`backups/`).

## Analytics and forms

GA4 and the Meta Pixel load only after a visitor accepts the cookie banner (`src/components/Consent.astro`).
The contact form posts to Web3Forms with hCaptcha (`src/components/ContactForm.astro`).

## Search Console

Submit `https://dolphindesignworks.com/sitemap.xml`.

## Importing articles from RankScore

Finished RankScore articles can be pulled in as EmDash drafts at **`/rankscore-import/`** (sign in to the admin first; editors and admins only).

- **API key:** generate one in RankScore under *Integrations → API*. Either paste it on the import screen (kept only in that browser), or add it to the Worker as a Cloudflare secret named `RANKSCORE_API_KEY` so every browser can use it.
- **Import as draft** copies the title, slug, meta description (into the SEO panel and the post summary), the article text with headings, lists, tables and links, and the hero image (into the media library, set as the featured image). Optionally pick a category first.
- Articles whose slug already exists show as **Imported**, so nothing is created twice.
- RankScore has no SEO title, so add one in the draft's SEO panel, check the text, then publish.
- Code: `src/lib/rankscore.ts` and `src/pages/rankscore-import/`.
