// Old WordPress URLs -> new URLs (301), and security headers on server-rendered pages.
// (public/_redirects only applies to static files, so these live here now.)
import { defineMiddleware } from 'astro:middleware';

const exact: Record<string, string> = {
  '/feed': '/rss.xml',
  '/feed/': '/rss.xml',
  '/hero-header-v6-2/': '/',
  '/blog/': '/blog-articles/',
  '/wp-login.php': '/',
  '/sitemap-index.xml': '/sitemap.xml',
  '/wp-sitemap.xml': '/sitemap.xml',
};
const prefixes: [string, string][] = [
  ['/category/', '/blog-articles/'],
  ['/tag/', '/blog-articles/'],
  ['/author/', '/'],
  ['/wp-admin/', '/'],
];
// Old WordPress addresses with no replacement: answer 410 Gone so Google drops them for good
// (theme files, and a demo post that came with the old theme).
const gonePrefixes = ['/wp-content/', '/wp-includes/'];
const gone = new Set(['/innovative-techniques-in-todays-building-industry/']);
// WordPress short links: /?p=123 and /?page_id=123.
const legacyIds: Record<string, string> = {
  3: '/privacy-policy/',
  373040: '/terms-of-service/',
  373131: '/blog-articles/',
  373121: '/building-a-professional-small-business-website-in-ohio/',
  373117: '/the-critical-work-your-website-needs-after-the-launch/',
  373193: '/web-design-services-for-ohio-small-businesses/',
  373188: '/website-maintenance-services-a-practical-guide-for-small-businesses/',
};

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, searchParams } = context.url;
  if (!pathname.startsWith('/_emdash/')) {
    const id = pathname === '/' ? (searchParams.get('p') ?? searchParams.get('page_id')) : null;
    const target = exact[pathname] ?? prefixes.find(([p]) => pathname.startsWith(p))?.[1] ?? (id ? legacyIds[id] : undefined);
    if (target) return context.redirect(target, 301);
    if (gone.has(pathname) || gonePrefixes.some((p) => pathname.startsWith(p))) {
      return new Response('This page no longer exists.', { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
    }
    // WordPress per-post feeds (/some-post/feed/) -> the post itself; /comments/feed/ -> the site feed.
    const feed = /^\/(.+?)\/feed\/?$/.exec(pathname);
    if (feed) return context.redirect(feed[1] === 'comments' ? '/rss.xml' : `/${feed[1]}/`, 301);
    // Public pages always end in a slash (/privacy-policy/), like the old WordPress URLs.
    if (!pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(pathname) && !pathname.startsWith('/_')) {
      return context.redirect(pathname + '/' + context.url.search, 301);
    }
  }
  const response = await next();
  // Only HTML pages; some responses (images, proxied files) have read-only headers.
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  try {
    for (const [k, v] of Object.entries(securityHeaders)) if (!response.headers.has(k)) response.headers.set(k, v);
    return response;
  } catch {
    const copy = new Response(response.body, response);
    for (const [k, v] of Object.entries(securityHeaders)) if (!copy.headers.has(k)) copy.headers.set(k, v);
    return copy;
  }
});
