# Dolphin Design Works website (Astro)

The static [Astro](https://astro.build) rebuild of dolphindesignworks.com, migrated from WordPress/Divi.

## Content lives in Sanity

All editable content is in [Sanity](https://www.sanity.io) (project `czzrr1nb`, dataset `production`) and is edited at **https://dolphindesignworks.com/admin/**. Publishing in the Studio fires a webhook that triggers a Cloudflare rebuild, and the change is live in about a minute.

| In the Studio            | What it controls                                                        |
| ------------------------ | ----------------------------------------------------------------------- |
| Site settings            | Business details, homepage hero/about/section text, process steps, SEO  |
| Blog post                | Articles at `/<slug>/`, listed on `/blog-articles/` and in the RSS feed |
| Standalone page          | Privacy Policy, Terms of Service (also served at `/<slug>/`)            |
| Service / Portfolio project / Testimonial | Homepage cards, ordered by the "Display order" number |

Still in code: `src/data/site.ts` (site URL, Web3Forms key, analytics IDs, nav anchors), the hero and about photos, logos, and layout (`src/pages/index.astro`, `src/styles/global.css`).

- `src/lib/content.ts` is the only file that queries Sanity. If "Site settings" has not been published, the build fails on purpose so a broken deploy never replaces the live site.
- `src/sanity/schemaTypes/` defines the content types. `sanity.config.ts` configures the Studio, which is a client-side React page (`src/pages/admin/`) so the site stays static.
- `scripts/import-to-sanity.mjs` is the one-time import of the original content (`npm run import:sanity -- --dry-run` to test).

## Commands

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm install`     | Install dependencies (Node 22+)             |
| `npm run dev`     | Local dev server at http://localhost:4321 (Studio at /admin/) |
| `npm run build`   | Build the static site into `dist/` (reads content from Sanity) |
| `npm run preview` | Serve the built site locally                |

## Deploying

### Cloudflare (Workers)
The site is configured for Cloudflare in `wrangler.jsonc`. It serves the static `dist/` folder, with no server code.
1. In the Cloudflare dashboard, go to *Workers & Pages → Create → Import a repository* and pick this repo.
2. Project name: `dolphindesignworks` (must match `name` in `wrangler.jsonc`). Build command `npm run build`. Deploy command `npx wrangler deploy`.
3. Add the build variable `NODE_VERSION` = `22`, then click Deploy. Every push to `main` redeploys.
4. Contact form: get a free access key at web3forms.com (enter rick@dolphindesignworks.com and the key arrives by email). Paste it into `web3formsKey` in `src/data/site.ts`, then commit.
5. Domain: go to *Settings → Domains & Routes → Add → Custom domain* and enter `dolphindesignworks.com`. The domain's DNS must be on Cloudflare.

### Netlify
1. *Add new project → Import an existing project*, then pick this repo. The build settings are detected automatically.
2. Leave `web3formsKey` empty and Netlify Forms is used. Enable form detection and add an email notification under *Forms*. You can also use Web3Forms here.
3. Add the domain under *Domain management*.

### Vercel
Import the repo. Redirects are in `vercel.json`. Use a Web3Forms key for the form.

### Redirects
`public/_redirects` sends old WordPress URLs (`/feed/`, `/category/...`, `/blog/`) to their new pages with 301s. Cloudflare Pages and Netlify both read it. Old `/?p=123` short links are redirected by a small script on the homepage, so they work on any host.

## Analytics

Google Analytics 4 and the Meta Pixel load only after a visitor accepts the cookie banner (`src/components/Consent.astro`). The IDs are in `src/data/site.ts`.

## Before switching DNS

- Keep the WordPress site running until the new one is live and checked.
- Submit `https://dolphindesignworks.com/sitemap-index.xml` in Google Search Console after launch.
