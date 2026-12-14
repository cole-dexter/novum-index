#!/usr/bin/env node
/**
 * Post-Vite Build SEO & Generative Engine Optimization (GEO) Pre-Renderer.
 *
 * Injects rich, answer-first semantic HTML and dynamic Schema.org JSON-LD
 * (`WebSite` + `SearchAction`, `Organization`, `Dataset`, `ItemList`, `FAQPage`)
 * directly into `<div id="app">` in:
 *   - dist/index.html
 *   - dist/models.html
 *   - dist/methodology.html
 *
 * Why this matters for Google SEO & LLM Chat Search (ChatGPT Search, Perplexity, Claude, Gemini):
 *   1. Many LLM web-search crawlers (OAI-SearchBot, PerplexityBot, ClaudeBot, Readability/Trafilatura)
 *      fetch raw HTML without executing client-side JavaScript AND strip `<noscript>` blocks.
 *   2. Googlebot indexes initial static HTML immediately on first wave without waiting for JS fetch waterfalls.
 *   3. Human visitors get instant First Contentful Paint, and `src/app.js` seamlessly replaces `#app`
 *      the instant `/data/index.json` mounts (~40ms).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIMENSIONS, escapeHtml, rankBreakthroughs } from '../src/scoring.js';
import { aggregateModelRankings, computeParadigmComparison, formatVolume } from '../src/modelAnalytics.js';
import { computeCorpusStats, SITE_URL, REPO_URL } from './generate-bot-assets.mjs';
import { getTopicDefinitions } from './topic-hubs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function injectIntoHtml(htmlPath, { jsonLd, innerAppHtml }) {
  let html = fs.readFileSync(htmlPath, 'utf8');

  if (jsonLd) {
    const scriptTag = `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/<\//g, '<\\/')}</script>`;
    if (html.includes('<script type="application/ld+json">')) {
      html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, scriptTag);
    } else {
      html = html.replace('</head>', `  ${scriptTag}\n  </head>`);
    }
  }

  const appRegex = /<div id="app">[\s\S]*?<\/div>\s*(?=<\/body>|<script)/;
  if (!appRegex.test(html)) {
    throw new Error(`Could not locate <div id="app"> container in ${htmlPath}`);
  }

  html = html.replace(appRegex, `<div id="app">\n${innerAppHtml}\n    </div>\n  `);

  fs.writeFileSync(htmlPath, html, 'utf8');
}

function runPrerender() {
  const fullDataPath = path.join(distDir, 'data', 'breakthroughs.json');
  if (!fs.existsSync(fullDataPath)) {
    throw new Error(`Missing ${fullDataPath}; run build-data + vite build first.`);
  }

  const { meta, breakthroughs, audits } = JSON.parse(fs.readFileSync(fullDataPath, 'utf8'));
  const ranked = rankBreakthroughs(breakthroughs, meta.defaultWeights);
  const chronological = [...ranked].sort((a, b) => b.date.localeCompare(a.date) || b.compositeScore - a.compositeScore);
  const stats = computeCorpusStats(ranked);
  const topFamilies = aggregateModelRankings(ranked, { groupBy: 'family', attribution: 'fractional' });
  const topLabs = aggregateModelRankings(ranked, { groupBy: 'lab', attribution: 'fractional' });
  const paradigmRows = computeParadigmComparison(ranked);
  const topics = getTopicDefinitions({ ranked, stats, topFamilies, topLabs, audits, meta });

  // 1. Homepage (dist/index.html)
  const homeFaqs = [
    {
      q: 'What is Novum Index?',
      a: `Novum Index (${SITE_URL}) is an open-source (MIT), primary-source-verified tracker, 4-axis impact leaderboard, and interactive cartography of ${stats.total} AI-assisted and autonomous AI scientific breakthroughs across Mathematics, Computer Science & AI, Physics & Quantum, Biology & Medicine, and Chemistry & Materials (1969–2026, updated ${meta.lastUpdated}).`,
    },
    {
      q: 'How many open scientific and mathematical problems has AI helped solve?',
      a: `As of ${meta.lastUpdated}, Novum Index documents ${stats.openProblemsCount} named open problems resolved or refuted with AI involvement, representing ${stats.totalYearsUnsolved.toLocaleString('en-US')} cumulative human years unsolved—including ${stats.byVerification['Formally Verified'] || 0} machine-checked proofs in Lean 4, Coq, Isabelle/HOL, and SAT verifiers.`,
    },
    {
      q: 'Which AI models and labs lead in scientific breakthroughs?',
      a: `Under Nature Index–style fractional attribution (1/k credit split across multi-model papers), OpenAI’s GPT lineage (#1, ${topFamilies[0]?.cumulativeImpact.toFixed(1)} cumulative impact across ${topFamilies[0]?.rawCount} breakthroughs), Anthropic’s Claude lineage (#2, ${topFamilies[1]?.cumulativeImpact.toFixed(1)} cumulative impact across ${topFamilies[1]?.rawCount} breakthroughs), and Google DeepMind’s scientific suite (Gemini/Gemma, AlphaFold 2/3, AlphaProof, AlphaEvolve, GNoME, GraphCast) lead overall impact.`,
    },
    {
      q: 'How does Novum Index verify AI breakthrough claims and handle preprints?',
      a: `Every entry requires an inspectable primary source (journal DOI, arXiv manuscript, Lean/GitHub repository) and is assigned an explicit epistemic tier—Formally Verified (${stats.byVerification['Formally Verified'] || 0}), Peer-Reviewed (${stats.byVerification['Peer-Reviewed'] || 0}), Preprint / Active Review (${stats.byVerification['Preprint / Active Review'] || 0}), or Contested / Partial (${stats.byVerification['Contested / Partial'] || 0})—alongside written verification caveats.`,
    },
  ];

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Novum Index',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/favicon.svg`,
        sameAs: [REPO_URL],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Novum Index',
        alternateName: 'Novum Index — AI Scientific Breakthroughs Tracker',
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Dataset',
        '@id': `${SITE_URL}/#dataset`,
        name: 'Novum Index — AI-Enabled Scientific Breakthroughs Dataset (1969–2026)',
        description: `Open-source (MIT), primary-source-verified ledger and 4-axis impact ranking of ${stats.total} AI-assisted and autonomous AI breakthroughs across Mathematics, Computer Science & AI, Physics & Quantum, Biology & Medicine, and Chemistry & Materials (${stats.openProblemsCount} open problems cracked totaling ${stats.totalYearsUnsolved} years unsolved; ${stats.byVerification['Formally Verified'] || 0} formally verified proofs).`,
        url: `${SITE_URL}/`,
        license: 'https://opensource.org/licenses/MIT',
        dateModified: meta.lastUpdated,
        temporalCoverage: '1969-01-01/2026-12-31',
        isAccessibleForFree: true,
        creator: { '@id': `${SITE_URL}/#organization` },
        distribution: [
          { '@type': 'DataDownload', name: 'Zero-JS Static HTML Edition', encodingFormat: 'text/html', contentUrl: `${SITE_URL}/ai` },
          { '@type': 'DataDownload', name: 'LLMs.txt Markdown Index', encodingFormat: 'text/markdown', contentUrl: `${SITE_URL}/llms.txt` },
          { '@type': 'DataDownload', name: 'LLMs-Full.txt Markdown Corpus', encodingFormat: 'text/markdown', contentUrl: `${SITE_URL}/llms-full.txt` },
          { '@type': 'DataDownload', name: 'Full Breakthroughs & Audits JSON', encodingFormat: 'application/json', contentUrl: `${SITE_URL}/data/breakthroughs.json` },
          { '@type': 'DataDownload', name: 'AI Systems & Labs Rankings JSON', encodingFormat: 'application/json', contentUrl: `${SITE_URL}/data/models.json` },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Top Ranked AI-Enabled Scientific Breakthroughs',
        numberOfItems: 25,
        itemListElement: ranked.slice(0, 25).map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}/entries/${b.id}`,
          name: `${b.title} (${b.date}, Score ${b.compositeScore.toFixed(1)}/100)`,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: homeFaqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  const homeAppHtml = `
      <div class="container ssr-prerender" style="padding:2rem 1.25rem 3rem;">
        <header style="margin-bottom:1.5rem;">
          <p class="mono" style="font-size:0.76rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;">Novum Index · Open-Source AI-for-Science Ledger · Edition ${escapeHtml(meta.lastUpdated)}</p>
          <h1 style="font-size:2rem;line-height:1.2;margin:0.35rem 0 0.65rem;">AI-Enabled Scientific Breakthroughs Tracker &amp; Impact Ranking (1969–2026)</h1>
          <p style="max-width:76ch;line-height:1.6;">
            As of ${escapeHtml(meta.lastUpdated)}, <strong>Novum Index</strong> catalogs <strong>${stats.total} primary-source-verified AI-assisted and autonomous scientific breakthroughs</strong> across Mathematics (${stats.byDiscipline['Mathematics'] || 0}), Biology &amp; Medicine (${stats.byDiscipline['Biology & Medicine'] || 0}), Physics &amp; Quantum (${stats.byDiscipline['Physics & Quantum'] || 0}), Computer Science &amp; AI (${stats.byDiscipline['Computer Science & AI'] || 0}), and Chemistry &amp; Materials (${stats.byDiscipline['Chemistry & Materials'] || 0})—including <strong>${stats.openProblemsCount} cracked open problems</strong> (${stats.totalYearsUnsolved.toLocaleString('en-US')} cumulative years unsolved), <strong>${stats.byVerification['Formally Verified'] || 0} formally verified proofs</strong> (Lean 4, Coq, Isabelle/HOL, SAT), and <strong>${audits.length} literature &amp; verifier audit campaigns</strong>.
          </p>
          <nav aria-label="Primary links" style="display:flex;flex-wrap:wrap;gap:0.6rem 1rem;font-size:0.9rem;margin-top:0.75rem;">
            <a href="/topics">Research Topic Guides (10)</a>
            <a href="/models">AI Systems &amp; Model Leaderboard</a>
            <a href="/methodology">4-Axis Scoring Methodology</a>
            <a href="/ai">Full ${stats.total}-Entry Static HTML Catalog</a>
            <a href="/llms.txt">llms.txt</a>
            <a href="/data/breakthroughs.json">Download JSON</a>
          </nav>
        </header>

        <section aria-label="Curated AI-for-Science Topic Trackers" style="margin-bottom:1.75rem;">
          <h2 style="font-size:1.25rem;margin-bottom:0.5rem;">Curated AI-for-Science Topic &amp; Question Trackers</h2>
          <ul>
            ${topics
              .map(
                (t) =>
                  `<li><a href="/topics/${encodeURIComponent(t.slug)}"><strong>${escapeHtml(t.shortTitle)}</strong></a> (${t.entries.length} entries) — ${escapeHtml(t.metaDescription)}</li>`
              )
              .join('\n            ')}
          </ul>
        </section>

        <section aria-label="Top Ranked AI Scientific Breakthroughs" style="margin-bottom:1.75rem;">
          <h2 style="font-size:1.25rem;margin-bottom:0.5rem;">Top 30 Highest-Impact AI Scientific Breakthroughs</h2>
          <ol>
            ${ranked
              .slice(0, 30)
              .map(
                (b) =>
                  `<li><a href="/entries/${encodeURIComponent(b.id)}"><strong>${escapeHtml(b.title)}</strong></a> (${escapeHtml(b.date)} · Score <strong>${b.compositeScore.toFixed(1)}</strong>/100 · ${escapeHtml(b.discipline)} · ${escapeHtml(b.aiSystem)} · ${escapeHtml(b.verificationStatus)}${b.yearsUnsolved ? ` · ${b.yearsUnsolved} yrs open` : ''}) — ${escapeHtml(b.whyItMatters)}</li>`
              )
              .join('\n            ')}
          </ol>
        </section>

        <section aria-label="Latest 2026 AI Breakthroughs" style="margin-bottom:1.75rem;">
          <h2 style="font-size:1.25rem;margin-bottom:0.5rem;">Latest Indexed 2026 Breakthroughs</h2>
          <ul>
            ${chronological
              .slice(0, 25)
              .map(
                (b) =>
                  `<li><time datetime="${escapeHtml(b.date)}">${escapeHtml(b.date)}</time> — <a href="/entries/${encodeURIComponent(b.id)}"><strong>${escapeHtml(b.title)}</strong></a> (${escapeHtml(b.aiSystem)} · ${escapeHtml(b.verificationStatus)} · Impact ${b.compositeScore.toFixed(1)}) — ${escapeHtml(b.whyItMatters)}</li>`
              )
              .join('\n            ')}
          </ul>
        </section>

        <section aria-label="Frequently Asked Questions">
          <h2 style="font-size:1.25rem;margin-bottom:0.5rem;">Frequently Asked Questions</h2>
          ${homeFaqs
            .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`)
            .join('\n          ')}
        </section>
      </div>`;

  injectIntoHtml(path.join(distDir, 'index.html'), {
    jsonLd: homeJsonLd,
    innerAppHtml: homeAppHtml,
  });

  // 2. Models Leaderboard (dist/models.html)
  const modelsJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/models`,
    url: `${SITE_URL}/models`,
    name: 'AI Systems, Models & Research Labs Scientific Impact Leaderboard — Novum Index',
    description: `Compare ${topFamilies.length} AI model families and ${topLabs.length} research labs across ${stats.total} verified scientific breakthroughs using Nature Index–style fractional attribution.`,
    dateModified: meta.lastUpdated,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: 25,
      itemListElement: topFamilies.slice(0, 25).map((r) => ({
        '@type': 'ListItem',
        position: r.rank,
        name: `${r.name} (${r.primaryLab}) — Cumulative Impact ${r.cumulativeImpact.toFixed(1)}, ${r.rawCount} breakthroughs, ${r.verifiedRate}% formally verified`,
        url: `${SITE_URL}/topics/openai-vs-anthropic-vs-deepmind-science`,
      })),
    },
  };

  const modelsAppHtml = `
      <div class="container ssr-prerender" style="padding:2rem 1.25rem 3rem;">
        <header style="margin-bottom:1.5rem;">
          <p class="mono" style="font-size:0.76rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;">Novum Index · AI Systems &amp; Model Attribution · Edition ${escapeHtml(meta.lastUpdated)}</p>
          <h1 style="font-size:2rem;line-height:1.2;margin:0.35rem 0 0.65rem;">AI Models, Provers &amp; Research Labs Ranked by Scientific Breakthroughs (1969–2026)</h1>
          <p style="max-width:76ch;line-height:1.6;">
            Which AI models and research labs drive the largest real-world scientific impact? Novum Index benchmarks <strong>${topFamilies.length} AI model families</strong> and <strong>${topLabs.length} research labs</strong> across ${stats.total} verified breakthroughs using fractional (<code>1/k</code>) credit so multi-model collaborations never double-count. See also our head-to-head digest: <a href="/topics/openai-vs-anthropic-vs-deepmind-science">OpenAI vs. Anthropic Claude vs. Google DeepMind in Science</a>.
          </p>
        </header>

        <section aria-label="AI Paradigm Comparison" style="margin-bottom:1.5rem;">
          <h2 style="font-size:1.25rem;">Paradigm Comparison</h2>
          <ul>
            ${paradigmRows
              .map(
                (p) =>
                  `<li><strong>${escapeHtml(p.key)}</strong>: ${p.count} breakthroughs (${p.volumePct.toFixed(1)}% share), Cumulative Impact ${p.cumulativeImpact.toFixed(1)}, Avg Impact ${p.avgImpact.toFixed(1)}, Formally Verified ${p.verifiedRate}%, Autonomous ${p.autonomousRate}%</li>`
              )
              .join('\n            ')}
          </ul>
        </section>

        <section aria-label="Top 30 AI Model Families">
          <h2 style="font-size:1.25rem;">Top 30 AI Model Families by Cumulative Scientific Impact</h2>
          <ol>
            ${topFamilies
              .slice(0, 30)
              .map(
                (r) =>
                  `<li><strong>${escapeHtml(r.name)}</strong> (${escapeHtml(r.primaryLab)} · ${escapeHtml(r.dominantArchitecture)}) — Cumulative Impact: <strong>${r.cumulativeImpact.toFixed(1)}</strong> · Fractional Volume: ${formatVolume(r.volume)} (${r.rawCount} breakthroughs) · Avg: ${r.avgImpact.toFixed(1)} · Peak: ${r.peakImpact.toFixed(1)} · Formally Verified: ${r.verifiedRate}% · Autonomous: ${r.autonomousRate}%</li>`
              )
              .join('\n            ')}
          </ol>
        </section>

        <section aria-label="Top 20 Research Labs" style="margin-top:1.5rem;">
          <h2 style="font-size:1.25rem;">Top 20 Research Labs by AI System Attribution</h2>
          <ol>
            ${topLabs
              .slice(0, 20)
              .map(
                (r) =>
                  `<li><strong>${escapeHtml(r.name)}</strong> — Cumulative Impact: <strong>${r.cumulativeImpact.toFixed(1)}</strong> · Fractional Volume: ${formatVolume(r.volume)} (${r.rawCount} breakthroughs) · Avg: ${r.avgImpact.toFixed(1)} · Verified: ${r.verifiedRate}%</li>`
              )
              .join('\n            ')}
          </ol>
        </section>
      </div>`;

  injectIntoHtml(path.join(distDir, 'models.html'), {
    jsonLd: modelsJsonLd,
    innerAppHtml: modelsAppHtml,
  });

  // 3. Methodology (dist/methodology.html)
  const methJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${SITE_URL}/methodology`,
    url: `${SITE_URL}/methodology`,
    headline: 'Novum Index Scoring Rubric, Verification Tiers & AI Provenance Methodology',
    description: `Transparent 4-axis impact scoring formula (35% Depth, 25% Ripple, 20% Rigor, 20% Velocity), 4 epistemic verification tiers, AI paradigm taxonomy, and open-source governance across ${stats.total} breakthroughs.`,
    dateModified: meta.lastUpdated,
    author: { '@type': 'Organization', name: 'Novum Index', url: SITE_URL },
  };

  const methAppHtml = `
      <div class="container ssr-prerender" style="padding:2rem 1.25rem 3rem;">
        <header style="margin-bottom:1.5rem;">
          <p class="mono" style="font-size:0.76rem;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;">Open Methodology · Edition ${escapeHtml(meta.lastUpdated)}</p>
          <h1 style="font-size:2rem;line-height:1.2;margin:0.35rem 0 0.65rem;">How Novum Index Vets, Verifies, and Transparently Ranks AI Science</h1>
          <p style="max-width:76ch;line-height:1.6;">
            Novum Index exclusively tracks AI-assisted and autonomous AI scientific breakthroughs (${stats.total} entries from 1969 to 2026, benchmarked against ${stats.anchorsCount} historical calibration anchors). Composite scores are computed on a transparent 0–100 scale: <code>Impact = 0.35·Foundational + 0.25·Ripple + 0.20·Verification + 0.20·Velocity</code>.
          </p>
        </header>
        <section>
          <h2 style="font-size:1.25rem;">Four Scoring Dimensions</h2>
          <ul>
            ${DIMENSIONS.map(
              (d) =>
                `<li><strong>${escapeHtml(d.label)} (${meta.defaultWeights[d.key]}%)</strong>: ${escapeHtml(d.description)}</li>`
            ).join('\n            ')}
          </ul>
          <h2 style="font-size:1.25rem;margin-top:1.25rem;">Epistemic Verification Tiers</h2>
          <ul>
            <li><strong>Formally Verified (${stats.byVerification['Formally Verified'] || 0} entries)</strong>: Machine-checked formal proof in Lean 4 / Mathlib, Coq, Isabelle/HOL, HOL Light, or verified DRAT/LRAT SAT certificate.</li>
            <li><strong>Peer-Reviewed (${stats.byVerification['Peer-Reviewed'] || 0} entries)</strong>: Published in a refereed scientific journal or conference (Nature, Science, Cell, PNAS, STOC, POPL, SOSP) or audited by named specialists.</li>
            <li><strong>Preprint / Active Review (${stats.byVerification['Preprint / Active Review'] || 0} entries)</strong>: Public arXiv manuscript, GitHub/Lean repository, or technical report undergoing expert review.</li>
            <li><strong>Contested / Partial (${stats.byVerification['Contested / Partial'] || 0} entries)</strong>: Notable claim with active scholarly dispute over scope, specification framing, or completeness.</li>
          </ul>
        </section>
      </div>`;

  injectIntoHtml(path.join(distDir, 'methodology.html'), {
    jsonLd: methJsonLd,
    innerAppHtml: methAppHtml,
  });

  console.log('✓ Pre-rendered SEO & LLM-chat HTML + Schema.org @graph into dist/{index,models,methodology}.html');
}

runPrerender();
