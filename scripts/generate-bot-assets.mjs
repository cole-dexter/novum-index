/**
 * Generates zero-JavaScript static HTML, Topic & Question Hubs, Markdown, LLMs.txt,
 * OpenAPI, Atom feed, Sitemap, Robots.txt, IndexNow key, Web App Manifest, and
 * pre-computed model analytics JSON for search engines, LLM chat search retrievers
 * (ChatGPT Search, Perplexity, Claude, Google AI Overviews), RAG indexers, and researchers:
 *
 *   - public/ai.html                  Complete zero-JS static HTML AI & Bot Edition
 *   - public/topics.html              Directory of 10 high-intent AI-for-science topic guides
 *   - public/topics/<slug>.html/.md   10 query-targeted Topic & Question Hub pages (+ FAQPage JSON-LD)
 *   - public/entries/<id>.html/.md    517 standalone zero-JS HTML & Markdown breakthrough dossiers
 *   - public/llms.txt                 Compact llmstxt.org Markdown index of the entire corpus
 *   - public/llms-full.txt            Complete single-file Markdown dump of all breakthroughs & audits
 *   - public/data/models.json         Pre-computed AI model family, model, architecture & lab rankings
 *   - public/data/audits.json         Standalone companion audit campaigns JSON
 *   - public/data/schema.json         JSON Schema (2020-12) served at its canonical $id URL
 *   - public/openapi.json             OpenAPI 3.1.0 specification for tool-using AI agents
 *   - public/feed.xml                 Atom 1.0 XML feed of latest breakthroughs
 *   - public/sitemap.xml              XML sitemap covering all canonical HTML, topic & per-entry URLs
 *   - public/robots.txt               Crawler-friendly robots policy welcoming search & AI bots
 *   - public/manifest.webmanifest     Web App Manifest for brand & mobile indexing signals
 *   - public/<INDEXNOW_KEY>.txt       IndexNow instant search-engine verification key
 *   - public/_headers                 Cloudflare CORS, MIME, and HTTP Link discovery headers
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  DIMENSIONS,
  WEIGHT_PRESETS,
  escapeHtml,
  formatDate,
  rankBreakthroughs,
} from '../src/scoring.js';
import {
  aggregateModelRankings,
  computeParadigmComparison,
  formatVolume,
} from '../src/modelAnalytics.js';
import { buildTopicsPages } from './topic-hubs.mjs';

export const SITE_URL = 'https://novumindex.org';
export const REPO_URL = 'https://github.com/cole-dexter/novum-index';
export const INDEXNOW_KEY = 'd84f92a1c73e4b509a6e1f2c8d4b7e3a';

const DISCIPLINE_TOPIC_MAP = {
  Mathematics: { slug: 'math-problems-solved-by-ai', label: 'Math Problems Solved by AI' },
  'Computer Science & AI': { slug: 'lean-formal-verification-ai-proofs', label: 'Formal Verification & CS Proofs' },
  'Physics & Quantum': { slug: 'ai-physics-quantum-computing', label: 'AI in Physics & Quantum' },
  'Biology & Medicine': { slug: 'ai-biology-medicine-protein-design', label: 'AI in Biology & Medicine' },
  'Chemistry & Materials': { slug: 'ai-chemistry-materials-discovery', label: 'AI in Chemistry & Materials' },
};

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function yamlQuote(str) {
  return JSON.stringify(String(str ?? ''));
}

export const BOT_PAGE_STYLES = `
  :root {
    color-scheme: light dark;
    --bg: #f7f4ee;
    --surface: #ffffff;
    --surface-alt: #efeae0;
    --ink: #1a1815;
    --ink-sec: #4a453d;
    --ink-muted: #6e675c;
    --border: #dcd5c7;
    --accent: #1e4b8f;
    --verified: #0f766e;
    --warm: #9a4a17;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #111214;
      --surface: #181a1e;
      --surface-alt: #202329;
      --ink: #ece8df;
      --ink-sec: #bab3a6;
      --ink-muted: #8c8578;
      --border: #2c3038;
      --accent: #7aa7eb;
      --verified: #4fd1c5;
      --warm: #f0a26b;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 15px;
    line-height: 1.6;
  }
  .wrap {
    max-width: 1080px;
    margin: 0 auto;
    padding: 1.75rem 1.25rem 4rem;
  }
  header.top {
    border-bottom: 1px solid var(--border);
    padding-bottom: 1.25rem;
    margin-bottom: 1.75rem;
  }
  .eyebrow {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.76rem;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--ink-muted);
    margin: 0 0 0.4rem;
  }
  h1 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 2rem;
    line-height: 1.2;
    margin: 0 0 0.6rem;
    font-weight: 600;
  }
  h2 {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 1.38rem;
    margin: 2.25rem 0 0.65rem;
    padding-top: 1rem;
    border-top: 1px solid var(--border);
  }
  h3 {
    font-size: 1.05rem;
    margin: 1rem 0 0.35rem;
  }
  p { margin: 0.45rem 0 0.8rem; color: var(--ink-sec); }
  a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
  a:hover { opacity: 0.85; }
  code, .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.86em;
  }
  code {
    background: var(--surface-alt);
    padding: 0.12rem 0.35rem;
    border-radius: 4px;
  }
  .nav-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 0.75rem;
    margin-top: 0.75rem;
    font-size: 0.88rem;
  }
  .btn-link {
    display: inline-block;
    padding: 0.32rem 0.7rem;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface);
    text-decoration: none;
    font-weight: 500;
    font-size: 0.84rem;
  }
  .btn-link--primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    .btn-link--primary { color: #0e1116; }
  }
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 0.75rem;
    margin: 1rem 0 1.5rem;
  }
  .stat-box {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.75rem 0.9rem;
  }
  .stat-val {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--ink);
  }
  .stat-lbl {
    font-size: 0.78rem;
    color: var(--ink-muted);
  }
  .table-scroll {
    overflow-x: auto;
    margin: 0.75rem 0 1.25rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.86rem;
  }
  th, td {
    text-align: left;
    padding: 0.52rem 0.7rem;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
  }
  th {
    background: var(--surface-alt);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--ink-sec);
  }
  tr:last-child td { border-bottom: none; }
  .entry-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 1rem 1.15rem;
    margin-bottom: 0.85rem;
  }
  .entry-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.35rem 0.8rem;
    align-items: baseline;
  }
  .entry-meta {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.76rem;
    color: var(--ink-muted);
    margin: 0.25rem 0 0.5rem;
  }
  .badge {
    display: inline-block;
    padding: 0.1rem 0.42rem;
    border-radius: 4px;
    background: var(--surface-alt);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.74rem;
    color: var(--ink-sec);
  }
  .badge--verified { color: var(--verified); font-weight: 600; }
  .entry-links {
    font-size: 0.8rem;
    margin-top: 0.55rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 0.9rem;
  }
  dl.kv {
    display: grid;
    grid-template-columns: minmax(140px, 200px) 1fr;
    gap: 0.35rem 1rem;
    margin: 0.75rem 0;
    font-size: 0.88rem;
  }
  dl.kv dt {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.78rem;
    color: var(--ink-muted);
  }
  dl.kv dd { margin: 0; color: var(--ink); }
  footer.foot {
    margin-top: 3rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--border);
    font-size: 0.82rem;
    color: var(--ink-muted);
  }
`;

export function computeCorpusStats(ranked) {
  const openProblems = ranked.filter((b) => typeof b.yearsUnsolved === 'number' && b.yearsUnsolved > 0);
  const totalYearsUnsolved = openProblems.reduce((s, b) => s + b.yearsUnsolved, 0);
  const anchors = ranked.filter((b) => b.isAnchor);

  const byDiscipline = {};
  const byVerification = {};
  const byParadigm = {};
  const byRole = {};

  for (const b of ranked) {
    byDiscipline[b.discipline] = (byDiscipline[b.discipline] || 0) + 1;
    byVerification[b.verificationStatus] = (byVerification[b.verificationStatus] || 0) + 1;
    byParadigm[b.aiParadigm] = (byParadigm[b.aiParadigm] || 0) + 1;
    byRole[b.aiRole] = (byRole[b.aiRole] || 0) + 1;
  }

  const dates = ranked.map((b) => b.date).sort();
  return {
    total: ranked.length,
    minDate: dates[0] || '1969-01-01',
    maxDate: dates[dates.length - 1] || '2026-12-14',
    openProblemsCount: openProblems.length,
    totalYearsUnsolved,
    anchorsCount: anchors.length,
    byDiscipline,
    byVerification,
    byParadigm,
    byRole,
  };
}

function getRelatedEntries(item, ranked, limit = 6) {
  const sameDiscipline = [];
  for (const candidate of ranked) {
    if (candidate.id === item.id) continue;
    let score = 0;
    if (candidate.discipline === item.discipline) score += 4;
    for (const sf of candidate.subfields || []) {
      if (item.subfields?.includes(sf)) score += 3;
    }
    if (candidate.aiParadigm === item.aiParadigm) score += 1;
    if (candidate.verificationStatus === item.verificationStatus) score += 1;
    if (score >= 4) {
      sameDiscipline.push({ candidate, score });
    }
  }
  sameDiscipline.sort((a, b) => b.score - a.score || b.candidate.compositeScore - a.candidate.compositeScore);
  return sameDiscipline.slice(0, limit).map((x) => x.candidate);
}

function buildEntryMarkdown(item, enabledByIds, idToItem) {
  const lines = [
    '---',
    `id: ${yamlQuote(item.id)}`,
    `title: ${yamlQuote(item.title)}`,
    `shortTitle: ${yamlQuote(item.shortTitle)}`,
    `date: ${yamlQuote(item.date)}`,
    `rank: ${item.rank}`,
    `compositeScore: ${item.compositeScore}`,
    `discipline: ${yamlQuote(item.discipline)}`,
    `subfields: [${item.subfields.map(yamlQuote).join(', ')}]`,
    `aiRole: ${yamlQuote(item.aiRole)}`,
    `aiParadigm: ${yamlQuote(item.aiParadigm)}`,
    `aiSystem: ${yamlQuote(item.aiSystem)}`,
    `verificationStatus: ${yamlQuote(item.verificationStatus)}`,
    `yearsUnsolved: ${item.yearsUnsolved ?? 'null'}`,
    `aiTimeToSolve: ${item.aiTimeToSolve ? yamlQuote(item.aiTimeToSolve) : 'null'}`,
    `isAnchor: ${Boolean(item.isAnchor)}`,
    `canonicalUrl: ${yamlQuote(`${SITE_URL}/entries/${item.id}`)}`,
    `interactiveUrl: ${yamlQuote(`${SITE_URL}/#breakthrough/${item.id}`)}`,
    `jsonUrl: ${yamlQuote(`${SITE_URL}/data/dossiers/${item.id}.json`)}`,
    '---',
    '',
    `# ${item.title}`,
    '',
    `> **Key Takeaway (Novum Index #${item.rank}, Score ${item.compositeScore.toFixed(1)}/100):** ${item.whyItMatters}`,
    '',
    `- **Rank & Composite Impact Score:** #${item.rank} (${item.compositeScore.toFixed(1)} / 100 under Editorial Default weights 35/25/20/20)`,
    `- **Date:** ${item.date} (${formatDate(item.date)})`,
    `- **Discipline:** ${item.discipline} (${item.subfields.join(', ')})`,
    `- **AI System:** ${item.aiSystem} (${item.aiRole} · ${item.aiParadigm})`,
    `- **Verification Tier:** ${item.verificationStatus}${item.isAnchor ? ' · Historical Calibration Anchor' : ''}`,
  ];

  if (item.yearsUnsolved != null) {
    lines.push(`- **Years Unsolved Prior to Resolution:** ${item.yearsUnsolved} years`);
  }
  if (item.aiTimeToSolve) {
    lines.push(`- **Documented AI / Human-AI Solve Time:** ${item.aiTimeToSolve}`);
  }
  lines.push(`- **Contributors:** ${item.contributors.join(', ')}`);
  lines.push(`- **Institutions:** ${item.institutions.join(', ')}`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(item.summary);
  lines.push('');
  lines.push('## Technical Highlights');
  lines.push('');
  for (const h of item.technicalHighlights || []) {
    lines.push(`- ${h}`);
  }
  lines.push('');
  lines.push('## Verification Notes & Caveats');
  lines.push('');
  lines.push(item.caveats || 'None documented.');
  lines.push('');
  lines.push('## Four-Axis Impact Score Breakdown');
  lines.push('');
  lines.push('| Dimension | Score | Default Weight | Rationale |');
  lines.push('| :--- | :---: | :---: | :--- |');
  lines.push(`| Foundational Depth | ${item.scores.foundational} | 35% | ${item.scoreRationale.foundational} |`);
  lines.push(`| Cross-Field Ripple | ${item.scores.ripple} | 25% | ${item.scoreRationale.ripple} |`);
  lines.push(`| Verification & Rigor | ${item.scores.verification} | 20% | ${item.scoreRationale.verification} |`);
  lines.push(`| Discovery Velocity | ${item.scores.velocity} | 20% | ${item.scoreRationale.velocity} |`);

  const enablesList = (item.enables || []).filter((id) => idToItem.has(id));
  if (enabledByIds.length > 0 || enablesList.length > 0) {
    lines.push('');
    lines.push('## Scientific Lineage (Catalyst Graph)');
    lines.push('');
    if (enabledByIds.length > 0) {
      lines.push('### Enabled By (Upstream Catalysts)');
      for (const upId of enabledByIds) {
        const up = idToItem.get(upId);
        if (up) {
          lines.push(`- [${up.title} (${up.date.slice(0, 4)})](${SITE_URL}/entries/${up.id}.md)`);
        }
      }
    }
    if (enablesList.length > 0) {
      lines.push('### Enables (Downstream Breakthroughs)');
      for (const downId of enablesList) {
        const down = idToItem.get(downId);
        if (down) {
          lines.push(`- [${down.title} (${down.date.slice(0, 4)})](${SITE_URL}/entries/${down.id}.md)`);
        }
      }
    }
  }

  lines.push('');
  lines.push('## Primary Sources');
  lines.push('');
  for (const src of item.sources || []) {
    lines.push(`- [${src.label}](${src.url}) (\`${src.type}\`)`);
  }
  lines.push('');
  lines.push('---');
  lines.push(`*Citation: Novum Index (${SITE_URL}/entries/${item.id}) — Open-source MIT ledger of AI-enabled scientific breakthroughs. Full index: [llms.txt](${SITE_URL}/llms.txt) | [Topic Guides](${SITE_URL}/topics) | [Static HTML AI Index](${SITE_URL}/ai)*`);
  lines.push('');
  return lines.join('\n');
}

function buildEntryHtml(item, enabledByIds, idToItem, ranked, lastUpdated) {
  const canonicalUrl = `${SITE_URL}/entries/${item.id}`;
  const topicHub = DISCIPLINE_TOPIC_MAP[item.discipline] || {
    slug: 'autonomous-ai-scientific-discoveries',
    label: item.discipline,
  };
  const related = getRelatedEntries(item, ranked, 6);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Novum Index', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: topicHub.label, item: `${SITE_URL}/topics/${topicHub.slug}` },
          { '@type': 'ListItem', position: 3, name: item.shortTitle || item.title, item: canonicalUrl },
        ],
      },
      {
        '@type': 'ScholarlyArticle',
        '@id': canonicalUrl,
        url: canonicalUrl,
        headline: item.title,
        alternativeHeadline: item.shortTitle,
        datePublished: item.date,
        dateModified: lastUpdated,
        about: [item.discipline, ...item.subfields],
        keywords: [
          item.discipline,
          ...item.subfields,
          item.aiParadigm,
          item.aiRole,
          item.aiSystem,
          item.verificationStatus,
        ].join(', '),
        description: item.whyItMatters,
        abstract: item.summary,
        author: item.contributors.map((name) => ({ '@type': 'Person', name })),
        sourceOrganization: item.institutions.map((name) => ({ '@type': 'Organization', name })),
        publisher: { '@type': 'Organization', name: 'Novum Index', url: SITE_URL },
        isPartOf: {
          '@type': 'Dataset',
          name: 'Novum Index — AI-Enabled Scientific Breakthroughs (1969–2026)',
          url: SITE_URL,
        },
        citation: (item.sources || []).map((s) => s.url),
        sameAs: (item.sources || []).map((s) => s.url),
      },
    ],
  };

  const enablesList = (item.enables || []).filter((id) => idToItem.has(id));
  const seoTitle = `${item.title} (${item.date.slice(0, 4)}) — AI Breakthrough Analysis | Novum Index`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(seoTitle)}</title>
  <meta name="description" content="${escapeHtml(item.whyItMatters)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="alternate" type="text/markdown" title="Markdown Dossier" href="${SITE_URL}/entries/${escapeHtml(item.id)}.md" />
  <link rel="alternate" type="application/json" title="JSON Dossier" href="${SITE_URL}/data/dossiers/${escapeHtml(item.id)}.json" />
  <link rel="alternate" type="text/markdown" title="Novum Index LLMs.txt" href="${SITE_URL}/llms.txt" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(item.title)} — Novum Index (#${item.rank})" />
  <meta property="og:description" content="${escapeHtml(item.whyItMatters)}" />
  <meta property="og:image" content="${SITE_URL}/og-card.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(item.title)} — Novum Index" />
  <meta name="twitter:description" content="${escapeHtml(item.whyItMatters)}" />
  <meta name="twitter:image" content="${SITE_URL}/og-card.jpg" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>${BOT_PAGE_STYLES}</style>
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/<\//g, '<\\/')}</script>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <nav class="eyebrow" aria-label="Breadcrumb">
        <a href="/">Novum Index</a> / <a href="/topics/${encodeURIComponent(topicHub.slug)}">${escapeHtml(topicHub.label)}</a> / <span>Rank #${item.rank} (${item.compositeScore.toFixed(1)}/100)</span>
      </nav>
      <h1>${escapeHtml(item.title)}</h1>
      <div class="entry-card" style="margin-top:0.75rem;border-left:3px solid var(--accent);">
        <div class="eyebrow" style="margin-bottom:0.2rem;">Key Takeaway · ${escapeHtml(item.verificationStatus)} · ${escapeHtml(formatDate(item.date))}</div>
        <p style="margin:0;color:var(--ink);"><strong>Why It Matters:</strong> ${escapeHtml(item.whyItMatters)}</p>
      </div>
      <nav class="nav-links" aria-label="Dossier navigation">
        <a class="btn-link btn-link--primary" href="/#breakthrough/${encodeURIComponent(item.id)}">Open in Interactive Novum Index →</a>
        <a class="btn-link" href="/topics/${encodeURIComponent(topicHub.slug)}">More in ${escapeHtml(topicHub.label)}</a>
        <a class="btn-link" href="/ai">All ${ranked.length} Breakthroughs</a>
        <a class="btn-link" href="/entries/${encodeURIComponent(item.id)}.md">Raw Markdown (.md)</a>
        <a class="btn-link" href="/data/dossiers/${encodeURIComponent(item.id)}.json">Raw JSON (.json)</a>
      </nav>
    </header>

    <main>
      <article itemscope itemtype="https://schema.org/ScholarlyArticle">
        <dl class="kv">
          <dt>Entry ID</dt>
          <dd><code>${escapeHtml(item.id)}</code></dd>
          <dt>Date</dt>
          <dd><time datetime="${escapeHtml(item.date)}" itemprop="datePublished">${escapeHtml(item.date)}</time> (${escapeHtml(formatDate(item.date))})</dd>
          <dt>Composite Impact</dt>
          <dd class="mono"><strong>${item.compositeScore.toFixed(1)}</strong> / 100 (Global Rank #${item.rank} of ${ranked.length})</dd>
          <dt>Discipline &amp; Subfields</dt>
          <dd>${escapeHtml(item.discipline)} — ${escapeHtml(item.subfields.join(', '))}</dd>
          <dt>AI System</dt>
          <dd>${escapeHtml(item.aiSystem)}</dd>
          <dt>AI Role &amp; Paradigm</dt>
          <dd>${escapeHtml(item.aiRole)} · ${escapeHtml(item.aiParadigm)}${item.isAnchor ? ' · <em>Historical Calibration Anchor</em>' : ''}</dd>
          <dt>Verification Status</dt>
          <dd><span class="badge ${item.verificationStatus === 'Formally Verified' ? 'badge--verified' : ''}">${escapeHtml(item.verificationStatus)}</span></dd>
          ${item.yearsUnsolved != null ? `<dt>Years Unsolved</dt><dd class="mono">${item.yearsUnsolved} years prior to resolution</dd>` : ''}
          ${item.aiTimeToSolve ? `<dt>AI Solve Time</dt><dd class="mono">${escapeHtml(item.aiTimeToSolve)}</dd>` : ''}
          <dt>Contributors</dt>
          <dd>${escapeHtml(item.contributors.join(', '))}</dd>
          <dt>Institutions</dt>
          <dd>${escapeHtml(item.institutions.join(', '))}</dd>
        </dl>

        <h2>Summary</h2>
        <p itemprop="abstract">${escapeHtml(item.summary)}</p>

        <h2>Technical Highlights</h2>
        <ul>
          ${(item.technicalHighlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('\n          ')}
        </ul>

        <h2>Verification Notes &amp; Caveats</h2>
        <p>${escapeHtml(item.caveats || 'None documented.')}</p>

        <h2>Four-Axis Impact Score &amp; Rationales</h2>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dimension</th>
                <th>Score</th>
                <th>Default Weight</th>
                <th>Editorial Rationale</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Foundational Depth</strong></td>
                <td class="mono">${item.scores.foundational}</td>
                <td class="mono">35%</td>
                <td>${escapeHtml(item.scoreRationale.foundational)}</td>
              </tr>
              <tr>
                <td><strong>Cross-Field Ripple</strong></td>
                <td class="mono">${item.scores.ripple}</td>
                <td class="mono">25%</td>
                <td>${escapeHtml(item.scoreRationale.ripple)}</td>
              </tr>
              <tr>
                <td><strong>Verification &amp; Rigor</strong></td>
                <td class="mono">${item.scores.verification}</td>
                <td class="mono">20%</td>
                <td>${escapeHtml(item.scoreRationale.verification)}</td>
              </tr>
              <tr>
                <td><strong>Discovery Velocity</strong></td>
                <td class="mono">${item.scores.velocity}</td>
                <td class="mono">20%</td>
                <td>${escapeHtml(item.scoreRationale.velocity)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        ${
          enabledByIds.length > 0 || enablesList.length > 0
            ? `
        <h2>Scientific Lineage (Catalyst Graph)</h2>
        ${
          enabledByIds.length > 0
            ? `<h3>Enabled By (Upstream Catalysts)</h3>
        <ul>
          ${enabledByIds
            .map((upId) => {
              const up = idToItem.get(upId);
              return up
                ? `<li><a href="/entries/${encodeURIComponent(up.id)}">${escapeHtml(up.title)}</a> <span class="mono">(${escapeHtml(up.date)} · ${up.compositeScore.toFixed(1)})</span></li>`
                : '';
            })
            .join('\n          ')}
        </ul>`
            : ''
        }
        ${
          enablesList.length > 0
            ? `<h3>Enables (Downstream Breakthroughs)</h3>
        <ul>
          ${enablesList
            .map((downId) => {
              const down = idToItem.get(downId);
              return down
                ? `<li><a href="/entries/${encodeURIComponent(down.id)}">${escapeHtml(down.title)}</a> <span class="mono">(${escapeHtml(down.date)} · ${down.compositeScore.toFixed(1)})</span></li>`
                : '';
            })
            .join('\n          ')}
        </ul>`
            : ''
        }`
            : ''
        }

        <h2>Primary Verifiable Sources</h2>
        <ul>
          ${(item.sources || [])
            .map(
              (s) =>
                `<li><a href="${escapeHtml(s.url)}" rel="noopener noreferrer">${escapeHtml(s.label)}</a> <code class="mono">${escapeHtml(s.type)}</code></li>`
            )
            .join('\n          ')}
        </ul>

        ${
          related.length > 0
            ? `
        <h2>Related Breakthroughs in ${escapeHtml(item.discipline)}</h2>
        <ul>
          ${related
            .map(
              (rel) =>
                `<li><a href="/entries/${encodeURIComponent(rel.id)}"><strong>${escapeHtml(rel.title)}</strong></a> <span class="mono">(${escapeHtml(rel.date)} · Score ${rel.compositeScore.toFixed(1)} · ${escapeHtml(rel.verificationStatus)})</span> — ${escapeHtml(rel.whyItMatters)}</li>`
            )
            .join('\n          ')}
        </ul>`
            : ''
        }

        <h2>How to Cite This Dossier</h2>
        <p class="mono" style="font-size:0.81rem;background:var(--surface);padding:0.7rem 0.85rem;border:1px solid var(--border);border-radius:6px;">
          Novum Index (${lastUpdated.slice(0, 4)}). "${escapeHtml(item.title)} (${escapeHtml(item.date)})." Impact Score ${item.compositeScore.toFixed(1)}/100, Rank #${item.rank}. Retrieved from ${escapeHtml(canonicalUrl)}
        </p>
      </article>
    </main>

    <footer class="foot">
      <strong>Novum Index</strong> · Open-source AI-for-science ledger (MIT License) · Edition ${escapeHtml(lastUpdated)} ·
      <a href="/">Interactive Suite</a> ·
      <a href="/topics">Topic Guides</a> ·
      <a href="/models">AI Systems</a> ·
      <a href="/methodology">Methodology</a> ·
      <a href="/ai">AI / Bot Index</a> ·
      <a href="/llms.txt">llms.txt</a> ·
      <a href="/data/breakthroughs.json">Full JSON</a>
    </footer>
  </div>
</body>
</html>
`;
}

function buildLlmsTxt({ meta, ranked, stats, topFamilies, topLabs, audits, topics }) {
  const lines = [
    '# Novum Index',
    '',
    `> Novum Index (${SITE_URL}) is an open-source (MIT), primary-source-verified ledger, impact ranking, and scientific cartography of ${stats.total} AI-assisted and autonomous AI breakthroughs across Mathematics, Computer Science & AI, Physics & Quantum, Biology & Medicine, and Chemistry & Materials (${stats.minDate.slice(0, 4)}–${stats.maxDate.slice(0, 4)}; updated ${meta.lastUpdated}). It tracks ${stats.openProblemsCount} cracked open problems (${stats.totalYearsUnsolved.toLocaleString('en-US')} cumulative years unsolved), ${stats.byVerification['Formally Verified'] || 0} formally verified proofs, ${stats.anchorsCount} historical calibration anchors, and ${audits.length} companion AI literature & formal-verifier audit campaigns.`,
    '',
    '## Curated Topic & Question Trackers (Citation-Ready Digests)',
    '',
    `- [All Topic Trackers Directory](${SITE_URL}/topics): Overview of all 10 high-intent AI-for-science research guides.`,
    ...topics.map(
      (t) =>
        `- [${t.shortTitle} (${t.entries.length} entries)](${SITE_URL}/topics/${t.slug}) ([Markdown](${SITE_URL}/topics/${t.slug}.md)): ${t.metaDescription}`
    ),
    '',
    '## Quick Start for AI Agents, Crawlers & Researchers',
    '',
    '- Prefer zero-JavaScript or structured endpoints below when indexing, answering questions, or performing RAG—the main homepage (`/`) is an interactive client-side visualization app (with pre-rendered HTML), whereas `/ai`, `/topics/*`, `/llms.txt`, `/llms-full.txt`, `/entries/<id>.md`, and `/data/*.json` require zero JavaScript.',
    `- [AI & Bot Static HTML Edition](${SITE_URL}/ai): Complete zero-JS semantic HTML catalog of all ${stats.total} breakthroughs, model rankings, and audits.`,
    `- [Complete Single-File Markdown Corpus (llms-full.txt)](${SITE_URL}/llms-full.txt): Full summaries, technical highlights, caveats, 4-axis score rationales, and primary source URLs for every breakthrough and audit.`,
    `- [Full Breakthroughs & Audits JSON](${SITE_URL}/data/breakthroughs.json): Single-file MIT open-data snapshot containing all fields.`,
    `- [Lightweight Index JSON](${SITE_URL}/data/index.json): Compact catalog of all ${stats.total} breakthroughs + ${audits.length} audits.`,
    `- [Pre-Computed AI Systems & Labs Rankings JSON](${SITE_URL}/data/models.json): Aggregated impact rankings by model family, specific model, architecture class, and research lab.`,
    `- [Companion Literature & Verifier Audits JSON](${SITE_URL}/data/audits.json): Structured 3-stage audit funnels (scanned, AI-flagged, human-confirmed).`,
    `- [JSON Schema (Draft 2020-12)](${SITE_URL}/data/schema.json): Validation schema governing every entry.`,
    `- [OpenAPI 3.1 Specification](${SITE_URL}/openapi.json): Machine-readable API description for tool-calling agents.`,
    `- [Atom 1.0 XML Feed](${SITE_URL}/feed.xml): Latest 60 indexed breakthroughs.`,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Complete list of canonical HTML, topic, and dossier URLs.`,
    '',
    '## Scoring Methodology (4-Axis Composite Impact, 0–100)',
    '',
    'Composite Impact = `(0.35 * foundational + 0.25 * ripple + 0.20 * verification + 0.20 * velocity)` under Editorial Default weights:',
    ...DIMENSIONS.map((d) => `- **${d.label} (\`${d.key}\`, ${meta.defaultWeights[d.key]}%)**: ${d.description}`),
    '',
    '### Corpus Breakdown',
    `- **By Discipline:** ${Object.entries(stats.byDiscipline).map(([k, v]) => `${k}: ${v}`).join(' | ')}`,
    `- **By Verification Tier:** ${Object.entries(stats.byVerification).map(([k, v]) => `${k}: ${v}`).join(' | ')}`,
    `- **By AI Paradigm:** ${Object.entries(stats.byParadigm).map(([k, v]) => `${k}: ${v}`).join(' | ')}`,
    `- **By AI Role:** ${Object.entries(stats.byRole).map(([k, v]) => `${k}: ${v}`).join(' | ')}`,
    '',
    '## Top 20 AI Model Families (Fractional Attribution, Editorial Default)',
    '',
    ...topFamilies.slice(0, 20).map(
      (r) =>
        `- **#${r.rank} ${r.name}** (${r.primaryLab} · ${r.dominantArchitecture}): Cumulative Impact **${r.cumulativeImpact.toFixed(1)}** | Fractional Volume **${formatVolume(r.volume)}** (${r.rawCount} entries) | Avg **${r.avgImpact.toFixed(1)}** | Peak **${r.peakImpact.toFixed(1)}** | Verified **${r.verifiedRate}%** | Autonomous **${r.autonomousRate}%**`
    ),
    '',
    '## Top 15 Research Labs & Institutions (AI System Attribution)',
    '',
    ...topLabs.slice(0, 15).map(
      (r) =>
        `- **#${r.rank} ${r.name}**: Cumulative Impact **${r.cumulativeImpact.toFixed(1)}** | Fractional Volume **${formatVolume(r.volume)}** (${r.rawCount} entries) | Avg **${r.avgImpact.toFixed(1)}** | Verified **${r.verifiedRate}%**`
    ),
    '',
    `## Companion Ledger: ${audits.length} AI Literature & Formal-Verifier Audits`,
    '',
    ...audits.map(
      (a) =>
        `- **[${a.title}](${a.sourceUrl})** (${a.date} · ${a.category} · ${a.aiSystem}): Scanned ${a.scannedCount ?? 'N/A'} ${a.unitLabel}, Confirmed Errors: ${a.confirmedErrors ?? 'N/A'} — Verdict: *${a.errorVerdict}*. ${a.summary} Caveat: ${a.caveat}`
    ),
    '',
    `## Complete Ranked Breakthrough Directory (${stats.total} Entries)`,
    '',
    'Each entry links to its standalone Markdown dossier (`/entries/<id>.md`); omit `.md` (`/entries/<id>`) for canonical HTML or `/data/dossiers/<id>.json` for JSON:',
    '',
  ];

  for (const b of ranked) {
    const openTag = b.yearsUnsolved ? ` | ${b.yearsUnsolved}y open` : '';
    const timeTag = b.aiTimeToSolve ? ` → ${b.aiTimeToSolve}` : '';
    lines.push(
      `- [#${b.rank} (${b.compositeScore.toFixed(1)}) ${b.title}](${SITE_URL}/entries/${b.id}.md) [${b.date} | ${b.discipline} | ${b.aiSystem} | ${b.aiRole} | ${b.verificationStatus}${openTag}${timeTag}]: ${b.whyItMatters}`
    );
  }

  lines.push('');
  return lines.join('\n');
}

function buildLlmsFullTxt({ meta, ranked, stats, topFamilies, topLabs, paradigmRows, audits, enabledByMap, idToItem }) {
  const header = [
    '# Novum Index — Complete Full-Text Corpus (llms-full.txt)',
    '',
    `> Edition ${meta.lastUpdated} | ${stats.total} Verified AI-Enabled Scientific Breakthroughs (${stats.minDate.slice(0, 4)}–${stats.maxDate.slice(0, 4)}) + ${audits.length} Companion Literature & Verifier Audits | License: MIT | Source: ${SITE_URL} (${REPO_URL})`,
    '',
    '## Corpus Summary',
    '',
    `- **Total Breakthroughs:** ${stats.total} (${stats.anchorsCount} historical calibration anchors)`,
    `- **Open Problems Cracked:** ${stats.openProblemsCount} named open problems totaling ${stats.totalYearsUnsolved.toLocaleString('en-US')} cumulative human years unsolved`,
    `- **By Discipline:** ${Object.entries(stats.byDiscipline).map(([k, v]) => `${k}: ${v}`).join(', ')}`,
    `- **By Verification Status:** ${Object.entries(stats.byVerification).map(([k, v]) => `${k}: ${v}`).join(', ')}`,
    `- **By AI Paradigm:** ${paradigmRows.map((p) => `${p.key}: ${p.count} entries (Cum. Impact ${p.cumulativeImpact.toFixed(1)}, Avg ${p.avgImpact.toFixed(1)}, Verified ${p.verifiedRate}%, Autonomous ${p.autonomousRate}%)`).join(' | ')}`,
    `- **Weight Presets:** ${WEIGHT_PRESETS.map((p) => `${p.label} (${p.weights.foundational}/${p.weights.ripple}/${p.weights.verification}/${p.weights.velocity})`).join('; ')}`,
    '',
    '## Top 30 AI Model Families (Fractional Attribution)',
    '',
    '| Rank | Model Family | Primary Lab | Architecture | Cum. Impact | Frac. Vol | Raw | Avg | Peak | Verified % | Auto % | Yrs Open |',
    '| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
    ...topFamilies.slice(0, 30).map(
      (r) =>
        `| ${r.rank} | ${r.name} | ${r.primaryLab} | ${r.dominantArchitecture} | ${r.cumulativeImpact.toFixed(1)} | ${formatVolume(r.volume)} | ${r.rawCount} | ${r.avgImpact.toFixed(1)} | ${r.peakImpact.toFixed(1)} | ${r.verifiedRate}% | ${r.autonomousRate}% | ${r.yearsUnsolved} |`
    ),
    '',
    '## Top 20 Research Labs (AI System Attribution)',
    '',
    '| Rank | Lab / Organization | Cum. Impact | Frac. Vol | Raw | Avg | Verified % | Auto % |',
    '| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: |',
    ...topLabs.slice(0, 20).map(
      (r) =>
        `| ${r.rank} | ${r.name} | ${r.cumulativeImpact.toFixed(1)} | ${formatVolume(r.volume)} | ${r.rawCount} | ${r.avgImpact.toFixed(1)} | ${r.verifiedRate}% | ${r.autonomousRate}% |`
    ),
    '',
    `## Companion Ledger: ${audits.length} AI Literature & Formal-Verifier Audits`,
    '',
  ];

  for (const a of audits) {
    header.push(`### [Audit] ${a.title} (\`${a.id}\`)`);
    header.push(`- **Date:** ${a.date} | **Domain:** ${a.domain} | **Category:** ${a.category}`);
    header.push(`- **AI System:** ${a.aiSystem} | **Institutions:** ${(a.institutions || []).join(', ')}`);
    header.push(
      `- **Funnel (${a.unitLabel}):** Scanned: ${a.scannedCount ?? 'N/A'} | Formalized: ${a.formalizedCount ?? 'N/A'} | Flagged: ${a.flaggedCount ?? 'N/A'} | Confirmed Errors: ${a.confirmedErrors ?? 'N/A'} | Verdict: **${a.errorVerdict}**`
    );
    header.push(`- **Summary:** ${a.summary}`);
    header.push(`- **Caveat:** ${a.caveat}`);
    header.push(`- **Source:** [${a.sourceLabel}](${a.sourceUrl})`);
    header.push('');
  }

  header.push(`## Full Breakthrough Dossiers (${stats.total} Entries, Ranked by Composite Impact)`);
  header.push('');

  const entrySections = ranked.map((b) => {
    const enabledByIds = enabledByMap.get(b.id) || [];
    const enablesIds = (b.enables || []).filter((id) => idToItem.has(id));
    return [
      `### #${b.rank} [${b.compositeScore.toFixed(1)}] ${b.title} (\`${b.id}\`)`,
      `- **Date:** ${b.date} | **Discipline:** ${b.discipline} (${b.subfields.join(', ')})`,
      `- **AI System:** ${b.aiSystem} | **Role:** ${b.aiRole} | **Paradigm:** ${b.aiParadigm}${b.isAnchor ? ' | **Anchor:** true' : ''}`,
      `- **Verification:** ${b.verificationStatus}${b.yearsUnsolved != null ? ` | **Years Unsolved:** ${b.yearsUnsolved}` : ''}${b.aiTimeToSolve ? ` | **AI Time:** ${b.aiTimeToSolve}` : ''}`,
      `- **Scores:** Depth ${b.scores.foundational} · Ripple ${b.scores.ripple} · Rigor ${b.scores.verification} · Velocity ${b.scores.velocity}`,
      `- **Contributors:** ${b.contributors.join(', ')} | **Institutions:** ${b.institutions.join(', ')}`,
      `- **Why It Matters:** ${b.whyItMatters}`,
      `- **Summary:** ${b.summary}`,
      `- **Technical Highlights:** ${(b.technicalHighlights || []).join(' ; ')}`,
      `- **Caveats:** ${b.caveats || 'None documented.'}`,
      `- **Score Rationales:** Depth: ${b.scoreRationale.foundational} | Ripple: ${b.scoreRationale.ripple} | Rigor: ${b.scoreRationale.verification} | Velocity: ${b.scoreRationale.velocity}`,
      ...(enabledByIds.length ? [`- **Enabled By:** ${enabledByIds.join(', ')}`] : []),
      ...(enablesIds.length ? [`- **Enables:** ${enablesIds.join(', ')}`] : []),
      `- **Sources:** ${(b.sources || []).map((s) => `[${s.label}](${s.url}) (${s.type})`).join(' | ')}`,
      `- **URLs:** [HTML](${SITE_URL}/entries/${b.id}) | [Markdown](${SITE_URL}/entries/${b.id}.md) | [JSON](${SITE_URL}/data/dossiers/${b.id}.json)`,
      '',
    ].join('\n');
  });

  return header.join('\n') + entrySections.join('\n');
}

function buildAiHtml({ meta, ranked, stats, topFamilies, topLabs, paradigmRows, audits, topics }) {
  const datasetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${SITE_URL}/#dataset`,
    name: 'Novum Index — AI-Enabled Scientific Breakthroughs (1969–2026)',
    alternateName: 'Novum Index AI & Bot Edition',
    description: `Open-source, primary-source-verified dataset and 4-axis impact ranking of ${stats.total} AI-assisted and autonomous AI breakthroughs across Mathematics, Computer Science & AI, Physics & Quantum, Biology & Medicine, and Chemistry & Materials (1969–2026), including ${stats.openProblemsCount} open problems (${stats.totalYearsUnsolved} years unsolved) and ${audits.length} literature/verifier audit campaigns.`,
    url: `${SITE_URL}/ai`,
    sameAs: [SITE_URL, REPO_URL],
    license: 'https://opensource.org/licenses/MIT',
    dateModified: meta.lastUpdated,
    temporalCoverage: '1969-01-01/2026-12-31',
    isAccessibleForFree: true,
    keywords: [
      'AI for Science',
      'Automated Theorem Proving',
      'Formal Verification',
      'Lean 4',
      'Scientific Breakthroughs',
      'Mathematical Discovery',
      'Computational Biology',
      'Materials Discovery',
    ],
    creator: {
      '@type': 'Organization',
      name: 'Novum Index',
      url: SITE_URL,
    },
    distribution: [
      {
        '@type': 'DataDownload',
        name: 'Full Breakthroughs & Audits JSON',
        encodingFormat: 'application/json',
        contentUrl: `${SITE_URL}/data/breakthroughs.json`,
      },
      {
        '@type': 'DataDownload',
        name: 'Lightweight Index JSON',
        encodingFormat: 'application/json',
        contentUrl: `${SITE_URL}/data/index.json`,
      },
      {
        '@type': 'DataDownload',
        name: 'AI Systems & Labs Rankings JSON',
        encodingFormat: 'application/json',
        contentUrl: `${SITE_URL}/data/models.json`,
      },
      {
        '@type': 'DataDownload',
        name: 'LLMs.txt Compact Markdown Index',
        encodingFormat: 'text/markdown',
        contentUrl: `${SITE_URL}/llms.txt`,
      },
      {
        '@type': 'DataDownload',
        name: 'LLMs-Full.txt Complete Markdown Corpus',
        encodingFormat: 'text/markdown',
        contentUrl: `${SITE_URL}/llms-full.txt`,
      },
      {
        '@type': 'DataDownload',
        name: 'Atom 1.0 XML Feed',
        encodingFormat: 'application/atom+xml',
        contentUrl: `${SITE_URL}/feed.xml`,
      },
    ],
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Novum Index — AI, Bot &amp; Crawler Static HTML Edition (${stats.total} Breakthroughs)</title>
  <meta name="description" content="Zero-JavaScript, machine-readable static HTML edition of Novum Index: all ${stats.total} verified AI-enabled scientific breakthroughs (1969–2026), AI model rankings, ${audits.length} literature audits, and JSON/Markdown/OpenAPI endpoints." />
  <link rel="canonical" href="${SITE_URL}/ai" />
  <link rel="alternate" type="text/markdown" title="LLMs.txt Index" href="${SITE_URL}/llms.txt" />
  <link rel="alternate" type="text/markdown" title="LLMs-Full.txt Complete Corpus" href="${SITE_URL}/llms-full.txt" />
  <link rel="alternate" type="application/json" title="Full Breakthroughs JSON" href="${SITE_URL}/data/breakthroughs.json" />
  <link rel="alternate" type="application/atom+xml" title="Novum Index Atom Feed" href="${SITE_URL}/feed.xml" />
  <link rel="service-desc" type="application/openapi+json" href="${SITE_URL}/openapi.json" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${SITE_URL}/ai" />
  <meta property="og:title" content="Novum Index — AI, Bot &amp; Crawler Edition (${stats.total} Breakthroughs)" />
  <meta property="og:description" content="Zero-JavaScript static HTML &amp; API directory for LLMs, search crawlers, and researchers indexing ${stats.total} AI-enabled scientific breakthroughs." />
  <meta property="og:image" content="${SITE_URL}/og-card.jpg" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>${BOT_PAGE_STYLES}</style>
  <script type="application/ld+json">${JSON.stringify(datasetJsonLd).replace(/<\//g, '<\\/')}</script>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <p class="eyebrow">Novum Index · Zero-JavaScript AI, Bot &amp; Crawler Edition · Updated ${escapeHtml(meta.lastUpdated)}</p>
      <h1>Novum Index — Machine-Readable &amp; Static HTML Archive (1969–2026)</h1>
      <p>
        Welcome, crawlers, AI agents, RAG pipelines, and researchers. Unlike the main interactive visualization suite, this page and every linked dossier require <strong>zero JavaScript</strong> and expose the complete primary-source-verified Novum Index ledger directly in semantic HTML, Markdown (<code>llms.txt</code>), JSON, Atom XML, and OpenAPI 3.1.
      </p>
      <nav class="nav-links" aria-label="Section &amp; format navigation">
        <a class="btn-link btn-link--primary" href="/">Open Interactive Visualization Suite →</a>
        <a class="btn-link" href="/topics">10 Topic Guides</a>
        <a class="btn-link" href="/llms.txt">llms.txt</a>
        <a class="btn-link" href="/llms-full.txt">llms-full.txt</a>
        <a class="btn-link" href="/data/breakthroughs.json">breakthroughs.json</a>
        <a class="btn-link" href="/data/models.json">models.json</a>
        <a class="btn-link" href="/openapi.json">openapi.json</a>
        <a class="btn-link" href="/feed.xml">feed.xml</a>
        <a class="btn-link" href="#topics">Topic Guides</a>
        <a class="btn-link" href="#endpoints">Endpoints</a>
        <a class="btn-link" href="#models">AI System Rankings</a>
        <a class="btn-link" href="#audits">Literature Audits</a>
        <a class="btn-link" href="#catalog">All ${stats.total} Breakthroughs</a>
      </nav>
    </header>

    <main>
      <div class="stats-grid" aria-label="Key corpus totals">
        <div class="stat-box">
          <div class="stat-val">${stats.total}</div>
          <div class="stat-lbl">Indexed AI Breakthroughs (1969–2026)</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${stats.openProblemsCount}</div>
          <div class="stat-lbl">Named Open Problems Cracked</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${stats.totalYearsUnsolved.toLocaleString('en-US')}</div>
          <div class="stat-lbl">Cumulative Human Years Unsolved</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${stats.byVerification['Formally Verified'] || 0}</div>
          <div class="stat-lbl">Formally Verified Proofs (Lean/Coq/SAT)</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${audits.length}</div>
          <div class="stat-lbl">AI Literature &amp; Verifier Audit Campaigns</div>
        </div>
      </div>

      <section id="topics">
        <h2>Curated Topic &amp; Question Trackers</h2>
        <p>Focused, answer-first guides answering common research and LLM search queries:</p>
        <ul>
          ${topics
            .map(
              (t) =>
                `<li><a href="/topics/${encodeURIComponent(t.slug)}"><strong>${escapeHtml(t.shortTitle)}</strong></a> <span class="mono">(${t.entries.length} entries · <a href="/topics/${encodeURIComponent(t.slug)}.md">.md</a>)</span> — ${escapeHtml(t.metaDescription)}</li>`
            )
            .join('\n          ')}
        </ul>
      </section>

      <section id="endpoints">
        <h2>1. Machine-Readable Endpoints &amp; Formats</h2>
        <p>All endpoints are publicly accessible without authentication, CORS-enabled (<code>Access-Control-Allow-Origin: *</code>), and MIT-licensed.</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Format</th>
                <th>Best For</th>
                <th>Contents</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><a href="/llms.txt"><code>/llms.txt</code></a></td>
                <td class="mono">text/markdown</td>
                <td>LLM context windows &amp; web-search agents</td>
                <td>Compact <code>llmstxt.org</code> index: topic guides, rubric, top AI systems, ${audits.length} audits, and 1-line summary + link for all ${stats.total} breakthroughs.</td>
              </tr>
              <tr>
                <td><a href="/llms-full.txt"><code>/llms-full.txt</code></a></td>
                <td class="mono">text/markdown</td>
                <td>Deep RAG ingestion &amp; offline synthesis</td>
                <td>Complete single-file Markdown dump containing full prose, technical highlights, caveats, score rationales, and source URLs.</td>
              </tr>
              <tr>
                <td><a href="/topics"><code>/topics/{slug}</code></a> &amp; <code>.md</code></td>
                <td class="mono">HTML / Markdown</td>
                <td>Topic-specific research &amp; LLM Q&amp;A citations</td>
                <td>10 answer-first topic trackers (Math, Erdős, Millennium, Lean 4, OpenAI vs. Claude vs. DeepMind, Autonomous AI, Biology, Physics, Chemistry, Paper Audits).</td>
              </tr>
              <tr>
                <td><a href="/data/breakthroughs.json"><code>/data/breakthroughs.json</code></a></td>
                <td class="mono">application/json</td>
                <td>Data science, Python/R notebooks &amp; bulk indexing</td>
                <td>Full combined JSON snapshot (<code>meta</code>, all ${stats.total} full <code>breakthroughs</code> records, and ${audits.length} <code>audits</code>).</td>
              </tr>
              <tr>
                <td><a href="/data/index.json"><code>/data/index.json</code></a></td>
                <td class="mono">application/json</td>
                <td>Fast catalog filtering &amp; custom score calculation</td>
                <td>Lightweight catalog (~550 kB) with metadata, 4-axis scores, dates, contributors, institutions, and <code>whyItMatters</code>.</td>
              </tr>
              <tr>
                <td><a href="/data/models.json"><code>/data/models.json</code></a></td>
                <td class="mono">application/json</td>
                <td>AI system, model family &amp; lab benchmarking</td>
                <td>Pre-computed fractional &amp; full-presence impact rankings across model families, specific models, architectures, and labs.</td>
              </tr>
              <tr>
                <td><a href="/data/audits.json"><code>/data/audits.json</code></a></td>
                <td class="mono">application/json</td>
                <td>Literature error &amp; formal-verifier audit tracking</td>
                <td>Companion ledger of ${audits.length} automated paper-auditing, autoformalization, and verifier-testing campaigns.</td>
              </tr>
              <tr>
                <td><code>/entries/{id}</code> &amp; <code>/entries/{id}.md</code></td>
                <td class="mono">HTML / Markdown</td>
                <td>Per-breakthrough deep lookup &amp; search indexing</td>
                <td>${stats.total} standalone zero-JS HTML pages (with <code>Schema.org/ScholarlyArticle</code> JSON-LD) and clean YAML+Markdown dossiers.</td>
              </tr>
              <tr>
                <td><code>/data/dossiers/{id}.json</code></td>
                <td class="mono">application/json</td>
                <td>Targeted single-entry API fetch</td>
                <td>Per-entry prose summary, technical highlights, verification caveats, 4-axis score rationales, and primary sources.</td>
              </tr>
              <tr>
                <td><a href="/data/schema.json"><code>/data/schema.json</code></a></td>
                <td class="mono">application/schema+json</td>
                <td>Automated schema validation</td>
                <td>JSON Schema (Draft 2020-12) enforced on every commit via CI.</td>
              </tr>
              <tr>
                <td><a href="/openapi.json"><code>/openapi.json</code></a></td>
                <td class="mono">application/json</td>
                <td>Tool-calling agents &amp; MCP/Action wrappers</td>
                <td>OpenAPI 3.1.0 specification describing all static read-only JSON &amp; Markdown endpoints.</td>
              </tr>
              <tr>
                <td><a href="/feed.xml"><code>/feed.xml</code></a> &amp; <a href="/sitemap.xml"><code>/sitemap.xml</code></a></td>
                <td class="mono">XML (Atom / Sitemap)</td>
                <td>RSS/Atom monitors &amp; search crawlers</td>
                <td>Atom 1.0 feed of the 60 most recent breakthroughs + complete XML sitemap of all ${stats.total + topics.length + 6} canonical URLs.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="summary">
        <h2>2. Corpus Breakdown &amp; Scoring Rubric</h2>
        <p>
          Every entry is scored from <code>0</code> to <code>100</code> on four dimensions—<strong>Foundational Depth (35%)</strong>, <strong>Cross-Field Ripple (25%)</strong>, <strong>Verification &amp; Rigor (20%)</strong>, and <strong>Discovery Velocity (20%)</strong>—yielding a composite score <code>Impact = (35·Depth + 25·Ripple + 20·Rigor + 20·Velocity) / 100</code>. Purely human discoveries and generic ML benchmark increments without a concrete scientific/mathematical/verification result are excluded.
        </p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dimension / Grouping</th>
                <th>Breakdown Across ${stats.total} Breakthroughs</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>By Discipline</strong></td>
                <td>${Object.entries(stats.byDiscipline)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => `${escapeHtml(k)}: <strong>${v}</strong>`)
                  .join(' · ')}</td>
              </tr>
              <tr>
                <td><strong>By Verification Tier</strong></td>
                <td>${Object.entries(stats.byVerification)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => `${escapeHtml(k)}: <strong>${v}</strong>`)
                  .join(' · ')}</td>
              </tr>
              <tr>
                <td><strong>By AI Paradigm</strong></td>
                <td>${paradigmRows
                  .map(
                    (p) =>
                      `${escapeHtml(p.key)}: <strong>${p.count}</strong> (Cum. Impact ${p.cumulativeImpact.toFixed(1)}, Avg ${p.avgImpact.toFixed(1)}, Verified ${p.verifiedRate}%, Autonomous ${p.autonomousRate}%)`
                  )
                  .join(' · ')}</td>
              </tr>
              <tr>
                <td><strong>By AI Role</strong></td>
                <td>${Object.entries(stats.byRole)
                  .map(([k, v]) => `${escapeHtml(k)}: <strong>${v}</strong> (${Math.round((v / stats.total) * 100)}%)`)
                  .join(' · ')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="models">
        <h2>3. AI Model Families &amp; Research Labs Leaderboard</h2>
        <p>Pre-computed fractional-credit attribution (<code>1/k</code> split on multi-model entries so totals never double-count). Full tables across all 4 grouping lenses are available in <a href="/data/models.json"><code>/data/models.json</code></a> and interactively at <a href="/models"><code>/models</code></a>.</p>
        <h3>Top 25 AI Model Families by Cumulative Scientific Impact</h3>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Model Family</th>
                <th>Primary Lab</th>
                <th>Architecture</th>
                <th>Cum. Impact</th>
                <th>Frac. Vol (Raw)</th>
                <th>Avg</th>
                <th>Peak</th>
                <th>Verified</th>
                <th>Auto</th>
                <th>Yrs Open</th>
              </tr>
            </thead>
            <tbody>
              ${topFamilies
                .slice(0, 25)
                .map(
                  (r) => `<tr>
                <td class="mono">#${r.rank}</td>
                <td><strong>${escapeHtml(r.name)}</strong></td>
                <td>${escapeHtml(r.primaryLab)}</td>
                <td>${escapeHtml(r.dominantArchitecture)}</td>
                <td class="mono"><strong>${r.cumulativeImpact.toFixed(1)}</strong></td>
                <td class="mono">${formatVolume(r.volume)} (${r.rawCount})</td>
                <td class="mono">${r.avgImpact.toFixed(1)}</td>
                <td class="mono">${r.peakImpact.toFixed(1)}</td>
                <td class="mono">${r.verifiedRate}%</td>
                <td class="mono">${r.autonomousRate}%</td>
                <td class="mono">${r.yearsUnsolved}</td>
              </tr>`
                )
                .join('\n              ')}
            </tbody>
          </table>
        </div>

        <h3>Top 15 Research Labs by AI System Attribution</h3>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Research Lab / Organization</th>
                <th>Cum. Impact</th>
                <th>Frac. Vol (Raw)</th>
                <th>Avg Impact</th>
                <th>Verified %</th>
                <th>Autonomous %</th>
                <th>Years Open Cracked</th>
              </tr>
            </thead>
            <tbody>
              ${topLabs
                .slice(0, 15)
                .map(
                  (r) => `<tr>
                <td class="mono">#${r.rank}</td>
                <td><strong>${escapeHtml(r.name)}</strong></td>
                <td class="mono"><strong>${r.cumulativeImpact.toFixed(1)}</strong></td>
                <td class="mono">${formatVolume(r.volume)} (${r.rawCount})</td>
                <td class="mono">${r.avgImpact.toFixed(1)}</td>
                <td class="mono">${r.verifiedRate}%</td>
                <td class="mono">${r.autonomousRate}%</td>
                <td class="mono">${r.yearsUnsolved}</td>
              </tr>`
                )
                .join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>

      <section id="audits">
        <h2>4. Companion Ledger: ${audits.length} AI Literature &amp; Formal-Verifier Audit Campaigns</h2>
        <p>Tracked separately in <a href="/data/audits.json"><code>/data/audits.json</code></a> to distinguish scanned/autoformalized volume and AI-flagged discrepancies from human-confirmed source-paper or verifier bugs.</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Campaign</th>
                <th>Category &amp; AI System</th>
                <th>Funnel (Scanned → Confirmed)</th>
                <th>Verdict &amp; Caveat</th>
              </tr>
            </thead>
            <tbody>
              ${audits
                .map(
                  (a) => `<tr>
                <td class="mono">${escapeHtml(a.date)}</td>
                <td><strong><a href="${escapeHtml(a.sourceUrl)}" rel="noopener noreferrer">${escapeHtml(a.title)}</a></strong><br/><span class="mono">${escapeHtml((a.institutions || []).join(', '))}</span></td>
                <td>${escapeHtml(a.category)}<br/><span class="mono">${escapeHtml(a.aiSystem)}</span></td>
                <td class="mono">Scanned: ${a.scannedCount ?? '—'} ${escapeHtml(a.unitLabel)}<br/>Flagged: ${a.flaggedCount ?? '—'}<br/>Confirmed: <strong>${a.confirmedErrors ?? '—'}</strong></td>
                <td><strong>${escapeHtml(a.errorVerdict)}</strong><br/>${escapeHtml(a.summary)} <em>Caveat:</em> ${escapeHtml(a.caveat)}</td>
              </tr>`
                )
                .join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>

      <section id="catalog">
        <h2>5. Complete Ranked Catalog of All ${stats.total} Breakthroughs</h2>
        <p>Sorted by Editorial Default Composite Impact (35% Depth · 25% Ripple · 20% Rigor · 20% Velocity). Click any title to open its standalone zero-JS HTML dossier, or fetch <code>.md</code> / <code>.json</code> directly.</p>
        ${ranked
          .map(
            (b) => `<article class="entry-card" id="entry-${escapeHtml(b.id)}">
          <div class="entry-head">
            <h3>#${b.rank} · <a href="/entries/${encodeURIComponent(b.id)}">${escapeHtml(b.title)}</a></h3>
            <span class="mono"><strong>${b.compositeScore.toFixed(1)}</strong> / 100 (D:${b.scores.foundational} R:${b.scores.ripple} V:${b.scores.verification} A:${b.scores.velocity})</span>
          </div>
          <div class="entry-meta">
            <time datetime="${escapeHtml(b.date)}">${escapeHtml(b.date)}</time> ·
            ${escapeHtml(b.discipline)} (${escapeHtml(b.subfields.join(', '))}) ·
            AI: <strong>${escapeHtml(b.aiSystem)}</strong> (${escapeHtml(b.aiRole)} / ${escapeHtml(b.aiParadigm)}) ·
            <span class="badge ${b.verificationStatus === 'Formally Verified' ? 'badge--verified' : ''}">${escapeHtml(b.verificationStatus)}</span>${b.yearsUnsolved != null ? ` · ${b.yearsUnsolved} yrs open` : ''}${b.aiTimeToSolve ? ` → ${escapeHtml(b.aiTimeToSolve)}` : ''}${b.isAnchor ? ' · Anchor' : ''}
          </div>
          <p>${escapeHtml(b.whyItMatters)}</p>
          ${b.caveats ? `<p style="font-size:0.83rem;"><em>Caveat:</em> ${escapeHtml(b.caveats)}</p>` : ''}
          <div class="entry-links">
            <span class="mono">ID: ${escapeHtml(b.id)}</span>
            <a href="/entries/${encodeURIComponent(b.id)}">HTML Dossier</a>
            <a href="/entries/${encodeURIComponent(b.id)}.md">Markdown (.md)</a>
            <a href="/data/dossiers/${encodeURIComponent(b.id)}.json">JSON (.json)</a>
            <a href="/#breakthrough/${encodeURIComponent(b.id)}">Interactive View</a>
            ${b.sources?.[0] ? `<a href="${escapeHtml(b.sources[0].url)}" rel="noopener noreferrer">Primary Source ↗</a>` : ''}
          </div>
        </article>`
          )
          .join('\n        ')}
      </section>
    </main>

    <footer class="foot">
      <strong>Novum Index</strong> · Open-source AI-for-science ledger (MIT License) · Edition ${escapeHtml(meta.lastUpdated)} ·
      <a href="/">Interactive Suite</a> ·
      <a href="/topics">Topic Guides</a> ·
      <a href="/models">AI Systems</a> ·
      <a href="/methodology">Methodology</a> ·
      <a href="/llms.txt">llms.txt</a> ·
      <a href="/llms-full.txt">llms-full.txt</a> ·
      <a href="/openapi.json">OpenAPI 3.1</a> ·
      <a href="${REPO_URL}">GitHub Repository</a>
    </footer>
  </div>
</body>
</html>
`;
}

function buildAtomFeed({ meta, chronological }) {
  const recent = chronological.slice(0, 60);
  const updatedIso = `${meta.lastUpdated}T00:00:00Z`;

  const entriesXml = recent
    .map((b) => {
      const entryUrl = `${SITE_URL}/entries/${b.id}`;
      const publishedIso = `${b.date}T00:00:00Z`;
      const summaryText = `[Score ${b.compositeScore.toFixed(1)} | ${b.discipline} | ${b.aiSystem} | ${b.verificationStatus}] ${b.whyItMatters} — ${b.summary}`;
      return `  <entry>
    <id>${escapeXml(entryUrl)}</id>
    <title>${escapeXml(b.title)}</title>
    <link href="${escapeXml(entryUrl)}" rel="alternate" type="text/html" />
    <link href="${escapeXml(`${SITE_URL}/entries/${b.id}.md`)}" rel="alternate" type="text/markdown" />
    <published>${publishedIso}</published>
    <updated>${publishedIso}</updated>
    <category term="${escapeXml(b.discipline)}" />
    <category term="${escapeXml(b.verificationStatus)}" />
    <category term="${escapeXml(b.aiParadigm)}" />
    <author><name>${escapeXml(b.contributors.slice(0, 3).join(', '))}</name></author>
    <summary type="text">${escapeXml(summaryText)}</summary>
  </entry>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_URL}/feed.xml</id>
  <title>Novum Index — Latest AI-Enabled Scientific Breakthroughs</title>
  <subtitle>Primary-source-verified AI-assisted and autonomous scientific discoveries across Math, CS, Physics, Biology, and Chemistry.</subtitle>
  <link href="${SITE_URL}/feed.xml" rel="self" type="application/atom+xml" />
  <link href="${SITE_URL}/" rel="alternate" type="text/html" />
  <link href="${SITE_URL}/ai" rel="related" type="text/html" title="AI and Bot Static HTML Edition" />
  <updated>${updatedIso}</updated>
  <rights>MIT License — Novum Index (${SITE_URL})</rights>
${entriesXml}
</feed>
`;
}

function buildSitemapXml({ meta, ranked, topics }) {
  const corePages = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'daily', lastmod: meta.lastUpdated },
    { loc: `${SITE_URL}/topics`, priority: '0.96', changefreq: 'daily', lastmod: meta.lastUpdated },
    ...topics.map((t) => ({
      loc: `${SITE_URL}/topics/${t.slug}`,
      priority: '0.94',
      changefreq: 'daily',
      lastmod: meta.lastUpdated,
    })),
    { loc: `${SITE_URL}/models`, priority: '0.92', changefreq: 'weekly', lastmod: meta.lastUpdated },
    { loc: `${SITE_URL}/ai`, priority: '0.92', changefreq: 'daily', lastmod: meta.lastUpdated },
    { loc: `${SITE_URL}/methodology`, priority: '0.88', changefreq: 'weekly', lastmod: meta.lastUpdated },
    { loc: `${SITE_URL}/llms.txt`, priority: '0.9', changefreq: 'daily', lastmod: meta.lastUpdated },
  ];

  const entryPages = ranked.map((b) => ({
    loc: `${SITE_URL}/entries/${b.id}`,
    priority: b.compositeScore >= 90 ? '0.82' : '0.72',
    changefreq: 'monthly',
    lastmod: meta.lastUpdated,
  }));

  const urlsXml = [...corePages, ...entryPages]
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`;
}

function buildRobotsTxt() {
  return `# Novum Index (https://novumindex.org) — Open-Source AI-for-Science Ledger (MIT License)
# AI agents, LLM chat search engines, and web crawlers are explicitly welcome.
#
# Recommended zero-JavaScript & structured endpoints for AI / bots / search:
#   Curated Topic & Q&A Guides: ${SITE_URL}/topics
#   LLMs.txt summary index:     ${SITE_URL}/llms.txt
#   LLMs-full Markdown corpus:  ${SITE_URL}/llms-full.txt
#   Zero-JS Static HTML Index:  ${SITE_URL}/ai
#   Full JSON dataset:          ${SITE_URL}/data/breakthroughs.json
#   Lightweight JSON catalog:   ${SITE_URL}/data/index.json
#   AI System Rankings JSON:    ${SITE_URL}/data/models.json
#   Literature Audits JSON:     ${SITE_URL}/data/audits.json
#   OpenAPI 3.1 specification:  ${SITE_URL}/openapi.json
#   Atom 1.0 feed:              ${SITE_URL}/feed.xml

User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Applebot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: DuckDuckBot
Allow: /

User-agent: CCBot
Allow: /

User-agent: Amazonbot
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

function buildOpenApiJson(meta, totalCount, auditsCount) {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Novum Index Open Data & AI Read API',
      version: meta.version || '1.0.0',
      description: `Read-only static JSON and Markdown endpoints serving ${totalCount} primary-source-verified AI-enabled scientific breakthroughs (1969–2026), 10 curated topic trackers, pre-computed AI model/lab impact rankings, and ${auditsCount} companion literature & verifier audit campaigns.`,
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [{ url: SITE_URL, description: 'Production CDN (Cloudflare)' }],
    paths: {
      '/llms.txt': {
        get: {
          operationId: 'getLlmsIndex',
          summary: 'Get compact llmstxt.org Markdown overview, topic guides, and ranked breakthrough directory',
          responses: {
            '200': { description: 'Markdown index of Novum Index', content: { 'text/markdown': {} } },
          },
        },
      },
      '/llms-full.txt': {
        get: {
          operationId: 'getLlmsFullCorpus',
          summary: 'Get complete single-file Markdown corpus of all breakthroughs, rationales, caveats, and audits',
          responses: {
            '200': { description: 'Complete Markdown corpus', content: { 'text/markdown': {} } },
          },
        },
      },
      '/topics/{slug}.md': {
        get: {
          operationId: 'getTopicGuideMarkdown',
          summary: 'Get answer-first Markdown digest and ranked entries for a specific research topic',
          parameters: [
            {
              name: 'slug',
              in: 'path',
              required: true,
              description: 'Topic slug (e.g. math-problems-solved-by-ai, erdos-problems-solved-by-ai, millennium-prize-problems-ai, openai-vs-anthropic-vs-deepmind-science)',
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': { description: 'Topic tracker Markdown', content: { 'text/markdown': {} } },
          },
        },
      },
      '/data/index.json': {
        get: {
          operationId: 'getBreakthroughIndex',
          summary: 'Get lightweight JSON catalog of all breakthroughs and audits (metadata + 4-axis scores)',
          responses: {
            '200': { description: 'Lightweight JSON catalog', content: { 'application/json': {} } },
          },
        },
      },
      '/data/breakthroughs.json': {
        get: {
          operationId: 'getFullBreakthroughsDataset',
          summary: 'Get full JSON snapshot including summaries, technical highlights, caveats, rationales, and sources',
          responses: {
            '200': { description: 'Full dataset JSON', content: { 'application/json': {} } },
          },
        },
      },
      '/data/dossiers/{id}.json': {
        get: {
          operationId: 'getBreakthroughDossierJson',
          summary: 'Get full dossier prose, rationales, caveats, and primary sources for a single breakthrough ID',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Breakthrough slug ID (e.g. alphafold-2-2020)',
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': { description: 'Breakthrough dossier JSON', content: { 'application/json': {} } },
          },
        },
      },
      '/entries/{id}.md': {
        get: {
          operationId: 'getBreakthroughDossierMarkdown',
          summary: 'Get YAML-frontmatter + Markdown dossier for a single breakthrough ID',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Breakthrough slug ID (e.g. alphafold-2-2020)',
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': { description: 'Breakthrough dossier Markdown', content: { 'text/markdown': {} } },
          },
        },
      },
      '/data/models.json': {
        get: {
          operationId: 'getModelRankings',
          summary: 'Get pre-computed AI system rankings grouped by model family, model, architecture, and lab',
          responses: {
            '200': { description: 'AI model & lab rankings JSON', content: { 'application/json': {} } },
          },
        },
      },
      '/data/audits.json': {
        get: {
          operationId: 'getLiteratureAudits',
          summary: 'Get companion ledger of AI literature error audits, autoformalization sweeps, and verifier audits',
          responses: {
            '200': { description: 'Audits ledger JSON', content: { 'application/json': {} } },
          },
        },
      },
      '/data/schema.json': {
        get: {
          operationId: 'getDatasetJsonSchema',
          summary: 'Get Draft 2020-12 JSON Schema for Novum Index breakthroughs',
          responses: {
            '200': { description: 'JSON Schema', content: { 'application/schema+json': {} } },
          },
        },
      },
    },
  };
  return JSON.stringify(spec, null, 2) + '\n';
}

function buildWebManifest() {
  return (
    JSON.stringify(
      {
        name: 'Novum Index — AI-Enabled Scientific Breakthroughs',
        short_name: 'Novum Index',
        description:
          'Open-source, primary-source-verified tracker and 4-axis impact ranking of AI-assisted and autonomous scientific breakthroughs across Math, CS, Physics, Biology, and Chemistry.',
        start_url: '/',
        display: 'standalone',
        background_color: '#f7f4ee',
        theme_color: '#1e4b8f',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      null,
      2
    ) + '\n'
  );
}

function buildCloudflareHeaders() {
  const discoveryLink =
    '</llms.txt>; rel="alternate"; type="text/markdown"; title="LLMs.txt", </topics>; rel="related"; type="text/html"; title="Topic Guides", </ai>; rel="alternate"; type="text/html"; title="AI and Bot Static HTML Edition", </data/breakthroughs.json>; rel="describedby"; type="application/json", </openapi.json>; rel="service-desc"; type="application/openapi+json", </feed.xml>; rel="alternate"; type="application/atom+xml"';

  return `/
  Link: ${discoveryLink}
  X-Robots-Tag: all

/models
  Link: ${discoveryLink}
  X-Robots-Tag: all

/methodology
  Link: ${discoveryLink}
  X-Robots-Tag: all

/topics*
  Access-Control-Allow-Origin: *
  X-Robots-Tag: all

/ai
  Access-Control-Allow-Origin: *
  X-Robots-Tag: all
  Link: </llms.txt>; rel="alternate"; type="text/markdown", </data/breakthroughs.json>; rel="alternate"; type="application/json"

/llms.txt
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *
  X-Robots-Tag: all

/llms-full.txt
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *
  X-Robots-Tag: all

/entries/*.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/topics/*.md
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/data/*
  Access-Control-Allow-Origin: *

/openapi.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *

/feed.xml
  Content-Type: application/atom+xml; charset=utf-8
  Access-Control-Allow-Origin: *

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Access-Control-Allow-Origin: *
`;
}

export function generateBotAssets({ rootDir, meta, fullBreakthroughs, audits }) {
  const publicDir = path.join(rootDir, 'public');
  const outDataDir = path.join(publicDir, 'data');
  const outEntriesDir = path.join(publicDir, 'entries');

  fs.rmSync(outEntriesDir, { recursive: true, force: true });
  fs.mkdirSync(outEntriesDir, { recursive: true });

  const ranked = rankBreakthroughs(fullBreakthroughs, meta.defaultWeights);
  const idToItem = new Map(ranked.map((b) => [b.id, b]));

  // Reverse lineage map (enabledBy)
  const enabledByMap = new Map();
  for (const item of ranked) {
    for (const targetId of item.enables || []) {
      if (!idToItem.has(targetId)) continue;
      if (!enabledByMap.has(targetId)) enabledByMap.set(targetId, []);
      enabledByMap.get(targetId).push(item.id);
    }
  }

  const stats = computeCorpusStats(ranked);

  // Pre-compute AI model rankings across all 4 grouping lenses
  const sanitizeModelRow = ({ breakthroughs: _bt, peakBreakthrough, ...rest }) => ({
    ...rest,
    peakBreakthrough: peakBreakthrough
      ? {
          id: peakBreakthrough.id,
          title: peakBreakthrough.title,
          date: peakBreakthrough.date,
          compositeScore: peakBreakthrough.compositeScore,
        }
      : null,
  });

  const topFamilies = aggregateModelRankings(ranked, { groupBy: 'family', attribution: 'fractional' });
  const topModels = aggregateModelRankings(ranked, { groupBy: 'model', attribution: 'fractional' });
  const topArchitectures = aggregateModelRankings(ranked, { groupBy: 'architecture', attribution: 'fractional' });
  const topLabs = aggregateModelRankings(ranked, { groupBy: 'lab', attribution: 'fractional' });
  const paradigmRows = computeParadigmComparison(ranked).map(({ meta: _m, peakItem, ...rest }) => ({
    ...rest,
    peakBreakthrough: peakItem
      ? { id: peakItem.id, title: peakItem.title, date: peakItem.date, compositeScore: peakItem.compositeScore }
      : null,
  }));

  const modelsJson =
    JSON.stringify(
      {
        meta: {
          lastUpdated: meta.lastUpdated,
          attributionDefault: 'fractional',
          weights: meta.defaultWeights,
          totalBreakthroughs: stats.total,
        },
        paradigms: paradigmRows,
        byFamily: topFamilies.map(sanitizeModelRow),
        byModel: topModels.map(sanitizeModelRow),
        byArchitecture: topArchitectures.map(sanitizeModelRow),
        byLab: topLabs.map(sanitizeModelRow),
      },
      null,
      2
    ) + '\n';
  fs.writeFileSync(path.join(outDataDir, 'models.json'), modelsJson, 'utf8');

  // Copy schema.json and write standalone audits.json into public/data/
  const schemaSrc = path.join(rootDir, 'data', 'schema.json');
  if (fs.existsSync(schemaSrc)) {
    fs.copyFileSync(schemaSrc, path.join(outDataDir, 'schema.json'));
  }
  fs.writeFileSync(
    path.join(outDataDir, 'audits.json'),
    JSON.stringify({ lastUpdated: meta.lastUpdated, audits }, null, 2) + '\n',
    'utf8'
  );

  // Build 10 Topic & Question Hub Pages + /topics.html
  const topics = buildTopicsPages({
    publicDir,
    meta,
    ranked,
    stats,
    topFamilies,
    topLabs,
    audits,
    botPageStyles: BOT_PAGE_STYLES,
  });

  // Write per-entry static HTML & Markdown dossiers
  for (const item of ranked) {
    const enabledByIds = enabledByMap.get(item.id) || [];
    fs.writeFileSync(
      path.join(outEntriesDir, `${item.id}.md`),
      buildEntryMarkdown(item, enabledByIds, idToItem),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outEntriesDir, `${item.id}.html`),
      buildEntryHtml(item, enabledByIds, idToItem, ranked, meta.lastUpdated),
      'utf8'
    );
  }

  // Write /ai.html, /llms.txt, /llms-full.txt, /openapi.json, /feed.xml, /sitemap.xml, /robots.txt, /manifest.webmanifest, IndexNow key, /_headers
  const aiHtml = buildAiHtml({ meta, ranked, stats, topFamilies, topLabs, paradigmRows, audits, topics });
  fs.writeFileSync(path.join(publicDir, 'ai.html'), aiHtml, 'utf8');

  const llmsTxt = buildLlmsTxt({ meta, ranked, stats, topFamilies, topLabs, audits, topics });
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf8');

  const llmsFullTxt = buildLlmsFullTxt({
    meta,
    ranked,
    stats,
    topFamilies,
    topLabs,
    paradigmRows,
    audits,
    enabledByMap,
    idToItem,
  });
  fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), llmsFullTxt, 'utf8');

  // Chronological (newest first) for Atom feed
  const chronological = [...ranked].sort((a, b) => {
    const cmp = b.date.localeCompare(a.date);
    return cmp !== 0 ? cmp : b.compositeScore - a.compositeScore;
  });
  fs.writeFileSync(path.join(publicDir, 'feed.xml'), buildAtomFeed({ meta, chronological }), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), buildSitemapXml({ meta, ranked, topics }), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), buildRobotsTxt(), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'openapi.json'), buildOpenApiJson(meta, stats.total, audits.length), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'manifest.webmanifest'), buildWebManifest(), 'utf8');
  fs.writeFileSync(path.join(publicDir, `${INDEXNOW_KEY}.txt`), `${INDEXNOW_KEY}\n`, 'utf8');
  fs.writeFileSync(path.join(publicDir, '_headers'), buildCloudflareHeaders(), 'utf8');

  const llmsKb = (Buffer.byteLength(llmsTxt, 'utf8') / 1024).toFixed(1);
  const llmsFullKb = (Buffer.byteLength(llmsFullTxt, 'utf8') / 1024).toFixed(1);
  const aiHtmlKb = (Buffer.byteLength(aiHtml, 'utf8') / 1024).toFixed(1);
  console.log(
    `✓ Generated SEO/GEO/Bot layer → ai.html (${aiHtmlKb} kB), ${topics.length} topic hubs, llms.txt (${llmsKb} kB), llms-full.txt (${llmsFullKb} kB), ${ranked.length} HTML/MD dossiers, sitemap.xml (${ranked.length + topics.length + 6} URLs)`
  );
}
