import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envFiles = ['.env', '.env.production'];
const env = { ...process.env };

for (const file of envFiles) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) continue;
  for (const raw of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const idx = line.indexOf('=');
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in env)) env[key] = value;
  }
}

const site = String(env.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
if (!env.VITE_SITE_URL) {
  console.warn('[seo] VITE_SITE_URL is not set; sitemap uses localhost. Set it on Render before production build.');
}

const routes = [
  '/', '/collections', '/about', '/contact', '/custom', '/faq', '/shipping-policy',
  '/returns-exchange', '/return-refund-policy', '/track-order', '/jewellery-care', '/size-guide',
  '/our-story', '/terms', '/terms-and-conditions', '/privacy-policy'
];
const now = new Date().toISOString().slice(0, 10);
const urls = routes.map((route) => `  <url><loc>${site}${route}</loc><lastmod>${now}</lastmod></url>`).join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nDisallow: /cart\nDisallow: /login\nDisallow: /register\n\nSitemap: ${site}/sitemap.xml\n`;
fs.writeFileSync(path.join(root, 'public', 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(root, 'public', 'robots.txt'), robots);
console.log(`[seo] generated sitemap.xml and robots.txt for ${site}`);
