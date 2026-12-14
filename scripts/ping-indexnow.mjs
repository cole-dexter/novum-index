#!/usr/bin/env node
/**
 * Submits all canonical URLs from dist/sitemap.xml (or public/sitemap.xml)
 * to the open IndexNow endpoint (https://api.indexnow.org/indexnow), which notifies
 * Bing (powering ChatGPT Search web index & Microsoft Copilot), DuckDuckGo/Bing syndication,
 * Yandex, Seznam, Naver, and Yep immediately after deployment.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY, SITE_URL } from './generate-bot-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function pingIndexNow() {
  const sitemapPath = fs.existsSync(path.join(rootDir, 'dist', 'sitemap.xml'))
    ? path.join(rootDir, 'dist', 'sitemap.xml')
    : path.join(rootDir, 'public', 'sitemap.xml');

  if (!fs.existsSync(sitemapPath)) {
    throw new Error('sitemap.xml not found. Run `npm run build` first.');
  }

  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const payload = {
    host: 'novumindex.org',
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const bodyText = await res.text();
  console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted) ${bodyText}`.trim());
  if (res.status >= 400) {
    process.exitCode = 1;
  }
}

pingIndexNow();
