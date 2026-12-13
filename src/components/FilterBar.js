import { DISCIPLINE_META, escapeHtml } from '../scoring.js';

const VIEWS = [
  {
    id: 'leaderboard',
    label: 'Impact Index',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
  },
  {
    id: 'timeline',
    label: 'Timeline Map',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="2.5"/><circle cx="15" cy="9" r="3"/><circle cx="19" cy="16" r="2"/><path d="M3 3v18h18"/></svg>`,
  },
  {
    id: 'velocity',
    label: 'Acceleration Curve',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  },
  {
    id: 'lineage',
    label: 'Influence Graph',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="6" r="3"/><circle cx="19" cy="6" r="3"/><circle cx="12" cy="18" r="3"/><line x1="7.5" y1="7.5" x2="10.5" y2="15.5"/><line x1="16.5" y1="7.5" x2="13.5" y2="15.5"/></svg>`,
  },
  {
    id: 'plate',
    label: 'Plate I',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
  },
  {
    id: 'audits',
    label: 'Audits',
    icon: `<svg class="view-tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  },
];

const YEAR_LABELS = {
  '2024-2026': '2024–2026',
  anchors: '2020–2023',
  'pre-2020': 'Pre-2020 (1969–2019)',
  '2026': '2026 Only',
  '2025': '2025 Only',
  '2024': '2024 Only',
};

const PARADIGM_LABELS = {
  modern: 'Neural & Hybrid (2020+)',
  'Neural / Deep Learning': 'Neural / Deep Learning',
  'Neuro-Symbolic': 'Neuro-Symbolic',
  'Symbolic / Classical': 'Symbolic / Classical',
};

export function renderFilterBar(state, allItems, isCustomWeights, auditCount = 0) {
  const isAuditsView = state.view === 'audits';
  const countsByDisc = {};
  for (const item of allItems) {
    countsByDisc[item.discipline] = (countsByDisc[item.discipline] || 0) + 1;
  }

  const secondaryCount =
    (state.paradigm !== 'all' ? 1 : 0) +
    (state.aiRole !== 'all' ? 1 : 0) +
    (state.status !== 'all' ? 1 : 0) +
    (state.year !== 'all' ? 1 : 0) +
    (state.openOnly ? 1 : 0);

  const activeChips = [];
  if (state.discipline !== 'all') {
    activeChips.push({ key: 'discipline', label: state.discipline });
  }
  if (state.openOnly) {
    activeChips.push({ key: 'openOnly', label: 'Open Problems Solved' });
  }
  if (state.paradigm !== 'all') {
    activeChips.push({ key: 'paradigm', label: PARADIGM_LABELS[state.paradigm] || state.paradigm });
  }
  if (state.aiRole !== 'all') {
    activeChips.push({ key: 'aiRole', label: state.aiRole });
  }
  if (state.status !== 'all') {
    activeChips.push({
      key: 'status',
      label: state.status === 'Preprint / Active Review' ? 'Active Review' : state.status,
    });
  }
  if (state.year !== 'all') {
    activeChips.push({ key: 'year', label: YEAR_LABELS[state.year] || state.year });
  }
  if (state.search.trim()) {
    activeChips.push({ key: 'search', label: `“${state.search.trim()}”` });
  }

  const isLatest2026 = state.year === '2026' && state.sortBy === 'newest';
  const isOpenPreset = Boolean(state.openOnly);
  const isVerifiedPreset = state.status === 'Formally Verified';
  const isAutoPreset = state.aiRole === 'Autonomous AI';
  const isPioneersPreset = state.year === 'pre-2020';

  return `
    <div class="controls-bar">
      <div class="controls-bar__top">
        <div class="view-tabs" role="tablist" aria-label="Index views">
          ${VIEWS.map((v) => {
            if (v.id === 'audits' && auditCount === 0) return '';
            return `
            <button
              type="button"
              role="tab"
              class="view-tab"
              id="tab-${v.id}"
              data-view="${v.id}"
              aria-selected="${state.view === v.id ? 'true' : 'false'}"
            >
              ${v.icon}
              <span>${v.label}</span>
              ${v.id === 'audits' && auditCount > 0 ? `<span class="view-tab__count mono">${auditCount}</span>` : ''}
            </button>
          `;
          }).join('')}
        </div>

        ${
          !isAuditsView
            ? `
        <div class="controls-bar__right">
          <button
            type="button"
            class="tuner-toggle ${isLatest2026 ? 'tuner-toggle--active' : ''}"
            data-quick-preset="latest2026"
            aria-pressed="${isLatest2026 ? 'true' : 'false'}"
            title="Show newest 2026 breakthroughs first"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>Latest ’26</span>
          </button>

          <button
            type="button"
            class="tuner-toggle"
            id="advanced-filters-toggle-btn"
            aria-expanded="${state.filtersOpen ? 'true' : 'false'}"
            aria-controls="advanced-filters-drawer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span>Filters</span>
            ${secondaryCount > 0 ? `<span class="filter-badge mono">${secondaryCount}</span>` : ''}
          </button>

          <button
            type="button"
            class="tuner-toggle"
            id="tuner-toggle-btn"
            aria-expanded="${state.tunerOpen ? 'true' : 'false'}"
            aria-controls="rubric-tuner-panel"
            title="Adjust the four impact scoring weights live"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
            <span class="tuner-toggle__label">Weights</span>
            ${isCustomWeights ? '<span class="tuner-toggle__dot" title="Custom weights active"></span>' : ''}
          </button>
        </div>`
            : ''
        }
      </div>

      ${
        !isAuditsView
          ? `
      <div class="filter-primary-row">
        <div class="search-box search-box--compact">
          <svg class="search-box__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="search"
            id="search-input"
            class="search-box__input"
            placeholder="Search title, model, lab…"
            value="${escapeHtml(state.search)}"
            aria-label="Search breakthroughs"
          />
          ${
            state.search.trim()
              ? `<button type="button" class="search-box__clear" id="search-clear-btn" aria-label="Clear search" title="Clear search">×</button>`
              : `<span class="search-box__kbd" aria-hidden="true">/</span>`
          }
        </div>

        <div class="discipline-pills" role="group" aria-label="Filter by discipline">
          <button
            type="button"
            class="disc-pill"
            id="filter-disc-all"
            data-discipline="all"
            aria-pressed="${state.discipline === 'all' ? 'true' : 'false'}"
          >
            <span>All</span>
            <span class="disc-pill__count">${allItems.length}</span>
          </button>
          ${Object.entries(DISCIPLINE_META)
            .map(
              ([name, meta]) => `
            <button
              type="button"
              class="disc-pill"
              id="filter-disc-${meta.key}"
              data-discipline="${escapeHtml(name)}"
              title="${escapeHtml(name)}"
              aria-pressed="${state.discipline === name ? 'true' : 'false'}"
            >
              <span class="disc-pill__swatch" style="background: ${meta.colorVar};"></span>
              <span>${escapeHtml(meta.short)}</span>
              <span class="disc-pill__count">${countsByDisc[name] || 0}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <select id="sort-by" class="filter-select filter-select--sort" aria-label="Sort breakthroughs">
          <option value="impact" ${state.sortBy === 'impact' ? 'selected' : ''}>Sort: Top Impact</option>
          <option value="newest" ${state.sortBy === 'newest' ? 'selected' : ''}>Sort: Newest</option>
          <option value="unsolved" ${state.sortBy === 'unsolved' ? 'selected' : ''}>Sort: Longest Unsolved</option>
          <option value="oldest" ${state.sortBy === 'oldest' ? 'selected' : ''}>Sort: Chronological</option>
        </select>
      </div>

      ${
        state.filtersOpen
          ? `
        <div class="filter-drawer" id="advanced-filters-drawer" role="region" aria-label="Refine breakthroughs">
          <div class="filter-drawer__presets">
            <span class="viz-ctrl-label">Quick Lenses</span>
            <button type="button" class="preset-btn ${isLatest2026 ? 'preset-btn--active' : ''}" data-quick-preset="latest2026">Latest 2026</button>
            <button type="button" class="preset-btn ${isOpenPreset ? 'preset-btn--active' : ''}" data-quick-preset="open">Open Problems Solved</button>
            <button type="button" class="preset-btn ${isVerifiedPreset ? 'preset-btn--active' : ''}" data-quick-preset="verified">Formally Verified</button>
            <button type="button" class="preset-btn ${isAutoPreset ? 'preset-btn--active' : ''}" data-quick-preset="autonomous">Autonomous AI</button>
            <button type="button" class="preset-btn ${isPioneersPreset ? 'preset-btn--active' : ''}" data-quick-preset="pioneers">Pre-2020 Pioneers</button>
          </div>

          <div class="filter-drawer__selects">
            <label class="filter-field" for="filter-paradigm">
              <span class="filter-field__label">AI Paradigm</span>
              <select id="filter-paradigm" class="filter-select">
                <option value="all" ${state.paradigm === 'all' ? 'selected' : ''}>All Paradigms</option>
                <option value="modern" ${state.paradigm === 'modern' ? 'selected' : ''}>Neural &amp; Hybrid (2020+)</option>
                <option value="Neural / Deep Learning" ${state.paradigm === 'Neural / Deep Learning' ? 'selected' : ''}>Neural / Deep Learning</option>
                <option value="Neuro-Symbolic" ${state.paradigm === 'Neuro-Symbolic' ? 'selected' : ''}>Neuro-Symbolic</option>
                <option value="Symbolic / Classical" ${state.paradigm === 'Symbolic / Classical' ? 'selected' : ''}>Symbolic / Classical</option>
              </select>
            </label>

            <label class="filter-field" for="filter-ai-role">
              <span class="filter-field__label">AI Autonomy</span>
              <select id="filter-ai-role" class="filter-select">
                <option value="all" ${state.aiRole === 'all' ? 'selected' : ''}>All AI Roles</option>
                <option value="Autonomous AI" ${state.aiRole === 'Autonomous AI' ? 'selected' : ''}>Autonomous AI</option>
                <option value="AI-Assisted" ${state.aiRole === 'AI-Assisted' ? 'selected' : ''}>AI-Assisted</option>
              </select>
            </label>

            <label class="filter-field" for="filter-status">
              <span class="filter-field__label">Verification Tier</span>
              <select id="filter-status" class="filter-select">
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>All Verification</option>
                <option value="Formally Verified" ${state.status === 'Formally Verified' ? 'selected' : ''}>Formally Verified</option>
                <option value="Peer-Reviewed" ${state.status === 'Peer-Reviewed' ? 'selected' : ''}>Peer-Reviewed</option>
                <option value="Preprint / Active Review" ${state.status === 'Preprint / Active Review' ? 'selected' : ''}>Active Review</option>
                <option value="Contested / Partial" ${state.status === 'Contested / Partial' ? 'selected' : ''}>Contested / Partial</option>
              </select>
            </label>

            <label class="filter-field" for="filter-year">
              <span class="filter-field__label">Timeframe</span>
              <select id="filter-year" class="filter-select">
                <option value="all" ${state.year === 'all' ? 'selected' : ''}>All Years (1969–2026)</option>
                <option value="2024-2026" ${state.year === '2024-2026' ? 'selected' : ''}>2024–2026 Surge</option>
                <option value="anchors" ${state.year === 'anchors' ? 'selected' : ''}>2020–2023 Early Neural</option>
                <option value="pre-2020" ${state.year === 'pre-2020' ? 'selected' : ''}>Pre-2020 Pioneers</option>
                <option value="2026" ${state.year === '2026' ? 'selected' : ''}>2026 Only</option>
                <option value="2025" ${state.year === '2025' ? 'selected' : ''}>2025 Only</option>
                <option value="2024" ${state.year === '2024' ? 'selected' : ''}>2024 Only</option>
              </select>
            </label>
          </div>
        </div>
      `
          : ''
      }

      ${
        activeChips.length > 0
          ? `
        <div class="active-filters" role="region" aria-label="Active filters">
          ${activeChips
            .map(
              (chip) => `
            <button
              type="button"
              class="active-filter-chip"
              data-clear-filter="${chip.key}"
              title="Remove filter: ${escapeHtml(chip.label)}"
            >
              <span>${escapeHtml(chip.label)}</span>
              <span class="active-filter-chip__x" aria-hidden="true">×</span>
            </button>
          `
            )
            .join('')}
          <button type="button" class="filter-clear-link" id="clear-filters-btn">Clear all</button>
        </div>
      `
          : ''
      }`
          : ''
      }
    </div>
  `;
}
