import { escapeHtml } from '../scoring.js';
import { renderNavbar } from './Navbar.js';
import { PLATE_I_SVG } from './plateSvg.js';

export function renderHeader(meta, allItems, theme, state = null) {
  const totalCount = allItems.length;
  const pioneerCount = allItems.filter((b) => b.date < '2020-01-01').length;
  const earlyNeuralCount = allItems.filter((b) => b.date >= '2020-01-01' && b.date < '2024-01-01').length;
  const waveCount = allItems.filter((b) => b.date >= '2024-01-01').length;
  const formallyVerifiedCount = allItems.filter(
    (b) => b.verificationStatus === 'Formally Verified'
  ).length;
  const autonomousCount = allItems.filter((b) => b.aiRole === 'Autonomous AI').length;
  const assistedCount = totalCount - autonomousCount;
  const autonomousPct = Math.round((autonomousCount / Math.max(1, totalCount)) * 100);
  const count2024 = allItems.filter((b) => b.date.startsWith('2024')).length;
  const count2026 = allItems.filter((b) => b.date.startsWith('2026')).length;
  const accelFactor = count2024 > 0 ? `${(count2026 / count2024).toFixed(1)}×` : `${count2026}`;
  const openProblems = allItems.filter((b) => typeof b.yearsUnsolved === 'number' && b.yearsUnsolved > 0);
  const totalOpenYears = openProblems.reduce((sum, b) => sum + b.yearsUnsolved, 0);
  const openProblemCount = openProblems.length;

  const isOpenActive = Boolean(state?.openOnly);
  const isVerifiedActive = state?.status === 'Formally Verified';
  const isAutoActive = state?.aiRole === 'Autonomous AI';
  const isVelocityActive = state?.view === 'velocity';

  const isAllDefault =
    state &&
    state.view === 'leaderboard' &&
    state.discipline === 'all' &&
    state.paradigm === 'all' &&
    state.aiRole === 'all' &&
    state.status === 'all' &&
    state.year === 'all' &&
    !state.openOnly &&
    !state.search?.trim();

  return `
    ${renderNavbar({ activePage: 'index', theme, editionLabel: `Updated ${meta.lastUpdated}` })}

    <section class="hero" id="top">
      <div class="container">
        <div class="hero__grid">
          <div>
            <p class="hero__kicker">Open Scientific Ledger · 1969–2026</p>
            <h1 class="hero__title">
              Tracking the <em>exponential</em> rise of AI in scientific discovery.
            </h1>
            <p class="hero__lead">
              ${totalCount} verified AI-assisted and autonomous breakthroughs across math, CS, physics, biology, and chemistry—transparently scored with primary sources.
            </p>
          </div>
          <figure class="hero__artwork">
            <div class="hero__artwork-frame">
              ${PLATE_I_SVG}
            </div>
            <figcaption class="hero__artwork-caption">
              <a class="hero__artwork-link" href="./plate-i.svg" target="_blank" rel="noopener noreferrer" title="Open full-resolution vector SVG">PLATE I · NOVUM INDEX ↗</a>
              <span>MIT</span>
            </figcaption>
          </figure>
        </div>

        <div class="pulse-strip" role="group" aria-label="Interactive index highlights — click any metric to filter">
          <button
            type="button"
            class="pulse-stat pulse-stat--btn ${isAllDefault ? 'pulse-stat--current' : ''}"
            data-pulse-action="all"
            title="Show all ${totalCount} breakthroughs (${waveCount} in 2024–26, ${earlyNeuralCount} in 2020–23, ${pioneerCount} pre-2020)"
          >
            <div class="pulse-stat__value">${totalCount}</div>
            <div class="pulse-stat__label">AI Breakthroughs</div>
            <div class="pulse-stat__note">${waveCount} since 2024 · ${pioneerCount + earlyNeuralCount} anchors</div>
          </button>

          <button
            type="button"
            class="pulse-stat pulse-stat--btn ${isOpenActive ? 'pulse-stat--active' : ''}"
            data-pulse-action="open"
            aria-pressed="${isOpenActive ? 'true' : 'false'}"
            title="Filter to the ${openProblemCount} solved open problems ranked by years unsolved"
          >
            <div class="pulse-stat__value">${totalOpenYears.toLocaleString('en-US')}+ yrs</div>
            <div class="pulse-stat__label">Years Unsolved <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
            <div class="pulse-stat__note">${openProblemCount} open problems cracked</div>
          </button>

          <button
            type="button"
            class="pulse-stat pulse-stat--btn ${isVerifiedActive ? 'pulse-stat--active' : ''}"
            data-pulse-action="verified"
            aria-pressed="${isVerifiedActive ? 'true' : 'false'}"
            title="Filter to ${formallyVerifiedCount} formally verified machine-checked proofs"
          >
            <div class="pulse-stat__value">${formallyVerifiedCount}</div>
            <div class="pulse-stat__label">Formally Verified <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
            <div class="pulse-stat__note">Lean 4 · Rocq · Coq · SAT</div>
          </button>

          <button
            type="button"
            class="pulse-stat pulse-stat--btn ${isAutoActive ? 'pulse-stat--active' : ''}"
            data-pulse-action="autonomous"
            aria-pressed="${isAutoActive ? 'true' : 'false'}"
            title="Filter to ${autonomousCount} autonomous AI-led discoveries (${assistedCount} AI-assisted)"
          >
            <div class="pulse-stat__value">${autonomousPct}%</div>
            <div class="pulse-stat__label">Autonomous AI <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
            <div class="pulse-stat__note">${autonomousCount} autonomous · ${assistedCount} assisted</div>
          </button>

          <button
            type="button"
            class="pulse-stat pulse-stat--btn pulse-stat--wide-mobile ${isVelocityActive ? 'pulse-stat--active' : ''}"
            data-pulse-action="velocity"
            aria-pressed="${isVelocityActive ? 'true' : 'false'}"
            title="Open the Acceleration Curve chart"
          >
            <div class="pulse-stat__value">${accelFactor}</div>
            <div class="pulse-stat__label">2026 vs. 2024 Pace <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
            <div class="pulse-stat__note">${count2026} in ’26 vs. ${count2024} in ’24</div>
          </button>
        </div>
      </div>
    </section>
  `;
}
