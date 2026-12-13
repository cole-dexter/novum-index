import { escapeHtml, formatDate } from '../scoring.js';

function formatCount(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US');
}

function logBarPct(value, maxValue) {
  if (typeof value !== 'number' || value <= 0 || maxValue <= 0) return 0;
  const pct = (Math.log10(value + 1) / Math.log10(maxValue + 1)) * 100;
  return Math.max(4, Math.min(100, Math.round(pct * 10) / 10));
}

export function renderAuditSummaryBanner(audits = []) {
  if (!Array.isArray(audits) || audits.length === 0) return '';
  const totalFormalized = audits.reduce((sum, a) => sum + (a.formalizedCount || 0), 0);
  const totalConfirmed = audits.reduce((sum, a) => sum + (a.confirmedErrors || 0), 0);

  return `
    <section class="audit-banner" aria-label="Companion Literature Audits summary">
      <div class="audit-banner__body">
        <div class="audit-banner__eyebrow">Companion Ledger · ${audits.length} Tracked Campaigns</div>
        <div class="audit-banner__headline">
          AI Literature Audits &amp; Autoformalization: <strong class="mono">${formatCount(totalFormalized)}</strong> artifacts formalized · <strong class="mono audit-banner__confirmed">${formatCount(totalConfirmed)}</strong> human-confirmed source errors
        </div>
      </div>
      <button type="button" class="nav-btn" data-view="audits">
        <span>Explore Literature Audits</span>
        <span aria-hidden="true">→</span>
      </button>
    </section>
  `;
}

export function renderAuditLedger(audits = [], activeDomain = 'all') {
  if (!Array.isArray(audits) || audits.length === 0) return '';

  const domains = ['all', ...Array.from(new Set(audits.map((a) => a.domain)))];
  const filtered =
    activeDomain === 'all' ? audits : audits.filter((a) => a.domain === activeDomain);

  const totalFormalized = audits.reduce((sum, a) => sum + (a.formalizedCount || 0), 0);
  const totalConfirmed = audits.reduce((sum, a) => sum + (a.confirmedErrors || 0), 0);
  const totalScanned = audits.reduce((sum, a) => sum + (a.scannedCount || 0), 0);
  const globalMax = Math.max(...audits.map((a) => a.scannedCount || 0), 10);

  return `
    <section class="audit-ledger" id="audit-ledger" aria-labelledby="audit-ledger-heading">
      <div class="audit-ledger__head">
        <div class="audit-ledger__title-wrap">
          <div class="audit-ledger__eyebrow">Companion Ledger · Verification &amp; Literature Audits</div>
          <h2 class="audit-ledger__title" id="audit-ledger-heading">AI Literature Audits &amp; Autoformalization</h2>
          <p class="audit-ledger__subtitle">
            Tracked separately so bulk formalization and automated error-hunting sweeps never dilute the breakthrough rubric—separating <strong>corpus volume</strong> and <strong>AI-flagged discrepancies</strong> from <strong>human-confirmed source errors</strong>.
          </p>
        </div>

        <div class="audit-kpi-strip" aria-label="Audit summary metrics">
          <div class="audit-kpi">
            <div class="audit-kpi__value mono">${formatCount(totalFormalized)}</div>
            <div class="audit-kpi__label">Artifacts Formalized</div>
          </div>
          <div class="audit-kpi">
            <div class="audit-kpi__value mono">${formatCount(totalScanned)}</div>
            <div class="audit-kpi__label">Total Scanned</div>
          </div>
          <div class="audit-kpi audit-kpi--accent">
            <div class="audit-kpi__value mono">${formatCount(totalConfirmed)}</div>
            <div class="audit-kpi__label">Confirmed Errors</div>
          </div>
          <div class="audit-kpi">
            <div class="audit-kpi__value mono">${audits.length}</div>
            <div class="audit-kpi__label">Campaigns</div>
          </div>
        </div>
      </div>

      <div class="audit-ledger__toolbar">
        <div class="audit-domain-pills" role="tablist" aria-label="Filter audits by domain">
          ${domains
            .map((dom) => {
              const count = dom === 'all' ? audits.length : audits.filter((a) => a.domain === dom).length;
              const isActive = activeDomain === dom;
              return `
                <button
                  type="button"
                  role="tab"
                  class="audit-pill ${isActive ? 'audit-pill--active' : ''}"
                  data-audit-domain="${escapeHtml(dom)}"
                  aria-selected="${isActive ? 'true' : 'false'}"
                >
                  ${dom === 'all' ? 'All Domains' : escapeHtml(dom)}
                  <span class="audit-pill__count mono">${count}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="audit-funnel-legend" aria-label="Verification funnel legend">
          <span class="audit-legend-item"><span class="audit-swatch audit-swatch--scanned"></span>Scanned / Formalized (log)</span>
          <span class="audit-legend-item"><span class="audit-swatch audit-swatch--flagged"></span>AI-Flagged</span>
          <span class="audit-legend-item"><span class="audit-swatch audit-swatch--confirmed"></span>Human-Confirmed</span>
        </div>
      </div>

      <div class="audit-grid">
        ${filtered
          .map((a) => {
            const scannedPct = logBarPct(a.scannedCount, globalMax);
            const flaggedPct =
              a.flaggedCount !== null && a.flaggedCount > 0
                ? logBarPct(a.flaggedCount, globalMax)
                : 0;
            const confirmedPct =
              a.confirmedErrors > 0 ? logBarPct(a.confirmedErrors, globalMax) : 0;

            const verdictClass =
              a.verdictTone === 'verified'
                ? 'audit-verdict--verified'
                : a.verdictTone === 'caution'
                  ? 'audit-verdict--caution'
                  : 'audit-verdict--mixed';

            return `
              <article class="audit-card">
                <div class="audit-card__top">
                  <div class="audit-card__meta-row">
                    <span class="audit-domain-tag">${escapeHtml(a.domain)}</span>
                    <span class="audit-date mono">${formatDate(a.date)}</span>
                  </div>
                  <span class="audit-verdict ${verdictClass}">${escapeHtml(a.errorVerdict)}</span>
                </div>

                <h3 class="audit-card__title">${escapeHtml(a.title)}</h3>
                <div class="audit-card__system">${escapeHtml(a.aiSystem)}</div>

                <div class="audit-funnel" aria-label="Verification funnel for ${escapeHtml(a.shortTitle)}">
                  <div class="audit-funnel__row">
                    <span class="audit-funnel__label">${a.formalizedCount ? 'Formalized' : 'Scanned'}</span>
                    <div class="audit-funnel__track">
                      <div class="audit-funnel__bar audit-funnel__bar--scanned" style="width:${scannedPct}%"></div>
                    </div>
                    <span class="audit-funnel__num mono">${formatCount(a.scannedCount)} ${escapeHtml(a.unitLabel)}</span>
                  </div>
                  <div class="audit-funnel__row">
                    <span class="audit-funnel__label">AI-Flagged</span>
                    <div class="audit-funnel__track">
                      ${
                        flaggedPct > 0
                          ? `<div class="audit-funnel__bar audit-funnel__bar--flagged" style="width:${flaggedPct}%"></div>`
                          : ''
                      }
                    </div>
                    <span class="audit-funnel__num mono">${
                      a.flaggedCount !== null ? `${formatCount(a.flaggedCount)} flagged` : 'Translation notes'
                    }</span>
                  </div>
                  <div class="audit-funnel__row">
                    <span class="audit-funnel__label">Confirmed</span>
                    <div class="audit-funnel__track">
                      ${
                        confirmedPct > 0
                          ? `<div class="audit-funnel__bar audit-funnel__bar--confirmed" style="width:${confirmedPct}%"></div>`
                          : ''
                      }
                    </div>
                    <span class="audit-funnel__num mono ${a.confirmedErrors === 0 ? 'audit-funnel__num--zero' : 'audit-funnel__num--confirmed'}">
                      ${formatCount(a.confirmedErrors)} confirmed
                    </span>
                  </div>
                </div>

                <p class="audit-card__summary">${escapeHtml(a.summary)}</p>

                <details class="audit-card__details">
                  <summary class="audit-card__details-toggle">Audit &amp; methodology caveat</summary>
                  <p class="audit-card__caveat">${escapeHtml(a.caveat)}</p>
                </details>

                <div class="audit-card__footer">
                  <a
                    class="audit-source-link"
                    href="${escapeHtml(a.sourceUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ${escapeHtml(a.sourceLabel)} ↗
                  </a>
                  ${
                    a.linkedBreakthroughId
                      ? `<button type="button" class="audit-dossier-btn" data-open-dossier="${escapeHtml(a.linkedBreakthroughId)}">Open Dossier →</button>`
                      : ''
                  }
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}
