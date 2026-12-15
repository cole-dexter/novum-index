import {
  DIMENSIONS,
  DISCIPLINE_META,
  WEIGHT_PRESETS,
  escapeHtml,
  formatDate,
  rankBreakthroughs,
} from './scoring.js';
import { renderStatusBadge } from './components/Leaderboard.js';
import { renderNavbar } from './components/Navbar.js';
import {
  loadInitialTheme,
  applyTheme,
  subscribeThemeSync,
} from './theme.js';

const REPO_URL = 'https://github.com/cole-dexter/novum-index';
let dataset = null;
let DEFAULT_WEIGHTS = { foundational: 35, ripple: 25, verification: 20, velocity: 20 };

let currentTheme = loadInitialTheme();
let expandTimeTable = false;
let expandAnchorsTable = false;

const RUBRIC_BANDS = {
  foundational: [
    ['95–100', 'Resolves a Millennium-tier or century-scale open problem, or creates a new foundational paradigm.'],
    ['85–94', 'Settles a major decades-old conjecture, overturns a longstanding barrier, or breaks a core scientific limit.'],
    ['75–84', 'Substantive conceptual advance, novel scientific discovery, or key structural theorem opening a sub-area.'],
    ['50–74', 'Meaningful partial result, specialized proof, or scoped methodological milestone.'],
  ],
  ripple: [
    ['90–100', 'Immediately reshapes multiple disciplines, clinical medicine, cryptography, or global scientific tooling.'],
    ['80–89', 'Strong downstream catalytic impact across adjacent subfields, engineering, or industrial research roadmaps.'],
    ['70–79', 'Deep impact within its home specialty with targeted cross-field spillover.'],
    ['50–69', 'High theoretical interest with primarily intra-disciplinary downstream applications.'],
  ],
  verification: [
    ['95–100', 'Machine-checked formal proof (e.g., Lean 4 / Mathlib kernel or Coq) with accepted definitions, or peer-reviewed & independently replicated.'],
    ['85–94', 'Formally verified pending human exposition, or published in a top peer-reviewed journal (<em>Nature</em>, <em>Science</em>, <em>Cell</em>) with strong telemetry.'],
    ['65–84', 'Reproduced with caveats, or machine-checked amid active community debate over scope, priority, or framing.'],
    ['50–64', 'Credible early preprint, GitHub release, or social-media proof still undergoing independent expert audit.'],
  ],
  velocity: [
    ['90–100', 'Compresses multi-decade or century-scale timelines into hours, days, or weeks via AI reasoning or formal synthesis.'],
    ['80–89', 'Major unexpected acceleration over historical pace (e.g., orders-of-magnitude screening or proof-search compression).'],
    ['70–79', 'Clear acceleration over manual workflows while still requiring substantial domain scaffolding or compute.'],
    ['50–69', 'Important pioneering automation proof-of-concept with modest throughput relative to modern foundation models.'],
  ],
};

const TIER_DEFINITIONS = [
  {
    status: 'Formally Verified',
    summary:
      'Backed by a machine-checked formal proof or verified certificate (such as Lean 4 / Mathlib, Coq, or an exact algebraic/DRAT verifier).',
    nuance:
      'Formal verification guarantees logical validity relative to the formal definitions encoded in the proof assistant. Any open questions regarding definition alignment, axiomatic assumptions, or human readability are documented candidly in each entry’s Verification Notes & Caveats.',
  },
  {
    status: 'Peer-Reviewed',
    summary:
      'Published in a refereed scientific journal or top conference (e.g., Nature, Science, Cell, PNAS, NeurIPS), officially graded by competition committees (e.g., IMO), or independently audited and accepted by named domain experts.',
    nuance:
      'Peer review confirms community vetting and reproducibility standards; preclinical or deployment caveats (such as translational toxicity or hardware scaling limits) remain explicitly tracked.',
  },
  {
    status: 'Preprint / Active Review',
    summary:
      'Credible breakthrough released via arXiv, a public GitHub/Lean repository, a lab technical report, or a primary researcher announcement on X that is currently undergoing independent expert refereeing.',
    nuance:
      'Because frontier AI discoveries now appear online months before journal print, tracking active-review entries transparently is essential to measuring the real-time acceleration curve—without conflating them with certified theorems.',
  },
  {
    status: 'Contested / Partial',
    summary:
      'Notable AI scientific claim or formalization accompanied by active scholarly disagreement over scope, problem framing, priority, or partiality of the result.',
    nuance:
      'Rather than silently omitting high-profile debates or inflating their rigor, contested entries carry explicit Verification & Rigor penalties and documented community counter-arguments.',
  },
];

const PARADIGM_DEFINITIONS = [
  {
    key: 'Symbolic / Classical',
    era: '1969 – 2024',
    colorVar: 'var(--ink-muted)',
    summary:
      'Automated theorem provers & halting deciders (SAM V, AURA, EQP, OTTER, FINDER, bbchallenge), expert systems (Meta-DENDRAL, MYCIN, PROSPECTOR), inductive logic & robot scientists (Golem, Adam, Eve), symbolic regression (Eureqa, SINDy), formal proof assistants (Coq, Isabelle/HOL, HOL Light, Lean 3), SAT solvers (Glucose, Cube-and-Conquer), and exact game solvers (Chinook, Cepheus).',
  },
  {
    key: 'Neural / Deep Learning',
    era: '1988 – 2026',
    colorVar: 'var(--disc-cs)',
    summary:
      'From early scientific neural pioneers (Qian–Sejnowski, PHD, Behler–Parrinello potentials, DeepBind, DeepSEA, RaptorX-Contact, Carleo–Troyer NQS, DeepVariant, AlphaFold 1, SpliceAI, D³M) to modern foundation models (AlphaFold 2/3, GNoME, Evo 2, MatterGen, GPT-5.2 gluon amplitudes).',
  },
  {
    key: 'Neuro-Symbolic',
    era: '2014 – 2026',
    colorVar: 'var(--disc-math)',
    summary:
      'Neural models tightly coupled to symbolic deduction engines, formal proof kernels (Lean 4 / Mathlib, Coq, SMT), MCTS, knowledge graphs, or automated programmatic evaluators (e.g., IBM KnIT, 3N-MCTS, AI Feynman, FunSearch, AlphaGeometry, AlphaProof, AlphaEvolve, Claude/GPT/Gemini Lean pipelines).',
  },
];

function renderMethodologyPage() {
  applyTheme(currentTheme);

  const ranked = rankBreakthroughs(dataset.breakthroughs, DEFAULT_WEIGHTS);
  const totalCount = ranked.length;
  const openProblems = ranked.filter((b) => typeof b.yearsUnsolved === 'number' && b.yearsUnsolved > 0);
  const totalOpenYears = openProblems.reduce((sum, b) => sum + b.yearsUnsolved, 0);
  const pairedTimeItems = ranked
    .filter((b) => b.yearsUnsolved && b.aiTimeToSolve)
    .sort((a, b) => b.yearsUnsolved - a.yearsUnsolved);
  const anchors = ranked
    .filter((b) => b.isAnchor)
    .sort((a, b) => a.date.localeCompare(b.date));

  const countByStatus = {};
  const countByParadigm = {};
  const countByRole = {};
  for (const item of ranked) {
    countByStatus[item.verificationStatus] = (countByStatus[item.verificationStatus] || 0) + 1;
    countByParadigm[item.aiParadigm] = (countByParadigm[item.aiParadigm] || 0) + 1;
    countByRole[item.aiRole] = (countByRole[item.aiRole] || 0) + 1;
  }

  const app = document.getElementById('app');
  app.innerHTML = `
    ${renderNavbar({ activePage: 'methodology', theme: currentTheme, editionLabel: `Edition ${dataset.meta.lastUpdated}` })}

    <section class="hero meth-hero">
      <div class="container">
        <p class="hero__kicker">Methodology · ${escapeHtml(dataset.meta.lastUpdated)}</p>
        <h1 class="hero__title meth-hero__title">
          How Novum Index <em>scores</em> AI science.
        </h1>
        <p class="hero__lead meth-hero__lead">
          An auditable 4-axis rubric for vetting and ranking AI-enabled breakthroughs—re-weightable live.
        </p>

        <nav class="meth-toc meth-toc--mobile" aria-label="Methodology sections">
          <a href="#scope">1. Scope</a>
          <a href="#rubric">2. Rubric</a>
          <a href="#presets">3. Presets</a>
          <a href="#verification">4. Verification</a>
          <a href="#paradigms">5. Paradigms</a>
          <a href="#time-compression">6. Time</a>
          <a href="#anchors">7. Anchors</a>
          <a href="#visualizations">8. Views</a>
          <a href="#governance">9. Governance</a>
        </nav>
      </div>
    </section>

    <main class="workspace">
      <div class="container meth-page-grid">
        <aside class="meth-rail" aria-label="On this page">
          <div class="meth-rail__sticky">
            <div class="meth-rail__title">Contents</div>
            <nav class="meth-rail__nav" aria-label="Methodology table of contents">
              <a href="#scope"><span>01</span>Scope &amp; Inclusion</a>
              <a href="#rubric"><span>02</span>4-Axis Rubric</a>
              <a href="#presets"><span>03</span>Weight Presets</a>
              <a href="#verification"><span>04</span>Verification Tiers</a>
              <a href="#paradigms"><span>05</span>Paradigms &amp; Role</a>
              <a href="#time-compression"><span>06</span>Human vs. AI Time</a>
              <a href="#anchors"><span>07</span>Calibration Anchors</a>
              <a href="#visualizations"><span>08</span>Visualizations</a>
              <a href="#governance"><span>09</span>Governance</a>
            </nav>
          </div>
        </aside>

        <div class="meth-layout">
        <!-- 1. Scope & Inclusion -->
        <section class="meth-section" id="scope" aria-labelledby="h-scope">
          <div class="meth-section__eyebrow">01</div>
          <h2 class="meth-section__title" id="h-scope">Scope &amp; Inclusion Criteria</h2>
          <p class="meth-prose">
            <strong>Novum Index tracks only AI-assisted and AI-led scientific breakthroughs.</strong> Purely human discoveries are out of scope so the index isolates AI’s direct contribution to science.
          </p>

          <div class="meth-two-col">
            <div class="meth-card">
              <h3>What Qualifies</h3>
              <ul class="meth-list">
                <li><strong>Substantive advance:</strong> A resolved/refuted conjecture, new bound, novel scientific discovery, or verified scientific foundation model.</li>
                <li><strong>Documented AI role:</strong> Explicit <code>aiRole</code> (<code>AI-Assisted</code> / <code>Autonomous AI</code>), <code>aiParadigm</code>, and <code>aiSystem</code>.</li>
                <li><strong>Primary source:</strong> Inspectable DOI, arXiv preprint, GitHub/Lean repo, technical report, or researcher release linking to proof/code.</li>
              </ul>
            </div>

            <div class="meth-card">
              <h3>Pre-Publication &amp; Exclusions</h3>
              <ul class="meth-list">
                <li><strong>No publication lag:</strong> Frontier Lean proofs and arXiv/GitHub releases are logged immediately under <code>Preprint / Active Review</code> or <code>Formally Verified</code> with explicit caveats.</li>
                <li><strong>Excluded:</strong> Purely human work, generic ML benchmark bumps without a scientific result, game-playing AI, and unverified claims lacking proofs or code.</li>
              </ul>
            </div>
          </div>
        </section>

        <!-- 2. 4-Axis Scoring Rubric -->
        <section class="meth-section" id="rubric" aria-labelledby="h-rubric">
          <div class="meth-section__eyebrow">02</div>
          <h2 class="meth-section__title" id="h-rubric">Four-Axis Impact Rubric</h2>
          <p class="meth-prose">
            Each entry is scored <code>0–100</code> on four orthogonal axes with written rationale in <code>data/entries/&lt;year&gt;/&lt;id&gt;.json</code>. Composite scores are computed live as a normalized weighted mean:
          </p>

          <div class="meth-formula-box" role="region" aria-label="Composite Impact Index formula">
            <div class="meth-formula__eq">
              <span class="meth-formula__lhs">Impact</span>
              <span class="meth-formula__op">=</span>
              <span class="meth-formula__frac">
                <span class="meth-formula__num">w<sub>depth</sub>·s<sub>depth</sub> + w<sub>ripple</sub>·s<sub>ripple</sub> + w<sub>rigor</sub>·s<sub>rigor</sub> + w<sub>velocity</sub>·s<sub>velocity</sub></span>
                <span class="meth-formula__den">w<sub>depth</sub> + w<sub>ripple</sub> + w<sub>rigor</sub> + w<sub>velocity</sub></span>
              </span>
            </div>
            <p class="meth-formula__note">
              Defaults: <strong>35%</strong> Depth · <strong>25%</strong> Ripple · <strong>20%</strong> Rigor · <strong>20%</strong> Velocity. Ties break by Depth, then date.
            </p>
          </div>

          <div class="meth-rubric-grid">
            ${DIMENSIONS.map(
              (d) => `
              <article class="meth-card">
                <div class="meth-rubric-card__head">
                  <h3>${escapeHtml(d.label)}</h3>
                  <span class="time-tag">${DEFAULT_WEIGHTS[d.key]}% default</span>
                </div>
                <p class="meth-card__desc">${escapeHtml(d.description)}</p>
                <dl class="meth-bands">
                  ${RUBRIC_BANDS[d.key]
                    .map(
                      ([band, desc]) => `
                    <div class="meth-band-row">
                      <dt class="mono">${band}</dt>
                      <dd>${desc}</dd>
                    </div>
                  `
                    )
                    .join('')}
                </dl>
              </article>
            `
            ).join('')}
          </div>
        </section>

        <!-- 3. Weight Presets -->
        <section class="meth-section" id="presets" aria-labelledby="h-presets">
          <div class="meth-section__eyebrow">03</div>
          <h2 class="meth-section__title" id="h-presets">Weight Presets</h2>
          <p class="meth-prose">
            Four built-in presets plus custom sliders encoded in shareable URLs (<code>?w=D,R,V,A</code>):
          </p>

          <div class="meth-table-wrap">
            <table class="meth-table">
              <thead>
                <tr>
                  <th>Preset</th>
                  <th>Depth</th>
                  <th>Ripple</th>
                  <th>Rigor</th>
                  <th>Velocity</th>
                  <th>Perspective</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${WEIGHT_PRESETS.map((p) => {
                  const wStr = `${p.weights.foundational},${p.weights.ripple},${p.weights.verification},${p.weights.velocity}`;
                  return `
                    <tr>
                      <td><strong>${escapeHtml(p.label)}</strong></td>
                      <td class="mono">${p.weights.foundational}%</td>
                      <td class="mono">${p.weights.ripple}%</td>
                      <td class="mono">${p.weights.verification}%</td>
                      <td class="mono">${p.weights.velocity}%</td>
                      <td>${escapeHtml(p.description)}</td>
                      <td><a class="meth-link" href="./?w=${wStr}">Open →</a></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- 4. Verification Tiers -->
        <section class="meth-section" id="verification" aria-labelledby="h-verification">
          <div class="meth-section__eyebrow">04</div>
          <h2 class="meth-section__title" id="h-verification">Verification Tiers</h2>
          <p class="meth-prose">
            Every entry carries one of four epistemic tiers as of <code>${escapeHtml(dataset.meta.lastUpdated)}</code>, updated as preprints complete review or proofs are checked.
          </p>

          <div class="meth-tier-grid">
            ${TIER_DEFINITIONS.map((t) => {
              const cnt = countByStatus[t.status] || 0;
              const pct = Math.round((cnt / Math.max(1, totalCount)) * 100);
              return `
                <article class="meth-card">
                  <div class="meth-rubric-card__head">
                    ${renderStatusBadge(t.status)}
                    <span class="mono meth-count-pill">${cnt} (${pct}%)</span>
                  </div>
                  <p class="meth-prose-sm" style="margin-top: 0.7rem;">${escapeHtml(t.summary)}</p>
                  <p class="meth-prose-muted">${escapeHtml(t.nuance)}</p>
                </article>
              `;
            }).join('')}
          </div>
        </section>

        <!-- 5. AI Paradigm & Provenance Taxonomy -->
        <section class="meth-section" id="paradigms" aria-labelledby="h-paradigms">
          <div class="meth-section__eyebrow">05</div>
          <h2 class="meth-section__title" id="h-paradigms">AI Paradigm &amp; Autonomy</h2>
          <p class="meth-prose">
            Entries are classified along two axes: <strong>Paradigm</strong> (<code>aiParadigm</code>) and <strong>Autonomy</strong> (<code>aiRole</code>).
          </p>

          <div class="meth-rubric-grid meth-rubric-grid--three">
            ${PARADIGM_DEFINITIONS.map((p) => {
              const cnt = countByParadigm[p.key] || 0;
              const pct = Math.round((cnt / Math.max(1, totalCount)) * 100);
              return `
                <article class="meth-card">
                  <div class="meth-rubric-card__head">
                    <h3 style="display:flex;align-items:center;gap:0.45rem;">
                      <span class="disc-tag__dot" style="background:${p.colorVar};width:9px;height:9px;"></span>
                      ${escapeHtml(p.key)}
                    </h3>
                    <span class="mono meth-count-pill">${cnt} (${pct}%)</span>
                  </div>
                  <div class="mono" style="font-size:0.72rem;color:var(--ink-muted);margin:0.2rem 0 0.55rem;">${p.era}</div>
                  <p class="meth-prose-sm">${escapeHtml(p.summary)}</p>
                  <a class="meth-link" style="display:inline-block;margin-top:0.65rem;" href="./?paradigm=${encodeURIComponent(p.key)}">Filter →</a>
                </article>
              `;
            }).join('')}
          </div>

          <div class="meth-two-col" style="margin-top: 1rem;">
            <div class="meth-card">
              <div class="meth-rubric-card__head">
                <h3>Autonomous AI</h3>
                <span class="mono meth-count-pill">${countByRole['Autonomous AI'] || 0} (${Math.round(((countByRole['Autonomous AI'] || 0) / Math.max(1, totalCount)) * 100)}%)</span>
              </div>
              <p class="meth-prose-sm" style="margin-top:0.5rem;">
                Produced primarily by autonomous search, evolutionary coding, or multi-agent reasoning with minimal step-by-step human steering (e.g., EQP, AlphaTensor, FunSearch, AlphaEvolve).
              </p>
            </div>
            <div class="meth-card">
              <div class="meth-rubric-card__head">
                <h3>AI-Assisted</h3>
                <span class="mono meth-count-pill">${countByRole['AI-Assisted'] || 0} (${Math.round(((countByRole['AI-Assisted'] || 0) / Math.max(1, totalCount)) * 100)}%)</span>
              </div>
              <p class="meth-prose-sm" style="margin-top:0.5rem;">
                Human scientists actively formulating, steering, debugging, or experimentally validating discoveries powered by AI models (e.g., Halicin, AlphaFold 2/3, Alpöge &amp; Claude).
              </p>
            </div>
          </div>
        </section>

        <!-- 6. Human Years Unsolved vs. AI Time -->
        <section class="meth-section" id="time-compression" aria-labelledby="h-time">
          <div class="meth-section__eyebrow">06</div>
          <h2 class="meth-section__title" id="h-time">Human Years Unsolved vs. AI Time</h2>
          <ul class="meth-list meth-list--wide">
            <li><strong><code>yearsUnsolved</code> (${totalOpenYears.toLocaleString('en-US')}+ yrs across ${openProblems.length} problems):</strong> Populated <em>only</em> for named open problems, measured from formal posing to resolution. Set to <code>null</code> for formalizations of already-proven theorems and general platforms.</li>
            <li><strong><code>aiTimeToSolve</code>:</strong> Populated <em>only</em> when primary sources explicitly document AI runtime or turnaround (e.g., <code>16 hours</code>, <code>1 weekend</code>); never estimated.</li>
          </ul>

          <div class="meth-table-wrap">
            <table class="meth-table">
              <thead>
                <tr>
                  <th>Breakthrough</th>
                  <th>Human Wait</th>
                  <th>AI Time</th>
                  <th>Paradigm</th>
                  <th>Verification</th>
                </tr>
              </thead>
              <tbody>
                ${(expandTimeTable ? pairedTimeItems : pairedTimeItems.slice(0, 12))
                  .map(
                    (b) => `
                  <tr>
                    <td><a class="meth-link" href="./#breakthrough/${encodeURIComponent(b.id)}">${escapeHtml(b.shortTitle.replace(' (Anchor)', ''))}</a></td>
                    <td class="mono">${b.yearsUnsolved} yrs open</td>
                    <td><span class="time-tag time-tag--solved">${escapeHtml(b.aiTimeToSolve)}</span></td>
                    <td class="mono" style="font-size:0.74rem;color:var(--ink-secondary);">${escapeHtml(b.aiParadigm)}</td>
                    <td>${renderStatusBadge(b.verificationStatus)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
            ${
              pairedTimeItems.length > 12
                ? `
              <div class="meth-table-footer">
                <span class="mono meth-table-footer__info">${expandTimeTable ? pairedTimeItems.length : 12} of ${pairedTimeItems.length} entries</span>
                <button type="button" class="nav-btn nav-btn--xs" data-toggle-meth-table="time">
                  ${expandTimeTable ? 'Show top 12 ▴' : `Show all ${pairedTimeItems.length} ▾`}
                </button>
              </div>`
                : ''
            }
          </div>
        </section>

        <!-- 7. Historical Pioneers & Calibration Anchors -->
        <section class="meth-section" id="anchors" aria-labelledby="h-anchors">
          <div class="meth-section__eyebrow">07</div>
          <h2 class="meth-section__title" id="h-anchors">Calibration Anchors (1969–2024)</h2>
          <p class="meth-prose">
            To prevent recency bias, the index maintains <strong>${anchors.length} historical anchors</strong> (<code>isAnchor: true</code>): <strong>${anchors.filter((a) => a.date < '2020-01-01').length} pre-2020 pioneers</strong> across symbolic provers and early neural science, plus <strong>${anchors.filter((a) => a.date >= '2020-01-01').length} 2020–2024 landmarks</strong>—with AlphaFold 2 (<code>98.3</code>) setting the upper reference ceiling.
          </p>
          <p class="meth-prose" style="margin-top:0.75rem;">
            <strong>Strict AI-Only Boundary:</strong> Custom non-AI brute-force computation without AI reasoning, learning, or formal-prover deduction (e.g., Appel &amp; Haken 1976, Lam 1989, Tucker 2002) and textbook rediscovery demos (e.g., Logic Theorist 1956, BACON 1981) are excluded.
          </p>

          <div class="meth-table-wrap">
            <table class="meth-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Anchor</th>
                  <th>Discipline</th>
                  <th>Paradigm</th>
                  <th style="text-align:right;">Impact</th>
                </tr>
              </thead>
              <tbody>
                ${(
                  expandAnchorsTable
                    ? anchors
                    : [...anchors]
                        .sort((a, b) => b.compositeScore - a.compositeScore)
                        .slice(0, 12)
                        .sort((a, b) => a.date.localeCompare(b.date))
                )
                  .map((a) => {
                    const disc = DISCIPLINE_META[a.discipline];
                    return `
                    <tr>
                      <td class="mono" style="white-space:nowrap;">${formatDate(a.date)}</td>
                      <td><a class="meth-link" href="./#breakthrough/${encodeURIComponent(a.id)}">${escapeHtml(a.title)}</a></td>
                      <td><span class="disc-tag" style="color:${disc.colorVar};background:${disc.bgVar};"><span class="disc-tag__dot" style="background:${disc.colorVar};"></span>${escapeHtml(disc.short)}</span></td>
                      <td class="mono" style="font-size:0.74rem;color:var(--ink-secondary);">${escapeHtml(a.aiParadigm)}</td>
                      <td class="mono" style="text-align:right;font-weight:600;">${a.compositeScore.toFixed(1)}</td>
                    </tr>
                  `;
                  })
                  .join('')}
              </tbody>
            </table>
            ${
              anchors.length > 12
                ? `
              <div class="meth-table-footer">
                <span class="mono meth-table-footer__info">${
                  expandAnchorsTable
                    ? `All ${anchors.length} anchors (1969–2024)`
                    : `12 flagship of ${anchors.length} anchors`
                }</span>
                <button type="button" class="nav-btn nav-btn--xs" data-toggle-meth-table="anchors">
                  ${expandAnchorsTable ? 'Collapse ▴' : `Show all ${anchors.length} ▾`}
                </button>
              </div>`
                : ''
            }
          </div>
        </section>

        <!-- 8. Visualizations -->
        <section class="meth-section" id="visualizations" aria-labelledby="h-viz">
          <div class="meth-section__eyebrow">08</div>
          <h2 class="meth-section__title" id="h-viz">Visualizations</h2>
          <div class="meth-two-col">
            <div class="meth-card">
              <h3>Index</h3>
              <p class="meth-prose-sm">Live-ranked leaderboard with <code>Editorial</code> / <code>Compact</code> density and inline <code>D · R · V · A</code> sparklines.</p>
              <a class="meth-link" href="./">Open →</a>
            </div>
            <div class="meth-card">
              <h3>Timeline</h3>
              <p class="meth-prose-sm">Date vs. Impact (or any sub-score) with box-zoom, pan, and split/linear time scales. Diamonds (<code>◆</code>) = symbolic; circles (<code>●</code>) = neural/hybrid; outer rings = formally verified.</p>
              <a class="meth-link" href="./?view=timeline">Open →</a>
            </div>
            <div class="meth-card">
              <h3>Velocity</h3>
              <p class="meth-prose-sm">Stacked era/quarter/monthly bars paired with linear or log cumulative curves for <code>Count</code>, <code>Human Yrs</code>, or <code>Impact Sum</code>.</p>
              <a class="meth-link" href="./?view=velocity">Open →</a>
            </div>
            <div class="meth-card">
              <h3>Lineage</h3>
              <p class="meth-prose-sm">Directed <code>enables</code> dependency graph across six eras with pan/zoom and <code>Full Chain</code> vs. <code>1-Hop</code> tracing.</p>
              <a class="meth-link" href="./?view=lineage">Open →</a>
            </div>
            <div class="meth-card">
              <h3>Plate I</h3>
              <p class="meth-prose-sm">Interactive cartography uniting 14 analytical curves, ${totalCount} Vogel-packed discovery stars, ${(dataset.audits || []).length || 8} audit verniers, and a <code>1969–2026</code> replay.</p>
              <a class="meth-link" href="./?view=plate">Open →</a>
            </div>
            <div class="meth-card">
              <h3>Literature Audits</h3>
              <p class="meth-prose-sm">Tracked separately in <code>data/audits.json</code> so bulk formalization and error-hunting sweeps never dilute breakthroughs—separating scan volume from human-confirmed errors.</p>
              <a class="meth-link" href="./?view=audits">Open →</a>
            </div>
          </div>
        </section>

        <!-- 9. Open Governance & Reproducibility -->
        <section class="meth-section" id="governance" aria-labelledby="h-gov">
          <div class="meth-section__eyebrow">09</div>
          <h2 class="meth-section__title" id="h-gov">Open Data &amp; Governance</h2>
          <p class="meth-prose">
            Every entry is a standalone MIT-licensed JSON file under <code>data/entries/&lt;year&gt;/&lt;id&gt;.json</code>, validated in CI against <code>data/schema.json</code> for strict AI-only provenance, bounded sub-scores, primary URLs, and lineage integrity.
          </p>
          <div class="meth-cta-row">
            <a class="nav-btn nav-btn--primary" href="${REPO_URL}/issues/new?template=submit-breakthrough.yml" target="_blank" rel="noopener noreferrer">Submit Breakthrough</a>
            <a class="nav-btn" href="${REPO_URL}/issues/new?template=challenge-score.yml" target="_blank" rel="noopener noreferrer">Challenge Score</a>
            <a class="nav-btn" href="/topics">Topic Guides</a>
            <a class="nav-btn" href="/ai">AI Index</a>
            <a class="nav-btn" href="/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a>
            <a class="nav-btn" href="/data/breakthroughs.json" target="_blank" rel="noopener noreferrer">JSON Data</a>
            <a class="nav-btn" href="/">← Index</a>
          </div>
        </section>
        </div>
      </div>
    </main>

    <footer class="site-footer">
      <div class="container site-footer__inner">
        <div>
          <strong>Novum Index</strong> · MIT · Updated ${escapeHtml(dataset.meta.lastUpdated)}
        </div>
        <div class="site-footer__links">
          <a href="/">Index</a>
          <a href="/topics">Topics</a>
          <a href="/models">AI Systems</a>
          <a href="/ai">AI Index</a>
          <a href="/llms.txt">llms.txt</a>
          <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
    </footer>
  `;
}

export function mountMethodologyPage(loadedDataset) {
  dataset = loadedDataset;
  DEFAULT_WEIGHTS = { ...dataset.meta.defaultWeights };
  currentTheme = loadInitialTheme();
  expandTimeTable = false;
  expandAnchorsTable = false;
  applyTheme(currentTheme);

  const controller = new AbortController();
  const { signal } = controller;
  const app = document.getElementById('app');

  renderMethodologyPage();

  app?.addEventListener(
    'click',
    (e) => {
      const themeBtn = e.target.closest('#theme-toggle-btn');
      if (themeBtn) {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        applyTheme(currentTheme, { persist: true });
        if (dataset) renderMethodologyPage();
        return;
      }

      const tableToggle = e.target.closest('[data-toggle-meth-table]');
      if (tableToggle) {
        const which = tableToggle.dataset.toggleMethTable;
        if (which === 'time') expandTimeTable = !expandTimeTable;
        else if (which === 'anchors') expandAnchorsTable = !expandAnchorsTable;
        if (dataset) renderMethodologyPage();
      }
    },
    { signal }
  );

  subscribeThemeSync(
    (nextTheme) => {
      if (nextTheme === currentTheme) return;
      currentTheme = nextTheme;
      if (dataset) renderMethodologyPage();
    },
    { signal }
  );

  return () => {
    controller.abort();
  };
}
