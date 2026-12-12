// Settings that belong in code, not in the CMS: the site address, form and analytics keys, navigation anchors,
// and fallbacks. Everything an editor changes (business details, homepage copy, services, projects,
// testimonials, posts) lives in Sanity and is read through src/lib/content.ts.
export const siteConfig = {
  url: 'https://dolphindesignworks.com',
  // Contact form: Web3Forms access key (works on any host, e.g. Cloudflare). Leave empty to use Netlify Forms instead.
  web3formsKey: 'bd18ca71-39b9-4d38-9d58-f724c6936333',
  analytics: {
    ga4: 'G-LV537LZB1M',
    metaPixel: '965510615821434',
  },
};

// These point at section anchors on the homepage, so they follow the page layout rather than the content.
export const nav = [
  { label: 'About', href: '/#who' },
  { label: 'Services', href: '/#services' },
  { label: 'Process', href: '/#how' },
  { label: 'Work', href: '/#projects' },
  { label: 'Testimonials', href: '/#clients' },
];

export type IconName = 'code' | 'layout' | 'gem' | 'cart' | 'cloud' | 'chart' | 'pencil' | 'network' | 'rocket';
