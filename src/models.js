let dataset = null;
import {
  DISCIPLINE_META,
  WEIGHT_PRESETS,
  escapeHtml,
  formatDate,
  rankBreakthroughs,
} from './scoring.js';
import {
  ARCHITECTURE_META,
  GROUP_BY_OPTIONS,
  PARADIGM_META,
  RANK_BY_OPTIONS,
  aggregateModelRankings,
  computeParadigmComparison,
  formatVolume,
} from './modelAnalytics.js';
import {
  renderModelBarChart,
  renderModelQuadrantChart,
  bindModelChartInteractions,
} from './visualizations/ModelCharts.js';
import { renderStatusBadge } from './components/Leaderboard.js';
import { renderNavbar } from './components/Navbar.js';
import {
  openChartShareModal,
  closeChartShareModal,
} from './components/ChartShareModal.js';
import {
  loadInitialTheme,
  applyTheme,
  subscribeThemeSync,
} from './theme.js';

const REPO_URL = 'https://github.com/cole-dexter/novum-index';
const MODELS_PAGE_SIZE = 40;
let modelsToastTimer = null;

function showModelsToast(message) {
  let el = document.getElementById('novum-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'novum-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('toast--visible');
  clearTimeout(modelsToastTimer);
  modelsToastTimer = setTimeout(() => {
    el.classList.remove('toast--visible');
  }, 2600);
}

const state = {
  theme: loadInitialTheme(),
  groupBy: 'family',
  sortBy: 'cumulativeImpact',
  attribution: 'fractional',
  paradigm: 'all',
  discipline: 'all',
  era: 'all',
  minBreakthroughs: 1,
  rubricPreset: 'balanced',
  showAnalytics: true,
  chartView: 'quadrant',
  quadrantY: 'avgImpact',
  paradigmBarMetric: 'impact',
  search: '',
  visibleLimit: MODELS_PAGE_SIZE,
  expandedIds: new Set(),
};

function hydrateStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const group = params.get('group');
  if (GROUP_BY_OPTIONS.some((o) => o.id === group)) state.groupBy = group;

  const sort = params.get('sort');
  if (RANK_BY_OPTIONS.some((o) => o.id === sort)) state.sortBy = sort;

  const attr = params.get('attr');
  if (attr === 'fractional' || attr === 'full') state.attribution = attr;

  const paradigm = params.get('paradigm');
  if (
    ['Neural / Deep Learning', 'Neuro-Symbolic', 'Symbolic / Classical'].includes(paradigm)
  ) {
    state.paradigm = paradigm;
  }

  const discipline = params.get('discipline');
  if (discipline && DISCIPLINE_META[discipline]) state.discipline = discipline;

  const era = params.get('era');
  if (['all', '2024-2026', '2020-2023', 'pre-2020'].includes(era)) state.era = era;

  const preset = params.get('preset');
  if (WEIGHT_PRESETS.some((p) => p.id === preset)) state.rubricPreset = preset;

  if (params.get('min') === '2') state.minBreakthroughs = 2;

  const searchParam = params.get('search');
  if (searchParam) state.search = searchParam;

  const chartParam = params.get('chart');
  if (chartParam === 'quadrant' || chartParam === 'bars') state.chartView = chartParam;

  const qyParam = params.get('qy');
  if (qyParam === 'avgImpact' || qyParam === 'peakImpact') state.quadrantY = qyParam;
}

function syncUrl() {
  const url = new URL(window.location.href);
  const setOrDelete = (key, val, defVal) => {
    if (val !== defVal) url.searchParams.set(key, String(val));
    else url.searchParams.delete(key);
  };
  setOrDelete('group', state.groupBy, 'family');
  setOrDelete('sort', state.sortBy, 'cumulativeImpact');
  setOrDelete('attr', state.attribution, 'fractional');
  setOrDelete('paradigm', state.paradigm, 'all');
  setOrDelete('discipline', state.discipline, 'all');
  setOrDelete('era', state.era, 'all');
  setOrDelete('preset', state.rubricPreset, 'balanced');
  setOrDelete('min', state.minBreakthroughs, 1);
  setOrDelete('search', state.search.trim(), '');
  setOrDelete('chart', state.chartView, 'quadrant');
  setOrDelete('qy', state.quadrantY, 'avgImpact');

  try {
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore
  }
}

function getActiveWeights() {
  const preset = WEIGHT_PRESETS.find((p) => p.id === state.rubricPreset);
  return preset ? { ...preset.weights } : { ...dataset.meta.defaultWeights };
}

function filterBreakthroughsForModels(ranked) {
  return ranked.filter((item) => {
    if (state.paradigm !== 'all' && item.aiParadigm !== state.paradigm) return false;
    if (state.discipline !== 'all' && item.discipline !== state.discipline) return false;
    if (state.era === '2024-2026' && item.date < '2024-01-01') return false;
    if (state.era === '2020-2023' && (item.date < '2020-01-01' || item.date >= '2024-01-01')) {
      return false;
    }
    if (state.era === 'pre-2020' && item.date >= '2020-01-01') return false;
    return true;
  });
}

function ensureTooltip() {
  let el = document.getElementById('viz-floating-tooltip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'viz-floating-tooltip';
    el.className = 'viz-tooltip';
    el.setAttribute('role', 'tooltip');
    document.body.appendChild(el);
  }
  return el;
}

function hideTooltip() {
  const tip = document.getElementById('viz-floating-tooltip');
  if (tip) tip.classList.remove('viz-tooltip--visible');
}

function showTooltip(ev, html) {
  const tip = ensureTooltip();
  tip.innerHTML = html;
  tip.classList.add('viz-tooltip--visible');
  const tipW = tip.offsetWidth || 310;
  const tipH = tip.offsetHeight || 120;
  const x =
    ev.clientX + 14 + tipW > window.innerWidth - 12
      ? Math.max(12, ev.clientX - tipW - 14)
      : Math.max(12, ev.clientX + 14);
  const y =
    ev.clientY - 12 + tipH > window.innerHeight - 12
      ? Math.max(12, window.innerHeight - tipH - 12)
      : Math.max(12, ev.clientY - 12);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

function renderPulseStrip(allRows, filteredBreakthroughs, allRanked) {
  const famCount = aggregateModelRankings(allRanked, { groupBy: 'family' }).length;
  const modCount = aggregateModelRankings(allRanked, { groupBy: 'model' }).length;

  const byCum = [...allRows].sort((a, b) => b.cumulativeImpact - a.cumulativeImpact);
  const topCum = byCum[0] || null;

  const byPeak = [...allRows].sort(
    (a, b) => b.peakImpact - a.peakImpact || b.cumulativeImpact - a.cumulativeImpact
  );
  const topPeak = byPeak[0] || null;

  const byVerified = [...allRows].sort(
    (a, b) => b.verifiedCount - a.verifiedCount || b.cumulativeImpact - a.cumulativeImpact
  );
  const topVerified = byVerified[0] && byVerified[0].verifiedCount > 0 ? byVerified[0] : null;

  const byAvgMulti = allRows
    .filter((r) => r.rawCount >= 2)
    .sort((a, b) => b.avgImpact - a.avgImpact || b.volume - a.volume);
  const topAvgMulti = byAvgMulti[0] || allRows[0] || null;

  const cleanName = (str) => {
    if (!str) return '—';
    return str
      .replace(/^RoseTTAFold\s*&\s*RFdiffusion.*$/i, 'RoseTTAFold Suite')
      .replace(/\s*\([^)]*\)$/, '')
      .replace(/\s+Lineage$/, '')
      .replace(/\s+Structural Suite$/, ' Suite')
      .replace(/\s+Regulatory Suite$/, '')
      .replace(/\s+& Research$/, '');
  };

  return `
    <div class="pulse-strip" aria-label="AI Systems overview metrics">
      <div class="pulse-stat">
        <div class="pulse-stat__value">${allRows.length}</div>
        <div class="pulse-stat__label">${escapeHtml(GROUP_BY_OPTIONS.find((g) => g.id === state.groupBy)?.label || 'Entries')} Ranked</div>
        <div class="pulse-stat__note">${famCount} families · ${modCount} systems · ${filteredBreakthroughs.length} results</div>
      </div>

      <button
        type="button"
        class="pulse-stat pulse-stat--btn"
        ${topCum ? `data-jump-model="${escapeHtml(topCum.id)}"` : 'disabled'}
        title="${topCum ? `Inspect ${escapeHtml(topCum.name)}` : ''}"
      >
        <div class="pulse-stat__value models-stat-title">${escapeHtml(cleanName(topCum?.name))}</div>
        <div class="pulse-stat__label">#1 Cumulative Impact <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
        <div class="pulse-stat__note">${topCum ? `${Math.round(topCum.cumulativeImpact).toLocaleString('en-US')} pts · ${formatVolume(topCum.volume)} vol` : 'No matching systems'}</div>
      </button>

      <button
        type="button"
        class="pulse-stat pulse-stat--btn"
        ${topPeak ? `data-jump-model="${escapeHtml(topPeak.id)}"` : 'disabled'}
        title="${topPeak ? `Inspect ${escapeHtml(topPeak.name)}` : ''}"
      >
        <div class="pulse-stat__value models-stat-title">${escapeHtml(cleanName(topPeak?.name))}</div>
        <div class="pulse-stat__label">#1 Peak Breakthrough <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
        <div class="pulse-stat__note">${topPeak ? `${topPeak.peakImpact.toFixed(1)}/100 · ${escapeHtml(cleanName(topPeak.peakBreakthrough?.shortTitle))}` : '—'}</div>
      </button>

      <button
        type="button"
        class="pulse-stat pulse-stat--btn"
        ${topVerified ? `data-jump-model="${escapeHtml(topVerified.id)}"` : 'disabled'}
        title="${topVerified ? `Inspect ${escapeHtml(topVerified.name)}` : ''}"
      >
        <div class="pulse-stat__value models-stat-title">${escapeHtml(cleanName(topVerified?.name))}</div>
        <div class="pulse-stat__label">#1 Formal Verification <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
        <div class="pulse-stat__note">${topVerified ? `${formatVolume(topVerified.verifiedCount)} formal proofs (${topVerified.verifiedRate}%)` : '0 formal proofs in filter'}</div>
      </button>

      <button
        type="button"
        class="pulse-stat pulse-stat--btn pulse-stat--wide-mobile"
        ${topAvgMulti ? `data-jump-model="${escapeHtml(topAvgMulti.id)}"` : 'disabled'}
        title="${topAvgMulti ? `Inspect ${escapeHtml(topAvgMulti.name)}` : ''}"
      >
        <div class="pulse-stat__value models-stat-title">${escapeHtml(cleanName(topAvgMulti?.name))}</div>
        <div class="pulse-stat__label">Top Avg Impact (2+ Hits) <span class="pulse-stat__cue" aria-hidden="true">→</span></div>
        <div class="pulse-stat__note">${topAvgMulti ? `${topAvgMulti.avgImpact.toFixed(1)} avg across ${formatVolume(topAvgMulti.volume)} results` : '—'}</div>
      </button>
    </div>
  `;
}

function renderParadigmStrip(filteredBreakthroughs) {
  const comparison = computeParadigmComparison(filteredBreakthroughs);
  const useImpact = state.paradigmBarMetric === 'impact';

  return `
    <section class="models-paradigm-section" aria-labelledby="paradigm-compare-heading">
      <div class="models-section-head">
        <div>
          <h2 id="paradigm-compare-heading" class="models-section-title">Paradigm Share: Neural Nets vs. Neuro-Symbolic vs. Symbolic AI</h2>
          <p class="models-section-sub">Click any paradigm card to filter the rankings below. Compares volume, cumulative impact, mean rigor, formal verification, and autonomy.</p>
        </div>
        <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Paradigm bar share metric">
          <button type="button" data-paradigm-bar="impact" aria-pressed="${useImpact ? 'true' : 'false'}">Impact Share</button>
          <button type="button" data-paradigm-bar="volume" aria-pressed="${!useImpact ? 'true' : 'false'}">Volume Share</button>
        </div>
      </div>

      <div class="models-share-bar" role="img" aria-label="Proportional share across AI paradigms">
        ${comparison
          .map((p) => {
            const pct = useImpact ? p.impactPct : p.volumePct;
            if (pct <= 0) return '';
            return `
              <div
                class="models-share-bar__seg"
                style="width: ${pct.toFixed(2)}%; background: ${p.meta.colorVar};"
                title="${escapeHtml(p.key)}: ${pct.toFixed(1)}% (${p.count} breakthroughs, ${Math.round(p.cumulativeImpact).toLocaleString('en-US')} cumulative pts)"
              >
                ${pct >= 11 ? `<span>${pct.toFixed(0)}%</span>` : ''}
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="models-paradigm-grid">
        ${comparison
          .map((p) => {
            const isSelected = state.paradigm === p.key;
            const eraStr =
              p.firstYear && p.lastYear
                ? p.firstYear === p.lastYear
                  ? String(p.firstYear)
                  : `${p.firstYear}–${p.lastYear}`
                : '—';
            return `
              <button
                type="button"
                class="models-paradigm-card ${isSelected ? 'models-paradigm-card--active' : ''}"
                data-toggle-paradigm="${escapeHtml(p.key)}"
                aria-pressed="${isSelected ? 'true' : 'false'}"
              >
                <div class="models-paradigm-card__top">
                  <span class="models-paradigm-card__name">
                    <span class="viz-legend__dot" style="background: ${p.meta.colorVar};"></span>
                    ${escapeHtml(p.key)}
                  </span>
                  <span class="models-paradigm-card__era">${eraStr}</span>
                </div>
                <div class="models-paradigm-card__hero">
                  <span class="models-paradigm-card__count">${p.count}</span>
                  <span class="models-paradigm-card__pct">${p.volumePct.toFixed(1)}% vol · ${Math.round(p.cumulativeImpact).toLocaleString('en-US')} cum. pts</span>
                </div>
                <div class="models-paradigm-card__metrics">
                  <span>Avg <strong>${p.avgImpact.toFixed(1)}</strong></span>
                  <span>Peak <strong>${p.peakImpact.toFixed(1)}</strong></span>
                  <span>Verified <strong>${p.verifiedRate}%</strong></span>
                  <span>Autonomous <strong>${p.autonomousRate}%</strong></span>
                </div>
                ${
                  p.peakItem
                    ? `<div class="models-paradigm-card__peak">Top result: ${escapeHtml(p.peakItem.shortTitle)}</div>`
                    : ''
                }
              </button>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderControlsBar(allBreakthroughs) {
  const hasFilters =
    state.paradigm !== 'all' ||
    state.discipline !== 'all' ||
    state.era !== 'all' ||
    state.minBreakthroughs > 1 ||
    state.rubricPreset !== 'balanced' ||
    state.search.trim() !== '';

  return `
    <div class="controls-bar models-controls-bar">
      <div class="controls-bar__top">
        <div class="view-tabs" role="tablist" aria-label="Grouping lens">
          ${GROUP_BY_OPTIONS.map(
            (g) => `
            <button
              type="button"
              role="tab"
              class="view-tab"
              data-group-by="${g.id}"
              aria-selected="${state.groupBy === g.id ? 'true' : 'false'}"
            >
              <span>${escapeHtml(g.label)}</span>
            </button>
          `
          ).join('')}
        </div>

        <div class="controls-bar__right models-attr-group">
          <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Multi-model attribution mode">
            <button
              type="button"
              data-attribution="fractional"
              aria-pressed="${state.attribution === 'fractional' ? 'true' : 'false'}"
              title="Fractional share (1/k on joint breakthroughs) so totals sum cleanly without double-counting"
            >Fractional (1/k)</button>
            <button
              type="button"
              data-attribution="full"
              aria-pressed="${state.attribution === 'full' ? 'true' : 'false'}"
              title="Awards full 1.0 credit to each contributing AI system on joint or independently reproduced breakthroughs"
            >Full Co-Credit</button>
          </div>

          <button
            type="button"
            class="tuner-toggle"
            id="models-analytics-toggle"
            aria-expanded="${state.showAnalytics ? 'true' : 'false'}"
            title="Show or hide Paradigm Share and Volume × Impact charts"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="2.5"/><circle cx="15" cy="9" r="3"/><circle cx="19" cy="16" r="2"/><path d="M3 3v18h18"/></svg>
            <span>Charts</span>
          </button>
        </div>
      </div>

      <div class="filter-primary-row models-filter-row">
        <div class="search-box search-box--compact">
          <svg class="search-box__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="search"
            id="models-search-input"
            class="search-box__input"
            placeholder="Search models or labs…"
            value="${escapeHtml(state.search)}"
            aria-label="Search AI systems and models"
          />
          ${
            state.search.trim()
              ? `<button type="button" class="search-box__clear" id="models-search-clear" aria-label="Clear search" title="Clear search">×</button>`
              : ''
          }
        </div>

        <select id="models-sort-select" class="filter-select" aria-label="Rank AI systems by metric">
          ${RANK_BY_OPTIONS.map(
            (opt) =>
              `<option value="${opt.id}" ${state.sortBy === opt.id ? 'selected' : ''}>Rank: ${escapeHtml(opt.label)}</option>`
          ).join('')}
        </select>

        <select id="models-filter-discipline" class="filter-select" aria-label="Filter by scientific discipline">
          <option value="all" ${state.discipline === 'all' ? 'selected' : ''}>All Disciplines (${allBreakthroughs.length})</option>
          ${Object.keys(DISCIPLINE_META)
            .map(
              (d) =>
                `<option value="${escapeHtml(d)}" ${state.discipline === d ? 'selected' : ''}>${escapeHtml(d)}</option>`
            )
            .join('')}
        </select>

        <select id="models-filter-paradigm" class="filter-select" aria-label="Filter by AI paradigm">
          <option value="all" ${state.paradigm === 'all' ? 'selected' : ''}>All Paradigms</option>
          ${Object.keys(PARADIGM_META)
            .map(
              (p) =>
                `<option value="${escapeHtml(p)}" ${state.paradigm === p ? 'selected' : ''}>${escapeHtml(p)}</option>`
            )
            .join('')}
        </select>

        <select id="models-filter-era" class="filter-select" aria-label="Filter by historical era">
          <option value="all" ${state.era === 'all' ? 'selected' : ''}>All Eras (1969–2026)</option>
          <option value="2024-2026" ${state.era === '2024-2026' ? 'selected' : ''}>2024–2026 Surge</option>
          <option value="2020-2023" ${state.era === '2020-2023' ? 'selected' : ''}>2020–2023 Early</option>
          <option value="pre-2020" ${state.era === 'pre-2020' ? 'selected' : ''}>Pre-2020 Pioneers</option>
        </select>

        <select id="models-rubric-preset" class="filter-select" aria-label="Impact scoring rubric weights">
          ${WEIGHT_PRESETS.map(
            (p) =>
              `<option value="${p.id}" ${state.rubricPreset === p.id ? 'selected' : ''}>Rubric: ${escapeHtml(p.label)}</option>`
          ).join('')}
        </select>

        <button
          type="button"
          class="disc-pill"
          id="models-min-toggle"
          aria-pressed="${state.minBreakthroughs >= 2 ? 'true' : 'false'}"
          title="Filter to AI systems with 2 or more breakthroughs (useful when ranking by Average Impact)"
        >
          <span>2+ Hits</span>
        </button>

        <button
          type="button"
          class="nav-btn nav-btn--xs"
          id="models-clear-filters"
          ${hasFilters ? '' : 'hidden'}
        >Reset</button>
      </div>
    </div>
  `;
}

function renderChartsCard(rows) {
  const isQuad = state.chartView === 'quadrant';
  const groupLabel = GROUP_BY_OPTIONS.find((g) => g.id === state.groupBy)?.label || 'AI Systems';

  return `
    <section class="viz-card models-chart-card" aria-label="AI Systems visual analytics">
      <div class="viz-card__header">
        <div>
          <h2 class="viz-card__title">${isQuad ? `Volume × Impact Landscape (${escapeHtml(groupLabel)})` : `Top 15 Ranked ${escapeHtml(groupLabel)}`}</h2>
          <p class="viz-card__desc">
            ${
              isQuad
                ? 'Separates high-volume frontier workhorses (right) from landmark single-breakthrough specialists like AlphaFold 2, RFdiffusion, and EQP (top-left).'
                : 'Direct ranked comparison across the active metric, color-coded by scientific discipline mix or architecture class.'
            }
          </p>
        </div>
        <div class="viz-subcontrols__group">
          <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Chart view">
            <button type="button" data-chart-view="quadrant" aria-pressed="${isQuad ? 'true' : 'false'}">Volume × Impact Map</button>
            <button type="button" data-chart-view="bars" aria-pressed="${!isQuad ? 'true' : 'false'}">Top 15 Bars</button>
          </div>
          ${
            isQuad
              ? `
                <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Quadrant Y-axis metric">
                  <button type="button" data-quadrant-y="avgImpact" aria-pressed="${state.quadrantY === 'avgImpact' ? 'true' : 'false'}">Y: Avg Impact</button>
                  <button type="button" data-quadrant-y="peakImpact" aria-pressed="${state.quadrantY === 'peakImpact' ? 'true' : 'false'}">Y: Peak Impact</button>
                </div>
              `
              : ''
          }
          <button
            type="button"
            class="viz-share-btn"
            id="share-models-chart-btn"
            data-share-chart="models"
            title="Share this chart as a social graphic with link"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Share Graphic</span>
          </button>
        </div>
      </div>

      ${
        isQuad
          ? renderModelQuadrantChart(rows, {
              quadrantY: state.quadrantY,
              attribution: state.attribution,
            })
          : renderModelBarChart(rows, { sortBy: state.sortBy })
      }
    </section>
  `;
}

function renderModelLeaderboard(rows) {
  if (!rows.length) {
    return `
      <div class="leaderboard">
        <div class="empty-state">
          <h3>No matching AI systems</h3>
          <p>Try clearing search or relaxing the paradigm, discipline, era, or 2+ hits filter.</p>
          <button type="button" class="nav-btn" id="models-empty-reset" style="margin-top: 0.85rem;">Reset all filters</button>
        </div>
      </div>
    `;
  }

  const maxCum = Math.max(1, ...rows.map((r) => r.cumulativeImpact));
  const activeRankMeta = RANK_BY_OPTIONS.find((o) => o.id === state.sortBy) || RANK_BY_OPTIONS[0];
  const visibleRows = rows.slice(0, state.visibleLimit);
  const remaining = Math.max(0, rows.length - visibleRows.length);
  const nextChunk = Math.min(MODELS_PAGE_SIZE, remaining);

  const avgPeakNext = state.sortBy === 'avgImpact' ? 'peakImpact' : 'avgImpact';
  const avgPeakLabel =
    state.sortBy === 'avgImpact'
      ? 'Avg ↓ / Peak'
      : state.sortBy === 'peakImpact'
        ? 'Avg / Peak ↓'
        : 'Avg / Peak';

  return `
    <section class="models-ledger" aria-labelledby="models-ledger-heading">
      <div class="models-section-head">
        <div>
          <h2 id="models-ledger-heading" class="models-section-title">
            Ranked Ledger · ${rows.length} ${rows.length === 1 ? 'Entry' : 'Entries'} by ${escapeHtml(activeRankMeta.label)}
          </h2>
          <p class="models-section-sub">
            Click any column header to re-rank, or click any row to inspect attributed breakthroughs.
          </p>
        </div>
        <div class="models-expand-actions">
          <button type="button" class="nav-btn nav-btn--xs" id="models-expand-top">Expand Top 3</button>
          ${
            state.expandedIds.size > 0
              ? `<button type="button" class="nav-btn nav-btn--xs" id="models-collapse-all">Collapse All</button>`
              : ''
          }
        </div>
      </div>

      <div class="models-table-wrap">
        <div class="models-table-head">
          <span>Rank</span>
          <span>AI System / Lineage</span>
          <button
            type="button"
            class="table-sort-btn table-sort-btn--right ${state.sortBy === 'cumulativeImpact' ? 'table-sort-btn--active' : ''}"
            data-sort-by="cumulativeImpact"
            title="Rank by Cumulative Impact"
          >Cum. Impact${state.sortBy === 'cumulativeImpact' ? ' ↓' : ''}</button>
          <button
            type="button"
            class="table-sort-btn table-sort-btn--right ${state.sortBy === 'volume' ? 'table-sort-btn--active' : ''}"
            data-sort-by="volume"
            title="Rank by Breakthrough Volume"
          >Volume${state.sortBy === 'volume' ? ' ↓' : ''}</button>
          <button
            type="button"
            class="table-sort-btn table-sort-btn--right ${state.sortBy === 'avgImpact' || state.sortBy === 'peakImpact' ? 'table-sort-btn--active' : ''}"
            data-sort-by="${avgPeakNext}"
            title="Click to toggle ranking between Average Impact and Peak Breakthrough"
          >${avgPeakLabel}</button>
          <button
            type="button"
            class="table-sort-btn table-sort-btn--right ${state.sortBy === 'verifiedCount' ? 'table-sort-btn--active' : ''}"
            data-sort-by="verifiedCount"
            title="Rank by Formally Verified breakthrough count"
          >Rigor &amp; Auto${state.sortBy === 'verifiedCount' ? ' ↓' : ''}</button>
          <span>Disciplines</span>
        </div>

        <div class="models-rows">
          ${visibleRows
            .map((row) => {
              const isExpanded = state.expandedIds.has(row.id);
              const archMeta =
                ARCHITECTURE_META[row.dominantArchitecture] ||
                ARCHITECTURE_META['Domain Science Neural Net'];
              const cumPct = Math.max(3, (row.cumulativeImpact / maxCum) * 100);
              const eraLabel =
                row.firstYear === row.lastYear ? String(row.firstYear) : `${row.firstYear}–${row.lastYear}`;
              const showLabSub =
                state.groupBy !== 'lab' &&
                row.primaryLab &&
                !row.name.toLowerCase().includes(row.primaryLab.toLowerCase());

              return `
                <article
                  class="models-row-card ${isExpanded ? 'models-row-card--expanded' : ''}"
                  id="model-row-${escapeHtml(row.id)}"
                >
                  <button
                    type="button"
                    class="models-row-trigger"
                    data-expand-model="${escapeHtml(row.id)}"
                    aria-expanded="${isExpanded ? 'true' : 'false'}"
                  >
                    <div class="models-rank-cell">
                      <span class="models-rank-badge ${row.rank <= 3 ? 'models-rank-badge--top' : ''}">#${row.rank}</span>
                    </div>

                    <div class="models-identity-cell">
                      <div class="models-identity-title-line">
                        <span class="models-identity-name">${escapeHtml(row.name)}</span>
                        <span class="models-era-tag">${eraLabel}</span>
                      </div>
                      <div class="models-identity-meta">
                        <span class="models-arch-pill" style="color: ${archMeta.colorVar}; background: ${archMeta.bgVar};">
                          ${escapeHtml(archMeta.shortLabel)}
                        </span>
                        ${
                          showLabSub
                            ? `<span class="models-lab-tag">${escapeHtml(row.primaryLab)}</span>`
                            : ''
                        }
                        ${
                          row.subModels.length > 1 && state.groupBy !== 'model'
                            ? `<span class="models-subcount">${row.subModels.length} distinct systems</span>`
                            : ''
                        }
                      </div>
                      ${
                        row.peakBreakthrough
                          ? `<div class="models-signature">Peak: <strong>${escapeHtml(row.peakBreakthrough.shortTitle)}</strong> (${row.peakImpact.toFixed(1)})</div>`
                          : ''
                      }
                    </div>

                    <div class="models-metric-cell models-col-num">
                      <div class="models-metric-primary ${state.sortBy === 'cumulativeImpact' ? 'models-metric-primary--active' : ''}">
                        ${Math.round(row.cumulativeImpact).toLocaleString('en-US')}
                      </div>
                      <div class="models-inline-bar" aria-hidden="true">
                        <span style="width: ${cumPct.toFixed(1)}%; background: ${archMeta.colorVar};"></span>
                      </div>
                      <div class="models-metric-sub">impact pts</div>
                    </div>

                    <div class="models-metric-cell models-col-num">
                      <div class="models-metric-primary ${state.sortBy === 'volume' ? 'models-metric-primary--active' : ''}">
                        ${formatVolume(row.volume)}
                      </div>
                      <div class="models-metric-sub">
                        ${
                          row.coAttributedCount > 0 && state.attribution === 'fractional'
                            ? `${row.rawCount} total · ${row.coAttributedCount} joint`
                            : row.rawCount === 1
                              ? '1 result'
                              : `${row.rawCount} results`
                        }
                      </div>
                    </div>

                    <div class="models-metric-cell models-col-num">
                      <div class="models-metric-primary ${state.sortBy === 'avgImpact' || state.sortBy === 'peakImpact' ? 'models-metric-primary--active' : ''}">
                        ${row.avgImpact.toFixed(1)}
                        <span class="models-metric-sep">/</span>
                        <span class="models-metric-peak">${row.peakImpact.toFixed(1)}</span>
                      </div>
                      <div class="models-metric-sub">avg / peak</div>
                    </div>

                    <div class="models-metric-cell models-col-num">
                      <div class="models-rigor-chips">
                        <span class="models-mini-chip ${row.verifiedCount > 0 ? 'models-mini-chip--verified' : ''}" title="Formally Verified proofs (${row.verifiedRate}%)">
                          ${formatVolume(row.verifiedCount)} Ver
                        </span>
                        <span class="models-mini-chip" title="Autonomous AI-Led share">
                          ${row.autonomousRate}% Auto
                        </span>
                      </div>
                      <div class="models-metric-sub">
                        ${row.yearsUnsolved > 0 ? `${row.yearsUnsolved.toLocaleString('en-US')} yrs unsolved` : 'New frontier / tooling'}
                      </div>
                    </div>

                    <div class="models-disc-cell">
                      <div class="models-disc-bar" title="${row.disciplineBreakdown.map((d) => `${d.discipline}: ${Math.round(d.pct)}%`).join(' · ')}">
                        ${row.disciplineBreakdown
                          .map(
                            (d) =>
                              `<span style="width: ${d.pct.toFixed(1)}%; background: ${d.colorVar};"></span>`
                          )
                          .join('')}
                      </div>
                      <div class="models-disc-labels">
                        <span>${escapeHtml(row.disciplineBreakdown.slice(0, 2).map((d) => d.discipline.split(' ')[0]).join(' · '))}</span>
                        <span class="models-chevron" aria-hidden="true">${isExpanded ? '▾' : '▸'}</span>
                      </div>
                    </div>
                  </button>

                  ${
                    isExpanded
                      ? `
                        <div class="models-drawer">
                          <div class="models-drawer__header">
                            <span>Attributed Breakthroughs (${row.breakthroughs.length})</span>
                            <span>${state.attribution === 'fractional' ? 'Showing Fractional (1/k) credit shares' : 'Showing Full Co-Credit (1.0 per entry)'}</span>
                          </div>
                          <ul class="models-drawer__list">
                            ${row.breakthroughs
                              .map(({ item, credit, isCoAttributed, roleNotes }) => {
                                const discMeta = DISCIPLINE_META[item.discipline];
                                return `
                                  <li class="models-drawer__item">
                                    <div class="models-drawer__main">
                                      <div class="models-drawer__top">
                                        <span class="viz-legend__dot" style="background: ${discMeta?.colorVar || 'var(--ink-muted)'};"></span>
                                        <a
                                          href="/#breakthrough/${encodeURIComponent(item.id)}"
                                          class="models-drawer__title"
                                        >${escapeHtml(item.title)}</a>
                                        ${renderStatusBadge(item.verificationStatus)}
                                      </div>
                                      <div class="models-drawer__meta">
                                        <span>${formatDate(item.date)}</span>
                                        <span>·</span>
                                        <span>${escapeHtml(item.discipline)}</span>
                                        <span>·</span>
                                        <span>${escapeHtml(item.aiRole)}</span>
                                        <span>·</span>
                                        <span>${escapeHtml(item.aiSystem || '')}</span>
                                        ${
                                          isCoAttributed
                                            ? `<span class="models-credit-badge">Credit: ${formatVolume(credit)}${roleNotes.length ? ` (${escapeHtml(roleNotes[0])})` : ''}</span>`
                                            : ''
                                        }
                                      </div>
                                    </div>
                                    <div class="models-drawer__right">
                                      <span class="models-drawer__score">${item.compositeScore.toFixed(1)}</span>
                                      <a
                                        href="/#breakthrough/${encodeURIComponent(item.id)}"
                                        class="models-drawer__link"
                                      >Dossier →</a>
                                    </div>
                                  </li>
                                `;
                              })
                              .join('')}
                          </ul>
                        </div>
                      `
                      : ''
                  }
                </article>
              `;
            })
            .join('')}
        </div>
      </div>

      ${
        remaining > 0
          ? `
        <div class="leaderboard-pagination">
          <span class="leaderboard-pagination__info">Showing <strong class="mono">${visibleRows.length}</strong> of <strong class="mono">${rows.length}</strong> entries</span>
          <div class="leaderboard-pagination__actions">
            <button type="button" class="nav-btn nav-btn--primary" id="models-load-more-btn" data-models-load-more="${MODELS_PAGE_SIZE}">
              Show ${nextChunk} more
            </button>
            ${
              remaining > nextChunk
                ? `<button type="button" class="nav-btn" id="models-load-all-btn" data-models-load-more="all">Show all ${rows.length}</button>`
                : ''
            }
          </div>
        </div>
      `
          : ''
      }
    </section>
  `;
}

function renderResultsRegion() {
  const weights = getActiveWeights();
  const allRanked = rankBreakthroughs(dataset.breakthroughs, weights);
  const filteredBreakthroughs = filterBreakthroughsForModels(allRanked);
  const rows = aggregateModelRankings(filteredBreakthroughs, {
    groupBy: state.groupBy,
    attribution: state.attribution,
    sortBy: state.sortBy,
    minBreakthroughs: state.minBreakthroughs,
    search: state.search,
  });

  const pulseEl = document.getElementById('models-pulse-wrap');
  if (pulseEl) {
    pulseEl.innerHTML = renderPulseStrip(rows, filteredBreakthroughs, allRanked);
  }

  const stageEl = document.getElementById('models-results-stage');
  if (stageEl) {
    stageEl.innerHTML = `
      ${
        state.showAnalytics
          ? `${renderParadigmStrip(filteredBreakthroughs)}${renderChartsCard(rows)}`
          : ''
      }
      ${renderModelLeaderboard(rows)}
    `;

    if (state.showAnalytics) {
      const rowMap = new Map(rows.map((r) => [r.id, r]));
      const svg = document.getElementById('models-chart-svg');
      bindModelChartInteractions(svg, rowMap, state, {
        showTooltip,
        hideTooltip,
        onSelectModel: (id) => {
          const idx = rows.findIndex((r) => r.id === id);
          if (idx >= state.visibleLimit) state.visibleLimit = idx + 10;
          state.expandedIds.add(id);
          renderResultsRegion();
          const targetEl = document.getElementById(`model-row-${id}`);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        },
      });
    }
  }
}

function renderPage() {
  applyTheme(state.theme);
  syncUrl();

  const weights = getActiveWeights();
  const allRanked = rankBreakthroughs(dataset.breakthroughs, weights);
  const filteredBreakthroughs = filterBreakthroughsForModels(allRanked);
  const rows = aggregateModelRankings(filteredBreakthroughs, {
    groupBy: state.groupBy,
    attribution: state.attribution,
    sortBy: state.sortBy,
    minBreakthroughs: state.minBreakthroughs,
    search: state.search,
  });

  const app = document.getElementById('app');
  app.innerHTML = `
    ${renderNavbar({ activePage: 'models', theme: state.theme, editionLabel: 'AI Systems' })}

    <section class="hero meth-hero">
      <div class="container">
        <p class="hero__kicker">AI Systems &amp; Models · 1969–2026</p>
        <h1 class="hero__title meth-hero__title">
          Which AI systems drive the <em>largest</em> scientific impact?
        </h1>
        <p class="hero__lead meth-hero__lead">
          Compare model families, specific systems, labs, and classical provers by total impact, breakthrough count, verification rate, and autonomy—using fair fractional (<code>1/k</code>) credit on joint discoveries.
        </p>

        <div id="models-pulse-wrap">
          ${renderPulseStrip(rows, filteredBreakthroughs, allRanked)}
        </div>
      </div>
    </section>

    <main class="workspace">
      <div class="container">
        ${renderControlsBar(allRanked)}

        <div id="models-results-stage">
          ${
            state.showAnalytics
              ? `${renderParadigmStrip(filteredBreakthroughs)}${renderChartsCard(rows)}`
              : ''
          }
          ${renderModelLeaderboard(rows)}
        </div>

        <section class="methodology-callout" aria-labelledby="models-notes-heading">
          <div>
            <p class="hero__kicker" style="margin-bottom: 0.25rem;">Attribution &amp; Accounting Notes</p>
            <h2 id="models-notes-heading" class="methodology-callout__title">How multi-model papers, specialized neural nets, and symbolic provers are credited</h2>
            <p class="methodology-callout__desc">
              <strong>Cumulative Impact</strong> sums each breakthrough’s 4-axis impact score multiplied by its credit share, rewarding both sustained volume and scientific significance. Switch to <strong>Average Impact</strong> or <strong>Peak Breakthrough</strong> to spotlight landmark domain specialists (like AlphaFold 2, RFdiffusion, or EQP) alongside high-volume frontier model lineages. Under <strong>Fractional (1/k)</strong> mode, joint breakthroughs split credit evenly so totals never double-count.
            </p>
          </div>
          <div class="models-callout-actions">
            <a href="/" class="nav-btn nav-btn--primary">← Breakthrough Index</a>
            <a href="/methodology" class="nav-btn">Full Scoring Rubric →</a>
          </div>
        </section>
      </div>
    </main>

    <footer class="site-footer">
      <div class="container site-footer__inner">
        <div>
          <strong>Novum Index</strong> — AI Systems &amp; Model Attribution · Open-source MIT · Edition ${escapeHtml(dataset.meta.lastUpdated)}
        </div>
        <div class="site-footer__links">
          <a href="/">Breakthrough Index</a>
          <a href="/topics">Topic Guides</a>
          <a href="/methodology">Methodology</a>
          <a href="/ai">AI / Bot Index</a>
          <a href="/llms.txt">llms.txt</a>
          <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
    </footer>
  `;

  if (state.showAnalytics) {
    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const svg = document.getElementById('models-chart-svg');
    bindModelChartInteractions(svg, rowMap, state, {
      showTooltip,
      hideTooltip,
      onSelectModel: (id) => {
        state.expandedIds.add(id);
        renderResultsRegion();
        const targetEl = document.getElementById(`model-row-${id}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      },
    });
  }
}

function resetStateForMount() {
  state.theme = loadInitialTheme();
  state.groupBy = 'family';
  state.sortBy = 'cumulativeImpact';
  state.attribution = 'fractional';
  state.paradigm = 'all';
  state.discipline = 'all';
  state.era = 'all';
  state.minBreakthroughs = 1;
  state.rubricPreset = 'balanced';
  state.showAnalytics = true;
  state.search = '';
  state.visibleLimit = MODELS_PAGE_SIZE;
  state.expandedIds.clear();
}

function attachListeners(signal) {
  const app = document.getElementById('app');

  app.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#theme-toggle-btn')) {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(state.theme, { persist: true });
        renderPage();
        return;
      }

      if (e.target.closest('#models-analytics-toggle')) {
        state.showAnalytics = !state.showAnalytics;
        renderPage();
        return;
      }

      if (e.target.closest('#models-search-clear')) {
        state.search = '';
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
        document.getElementById('models-search-input')?.focus();
        return;
      }

      const jumpBtn = e.target.closest('[data-jump-model]');
      if (jumpBtn) {
        const id = jumpBtn.dataset.jumpModel;
        const weights = getActiveWeights();
        const filtered = filterBreakthroughsForModels(
          rankBreakthroughs(dataset.breakthroughs, weights)
        );
        const rows = aggregateModelRankings(filtered, {
          groupBy: state.groupBy,
          attribution: state.attribution,
          sortBy: state.sortBy,
          minBreakthroughs: state.minBreakthroughs,
          search: state.search,
        });
        const idx = rows.findIndex((r) => r.id === id);
        if (idx >= state.visibleLimit) state.visibleLimit = idx + 10;
        state.expandedIds.add(id);
        renderResultsRegion();
        const targetEl = document.getElementById(`model-row-${id}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const loadMoreBtn = e.target.closest('[data-models-load-more]');
      if (loadMoreBtn) {
        const mode = loadMoreBtn.dataset.modelsLoadMore;
        if (mode === 'all') state.visibleLimit = Number.MAX_SAFE_INTEGER;
        else state.visibleLimit += Number(mode) || MODELS_PAGE_SIZE;
        renderResultsRegion();
        return;
      }

      const groupBtn = e.target.closest('[data-group-by]');
      if (groupBtn) {
        state.groupBy = groupBtn.dataset.groupBy;
        state.visibleLimit = MODELS_PAGE_SIZE;
        state.expandedIds.clear();
        renderPage();
        return;
      }

      const attrBtn = e.target.closest('[data-attribution]');
      if (attrBtn) {
        state.attribution = attrBtn.dataset.attribution;
        renderPage();
        return;
      }

      const sortBtn = e.target.closest('[data-sort-by]');
      if (sortBtn) {
        state.sortBy = sortBtn.dataset.sortBy;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
        return;
      }

      const chartBtn = e.target.closest('[data-chart-view]');
      if (chartBtn) {
        state.chartView = chartBtn.dataset.chartView;
        syncUrl();
        renderResultsRegion();
        return;
      }

      const quadYBtn = e.target.closest('[data-quadrant-y]');
      if (quadYBtn) {
        state.quadrantY = quadYBtn.dataset.quadrantY;
        syncUrl();
        renderResultsRegion();
        return;
      }

      const shareModelsChartBtn = e.target.closest('[data-share-chart="models"]');
      if (shareModelsChartBtn) {
        syncUrl();
        const svgEl = document.getElementById('models-chart-svg');
        const vizCardEl = svgEl?.closest('.viz-card');
        const isQuad = state.chartView === 'quadrant';
        const groupLabel =
          GROUP_BY_OPTIONS.find((g) => g.id === state.groupBy)?.label || 'AI Systems';
        const rankLabel =
          RANK_BY_OPTIONS.find((r) => r.id === state.sortBy)?.label || 'Cumulative Impact';
        const title = isQuad
          ? `Volume × Impact Landscape (${groupLabel})`
          : `Top 15 ${groupLabel} by ${rankLabel}`;

        const bits = [
          isQuad
            ? state.quadrantY === 'peakImpact'
              ? 'Y: Peak Breakthrough'
              : 'Y: Average Impact'
            : `Ranked by ${rankLabel}`,
          state.attribution === 'fractional' ? 'Fractional (1/k) Credit' : 'Full Co-Credit',
        ];
        if (state.discipline !== 'all') bits.push(state.discipline);
        if (state.paradigm !== 'all') bits.push(state.paradigm);
        if (state.era !== 'all') bits.push(state.era);
        if (state.minBreakthroughs >= 2) bits.push('2+ Results Only');
        if (state.search.trim()) bits.push(`“${state.search.trim()}”`);
        const subtitle = bits.join(' · ');

        openChartShareModal({
          svgEl,
          vizCardEl,
          title,
          subtitle,
          shareText: `${title} (${subtitle})`,
          filenameSlug: `ai-systems-${state.groupBy}-${state.chartView}`,
          editionDate: dataset.meta.lastUpdated,
          onToast: showModelsToast,
        });
        return;
      }

      const pBarBtn = e.target.closest('[data-paradigm-bar]');
      if (pBarBtn) {
        state.paradigmBarMetric = pBarBtn.dataset.paradigmBar;
        renderResultsRegion();
        return;
      }

      const toggleParadigmBtn = e.target.closest('[data-toggle-paradigm]');
      if (toggleParadigmBtn) {
        const p = toggleParadigmBtn.dataset.toggleParadigm;
        state.paradigm = state.paradigm === p ? 'all' : p;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
        return;
      }

      if (e.target.closest('#models-min-toggle')) {
        state.minBreakthroughs = state.minBreakthroughs >= 2 ? 1 : 2;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
        return;
      }

      if (e.target.closest('#models-clear-filters, #models-empty-reset')) {
        state.paradigm = 'all';
        state.discipline = 'all';
        state.era = 'all';
        state.minBreakthroughs = 1;
        state.rubricPreset = 'balanced';
        state.search = '';
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
        return;
      }

      const expandBtn = e.target.closest('[data-expand-model]');
      if (expandBtn) {
        const id = expandBtn.dataset.expandModel;
        if (state.expandedIds.has(id)) state.expandedIds.delete(id);
        else state.expandedIds.add(id);
        renderResultsRegion();
        return;
      }

      if (e.target.closest('#models-expand-top')) {
        const weights = getActiveWeights();
        const filtered = filterBreakthroughsForModels(
          rankBreakthroughs(dataset.breakthroughs, weights)
        );
        const rows = aggregateModelRankings(filtered, {
          groupBy: state.groupBy,
          attribution: state.attribution,
          sortBy: state.sortBy,
          minBreakthroughs: state.minBreakthroughs,
          search: state.search,
        });
        rows.slice(0, 3).forEach((r) => state.expandedIds.add(r.id));
        renderResultsRegion();
        return;
      }

      if (e.target.closest('#models-collapse-all')) {
        state.expandedIds.clear();
        renderResultsRegion();
      }
    },
    { signal }
  );

  app.addEventListener(
    'change',
    (e) => {
      if (e.target.id === 'models-sort-select') {
        state.sortBy = e.target.value;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
      } else if (e.target.id === 'models-filter-discipline') {
        state.discipline = e.target.value;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
      } else if (e.target.id === 'models-filter-paradigm') {
        state.paradigm = e.target.value;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
      } else if (e.target.id === 'models-filter-era') {
        state.era = e.target.value;
        state.visibleLimit = MODELS_PAGE_SIZE;
        renderPage();
      } else if (e.target.id === 'models-rubric-preset') {
        state.rubricPreset = e.target.value;
        renderPage();
      }
    },
    { signal }
  );

  app.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'models-search-input') {
        state.search = e.target.value;
        state.visibleLimit = MODELS_PAGE_SIZE;
        const clearBtn = document.getElementById('models-clear-filters');
        if (clearBtn) {
          const hasFilters =
            state.paradigm !== 'all' ||
            state.discipline !== 'all' ||
            state.era !== 'all' ||
            state.minBreakthroughs > 1 ||
            state.rubricPreset !== 'balanced' ||
            state.search.trim() !== '';
          clearBtn.hidden = !hasFilters;
        }
        syncUrl();
        renderResultsRegion();
      }
    },
    { signal }
  );

  subscribeThemeSync(
    (nextTheme) => {
      if (nextTheme === state.theme) return;
      state.theme = nextTheme;
      renderPage();
    },
    { signal }
  );
}

export function mountModelsPage(loadedDataset) {
  dataset = loadedDataset;
  resetStateForMount();
  applyTheme(state.theme);
  hydrateStateFromUrl();

  const controller = new AbortController();
  renderPage();
  attachListeners(controller.signal);

  return () => {
    controller.abort();
    closeChartShareModal();
    if (modelsToastTimer) {
      clearTimeout(modelsToastTimer);
      modelsToastTimer = null;
    }
    hideTooltip();
  };
}
