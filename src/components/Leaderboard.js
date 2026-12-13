import {
  DIMENSIONS,
  DISCIPLINE_META,
  STATUS_META,
  escapeHtml,
  formatDate,
} from '../scoring.js';

function statusIcon(status) {
  switch (status) {
    case 'Formally Verified':
      return `<svg class="status-badge__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
    case 'Peer-Reviewed':
      return `<svg class="status-badge__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    case 'Preprint / Active Review':
      return `<svg class="status-badge__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
    default:
      return `<svg class="status-badge__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
  }
}

export function renderStatusBadge(status) {
  const meta = STATUS_META[status] || STATUS_META['Preprint / Active Review'];
  return `
    <span
      class="status-badge"
      style="color: ${meta.colorVar}; background: ${meta.bgVar};"
      title="${escapeHtml(status)}"
    >
      ${statusIcon(status)}
      <span>${escapeHtml(meta.short)}</span>
    </span>
  `;
}

export function renderLeaderboard(
  items,
  totalCount,
  sortBy = 'impact',
  visibleLimit = 50,
  density = 'comfortable'
) {
  if (items.length === 0) {
    return `
      <div class="leaderboard">
        <div class="empty-state">
          <h3>No breakthroughs match your current filters</h3>
          <p>Try broadening the discipline, verification tier, or search query.</p>
          <button type="button" class="nav-btn" id="empty-reset-btn" style="margin-top: 0.9rem;">Reset all filters</button>
        </div>
      </div>
    `;
  }

  const sortLabel =
    sortBy === 'newest'
      ? 'Newest first'
      : sortBy === 'oldest'
        ? 'Chronological'
        : sortBy === 'unsolved'
          ? 'Longest unsolved first'
          : 'Ranked by Impact Score';

  const visibleItems = items.slice(0, visibleLimit);
  const remaining = Math.max(0, items.length - visibleItems.length);
  const nextChunk = Math.min(50, remaining);
  const isCompact = density === 'compact';

  const countText =
    items.length === totalCount
      ? visibleItems.length < items.length
        ? `Showing <strong class="mono">1–${visibleItems.length}</strong> of <strong class="mono">${totalCount}</strong> breakthroughs`
        : `Showing all <strong class="mono">${totalCount}</strong> breakthroughs`
      : visibleItems.length < items.length
        ? `Showing <strong class="mono">1–${visibleItems.length}</strong> of <strong class="mono">${items.length}</strong> matching (<span class="mono">${totalCount}</span> total)`
        : `Showing <strong class="mono">${items.length}</strong> matching breakthroughs (<span class="mono">${totalCount}</span> total)`;

  const dateSortNext = sortBy === 'newest' ? 'oldest' : 'newest';
  const dateSortIndicator = sortBy === 'newest' ? ' ↓' : sortBy === 'oldest' ? ' ↑' : '';
  const impactSortIndicator = sortBy === 'impact' ? ' ↓' : '';

  return `
    <div class="results-meta">
      <span>${countText} · ${sortLabel}</span>
      <div class="results-meta__right">
        <span class="results-meta__hint">Click any row for dossier &amp; sources</span>
        <div class="density-switch" role="group" aria-label="Row reading density">
          <button
            type="button"
            class="density-switch__btn"
            data-density="comfortable"
            aria-pressed="${!isCompact ? 'true' : 'false'}"
            title="Comfortable view with editorial summaries"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            <span>Editorial</span>
          </button>
          <button
            type="button"
            class="density-switch__btn"
            data-density="compact"
            aria-pressed="${isCompact ? 'true' : 'false'}"
            title="Compact high-density scan (titles & scores)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="3" y1="20" x2="21" y2="20"/></svg>
            <span>Compact</span>
          </button>
        </div>
      </div>
    </div>

    <div class="leaderboard ${isCompact ? 'leaderboard--compact' : ''}" role="region" aria-label="Ranked AI-enabled breakthroughs leaderboard">
      <div class="leaderboard__head">
        <span>Rank</span>
        <span class="leaderboard__head-split">
          <span>Breakthrough</span>
          <button
            type="button"
            class="table-sort-btn ${sortBy === 'newest' || sortBy === 'oldest' ? 'table-sort-btn--active' : ''}"
            data-header-sort="${dateSortNext}"
            title="Sort by announcement date"
          >Date${dateSortIndicator}</button>
        </span>
        <span>Verification</span>
        <span class="col-breakdown" title="4-Axis Sub-Scores: Foundational Depth (D) · Cross-Field Ripple (R) · Verification & Rigor (V) · Discovery Velocity (A)">D · R · V · A</span>
        <button
          type="button"
          class="table-sort-btn table-sort-btn--right ${sortBy === 'impact' ? 'table-sort-btn--active' : ''}"
          data-header-sort="impact"
          title="Sort by composite Impact Score"
        >Impact${impactSortIndicator}</button>
      </div>

      ${visibleItems
        .map((item) => {
          const disc = DISCIPLINE_META[item.discipline];
          const rankPad = String(item.rank).padStart(2, '0');
          const leadInst = item.institutions.slice(0, 2).join(' · ');
          const paradigmShort =
            item.aiParadigm === 'Neuro-Symbolic'
              ? 'Neuro-Symbolic'
              : item.aiParadigm === 'Symbolic / Classical'
                ? 'Symbolic'
                : 'Neural';
          const roleShort = item.aiRole === 'Autonomous AI' ? 'Autonomous' : 'AI-Assisted';
          const drvaReadout = DIMENSIONS.map((d) => item.scores[d.key]).join(' · ');

          return `
          <button
            type="button"
            class="leaderboard__row"
            id="row-${escapeHtml(item.id)}"
            data-open-dossier="${escapeHtml(item.id)}"
            style="--row-accent: ${disc.colorVar};"
          >
            <div class="rank-cell">
              <span class="rank-num ${item.rank <= 3 ? 'rank-num--top' : ''}">#${rankPad}</span>
            </div>

            <div class="entry-cell">
              <div class="entry-cell__top">
                <span class="disc-tag" style="color: ${disc.colorVar}; background: ${disc.bgVar};">
                  <span class="disc-tag__dot" style="background: ${disc.colorVar};"></span>
                  ${escapeHtml(disc.short)}
                </span>
                ${
                  item.yearsUnsolved && item.aiTimeToSolve
                    ? `<span class="time-tag time-tag--solved" title="${item.yearsUnsolved} human years unsolved vs. ${escapeHtml(item.aiTimeToSolve)} with AI">${item.yearsUnsolved}y → ${escapeHtml(item.aiTimeToSolve)}</span>`
                    : item.yearsUnsolved
                      ? `<span class="time-tag time-tag--solved" title="${item.yearsUnsolved} human years unsolved">${item.yearsUnsolved}y open</span>`
                      : item.aiTimeToSolve
                        ? `<span class="time-tag" title="Documented AI time to solution">${escapeHtml(item.aiTimeToSolve)}</span>`
                        : ''
                }
                <span class="entry-cell__meta-inline">
                  <span>${escapeHtml(paradigmShort)} · ${escapeHtml(roleShort)}</span>
                  <span class="entry-cell__dot" aria-hidden="true">·</span>
                  <span class="entry-cell__date">${formatDate(item.date)}</span>
                </span>
              </div>
              <div class="entry-cell__title">${escapeHtml(item.title)}</div>
              <p class="entry-cell__why">${escapeHtml(item.whyItMatters)}</p>
              <div class="entry-cell__contributors">
                <span class="entry-cell__inst">${escapeHtml(leadInst)}</span>${
                  item.aiSystem
                    ? `<span class="entry-cell__dot" aria-hidden="true"> · </span><span class="entry-cell__sys">${escapeHtml(item.aiSystem)}</span>`
                    : ''
                }
              </div>
            </div>

            <div class="col-status">
              ${renderStatusBadge(item.verificationStatus)}
            </div>

            <div class="col-breakdown" title="${DIMENSIONS.map((d) => `${d.shortLabel}: ${item.scores[d.key]}`).join(' · ')}">
              <div class="mini-bars" aria-hidden="true">
                ${DIMENSIONS.map((d) => {
                  const val = item.scores[d.key];
                  const visualPct = Math.max(14, Math.min(100, Math.round(((val - 50) / 50) * 100)));
                  return `
                    <div class="mini-bar-col" title="${escapeHtml(d.label)}: ${val}/100">
                      <div class="mini-bar-track">
                        <div class="mini-bar-fill" style="height: ${visualPct}%; background: ${disc.colorVar}; opacity: ${0.42 + (visualPct / 100) * 0.58};"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="mini-bars__readout mono" aria-hidden="true">${drvaReadout}</div>
            </div>

            <div class="col-score">
              <div class="score-cell">
                <div class="score-cell__number">
                  ${item.compositeScore.toFixed(1)}<span class="score-cell__max">/100</span>
                </div>
                <div class="score-bar" aria-hidden="true">
                  <div class="score-bar__fill" style="width: ${item.compositeScore}%; background: ${disc.colorVar};"></div>
                </div>
              </div>
            </div>
          </button>
        `;
        })
        .join('')}
    </div>

    ${
      remaining > 0
        ? `
      <div class="leaderboard-pagination">
        <span class="leaderboard-pagination__info">Showing <strong class="mono">${visibleItems.length}</strong> of <strong class="mono">${items.length}</strong> breakthroughs</span>
        <div class="leaderboard-pagination__actions">
          <button type="button" class="nav-btn nav-btn--primary" id="load-more-btn" data-load-more="50">
            Show ${nextChunk} more
          </button>
          ${
            remaining > nextChunk
              ? `<button type="button" class="nav-btn" id="load-all-btn" data-load-more="all">Show all ${items.length}</button>`
              : ''
          }
        </div>
      </div>
    `
        : ''
    }
  `;
}
