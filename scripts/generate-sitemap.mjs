// Gera public/sitemap.xml com a home + todas as páginas /produto/ID lidas do Firestore (leitura pública via REST).
// Roda automaticamente antes do build ("prebuild"). Se a rede falhar, mantém o sitemap atual.
import { readFileSync, writeFileSync } from 'node:fs';

const SITE_URL = (process.env.SITE_URL || 'https://achados-cctech.vercel.app').replace(/\/$/, '');
const cfg = JSON.parse(readFileSync(new URL('../firebase-applet-config.json', import.meta.url), 'utf8'));
const base = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId || '(default)'}/documents/products`;
const keyParam = cfg.apiKey ? `&key=${cfg.apiKey}` : '';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function fetchIds() {
  const ids = [];
  let pageToken = '';
  do {
    const url = `${base}?pageSize=300&mask.fieldPaths=id&mask.fieldPaths=updatedAt${pageToken ? `&pageToken=${pageToken}` : ''}${keyParam}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Firestore REST ${res.status}`);
    const json = await res.json();
    for (const d of json.documents || []) ids.push(d.name.split('/').pop());
    pageToken = json.nextPageToken || '';
  } while (pageToken);
  return ids;
}

try {
  const ids = await fetchIds();
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...ids.map((id) => `  <url>\n    <loc>${esc(`${SITE_URL}/produto/${encodeURIComponent(id)}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`),
  ];
  writeFileSync(new URL('../public/sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  console.log(`sitemap.xml gerado com ${ids.length} produtos.`);
} catch (err) {
  console.warn('Sitemap não atualizado (mantendo o atual):', err.message);
}
