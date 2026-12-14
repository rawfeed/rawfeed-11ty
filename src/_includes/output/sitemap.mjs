import { routes, absolute, escape } from '../../site.mjs';

export function GET() {
  const urls = routes.map(page => '<url><loc>' + escape(absolute(page.url)) + '</loc></url>').join('');
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>', {
    headers: { 'Content-Type': 'application/xml' },
  });
}
