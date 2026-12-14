import fs from 'node:fs';
import { absolute, site } from '../../site.mjs';

export function GET() {
  const source = fs.readFileSync('src/robots.txt', 'utf8');
  const sitemap = site.url ? `\nSitemap: ${absolute('/sitemap.xml')}\n` : '';
  return new Response(source + sitemap, { headers: { 'Content-Type': 'text/plain' } });
}
