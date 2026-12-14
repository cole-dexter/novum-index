import {
  DIMENSIONS,
  DISCIPLINE_META,
  escapeHtml,
  formatDate,
  normalizeWeights,
} from '../scoring.js';
import { renderStatusBadge } from './Leaderboard.js';

const REPO_URL = 'https://github.com/cole-dexter/novum-index';

function caveatToneClass(status) {
  switch (status) {
    case 'Formally Verified':
      return 'dossier__caveat--verified';
    case 'Peer-Reviewed':
      return 'dossier__caveat--reviewed';
    case 'Contested / Partial':
      return 'dossier__caveat--contested';
    default:
      return 'dossier__caveat--preprint';
  }
}

export function renderDossierModal(item, allRanked, weights, navList = null, detail = null) {
  if (!item) return '';

  const merged = detail ? { ...item, ...detail } : item;
  const hasDetail = Boolean(merged.summary && Array.isArray(merged.sources));
  const primarySource = hasDetail && merged.sources.length > 0 ? merged.sources[0] : null;

  const disc = DISCIPLINE_META[merged.discipline];
  const norm = normalizeWeights(weights);
  const byId = new Map(allRanked.map((b) => [b.id, b]));

  const enabledBy = allRanked.filter(
    (other) => Array.isArray(other.enables) && other.enables.includes(merged.id)
  );
  const enablesList = (merged.enables || []).map((id) => byId.get(id)).filter(Boolean);

  const list = Array.isArray(navList) && navList.length > 0 ? navList : allRanked;
  const curIdx = list.findIndex((b) => b.id === merged.id);
  const prevItem = curIdx > 0 ? list[curIdx - 1] : null;
  const nextItem = curIdx >= 0 && curIdx < list.length - 1 ? list[curIdx + 1] : null;

  const anchorBadgeText =
    merged.date < '2020-01-01'
      ? 'PRE-2020 PIONEER'
      : merged.isAnchor
        ? '2020–23 ANCHOR'
        : '';

  const shareUrl = `https://novumindex.org/#breakthrough/${encodeURIComponent(merged.id)}`;
  const timeFeat =
    merged.yearsUnsolved && merged.aiTimeToSolve
      ? ` (${merged.yearsUnsolved}y unsolved → ${merged.aiTimeToSolve} with AI)`
      : merged.yearsUnsolved
        ? ` (${merged.yearsUnsolved} years unsolved)`
        : '';
  const xText = `${merged.title}${timeFeat} — tracked on Novum Index`;
  const xIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(shareUrl)}`;
  const primarySystemQuery = (merged.aiSystem || '')
    .split(/[+,&]/)[0]
    .replace(/\s*\([^)]*\)/g, '')
    .trim();

  return `
    <div class="dossier-backdrop" id="dossier-backdrop" role="presentation">
      <aside
        class="dossier"
        id="dossier-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dossier-title"
      >
        <div class="dossier__topbar">
          <span class="dossier__rank-pill">
            RANK #${String(merged.rank).padStart(2, '0')} · IMPACT ${merged.compositeScore.toFixed(1)}/100${anchorBadgeText ? ` · ${anchorBadgeText}` : ''}
          </span>
          <div class="dossier__topbar-actions">
            <div class="dossier__step-group" role="group" aria-label="Step between breakthroughs">
              <button
                type="button"
                class="icon-btn icon-btn--compact"
                id="dossier-prev-btn"
                ${prevItem ? `data-open-dossier="${escapeHtml(prevItem.id)}" title="Previous: ${escapeHtml(prevItem.shortTitle)} (←)"` : 'disabled aria-disabled="true"'}
                aria-label="Previous breakthrough"
              >←</button>
              <button
                type="button"
                class="icon-btn icon-btn--compact"
                id="dossier-next-btn"
                ${nextItem ? `data-open-dossier="${escapeHtml(nextItem.id)}" title="Next: ${escapeHtml(nextItem.shortTitle)} (→)"` : 'disabled aria-disabled="true"'}
                aria-label="Next breakthrough"
              >→</button>
            </div>
            <a
              href="${xIntentUrl}"
              target="_blank"
              rel="noopener noreferrer"
              class="icon-btn"
              id="dossier-x-share-btn"
              title="Post this breakthrough on X"
              aria-label="Post this breakthrough on X"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              <span class="dossier-btn-label">Post</span>
            </a>
            <button
              type="button"
              class="icon-btn"
              id="dossier-share-btn"
              data-share-id="${escapeHtml(merged.id)}"
              title="Copy link & summary"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              <span class="dossier-btn-label">Copy</span>
            </button>
            <button
              type="button"
              class="icon-btn"
              id="dossier-close-btn"
              aria-label="Close breakthrough dossier"
              title="Close (Esc)"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              <span class="dossier-btn-label">Close</span>
            </button>
          </div>
        </div>

        <div class="dossier__body">
          <header class="dossier__header">
            <div class="dossier__badges">
              <span class="disc-tag" style="color: ${disc.colorVar}; background: ${disc.bgVar};">
                <span class="disc-tag__dot" style="background: ${disc.colorVar};"></span>
                ${escapeHtml(merged.discipline)}
              </span>
              ${renderStatusBadge(merged.verificationStatus)}
              <span class="ai-tag">${escapeHtml(merged.aiParadigm)} · ${escapeHtml(merged.aiRole)}</span>
              ${
                merged.yearsUnsolved && merged.aiTimeToSolve
                  ? `<span class="time-tag time-tag--solved">${merged.yearsUnsolved}y open → ${escapeHtml(merged.aiTimeToSolve)} AI</span>`
                  : merged.yearsUnsolved
                    ? `<span class="time-tag time-tag--solved">${merged.yearsUnsolved} years open</span>`
                    : merged.aiTimeToSolve
                      ? `<span class="time-tag">AI: ${escapeHtml(merged.aiTimeToSolve)}</span>`
                      : ''
              }
            </div>
            <h2 class="dossier__title" id="dossier-title">${escapeHtml(merged.title)}</h2>
            <p class="dossier__why">${escapeHtml(merged.whyItMatters)}</p>

            ${
              primarySource || (Array.isArray(merged.subfields) && merged.subfields.length > 0)
                ? `
              <div class="dossier__quick-row">
                ${
                  primarySource
                    ? `
                  <a
                    href="${escapeHtml(primarySource.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="nav-btn nav-btn--primary dossier__primary-cta"
                  >
                    <span>Open Primary Source</span>
                    <span aria-hidden="true">↗</span>
                  </a>`
                    : ''
                }
                ${
                  Array.isArray(merged.subfields) && merged.subfields.length > 0
                    ? `<div class="dossier__subfields">${merged.subfields.map((sf) => `<span class="dossier__subfield">${escapeHtml(sf)}</span>`).join('')}</div>`
                    : ''
                }
              </div>`
                : ''
            }
          </header>

          <dl class="dossier__meta-grid">
            <div>
              <dt class="dossier__meta-label">Date Announced / Published</dt>
              <dd class="dossier__meta-value mono">${formatDate(merged.date)}</dd>
            </div>
            <div>
              <dt class="dossier__meta-label">AI System</dt>
              <dd class="dossier__meta-value">
                ${
                  primarySystemQuery
                    ? `<a href="/models?search=${encodeURIComponent(primarySystemQuery)}" class="dossier__system-link" title="Inspect this AI system on the AI Systems page">${escapeHtml(merged.aiSystem || merged.aiRole)} ↗</a>`
                    : escapeHtml(merged.aiSystem || merged.aiRole)
                }
              </dd>
            </div>
            ${
              merged.yearsUnsolved || merged.aiTimeToSolve
                ? `
            <div style="grid-column: 1 / -1;">
              <dt class="dossier__meta-label">Human Wait vs. AI Turnaround</dt>
              <dd class="dossier__meta-value mono">${
                merged.yearsUnsolved && merged.aiTimeToSolve
                  ? `${merged.yearsUnsolved} human years unsolved → ${escapeHtml(merged.aiTimeToSolve)} with AI`
                  : merged.yearsUnsolved
                    ? `${merged.yearsUnsolved} human years unsolved prior to this breakthrough`
                    : `${escapeHtml(merged.aiTimeToSolve)} with AI`
              }</dd>
            </div>`
                : ''
            }
            <div>
              <dt class="dossier__meta-label">Contributors</dt>
              <dd class="dossier__meta-value">${escapeHtml(merged.contributors.join(', '))}</dd>
            </div>
            <div>
              <dt class="dossier__meta-label">Institutions</dt>
              <dd class="dossier__meta-value">${escapeHtml(merged.institutions.join(', '))}</dd>
            </div>
          </dl>

          ${
            hasDetail
              ? `
          <section class="dossier__prose-section">
            <h3 class="dossier__section-title">Overview</h3>
            <p class="dossier__summary">${escapeHtml(merged.summary)}</p>
          </section>

          <section class="dossier__prose-section">
            <h3 class="dossier__section-title">Key Technical Milestones</h3>
            <ul class="dossier__highlights">
              ${merged.technicalHighlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>
          </section>

          <section class="dossier__caveat ${caveatToneClass(merged.verificationStatus)}" aria-label="Verification notes and caveats">
            <div class="dossier__caveat-title">Verification Notes &amp; Scope Caveats</div>
            <p>${escapeHtml(merged.caveats)}</p>
          </section>

          <section>
            <h3 class="dossier__section-title">Primary Sources &amp; Verification</h3>
            <div class="source-list">
              ${merged.sources
                .map(
                  (src) => `
                <a
                  href="${escapeHtml(src.url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="source-link"
                >
                  <span class="source-link__label">${escapeHtml(src.label)} <span aria-hidden="true">↗</span></span>
                  <span class="source-link__type">${escapeHtml(src.type)}</span>
                </a>
              `
                )
                .join('')}
            </div>
          </section>`
              : `
          <section class="dossier__prose-section">
            <h3 class="dossier__section-title">Overview</h3>
            <p class="dossier__summary" style="color: var(--ink-muted);">Loading full breakthrough dossier, verification notes, and primary sources…</p>
          </section>`
          }

          <section>
            <h3 class="dossier__section-title">Transparent 4-Axis Impact Breakdown</h3>
            <div class="score-breakdown">
              <div class="score-breakdown__total">
                <div>
                  <strong>Composite Impact Index</strong>
                  <div style="font-size: 0.76rem; color: var(--ink-muted);">Calculated live from your active rubric weights</div>
                </div>
                <span class="score-breakdown__total-val">${merged.compositeScore.toFixed(1)}</span>
              </div>

              ${DIMENSIONS.map((d) => {
                const score = merged.scores[d.key];
                const weightPct = Math.round(norm[d.key] * 100);
                const rationale = merged.scoreRationale?.[d.key];
                return `
                  <div class="score-axis">
                    <div class="score-axis__head">
                      <span>${d.label} <span class="mono" style="color: var(--ink-muted); font-weight: 400;">(${weightPct}% weight)</span></span>
                      <span class="mono">${score}/100</span>
                    </div>
                    <div class="score-axis__bar">
                      <div class="score-axis__fill" style="width: ${score}%; background: ${disc.colorVar};"></div>
                    </div>
                    ${rationale ? `<p class="score-axis__rationale">${escapeHtml(rationale)}</p>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          ${
            enabledBy.length > 0 || enablesList.length > 0
              ? `
            <section>
              <h3 class="dossier__section-title">Knowledge Lineage</h3>
              ${
                enabledBy.length > 0
                  ? `
                <div style="margin-bottom: 0.75rem;">
                  <div style="font-size: 0.78rem; color: var(--ink-muted); margin-bottom: 0.4rem;">Built upon / Catalyzed by:</div>
                  <div class="lineage-chips">
                    ${enabledBy
                      .map(
                        (parent) => `
                      <button type="button" class="lineage-chip" data-open-dossier="${escapeHtml(parent.id)}">
                        <span>←</span>
                        <span>${escapeHtml(parent.shortTitle)}</span>
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                  : ''
              }
              ${
                enablesList.length > 0
                  ? `
                <div>
                  <div style="font-size: 0.78rem; color: var(--ink-muted); margin-bottom: 0.4rem;">Directly enabled / accelerated:</div>
                  <div class="lineage-chips">
                    ${enablesList
                      .map(
                        (child) => `
                      <button type="button" class="lineage-chip" data-open-dossier="${escapeHtml(child.id)}">
                        <span>→</span>
                        <span>${escapeHtml(child.shortTitle)}</span>
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                  : ''
              }
            </section>
          `
              : ''
          }

          <footer class="dossier__footer-note">
            <div style="margin-bottom:0.35rem;">
              Archival permalink:
              <a href="/entries/${encodeURIComponent(merged.id)}">/entries/${escapeHtml(merged.id)}</a>
              · <a href="/entries/${encodeURIComponent(merged.id)}.md">Markdown</a>
            </div>
            Disagree with this score or have a verification update?
            <a
              href="${REPO_URL}/issues/new?template=challenge-score.yml&title=${encodeURIComponent(`Score / Status Review: ${item.shortTitle}`)}"
              target="_blank"
              rel="noopener noreferrer"
            >Open a community review on GitHub →</a>
          </footer>
        </div>
      </aside>
    </div>
  `;
}
