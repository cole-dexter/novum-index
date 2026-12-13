import {
  getCachedDossierDetail,
  loadDossierDetail,
  prefetchDossierDetail,
} from './dataLoader.js';
import {
  DIMENSIONS,
  WEIGHT_PRESETS,
  escapeHtml,
  formatDate,
  rankBreakthroughs,
} from './scoring.js';
import { renderHeader } from './components/Header.js';
import { renderFilterBar } from './components/FilterBar.js';
import { renderRubricTuner } from './components/RubricTuner.js';
import { renderLeaderboard } from './components/Leaderboard.js';
import { renderDossierModal } from './components/DossierModal.js';
import {
  renderAuditLedger,
  renderAuditSummaryBanner,
} from './components/AuditLedger.js';
import {
  openChartShareModal,
  closeChartShareModal,
} from './components/ChartShareModal.js';
import {
  SCATTER_Y_METRICS,
  renderTimelineScatter,
  bindScatterInteractions,
} from './visualizations/TimelineScatter.js';
import {
  renderVelocityChart,
  bindVelocityInteractions,
} from './visualizations/VelocityChart.js';
import {
  renderLineageGraph,
  bindLineageInteractions,
} from './visualizations/LineageGraph.js';
import {
  PLATE_LOCI_MAP,
  bindPlateSvgEvents,
  renderInteractivePlateView,
  bindInteractivePlateInteractions,
} from './visualizations/PlateCartography.js';
import {
  loadInitialTheme,
  applyTheme,
  subscribeThemeSync,
} from './theme.js';

const REPO_URL = 'https://github.com/cole-dexter/novum-index';
const PAGE_SIZE = 50;
let dataset = null;
let DEFAULT_WEIGHTS = { foundational: 35, ripple: 25, verification: 20, velocity: 20 };

function loadInitialDensity() {
  try {
    const saved = localStorage.getItem('novum-index-density');
    if (saved === 'compact' || saved === 'comfortable') return saved;
  } catch {
    // ignore storage errors
  }
  return 'comfortable';
}

const state = {
  theme: loadInitialTheme(),
  density: loadInitialDensity(),
  view: 'leaderboard',
  auditDomain: 'all',
  tunerOpen: false,
  filtersOpen: false,
  discipline: 'all',
  paradigm: 'all',
  aiRole: 'all',
  status: 'all',
  year: 'all',
  openOnly: false,
  sortBy: 'impact',
  search: '',
  visibleLimit: PAGE_SIZE,
  weights: { ...DEFAULT_WEIGHTS },
  activeDossierId: null,
  scatter: {
    preset: 'all',
    timeScale: 'split',
    yMode: 'auto',
    yMetric: 'composite',
    interactionMode: 'zoom',
    customZoom: null,
  },
  velocity: {
    groupBy: 'paradigm',
    granularity: 'default',
    barMode: 'rate',
    yScale: 'linear',
    curveMetric: 'count',
  },
  lineage: {
    chainDepth: 'full',
    scope: 'hubs',
    discipline: 'all',
  },
  plate: {
    showCurves: true,
    showStars: true,
    showRosettes: true,
    showAnnotations: true,
    showAudits: true,
    activeLocusId: null,
    maxYear: 2026,
    playing: false,
    fullscreen: false,
    viewBox: null,
  },
};

let toastTimer = null;
let platePlayTimer = null;

function stopPlatePlayback() {
  if (platePlayTimer) {
    clearTimeout(platePlayTimer);
    platePlayTimer = null;
  }
  state.plate.playing = false;
}

function isCustomWeights(weights) {
  return DIMENSIONS.some(
    (d) => Math.round(weights[d.key]) !== Math.round(DEFAULT_WEIGHTS[d.key])
  );
}

function hydrateStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  if (['leaderboard', 'timeline', 'velocity', 'lineage', 'plate', 'audits'].includes(viewParam)) {
    state.view = viewParam;
  } else if (window.location.hash === '#audit-ledger') {
    state.view = 'audits';
  } else if (window.location.hash === '#plate-i') {
    state.view = 'plate';
  }

  const plParam = params.get('pl');
  if (plParam && PLATE_LOCI_MAP.has(plParam)) {
    state.plate.activeLocusId = plParam;
  }

  const wParam = params.get('w');
  if (wParam) {
    const parts = wParam.split(',').map((n) => Number(n));
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) {
      state.weights = {
        foundational: parts[0],
        ripple: parts[1],
        verification: parts[2],
        velocity: parts[3],
      };
      if (isCustomWeights(state.weights)) {
        state.tunerOpen = true;
      }
    }
  }

  const discParam = params.get('discipline');
  if (discParam) state.discipline = discParam;

  const paradigmParam = params.get('paradigm');
  if (
    ['modern', 'Neural / Deep Learning', 'Neuro-Symbolic', 'Symbolic / Classical'].includes(
      paradigmParam
    )
  ) {
    state.paradigm = paradigmParam;
  }

  const roleParam = params.get('role');
  if (['Autonomous AI', 'AI-Assisted'].includes(roleParam)) {
    state.aiRole = roleParam;
  }

  const statusParam = params.get('status');
  if (
    ['Formally Verified', 'Peer-Reviewed', 'Preprint / Active Review', 'Contested / Partial'].includes(
      statusParam
    )
  ) {
    state.status = statusParam;
  }

  const yearParam = params.get('year');
  if (['2024-2026', 'anchors', 'pre-2020', '2026', '2025', '2024'].includes(yearParam)) {
    state.year = yearParam;
  }

  if (params.get('open') === '1') {
    state.openOnly = true;
  }

  const qParam = params.get('q');
  if (qParam) state.search = qParam;

  const sortParam = params.get('sort');
  if (['impact', 'newest', 'oldest', 'unsolved'].includes(sortParam)) {
    state.sortBy = sortParam;
  }

  // Velocity chart config
  const vg = params.get('vg');
  if (['paradigm', 'aiRole', 'discipline'].includes(vg)) state.velocity.groupBy = vg;
  const vgr = params.get('vgr');
  if (['default', 'annual', 'quarterly', 'monthly2026'].includes(vgr)) state.velocity.granularity = vgr;
  const vb = params.get('vb');
  if (['rate', 'count'].includes(vb)) state.velocity.barMode = vb;
  const vc = params.get('vc');
  if (['count', 'years', 'impact'].includes(vc)) state.velocity.curveMetric = vc;
  const vs = params.get('vs');
  if (['linear', 'log'].includes(vs)) state.velocity.yScale = vs;

  // Timeline scatter config
  const sp = params.get('sp');
  if (['all', '2013-2026', '2024-2026', '2026', 'q4-2026'].includes(sp)) state.scatter.preset = sp;
  const st = params.get('st');
  if (['split', 'linear'].includes(st)) state.scatter.timeScale = st;
  const sy = params.get('sy');
  if (['auto', 'full'].includes(sy)) state.scatter.yMode = sy;
  const sm = params.get('sm');
  if (sm && SCATTER_Y_METRICS[sm]) state.scatter.yMetric = sm;
  const sz = params.get('sz');
  if (sz) {
    const zParts = sz.split(',').map((n) => (n === '' ? undefined : Number(n)));
    if (
      zParts.length >= 2 &&
      Number.isFinite(zParts[0]) &&
      Number.isFinite(zParts[1]) &&
      zParts[1] > zParts[0]
    ) {
      state.scatter.customZoom = {
        tMin: zParts[0],
        tMax: zParts[1],
        yMin: Number.isFinite(zParts[2]) ? zParts[2] : undefined,
        yMax: Number.isFinite(zParts[3]) ? zParts[3] : undefined,
      };
    }
  }

  // Lineage graph config
  const ls = params.get('ls');
  if (['hubs', 'all'].includes(ls)) state.lineage.scope = ls;
  const ld = params.get('ld');
  if (['full', 'direct'].includes(ld)) state.lineage.chainDepth = ld;

  const hash = window.location.hash;
  if (hash.startsWith('#breakthrough/')) {
    const id = decodeURIComponent(hash.slice('#breakthrough/'.length));
    if (dataset.breakthroughs.some((b) => b.id === id)) {
      state.activeDossierId = id;
    }
  }
}

function syncUrl() {
  const url = new URL(window.location.href);
  const setOrDelete = (key, val, defVal) => {
    if (val !== defVal) url.searchParams.set(key, String(val));
    else url.searchParams.delete(key);
  };

  setOrDelete('view', state.view, 'leaderboard');
  if (isCustomWeights(state.weights)) {
    url.searchParams.set(
      'w',
      DIMENSIONS.map((d) => Math.round(state.weights[d.key])).join(',')
    );
  } else {
    url.searchParams.delete('w');
  }
  setOrDelete('discipline', state.discipline, 'all');
  setOrDelete('paradigm', state.paradigm, 'all');
  setOrDelete('role', state.aiRole, 'all');
  setOrDelete('status', state.status, 'all');
  setOrDelete('year', state.year, 'all');
  if (state.openOnly) url.searchParams.set('open', '1');
  else url.searchParams.delete('open');
  setOrDelete('q', state.search.trim(), '');
  setOrDelete('sort', state.sortBy, 'impact');

  // Sync active chart configuration params only for the active chart view
  if (state.view === 'velocity') {
    setOrDelete('vg', state.velocity.groupBy, 'paradigm');
    setOrDelete('vgr', state.velocity.granularity, 'default');
    setOrDelete('vb', state.velocity.barMode, 'rate');
    setOrDelete('vc', state.velocity.curveMetric, 'count');
    setOrDelete('vs', state.velocity.yScale, 'linear');
  } else {
    ['vg', 'vgr', 'vb', 'vc', 'vs'].forEach((k) => url.searchParams.delete(k));
  }

  if (state.view === 'timeline') {
    setOrDelete('sp', state.scatter.preset, 'all');
    setOrDelete('st', state.scatter.timeScale, 'split');
    setOrDelete('sy', state.scatter.yMode, 'auto');
    setOrDelete('sm', state.scatter.yMetric, 'composite');
    if (state.scatter.customZoom) {
      const z = state.scatter.customZoom;
      const zStr = [
        Math.round(z.tMin),
        Math.round(z.tMax),
        typeof z.yMin === 'number' ? Math.round(z.yMin * 10) / 10 : '',
        typeof z.yMax === 'number' ? Math.round(z.yMax * 10) / 10 : '',
      ].join(',');
      url.searchParams.set('sz', zStr);
    } else {
      url.searchParams.delete('sz');
    }
  } else {
    ['sp', 'st', 'sy', 'sm', 'sz'].forEach((k) => url.searchParams.delete(k));
  }

  if (state.view === 'lineage') {
    setOrDelete('ls', state.lineage.scope, 'hubs');
    setOrDelete('ld', state.lineage.chainDepth, 'full');
  } else {
    ['ls', 'ld'].forEach((k) => url.searchParams.delete(k));
  }

  if (state.view === 'plate' && state.plate.activeLocusId) {
    url.searchParams.set('pl', state.plate.activeLocusId);
  } else {
    url.searchParams.delete('pl');
  }

  if (state.activeDossierId) {
    url.hash = `#breakthrough/${encodeURIComponent(state.activeDossierId)}`;
  } else if (url.hash.startsWith('#breakthrough/') || url.hash === '#plate-i') {
    url.hash = '';
  }

  try {
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignore SecurityError in sandboxed/file:// preview contexts
  }
}

function filterBreakthroughs(ranked) {
  const q = state.search.trim().toLowerCase();
  const filtered = ranked.filter((item) => {
    if (state.discipline !== 'all' && item.discipline !== state.discipline) return false;
    if (state.openOnly && !(typeof item.yearsUnsolved === 'number' && item.yearsUnsolved > 0)) {
      return false;
    }
    if (state.paradigm === 'modern' && item.aiParadigm === 'Symbolic / Classical') return false;
    if (
      state.paradigm !== 'all' &&
      state.paradigm !== 'modern' &&
      item.aiParadigm !== state.paradigm
    ) {
      return false;
    }
    if (state.aiRole !== 'all' && item.aiRole !== state.aiRole) return false;
    if (state.status !== 'all' && item.verificationStatus !== state.status) return false;
    if (state.year === 'pre-2020' && item.date >= '2020-01-01') return false;
    if (state.year === 'anchors' && (item.date < '2020-01-01' || item.date >= '2024-01-01')) {
      return false;
    }
    if (state.year === '2024-2026' && item.date < '2024-01-01') return false;
    if (
      state.year !== 'all' &&
      state.year !== 'pre-2020' &&
      state.year !== 'anchors' &&
      state.year !== '2024-2026' &&
      !item.date.startsWith(state.year)
    ) {
      return false;
    }

    if (q) {
      const haystack = [
        item.title,
        item.shortTitle,
        item.discipline,
        item.whyItMatters,
        item.summary,
        item.aiRole,
        item.aiParadigm || '',
        item.aiSystem || '',
        ...item.subfields,
        ...item.contributors,
        ...item.institutions,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (state.sortBy === 'newest') {
    return [...filtered].sort(
      (a, b) => b.date.localeCompare(a.date) || b.compositeScore - a.compositeScore
    );
  }
  if (state.sortBy === 'oldest') {
    return [...filtered].sort(
      (a, b) => a.date.localeCompare(b.date) || b.compositeScore - a.compositeScore
    );
  }
  if (state.sortBy === 'unsolved') {
    return [...filtered].sort(
      (a, b) =>
        (b.yearsUnsolved || 0) - (a.yearsUnsolved || 0) ||
        b.compositeScore - a.compositeScore
    );
  }
  return filtered;
}

function renderMethodologyFooter() {
  return `
    <section class="methodology-callout" aria-labelledby="methodology-callout-heading">
      <div>
        <p class="hero__kicker" style="margin-bottom: 0.25rem;">Open Methodology</p>
        <h2 id="methodology-callout-heading" class="methodology-callout__title">How breakthroughs are vetted, verified, and scored</h2>
        <p class="methodology-callout__desc">
          Inspect the 4-axis impact rubric, verification tiers, AI paradigm taxonomy, and human-vs-AI time accounting behind every entry.
        </p>
      </div>
      <a href="./methodology.html" class="nav-btn nav-btn--primary methodology-callout__cta">Read Methodology →</a>
    </section>

    <footer class="site-footer">
      <div class="container site-footer__inner">
        <div>
          <strong>Novum Index</strong> · Open-source AI-for-science ledger (MIT License) · Updated ${escapeHtml(dataset.meta.lastUpdated)}
        </div>
        <div class="site-footer__links">
          <a href="./models.html">AI Systems &amp; Models</a>
          <a href="./methodology.html">Full Methodology</a>
          <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub Repository</a>
          <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contribute Data</a>
          <a href="${REPO_URL}/issues/new?template=submit-breakthrough.yml" target="_blank" rel="noopener noreferrer">Submit Breakthrough</a>
        </div>
      </div>
    </footer>
  `;
}

function showToast(message) {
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
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('toast--visible');
  }, 2600);
}

async function copyToClipboard(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast('Copy failed — you can copy the URL directly from your address bar.');
  }
}

function ensureTooltip() {
  let tip = document.getElementById('viz-tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'viz-tooltip';
    tip.className = 'viz-tooltip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
  }
  return tip;
}

function hideTooltip() {
  const tip = document.getElementById('viz-tooltip');
  if (tip) tip.classList.remove('viz-tooltip--visible');
}

function showTooltip(ev, html) {
  const tip = ensureTooltip();
  tip.innerHTML = html;
  tip.classList.add('viz-tooltip--visible');
  const tipW = tip.offsetWidth || 290;
  const tipH = tip.offsetHeight || 110;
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

function bindHeroPlate(rankedMap) {
  bindPlateSvgEvents(document.getElementById('hero-plate-svg'), rankedMap, dataset.audits || [], {
    showTooltip,
    hideTooltip,
    onOpenDossier: (id) => {
      state.activeDossierId = id;
      renderApp();
    },
    onOpenAudits: () => {
      stopPlatePlayback();
      state.view = 'audits';
      renderApp();
      document.getElementById('view-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onSelectLocus: (locusId) => {
      state.plate.activeLocusId = locusId;
      state.view = 'plate';
      renderApp();
      document.getElementById('view-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  });
}

function bindActiveViewInteractions(filtered, rankedMap) {
  if (state.view === 'timeline') {
    bindScatterInteractions(
      document.getElementById('timeline-scatter-svg'),
      filtered,
      rankedMap,
      state.scatter,
      {
        showTooltip,
        hideTooltip,
        onZoomChange: (zoomBox) => {
          state.scatter.customZoom = zoomBox;
          renderResultsOnly();
        },
        onReset: () => {
          state.scatter.customZoom = null;
          state.scatter.preset = 'all';
          renderResultsOnly();
        },
      }
    );
  } else if (state.view === 'velocity') {
    bindVelocityInteractions(
      document.getElementById('velocity-chart-svg'),
      filtered,
      state.velocity,
      { showTooltip, hideTooltip }
    );
  } else if (state.view === 'lineage') {
    bindLineageInteractions(document.getElementById('lineage-graph-svg'), rankedMap, {
      showTooltip,
      hideTooltip,
    });
  } else if (state.view === 'plate') {
    bindInteractivePlateInteractions(
      document.getElementById('interactive-plate-svg'),
      rankedMap,
      dataset.audits || [],
      state.plate,
      {
        showTooltip,
        hideTooltip,
        onOpenDossier: (id) => {
          state.activeDossierId = id;
          renderApp();
        },
        onOpenAudits: () => {
          stopPlatePlayback();
          state.plate.fullscreen = false;
          state.view = 'audits';
          renderApp();
        },
        onSelectLocus: (locusId) => {
          state.plate.activeLocusId =
            state.plate.activeLocusId === locusId ? null : locusId;
          renderResultsOnly();
        },
      }
    );
  }
}

function renderActiveView(filtered, allRanked) {
  switch (state.view) {
    case 'timeline':
      return renderTimelineScatter(filtered, state.scatter);
    case 'velocity':
      return renderVelocityChart(filtered, state.velocity);
    case 'lineage':
      return renderLineageGraph(filtered, allRanked, state.lineage);
    case 'plate':
      return renderInteractivePlateView(
        filtered,
        allRanked,
        dataset.audits || [],
        state.plate
      );
    case 'audits':
      return renderAuditLedger(dataset.audits || [], state.auditDomain);
    case 'leaderboard':
    default:
      return `
        ${renderLeaderboard(
          filtered,
          allRanked.length,
          state.sortBy,
          state.visibleLimit,
          state.density
        )}
        ${renderAuditSummaryBanner(dataset.audits || [])}
      `;
  }
}

function resetAllFilters() {
  state.discipline = 'all';
  state.paradigm = 'all';
  state.aiRole = 'all';
  state.status = 'all';
  state.year = 'all';
  state.openOnly = false;
  state.sortBy = 'impact';
  state.search = '';
  state.visibleLimit = PAGE_SIZE;
  state.scatter.customZoom = null;
  state.scatter.preset = 'all';
}

function renderApp({ preserveSearchFocus = false } = {}) {
  applyTheme(state.theme);
  syncUrl();
  hideTooltip();

  if (state.view !== 'plate' && state.plate.fullscreen) {
    state.plate.fullscreen = false;
  }
  if (state.view !== 'plate' && state.plate.playing) {
    stopPlatePlayback();
  }

  const searchSelStart = preserveSearchFocus
    ? document.getElementById('search-input')?.selectionStart
    : null;

  const allRanked = rankBreakthroughs(dataset.breakthroughs, state.weights);
  const filtered = filterBreakthroughs(allRanked);
  const rankedMap = new Map(allRanked.map((b) => [b.id, b]));
  const activeDossier = state.activeDossierId ? rankedMap.get(state.activeDossierId) : null;
  const activeDetail = activeDossier ? getCachedDossierDetail(activeDossier.id) : null;
  const auditCount = Array.isArray(dataset.audits) ? dataset.audits.length : 0;

  const app = document.getElementById('app');
  app.innerHTML = `
    ${renderHeader(dataset.meta, allRanked, state.theme, state, filtered, dataset.audits || [])}

    <main class="workspace">
      <div class="container">
        ${renderFilterBar(state, allRanked, isCustomWeights(state.weights), auditCount)}
        ${state.view !== 'audits' ? renderRubricTuner(state.weights, state.tunerOpen) : ''}

        <div id="view-stage">
          ${renderActiveView(filtered, allRanked)}
        </div>

        ${renderMethodologyFooter()}
      </div>
    </main>

    <button
      type="button"
      class="back-to-top ${window.scrollY > 650 ? 'back-to-top--visible' : ''}"
      id="back-to-top-btn"
      aria-label="Back to top"
      title="Back to top"
    >↑ Top</button>

    ${renderDossierModal(activeDossier, allRanked, state.weights, filtered, activeDetail)}
  `;

  // Bind dynamic SVG interactions (both Hero Masthead Plate I and active stage view)
  bindHeroPlate(rankedMap);
  bindActiveViewInteractions(filtered, rankedMap);

  // Lazy-fetch full dossier detail on demand & prefetch prev/next neighbors for instant stepping
  if (activeDossier) {
    const activeId = activeDossier.id;
    if (!activeDetail) {
      loadDossierDetail(activeId)
        .then(() => {
          if (state.activeDossierId === activeId) {
            renderApp();
          }
        })
        .catch(() => {
          // keep summary view visible on transient error
        });
    }
    const navList = filtered.length > 0 ? filtered : allRanked;
    const idx = navList.findIndex((b) => b.id === activeId);
    if (idx > 0) prefetchDossierDetail(navList[idx - 1].id);
    if (idx >= 0 && idx < navList.length - 1) prefetchDossierDetail(navList[idx + 1].id);
  }

  // Restore search focus smoothly during typing
  if (preserveSearchFocus) {
    const input = document.getElementById('search-input');
    if (input) {
      input.focus();
      if (typeof searchSelStart === 'number') {
        input.setSelectionRange(searchSelStart, searchSelStart);
      }
    }
  }

  // Lock body scroll when dossier drawer or Plate I fullscreen is open
  document.body.style.overflow = activeDossier || state.plate.fullscreen ? 'hidden' : '';
}

function renderResultsOnly() {
  syncUrl();
  hideTooltip();
  const allRanked = rankBreakthroughs(dataset.breakthroughs, state.weights);
  const filtered = filterBreakthroughs(allRanked);
  const rankedMap = new Map(allRanked.map((b) => [b.id, b]));

  const stage = document.getElementById('view-stage');
  if (stage) {
    stage.innerHTML = renderActiveView(filtered, allRanked);
    bindActiveViewInteractions(filtered, rankedMap);
  }
  document.body.style.overflow =
    state.activeDossierId || state.plate.fullscreen ? 'hidden' : '';
}

function attachGlobalListeners(signal) {
  const app = document.getElementById('app');

  window.addEventListener(
    'scroll',
    () => {
      const btn = document.getElementById('back-to-top-btn');
      if (btn) {
        btn.classList.toggle('back-to-top--visible', window.scrollY > 650);
      }
    },
    { passive: true, signal }
  );

  app.addEventListener(
    'click',
    (e) => {
    const themeBtn = e.target.closest('#theme-toggle-btn');
    if (themeBtn) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.theme, { persist: true });
      renderApp();
      return;
    }

    const backTopBtn = e.target.closest('#back-to-top-btn');
    if (backTopBtn) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const pulseBtn = e.target.closest('[data-pulse-action]');
    if (pulseBtn) {
      const action = pulseBtn.dataset.pulseAction;
      state.visibleLimit = PAGE_SIZE;
      if (action === 'all') {
        resetAllFilters();
        state.view = 'leaderboard';
      } else if (action === 'open') {
        const nextOpen = !state.openOnly;
        resetAllFilters();
        state.openOnly = nextOpen;
        state.sortBy = nextOpen ? 'unsolved' : 'impact';
        state.view = 'leaderboard';
      } else if (action === 'verified') {
        const nextStatus = state.status === 'Formally Verified' ? 'all' : 'Formally Verified';
        resetAllFilters();
        state.status = nextStatus;
        state.view = 'leaderboard';
      } else if (action === 'autonomous') {
        const nextRole = state.aiRole === 'Autonomous AI' ? 'all' : 'Autonomous AI';
        resetAllFilters();
        state.aiRole = nextRole;
        state.view = 'leaderboard';
      } else if (action === 'velocity') {
        state.view = state.view === 'velocity' ? 'leaderboard' : 'velocity';
      }
      renderApp();
      return;
    }

    const tabBtn = e.target.closest('[data-view]');
    if (tabBtn) {
      state.view = tabBtn.dataset.view;
      renderApp();
      return;
    }

    const tunerBtn = e.target.closest('#tuner-toggle-btn');
    if (tunerBtn) {
      state.tunerOpen = !state.tunerOpen;
      renderApp();
      return;
    }

    const advFiltersBtn = e.target.closest('#advanced-filters-toggle-btn');
    if (advFiltersBtn) {
      state.filtersOpen = !state.filtersOpen;
      renderApp();
      return;
    }

    const quickPresetBtn = e.target.closest('[data-quick-preset]');
    if (quickPresetBtn) {
      const preset = quickPresetBtn.dataset.quickPreset;
      state.visibleLimit = PAGE_SIZE;
      if (preset === 'latest2026') {
        const isAlready = state.year === '2026' && state.sortBy === 'newest';
        resetAllFilters();
        if (!isAlready) {
          state.year = '2026';
          state.sortBy = 'newest';
        }
        state.view = 'leaderboard';
      } else if (preset === 'open') {
        state.openOnly = !state.openOnly;
        if (state.openOnly) state.sortBy = 'unsolved';
        else if (state.sortBy === 'unsolved') state.sortBy = 'impact';
      } else if (preset === 'verified') {
        state.status = state.status === 'Formally Verified' ? 'all' : 'Formally Verified';
      } else if (preset === 'autonomous') {
        state.aiRole = state.aiRole === 'Autonomous AI' ? 'all' : 'Autonomous AI';
      } else if (preset === 'pioneers') {
        state.year = state.year === 'pre-2020' ? 'all' : 'pre-2020';
      }
      renderApp();
      return;
    }

    const clearSingleChip = e.target.closest('[data-clear-filter]');
    if (clearSingleChip) {
      const key = clearSingleChip.dataset.clearFilter;
      state.visibleLimit = PAGE_SIZE;
      if (key === 'discipline') state.discipline = 'all';
      else if (key === 'paradigm') state.paradigm = 'all';
      else if (key === 'aiRole') state.aiRole = 'all';
      else if (key === 'status') state.status = 'all';
      else if (key === 'year') state.year = 'all';
      else if (key === 'openOnly') {
        state.openOnly = false;
        if (state.sortBy === 'unsolved') state.sortBy = 'impact';
      } else if (key === 'search') state.search = '';
      renderApp();
      return;
    }

    const searchClearBtn = e.target.closest('#search-clear-btn');
    if (searchClearBtn) {
      state.search = '';
      state.visibleLimit = PAGE_SIZE;
      renderApp({ preserveSearchFocus: true });
      return;
    }

    const loadMoreBtn = e.target.closest('[data-load-more]');
    if (loadMoreBtn) {
      const mode = loadMoreBtn.dataset.loadMore;
      if (mode === 'all') state.visibleLimit = Number.MAX_SAFE_INTEGER;
      else state.visibleLimit += Number(mode) || PAGE_SIZE;
      renderResultsOnly();
      return;
    }

    const discBtn = e.target.closest('[data-discipline]');
    if (discBtn) {
      state.discipline = discBtn.dataset.discipline;
      state.visibleLimit = PAGE_SIZE;
      renderApp();
      return;
    }

    const clearBtn = e.target.closest('#clear-filters-btn, #empty-reset-btn');
    if (clearBtn) {
      resetAllFilters();
      renderApp();
      return;
    }

    const presetBtn = e.target.closest('[data-preset]');
    if (presetBtn) {
      const preset = WEIGHT_PRESETS.find((p) => p.id === presetBtn.dataset.preset);
      if (preset) {
        state.weights = { ...preset.weights };
        renderApp();
        showToast(`Applied "${preset.label}" rubric weights`);
      }
      return;
    }

    const copyRubricBtn = e.target.closest('#copy-rubric-link-btn');
    if (copyRubricBtn) {
      syncUrl();
      copyToClipboard(
        window.location.href,
        'Copied shareable link with your active rubric weights'
      );
      return;
    }

    // Impact × Time Scatter controls
    const scatterPresetBtn = e.target.closest('[data-scatter-preset]');
    if (scatterPresetBtn) {
      state.scatter.preset = scatterPresetBtn.dataset.scatterPreset;
      state.scatter.customZoom = null;
      renderResultsOnly();
      return;
    }

    const scatterScaleBtn = e.target.closest('[data-scatter-timescale]');
    if (scatterScaleBtn) {
      state.scatter.timeScale = scatterScaleBtn.dataset.scatterTimescale;
      state.scatter.preset = 'all';
      state.scatter.customZoom = null;
      renderResultsOnly();
      return;
    }

    const scatterYModeBtn = e.target.closest('[data-scatter-ymode]');
    if (scatterYModeBtn) {
      state.scatter.yMode = scatterYModeBtn.dataset.scatterYmode;
      if (state.scatter.customZoom) {
        state.scatter.customZoom = {
          tMin: state.scatter.customZoom.tMin,
          tMax: state.scatter.customZoom.tMax,
          yMin: state.scatter.yMode === 'full' ? 0 : undefined,
          yMax: state.scatter.yMode === 'full' ? 100 : undefined,
        };
      }
      renderResultsOnly();
      return;
    }

    const scatterModeBtn = e.target.closest('[data-scatter-mode]');
    if (scatterModeBtn) {
      state.scatter.interactionMode = scatterModeBtn.dataset.scatterMode;
      renderResultsOnly();
      return;
    }

    const scatterZoomBtn = e.target.closest('[data-scatter-zoom]');
    if (scatterZoomBtn) {
      const action = scatterZoomBtn.dataset.scatterZoom;
      if (action === 'reset') {
        state.scatter.customZoom = null;
        state.scatter.preset = 'all';
        renderResultsOnly();
        return;
      }
      const svg = document.getElementById('timeline-scatter-svg');
      if (svg) {
        const isSplit = svg.dataset.splitMode === '1';
        const curTMin = isSplit && action === 'in'
          ? Date.parse('2013-01-01T00:00:00Z')
          : Number(svg.dataset.tMin);
        const curTMax = Number(svg.dataset.tMax);
        const curYMin = Number(svg.dataset.yMin);
        const curYMax = Number(svg.dataset.yMax);
        const factor = action === 'in' ? 1 / 1.55 : 1.55;
        const midT = (curTMin + curTMax) / 2;
        const midY = (curYMin + curYMax) / 2;
        const newHalfT = Math.max(86400000 * 5, ((curTMax - curTMin) * factor) / 2);
        const newHalfY = Math.max(3, Math.min(50, ((curYMax - curYMin) * factor) / 2));

        const minBound = Date.parse('1966-01-01T00:00:00Z');
        const maxBound = Date.parse('2027-02-01T00:00:00Z');
        const fullModernSpan = Date.parse('2026-12-20T00:00:00Z') - Date.parse('2013-01-01T00:00:00Z');

        if (action === 'out' && newHalfT * 2 >= fullModernSpan * 0.96 && newHalfY * 2 >= 26) {
          state.scatter.customZoom = null;
          state.scatter.preset = 'all';
        } else {
          state.scatter.customZoom = {
            tMin: Math.max(minBound, midT - newHalfT),
            tMax: Math.min(maxBound, midT + newHalfT),
            yMin: Math.max(0, Math.floor(midY - newHalfY)),
            yMax: Math.min(100, Math.ceil(midY + newHalfY)),
          };
        }
        renderResultsOnly();
      }
      return;
    }

    // Acceleration Curve controls
    const velBtn = e.target.closest('[data-velocity-group]');
    if (velBtn) {
      state.velocity.groupBy = velBtn.dataset.velocityGroup;
      renderResultsOnly();
      return;
    }

    const velBarBtn = e.target.closest('[data-velocity-barmode]');
    if (velBarBtn) {
      state.velocity.barMode = velBarBtn.dataset.velocityBarmode;
      renderResultsOnly();
      return;
    }

    const velGranBtn = e.target.closest('[data-velocity-granularity]');
    if (velGranBtn) {
      state.velocity.granularity = velGranBtn.dataset.velocityGranularity;
      renderResultsOnly();
      return;
    }

    const velScaleBtn = e.target.closest('[data-velocity-scale]');
    if (velScaleBtn) {
      state.velocity.yScale = velScaleBtn.dataset.velocityScale;
      renderResultsOnly();
      return;
    }

    const velCurveBtn = e.target.closest('[data-velocity-curve]');
    if (velCurveBtn) {
      state.velocity.curveMetric = velCurveBtn.dataset.velocityCurve;
      renderResultsOnly();
      return;
    }

    // Lineage Graph controls
    const lineageScopeBtn = e.target.closest('[data-lineage-scope]');
    if (lineageScopeBtn) {
      state.lineage.scope = lineageScopeBtn.dataset.lineageScope;
      renderResultsOnly();
      return;
    }

    const lineageDepthBtn = e.target.closest('[data-lineage-depth]');
    if (lineageDepthBtn) {
      state.lineage.chainDepth = lineageDepthBtn.dataset.lineageDepth;
      renderResultsOnly();
      return;
    }

    const lineageDiscBtn = e.target.closest('[data-lineage-disc]');
    if (lineageDiscBtn) {
      const next = lineageDiscBtn.dataset.lineageDisc;
      state.lineage.discipline = state.lineage.discipline === next ? 'all' : next;
      renderResultsOnly();
      return;
    }

    const densityBtn = e.target.closest('[data-density]');
    if (densityBtn) {
      const nextDensity = densityBtn.dataset.density === 'compact' ? 'compact' : 'comfortable';
      if (state.density !== nextDensity) {
        state.density = nextDensity;
        try {
          localStorage.setItem('novum-index-density', nextDensity);
        } catch {
          // ignore storage errors
        }
        renderResultsOnly();
      }
      return;
    }

    const headerSortBtn = e.target.closest('[data-header-sort]');
    if (headerSortBtn) {
      const nextSort = headerSortBtn.dataset.headerSort;
      if (['impact', 'newest', 'oldest', 'unsolved'].includes(nextSort)) {
        state.sortBy = nextSort;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      }
      return;
    }

    const auditDomBtn = e.target.closest('[data-audit-domain]');
    if (auditDomBtn) {
      state.auditDomain = auditDomBtn.dataset.auditDomain || 'all';
      renderResultsOnly();
      return;
    }

    // Plate I Interactive Cartography controls
    const plateLayerBtn = e.target.closest('[data-plate-layer]');
    if (plateLayerBtn) {
      const key = plateLayerBtn.dataset.plateLayer;
      if (key in state.plate) {
        state.plate[key] = !state.plate[key];
        renderResultsOnly();
      }
      return;
    }

    const plateLocusBtn = e.target.closest('[data-select-plate-locus]');
    if (plateLocusBtn) {
      const nextLocus = plateLocusBtn.dataset.selectPlateLocus || null;
      state.plate.activeLocusId =
        nextLocus && state.plate.activeLocusId === nextLocus ? null : nextLocus;
      renderResultsOnly();
      return;
    }

    const plateFsBtn = e.target.closest('#plate-fullscreen-btn');
    if (plateFsBtn) {
      state.plate.fullscreen = !state.plate.fullscreen;
      renderResultsOnly();
      return;
    }

    const platePlayBtn = e.target.closest('#plate-play-btn');
    if (platePlayBtn) {
      if (state.plate.playing) {
        stopPlatePlayback();
        renderResultsOnly();
      } else {
        if (state.plate.maxYear >= 2026) {
          state.plate.maxYear = 1969;
        }
        state.plate.playing = true;
        renderResultsOnly();
        const stepPlayback = () => {
          if (!state.plate.playing || state.view !== 'plate') {
            stopPlatePlayback();
            return;
          }
          if (state.plate.maxYear >= 2026) {
            stopPlatePlayback();
            renderResultsOnly();
            return;
          }
          // Step faster through sparse early decades, slower through 2018-2026 surge
          const cur = state.plate.maxYear;
          state.plate.maxYear = cur < 2010 ? Math.min(2012, cur + 3) : cur + 1;
          const delay = state.plate.maxYear >= 2020 ? 340 : 120;
          renderResultsOnly();
          platePlayTimer = setTimeout(stepPlayback, delay);
        };
        platePlayTimer = setTimeout(stepPlayback, 180);
      }
      return;
    }

    const shareChartBtn = e.target.closest('[data-share-chart]');
    if (shareChartBtn) {
      syncUrl();
      const chartType = shareChartBtn.dataset.shareChart;
      const allRanked = rankBreakthroughs(dataset.breakthroughs, state.weights);
      const filtered = filterBreakthroughs(allRanked);

      const filterBits = [];
      if (state.discipline !== 'all') filterBits.push(state.discipline);
      if (state.openOnly) filterBits.push('Open Problems Solved');
      if (state.paradigm !== 'all') {
        filterBits.push(state.paradigm === 'modern' ? 'Neural & Hybrid (2020+)' : state.paradigm);
      }
      if (state.aiRole !== 'all') filterBits.push(state.aiRole);
      if (state.status !== 'all') {
        filterBits.push(state.status === 'Preprint / Active Review' ? 'Active Review' : state.status);
      }
      if (state.year !== 'all') filterBits.push(state.year);
      if (state.search.trim()) filterBits.push(`“${state.search.trim()}”`);
      filterBits.push(`${filtered.length} breakthroughs`);

      let svgId = 'velocity-chart-svg';
      let title = 'AI Scientific Acceleration Curve';
      let configBits = [];
      let filenameSlug = 'acceleration-curve';

      if (chartType === 'velocity') {
        svgId = 'velocity-chart-svg';
        title = 'AI Scientific Acceleration Curve';
        const grpLabel =
          state.velocity.groupBy === 'aiRole'
            ? 'By AI Role'
            : state.velocity.groupBy === 'discipline'
              ? 'By Discipline'
              : 'By Paradigm';
        const granLabel =
          state.velocity.granularity === 'annual'
            ? 'Annual'
            : state.velocity.granularity === 'quarterly'
              ? '2024–26 Quarterly'
              : state.velocity.granularity === 'monthly2026'
                ? '2026 Monthly'
                : 'Era + Quarterly';
        const barLabel = state.velocity.barMode === 'count' ? 'Raw Count' : 'Pace (/yr)';
        const curveLabel =
          state.velocity.curveMetric === 'years'
            ? 'Cumulative Human Yrs'
            : state.velocity.curveMetric === 'impact'
              ? 'Cumulative Impact'
              : 'Cumulative Count';
        const scaleLabel = state.velocity.yScale === 'log' ? 'Log Scale' : 'Linear Scale';
        configBits = [grpLabel, granLabel, barLabel, `${curveLabel} (${scaleLabel})`];
        filenameSlug = `acceleration-${state.velocity.groupBy}-${state.velocity.granularity}`;
      } else if (chartType === 'timeline') {
        svgId = 'timeline-scatter-svg';
        const metricLabel = SCATTER_Y_METRICS[state.scatter.yMetric]?.label || 'Composite Impact';
        title = `AI Impact × Time Landscape (${metricLabel})`;
        const spanLabel = state.scatter.customZoom
          ? 'Custom Zoom'
          : state.scatter.preset === 'all'
            ? state.scatter.timeScale === 'linear'
              ? '1969–2026 Linear'
              : '1969–2026 Split Scale'
            : state.scatter.preset.toUpperCase();
        configBits = [spanLabel, state.scatter.yMode === 'full' ? 'Y: 0–100' : 'Y: Auto'];
        filenameSlug = `timeline-${state.scatter.yMetric}`;
      } else if (chartType === 'lineage') {
        svgId = 'lineage-graph-svg';
        title = 'AI-for-Science Catalyst & Influence Network';
        configBits = [
          state.lineage.scope === 'all' ? 'Full Graph' : 'Key Hubs',
          state.lineage.chainDepth === 'direct' ? '1-Hop Links' : 'Full Causal Chain',
        ];
        filenameSlug = `influence-graph-${state.lineage.scope}`;
      } else if (chartType === 'plate') {
        svgId = 'interactive-plate-svg';
        const locus = state.plate.activeLocusId
          ? PLATE_LOCI_MAP.get(state.plate.activeLocusId)
          : null;
        title = locus
          ? `Plate I — ${locus.shortLabel}`
          : 'Plate I — Mathematical & Scientific Cartography';
        configBits = [`1969–${state.plate.maxYear}`, '5 Disciplines · 14 Analytical Loci'];
        filenameSlug = locus ? `plate-i-${locus.id}` : 'plate-i-cartography';
      }

      const svgEl = document.getElementById(svgId);
      const vizCardEl = svgEl?.closest('.viz-card');
      const subtitle = [...configBits, ...filterBits].join(' · ');

      openChartShareModal({
        svgEl,
        vizCardEl,
        title,
        subtitle,
        shareText: `${title} (${subtitle})`,
        filenameSlug,
        editionDate: dataset.meta.lastUpdated,
        onToast: showToast,
      });
      return;
    }

    const shareBtn = e.target.closest('#dossier-share-btn');
    if (shareBtn) {
      const id = shareBtn.dataset.shareId;
      const item = dataset.breakthroughs.find((b) => b.id === id);
      syncUrl();
      const snippet = item
        ? `${item.title} — ${item.whyItMatters} ${window.location.href}`
        : window.location.href;
      copyToClipboard(snippet, 'Copied breakthrough link & summary for sharing');
      return;
    }

    const closeBtn = e.target.closest('#dossier-close-btn');
    if (closeBtn || e.target.id === 'dossier-backdrop') {
      state.activeDossierId = null;
      renderApp();
      return;
    }

    const openTrigger = e.target.closest('[data-open-dossier]');
    if (openTrigger) {
      const parentSvg = openTrigger.closest('svg');
      if (parentSvg && parentSvg.dataset.justDragged === '1') {
        return;
      }
      state.activeDossierId = openTrigger.dataset.openDossier;
      renderApp();
    }
    },
    { signal }
  );

  app.addEventListener(
    'change',
    (e) => {
      if (e.target.id === 'filter-paradigm') {
        state.paradigm = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      } else if (e.target.id === 'filter-ai-role') {
        state.aiRole = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      } else if (e.target.id === 'filter-status') {
        state.status = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      } else if (e.target.id === 'filter-year') {
        state.year = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      } else if (e.target.id === 'sort-by') {
        state.sortBy = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp();
      } else if (e.target.id === 'scatter-y-metric') {
        state.scatter.yMetric = e.target.value;
        if (state.scatter.customZoom) {
          state.scatter.customZoom = {
            tMin: state.scatter.customZoom.tMin,
            tMax: state.scatter.customZoom.tMax,
          };
        }
        renderResultsOnly();
      }
    },
    { signal }
  );

  app.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'search-input') {
        state.search = e.target.value;
        state.visibleLimit = PAGE_SIZE;
        renderApp({ preserveSearchFocus: true });
        return;
      }

      if (e.target.id === 'plate-year-slider') {
        stopPlatePlayback();
        state.plate.maxYear = Number(e.target.value) || 2026;
        renderResultsOnly();
        // Keep slider focused during smooth drag
        const slider = document.getElementById('plate-year-slider');
        slider?.focus();
        return;
      }

      if (e.target.matches('[data-weight-key]')) {
        const key = e.target.dataset.weightKey;
        state.weights[key] = Number(e.target.value);

        // Update live normalized percentage labels without destroying slider drag focus
        const total = DIMENSIONS.reduce((s, d) => s + Math.max(0, state.weights[d.key]), 0);
        for (const d of DIMENSIONS) {
          const lbl = document.getElementById(`weight-val-${d.key}`);
          if (lbl) {
            const pct = total > 0 ? Math.round((state.weights[d.key] / total) * 100) : 25;
            lbl.textContent = `${pct}%`;
          }
        }
        renderResultsOnly();
      }
    },
    { signal }
  );

  // Keyboard shortcuts: Escape closes dossier or fullscreen Plate I, ←/→ steps dossiers, '/' focuses search
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !document.getElementById('chart-share-dialog')) {
        if (state.activeDossierId) {
          state.activeDossierId = null;
          renderApp();
          return;
        }
        if (state.plate.fullscreen) {
          state.plate.fullscreen = false;
          renderResultsOnly();
          return;
        }
      }

      if (
        state.activeDossierId &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        const btn = document.getElementById(
          e.key === 'ArrowLeft' ? 'dossier-prev-btn' : 'dossier-next-btn'
        );
        const nextId = btn?.dataset?.openDossier;
        if (nextId) {
          e.preventDefault();
          state.activeDossierId = nextId;
          renderApp();
          const dialog = document.getElementById('dossier-dialog');
          if (dialog) dialog.scrollTop = 0;
        }
        return;
      }

      if (
        e.key === '/' &&
        !state.activeDossierId &&
        !document.getElementById('chart-share-dialog') &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        const input = document.getElementById('search-input');
        if (input) {
          e.preventDefault();
          input.focus();
        }
        return;
      }

      if (
        (e.key === 'Enter' || e.key === ' ') &&
        document.activeElement?.hasAttribute('data-open-dossier') &&
        document.activeElement.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        state.activeDossierId = document.activeElement.dataset.openDossier;
        renderApp();
      }
    },
    { signal }
  );

  window.addEventListener(
    'hashchange',
    () => {
      const hash = window.location.hash;
      if (hash.startsWith('#breakthrough/')) {
        const id = decodeURIComponent(hash.slice('#breakthrough/'.length));
        if (dataset.breakthroughs.some((b) => b.id === id) && state.activeDossierId !== id) {
          state.activeDossierId = id;
          renderApp();
        }
      } else if (state.activeDossierId) {
        state.activeDossierId = null;
        renderApp();
      }
    },
    { signal }
  );

  subscribeThemeSync(
    (nextTheme) => {
      if (nextTheme === state.theme) return;
      state.theme = nextTheme;
      renderApp();
    },
    { signal }
  );
}

function resetStateForMount() {
  stopPlatePlayback();
  state.theme = loadInitialTheme();
  state.view = 'leaderboard';
  state.tunerOpen = false;
  state.filtersOpen = false;
  resetAllFilters();
  state.weights = { ...DEFAULT_WEIGHTS };
  state.activeDossierId = null;
  state.velocity = {
    groupBy: 'paradigm',
    granularity: 'default',
    barMode: 'rate',
    yScale: 'linear',
    curveMetric: 'count',
  };
  state.scatter = {
    preset: 'all',
    timeScale: 'split',
    yMode: 'auto',
    yMetric: 'composite',
    interactionMode: 'zoom',
    customZoom: null,
  };
  state.lineage = {
    chainDepth: 'full',
    scope: 'hubs',
    discipline: 'all',
  };
  state.plate = {
    showCurves: true,
    showStars: true,
    showRosettes: true,
    showAnnotations: true,
    showAudits: true,
    activeLocusId: null,
    maxYear: 2026,
    playing: false,
    fullscreen: false,
    viewBox: null,
  };
}

export function mountIndexPage(loadedDataset) {
  dataset = loadedDataset;
  DEFAULT_WEIGHTS = { ...dataset.meta.defaultWeights };
  resetStateForMount();
  applyTheme(state.theme);
  hydrateStateFromUrl();

  const controller = new AbortController();
  attachGlobalListeners(controller.signal);
  renderApp();

  return () => {
    controller.abort();
    stopPlatePlayback();
    closeChartShareModal();
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    hideTooltip();
    document.body.style.overflow = '';
  };
}
