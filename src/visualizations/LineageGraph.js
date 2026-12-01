import { DISCIPLINE_META, escapeHtml, formatDate } from '../scoring.js';

const ERA_DEFS = [
  { id: 'pioneers', title: '1969–2019', subtitle: 'PIONEERS', match: (n) => n.date < '2020-01-01' },
  {
    id: 'breakout',
    title: '2020–2023',
    subtitle: 'BREAKOUT',
    match: (n) => n.date >= '2020-01-01' && n.date < '2024-01-01',
  },
  { id: '2024', title: '2024', subtitle: 'FOUNDATIONS', match: (n) => n.date.startsWith('2024') },
  { id: '2025', title: '2025', subtitle: 'INFLECTION', match: (n) => n.date.startsWith('2025') },
  {
    id: '2026-early',
    title: 'Q1–Q3 2026',
    subtitle: 'SURGE',
    match: (n) => n.date >= '2026-01-01' && n.date < '2026-10-01',
  },
  { id: '2026-q4', title: 'Q4 2026', subtitle: 'FRONTIER', match: (n) => n.date >= '2026-10-01' },
];

export function renderLineageGraph(filteredItems, allRankedItems, opts = {}) {
  const chainDepth = opts.chainDepth === 'direct' ? 'direct' : 'full';
  const scope = opts.scope === 'all' ? 'all' : 'hubs';
  const disciplineFocus = opts.discipline && opts.discipline !== 'all' ? opts.discipline : 'all';
  const byId = new Map(allRankedItems.map((b) => [b.id, b]));
  const filteredSet = new Set(filteredItems.map((b) => b.id));

  const allEdges = [];
  for (const item of allRankedItems) {
    for (const targetId of item.enables || []) {
      if (byId.has(targetId)) {
        allEdges.push({ from: item.id, to: targetId });
      }
    }
  }

  let baseEdges = allEdges.filter((e) => filteredSet.has(e.from) || filteredSet.has(e.to));

  // Count per-discipline connected nodes before applying local discipline filter
  const discCounts = new Map();
  const baseNodeIds = new Set();
  for (const e of baseEdges) {
    baseNodeIds.add(e.from);
    baseNodeIds.add(e.to);
  }
  for (const id of baseNodeIds) {
    const d = byId.get(id)?.discipline;
    if (d) discCounts.set(d, (discCounts.get(d) || 0) + 1);
  }

  // Apply local discipline focus filter if active
  if (disciplineFocus !== 'all') {
    baseEdges = baseEdges.filter((e) => {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      return a?.discipline === disciplineFocus || b?.discipline === disciplineFocus;
    });
  }

  const fullConnectedIds = new Set();
  const degree = new Map();
  for (const e of baseEdges) {
    fullConnectedIds.add(e.from);
    fullConnectedIds.add(e.to);
    degree.set(e.from, (degree.get(e.from) || 0) + 1);
    degree.set(e.to, (degree.get(e.to) || 0) + 1);
  }

  let relevantEdges = baseEdges;

  // In "Key Hubs" mode, select up to 10 highest-connectivity/impact hubs per era column
  // so the default view is balanced (~50–60 nodes, <=10 rows/col) and 100% readable at once.
  if (scope === 'hubs' && fullConnectedIds.size > 64) {
    const capPerCol = 10;
    const hubKeep = new Set();
    for (const era of ERA_DEFS) {
      const cands = allRankedItems
        .filter((b) => fullConnectedIds.has(b.id) && era.match(b))
        .sort(
          (a, b) =>
            (degree.get(b.id) || 0) * 5 +
            b.compositeScore -
            ((degree.get(a.id) || 0) * 5 + a.compositeScore)
        );
      for (const c of cands.slice(0, capPerCol)) {
        hubKeep.add(c.id);
      }
    }
    const hubEdges = baseEdges.filter((e) => hubKeep.has(e.from) && hubKeep.has(e.to));
    if (hubEdges.length >= 12) {
      relevantEdges = hubEdges;
    }
  }

  const connectedIds = new Set();
  const visibleDegree = new Map();
  for (const e of relevantEdges) {
    connectedIds.add(e.from);
    connectedIds.add(e.to);
    visibleDegree.set(e.from, (visibleDegree.get(e.from) || 0) + 1);
    visibleDegree.set(e.to, (visibleDegree.get(e.to) || 0) + 1);
  }

  const nodes = allRankedItems.filter((b) => connectedIds.has(b.id));

  if (nodes.length === 0) {
    return `
      <div class="viz-card viz-card--lineage">
        <div class="empty-state">
          <h3>No lineage edges in current filter</h3>
          <p>Reset filters or switch discipline to explore the cross-disciplinary influence graph connecting pre-2020 pioneers through 2026 breakthroughs.</p>
        </div>
      </div>
    `;
  }

  const allColumns = ERA_DEFS.map((era) => ({ ...era, items: [] }));
  for (const n of nodes) {
    const col = allColumns.find((c) => c.match(n)) || allColumns[allColumns.length - 1];
    col.items.push(n);
  }
  const columns = allColumns.filter((c) => c.items.length > 0);

  const discOrder = [
    'Mathematics',
    'Computer Science & AI',
    'Physics & Quantum',
    'Biology & Medicine',
    'Chemistry & Materials',
  ];
  for (const col of columns) {
    col.items.sort((a, b) => {
      const da = discOrder.indexOf(a.discipline);
      const db = discOrder.indexOf(b.discipline);
      if (da !== db) return da - db;
      return b.compositeScore - a.compositeScore;
    });
  }

  const colCount = columns.length;
  const maxRows = Math.max(...columns.map((c) => c.items.length), 3);
  const width = colCount >= 6 ? 1560 : colCount >= 5 ? 1380 : colCount >= 4 ? 1220 : 1060;
  const nodeW = colCount >= 6 ? 216 : colCount >= 5 ? 226 : colCount >= 4 ? 240 : 260;
  const nodeH = 50;
  const rowGap = 10;
  const topPad = 62;
  const bottomPad = 30;
  const height = Math.max(540, topPad + maxRows * (nodeH + rowGap) + bottomPad);

  const sidePad = 26;
  const usableW = width - sidePad * 2 - nodeW;
  const colX = columns.map((_, idx) =>
    colCount === 1 ? (width - nodeW) / 2 : sidePad + (idx / (colCount - 1)) * usableW
  );

  const nodePos = new Map();
  columns.forEach((col, cIdx) => {
    const startY = topPad;
    col.items.forEach((item, rIdx) => {
      nodePos.set(item.id, {
        x: colX[cIdx],
        y: startY + rIdx * (nodeH + rowGap),
        col: cIdx,
        item,
      });
    });
  });

  const sortedForSearch = [...nodes].sort((a, b) => b.compositeScore - a.compositeScore);

  return `
    <div class="viz-card viz-card--lineage" id="lineage-viz-card">
      <div class="lineage-header">
        <div class="lineage-header__top">
          <div>
            <h2 class="viz-card__title">AI-for-Science Catalyst &amp; Influence Network</h2>
            <p class="viz-card__desc">
              Click any breakthrough to pin its causal lineage (<span class="lineage-key-up">teal = enabled by</span>, <span class="lineage-key-down">blue = enabled</span>). Double-click any card for its full dossier.
            </p>
          </div>
          <div class="lineage-header__actions">
            <button
              type="button"
              class="viz-icon-btn viz-icon-btn--text lineage-expand-btn"
              id="lineage-fullscreen-btn"
              aria-pressed="false"
              title="Expand influence graph to full screen (Esc to exit)"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              <span id="lineage-fullscreen-label">Fullscreen</span>
            </button>
            <button
              type="button"
              class="viz-share-btn"
              id="share-chart-btn"
              data-share-chart="lineage"
              title="Share this influence graph as a social graphic with link"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Share Graphic</span>
            </button>
          </div>
        </div>

        <div class="lineage-controls-bar" aria-label="Influence graph controls">
          <div class="lineage-controls-bar__left">
            <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Graph scope">
              <button type="button" data-lineage-scope="hubs" aria-pressed="${scope === 'hubs' ? 'true' : 'false'}" title="Balanced view of top catalyst hubs (max 10 per era)">Key Hubs</button>
              <button type="button" data-lineage-scope="all" aria-pressed="${scope === 'all' ? 'true' : 'false'}" title="Show all ${fullConnectedIds.size} linked breakthroughs">All (${fullConnectedIds.size})</button>
            </div>
            <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Lineage highlight depth">
              <button type="button" data-lineage-depth="full" aria-pressed="${chainDepth === 'full' ? 'true' : 'false'}" title="Trace all transitive upstream ancestors and downstream descendants">Full Chain</button>
              <button type="button" data-lineage-depth="direct" aria-pressed="${chainDepth === 'direct' ? 'true' : 'false'}" title="Highlight immediate 1-hop connections only">1-Hop</button>
            </div>
            <div class="lineage-jump-wrap">
              <input
                type="search"
                id="lineage-node-jump"
                class="lineage-jump-input"
                list="lineage-node-datalist"
                placeholder="Jump to breakthrough…"
                aria-label="Jump to a breakthrough in the influence graph"
                autocomplete="off"
              />
              <datalist id="lineage-node-datalist">
                ${sortedForSearch
                  .map(
                    (n) =>
                      `<option value="${escapeHtml(n.shortTitle.replace(' (Anchor)', ''))}"></option>`
                  )
                  .join('')}
              </datalist>
            </div>
          </div>

          <div class="lineage-controls-bar__right">
            <div class="viz-zoom-controls" role="group" aria-label="Graph zoom controls">
              <button type="button" class="viz-icon-btn" id="lineage-zoom-out" aria-label="Zoom out" title="Zoom out (−)">−</button>
              <button type="button" class="viz-icon-btn viz-icon-btn--text" id="lineage-zoom-100" title="Set to 100% readable width">
                <span id="lineage-zoom-label">100%</span>
              </button>
              <button type="button" class="viz-icon-btn" id="lineage-zoom-in" aria-label="Zoom in" title="Zoom in (+)">+</button>
              <button type="button" class="viz-icon-btn viz-icon-btn--text" id="lineage-zoom-fit" title="Fit entire graph in view">Fit All</button>
            </div>
          </div>
        </div>

        <div class="lineage-disc-bar" role="group" aria-label="Filter influence graph by discipline">
          <button
            type="button"
            class="lineage-disc-pill"
            data-lineage-disc="all"
            aria-pressed="${disciplineFocus === 'all' ? 'true' : 'false'}"
          >All Disciplines</button>
          ${Object.entries(DISCIPLINE_META)
            .map(([name, meta]) => {
              const cnt = discCounts.get(name) || 0;
              return `
                <button
                  type="button"
                  class="lineage-disc-pill"
                  data-lineage-disc="${escapeHtml(name)}"
                  aria-pressed="${disciplineFocus === name ? 'true' : 'false'}"
                  title="Filter influence graph to ${escapeHtml(name)}"
                >
                  <span class="viz-legend__dot" style="background: ${meta.colorVar};"></span>
                  <span>${escapeHtml(name)}</span>
                  <span class="lineage-disc-pill__count">${cnt}</span>
                </button>
              `;
            })
            .join('')}
          <span class="lineage-stat-summary">
            <strong>${nodes.length}</strong> nodes · <strong>${relevantEdges.length}</strong> links
          </span>
        </div>
      </div>

      <div class="viz-stage viz-stage--interactive viz-stage--pan viz-stage--lineage" id="lineage-stage">
        <svg
          class="viz-svg viz-svg--lineage"
          id="lineage-graph-svg"
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="xMidYMin meet"
          data-base-w="${width}"
          data-base-h="${height}"
          data-chain-depth="${chainDepth}"
          role="img"
          aria-label="Directed influence graph connecting enabling scientific breakthroughs from pre-2020 pioneers through 2026"
        >
          <defs>
            <marker id="lineage-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--border-strong)" />
            </marker>
            <marker id="lineage-arrow-up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--disc-cs)" />
            </marker>
            <marker id="lineage-arrow-down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent-primary)" />
            </marker>
          </defs>

          <!-- Full-canvas pan hit target -->
          <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" data-lineage-bg="1" />

          <!-- Subtle Era Lane Backdrops & Column Headers -->
          ${columns
            .map(
              (col, idx) => `
            <rect
              class="lineage-lane"
              x="${(colX[idx] - 9).toFixed(1)}"
              y="10"
              width="${(nodeW + 18).toFixed(1)}"
              height="${(height - 20).toFixed(1)}"
              rx="12"
              pointer-events="none"
            />
            <text
              x="${(colX[idx] + 4).toFixed(1)}"
              y="31"
              class="lineage-era-title"
              pointer-events="none"
            >${col.title}</text>
            <text
              x="${(colX[idx] + nodeW - 4).toFixed(1)}"
              y="31"
              text-anchor="end"
              class="lineage-era-sub"
              pointer-events="none"
            >${col.subtitle} · ${col.items.length}</text>
            <line
              x1="${colX[idx].toFixed(1)}"
              y1="42"
              x2="${(colX[idx] + nodeW).toFixed(1)}"
              y2="42"
              class="viz-axis-line"
              opacity="0.45"
              pointer-events="none"
            />
          `
            )
            .join('')}

          <!-- Edges -->
          <g id="lineage-edges-layer">
            ${relevantEdges
              .map((edge) => {
                const a = nodePos.get(edge.from);
                const b = nodePos.get(edge.to);
                if (!a || !b) return '';
                const srcDisc = DISCIPLINE_META[a.item.discipline];

                let d;
                if (a.col === b.col) {
                  const x = a.x + nodeW;
                  const y1 = a.y + nodeH / 2;
                  const y2 = b.y + nodeH / 2;
                  const bend = Math.min(40, Math.abs(y2 - y1) * 0.35 + 18);
                  d = `M ${x.toFixed(1)} ${y1.toFixed(1)} C ${(x + bend).toFixed(1)} ${y1.toFixed(1)}, ${(x + bend).toFixed(1)} ${y2.toFixed(1)}, ${(x + 3).toFixed(1)} ${y2.toFixed(1)}`;
                } else {
                  const x1 = a.x + nodeW;
                  const y1 = a.y + nodeH / 2;
                  const x2 = b.x - 4;
                  const y2 = b.y + nodeH / 2;
                  const midX = (x1 + x2) / 2;
                  d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${midX.toFixed(1)} ${y1.toFixed(1)}, ${midX.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
                }

                return `
                  <path
                    class="lineage-edge"
                    data-edge-from="${escapeHtml(edge.from)}"
                    data-edge-to="${escapeHtml(edge.to)}"
                    data-edge-disc="${escapeHtml(a.item.discipline)}"
                    style="--edge-color: ${srcDisc.colorVar};"
                    d="${d}"
                    marker-end="url(#lineage-arrow)"
                  />
                `;
              })
              .join('')}
          </g>

          <!-- Nodes -->
          <g id="lineage-nodes-layer">
            ${nodes
              .map((item) => {
                const pos = nodePos.get(item.id);
                const disc = DISCIPLINE_META[item.discipline];
                const rawTitle = item.shortTitle.replace(' (Anchor)', '');
                const deg = visibleDegree.get(item.id) || 0;
                const showHubPill = deg >= 3;
                const maxChars = showHubPill ? (colCount >= 6 ? 23 : 26) : colCount >= 6 ? 27 : 30;
                const displayTitle =
                  rawTitle.length > maxChars
                    ? `${rawTitle.slice(0, maxChars - 1).replace(/[,(\-–—\s]+$/, '')}…`
                    : rawTitle;
                const yr = item.date.slice(0, 4);
                return `
                <g
                  class="lineage-node${showHubPill ? ' lineage-node--hub' : ''}"
                  tabindex="0"
                  role="button"
                  data-lineage-node="${escapeHtml(item.id)}"
                  data-node-x="${pos.x.toFixed(1)}"
                  data-node-y="${pos.y.toFixed(1)}"
                  data-node-w="${nodeW}"
                  data-node-h="${nodeH}"
                  data-node-label="${escapeHtml(rawTitle)}"
                  data-discipline-name="${escapeHtml(item.discipline)}"
                  aria-label="${escapeHtml(item.title)} (Impact ${item.compositeScore.toFixed(1)}). Click to pin chain, double-click for dossier."
                >
                  <rect
                    class="lineage-node__box"
                    x="${pos.x.toFixed(1)}"
                    y="${pos.y.toFixed(1)}"
                    width="${nodeW}"
                    height="${nodeH}"
                    rx="8"
                  />
                  <rect
                    x="${pos.x.toFixed(1)}"
                    y="${pos.y.toFixed(1)}"
                    width="4.5"
                    height="${nodeH}"
                    rx="2.25"
                    fill="${disc.colorVar}"
                  />
                  <text
                    x="${(pos.x + 12).toFixed(1)}"
                    y="${(pos.y + 21).toFixed(1)}"
                    class="lineage-node__title"
                  >${escapeHtml(displayTitle)}</text>
                  <text
                    x="${(pos.x + 12).toFixed(1)}"
                    y="${(pos.y + 39).toFixed(1)}"
                    class="lineage-node__meta"
                  >#${String(item.rank).padStart(2, '0')} · ${item.compositeScore.toFixed(1)} · ${yr}</text>
                  ${
                    showHubPill
                      ? `
                    <rect
                      class="lineage-node__hub-pill"
                      x="${(pos.x + nodeW - 34).toFixed(1)}"
                      y="${(pos.y + 15).toFixed(1)}"
                      width="26"
                      height="19"
                      rx="9.5"
                    />
                    <text
                      x="${(pos.x + nodeW - 21).toFixed(1)}"
                      y="${(pos.y + 28).toFixed(1)}"
                      text-anchor="middle"
                      class="lineage-node__hub-text"
                    >${deg}</text>
                  `
                      : ''
                  }
                </g>
              `;
              })
              .join('')}
          </g>
        </svg>

        <!-- Floating inspector bar when a node is pinned -->
        <div class="lineage-inspector" id="lineage-inspector" hidden aria-live="polite"></div>
      </div>

      <div class="viz-hint-bar">
        <span>Drag to pan · Click node to pin chain · Double-click node for dossier</span>
        <span>${scope === 'all' ? 'Showing all linked breakthroughs at 100% readable scale — drag down to explore or use Jump to breakthrough' : 'Showing top catalyst hubs (max 10 per era) — click All to explore the full network'}</span>
      </div>
    </div>
  `;
}

export function bindLineageInteractions(svg, rankedMap, callbacks = {}) {
  if (!svg) return;
  const { showTooltip, hideTooltip } = callbacks;
  const card = svg.closest('.viz-card');
  const inspector = document.getElementById('lineage-inspector');
  const nodeEls = Array.from(svg.querySelectorAll('[data-lineage-node]'));
  const edgeEls = Array.from(svg.querySelectorAll('[data-edge-from]'));
  const chainDepth = svg.dataset.chainDepth || 'full';

  const nodeById = new Map();
  const nodeByLabelLower = new Map();
  for (const el of nodeEls) {
    const id = el.dataset.lineageNode;
    nodeById.set(id, el);
    const lbl = (el.dataset.nodeLabel || '').toLowerCase();
    if (lbl) nodeByLabelLower.set(lbl, id);
  }

  const outgoing = new Map();
  const incoming = new Map();
  for (const e of edgeEls) {
    const from = e.dataset.edgeFrom;
    const to = e.dataset.edgeTo;
    if (!outgoing.has(from)) outgoing.set(from, new Set());
    if (!incoming.has(to)) incoming.set(to, new Set());
    outgoing.get(from).add(to);
    incoming.get(to).add(from);
  }

  let pinnedNodeId = null;

  function collectChain(startId) {
    const ancestors = new Set();
    const descendants = new Set();

    if (chainDepth === 'direct') {
      for (const p of incoming.get(startId) || []) ancestors.add(p);
      for (const c of outgoing.get(startId) || []) descendants.add(c);
      return { ancestors, descendants };
    }

    const upQueue = [startId];
    while (upQueue.length) {
      const cur = upQueue.shift();
      for (const p of incoming.get(cur) || []) {
        if (!ancestors.has(p)) {
          ancestors.add(p);
          upQueue.push(p);
        }
      }
    }

    const downQueue = [startId];
    while (downQueue.length) {
      const cur = downQueue.shift();
      for (const c of outgoing.get(cur) || []) {
        if (!descendants.has(c)) {
          descendants.add(c);
          downQueue.push(c);
        }
      }
    }

    return { ancestors, descendants };
  }

  function highlight(activeId) {
    if (!activeId) {
      nodeEls.forEach((n) =>
        n.classList.remove(
          'lineage-node--active',
          'lineage-node--upstream',
          'lineage-node--downstream',
          'lineage-node--dim'
        )
      );
      edgeEls.forEach((e) => {
        e.classList.remove(
          'lineage-edge--active',
          'lineage-edge--up',
          'lineage-edge--down',
          'lineage-edge--dim'
        );
        e.setAttribute('marker-end', 'url(#lineage-arrow)');
      });
      return;
    }

    const { ancestors, descendants } = collectChain(activeId);
    const inChain = new Set([activeId, ...ancestors, ...descendants]);

    nodeEls.forEach((n) => {
      const id = n.dataset.lineageNode;
      const isRel = inChain.has(id);
      n.classList.toggle('lineage-node--active', id === activeId);
      n.classList.toggle('lineage-node--upstream', ancestors.has(id));
      n.classList.toggle('lineage-node--downstream', descendants.has(id));
      n.classList.toggle('lineage-node--dim', !isRel);
    });

    edgeEls.forEach((e) => {
      const from = e.dataset.edgeFrom;
      const to = e.dataset.edgeTo;
      const isUp =
        chainDepth === 'direct'
          ? to === activeId
          : ancestors.has(from) && (ancestors.has(to) || to === activeId);
      const isDown =
        chainDepth === 'direct'
          ? from === activeId
          : (descendants.has(from) || from === activeId) && descendants.has(to);
      const isRel = isUp || isDown;

      e.classList.toggle('lineage-edge--active', isRel);
      e.classList.toggle('lineage-edge--up', isUp);
      e.classList.toggle('lineage-edge--down', !isUp && isDown);
      e.classList.toggle('lineage-edge--dim', !isRel);
      e.setAttribute(
        'marker-end',
        isUp
          ? 'url(#lineage-arrow-up)'
          : isDown
            ? 'url(#lineage-arrow-down)'
            : 'url(#lineage-arrow)'
      );
    });
  }

  function renderInspector(id) {
    if (!inspector) return;
    if (!id || !rankedMap || !rankedMap.has(id)) {
      inspector.hidden = true;
      inspector.innerHTML = '';
      return;
    }
    const item = rankedMap.get(id);
    const disc = DISCIPLINE_META[item.discipline];
    const { ancestors, descendants } = collectChain(id);
    inspector.hidden = false;
    inspector.innerHTML = `
      <div class="lineage-inspector__info">
        <span class="viz-legend__dot" style="background: ${disc.colorVar};"></span>
        <strong class="lineage-inspector__title">${escapeHtml(item.shortTitle.replace(' (Anchor)', ''))}</strong>
        <span class="lineage-inspector__meta">
          ${formatDate(item.date)} · Impact ${item.compositeScore.toFixed(1)}
          · <span class="lineage-key-up">${ancestors.size} upstream</span>
          → <span class="lineage-key-down">${descendants.size} downstream</span>
        </span>
      </div>
      <div class="lineage-inspector__actions">
        <button type="button" class="btn btn--sm btn--primary" data-open-dossier="${escapeHtml(item.id)}">Open Dossier</button>
        <button type="button" class="btn btn--sm btn--ghost" id="lineage-inspector-fit-chain">Fit Chain</button>
        <button type="button" class="btn btn--sm btn--ghost" id="lineage-inspector-clear" aria-label="Unpin selection">Clear</button>
      </div>
    `;

    const fitChainBtn = document.getElementById('lineage-inspector-fit-chain');
    const clearBtn = document.getElementById('lineage-inspector-clear');
    if (fitChainBtn) fitChainBtn.addEventListener('click', () => fitChainInView(id));
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        pinnedNodeId = null;
        highlight(null);
        renderInspector(null);
      });
    }
  }

  function pinNode(id, shouldFocus = false) {
    pinnedNodeId = id;
    highlight(id);
    renderInspector(id);
    if (shouldFocus && id) {
      focusNode(id);
    }
  }

  // Smooth SVG viewBox camera: readable-first (always fills full width cleanly at 100%)
  const baseW = Number(svg.dataset.baseW) || 1560;
  const baseH = Number(svg.dataset.baseH) || 688;
  let vb = { x: 0, y: 0, w: baseW, h: baseH };

  const zoomLabelEl = document.getElementById('lineage-zoom-label');
  const zoomInBtn = document.getElementById('lineage-zoom-in');
  const zoomOutBtn = document.getElementById('lineage-zoom-out');
  const zoomFitBtn = document.getElementById('lineage-zoom-fit');
  const zoom100Btn = document.getElementById('lineage-zoom-100');

  function getStageAspect() {
    const rect = svg.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 40) {
      return rect.width / rect.height;
    }
    return baseW / Math.min(baseH, 740);
  }

  function getFitAllViewBox() {
    const stageAspect = getStageAspect();
    const graphAspect = baseW / baseH;
    let w, h;
    if (stageAspect > graphAspect) {
      h = baseH;
      w = h * stageAspect;
    } else {
      w = baseW;
      h = w / stageAspect;
    }
    return { x: (baseW - w) / 2, y: (baseH - h) / 2, w, h };
  }

  function getReadableViewBox() {
    const stageAspect = getStageAspect();
    const w = baseW;
    const h = w / stageAspect;
    // If entire graph height fits nicely inside readable width, center vertically; else start at top (y = 0)
    const y = baseH <= h ? (baseH - h) / 2 : 0;
    return { x: 0, y, w, h };
  }

  function applyViewBox() {
    const fit = getFitAllViewBox();
    const maxW = Math.max(fit.w, baseW) * 1.1;
    const minW = baseW / 3.8;
    const stageAspect = getStageAspect();

    vb.w = Math.max(minW, Math.min(maxW, vb.w));
    vb.h = vb.w / stageAspect;

    const padX = Math.max(40, (vb.w - baseW) / 2 + 40);
    const padY = Math.max(40, (vb.h - baseH) / 2 + 40);
    vb.x = Math.max(-padX, Math.min(baseW - vb.w + padX, vb.x));
    vb.y = Math.max(-padY, Math.min(baseH - vb.h + padY, vb.y));

    svg.setAttribute(
      'viewBox',
      `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`
    );
    const pct = Math.round((baseW / vb.w) * 100);
    if (zoomLabelEl) zoomLabelEl.textContent = `${pct}%`;
    if (zoomOutBtn) zoomOutBtn.disabled = vb.w >= maxW * 0.98;
  }

  function zoomBy(factor, focusFracX = 0.5, focusFracY = 0.5) {
    const oldW = vb.w;
    const oldH = vb.h;
    const fit = getFitAllViewBox();
    const maxW = Math.max(fit.w, baseW) * 1.1;
    const minW = baseW / 3.8;
    const stageAspect = getStageAspect();

    const newW = Math.max(minW, Math.min(maxW, oldW * factor));
    const newH = newW / stageAspect;
    vb.x += (oldW - newW) * focusFracX;
    vb.y += (oldH - newH) * focusFracY;
    vb.w = newW;
    vb.h = newH;
    applyViewBox();
  }

  function resetReadableView() {
    vb = getReadableViewBox();
    applyViewBox();
  }

  function resetFitAllView() {
    vb = getFitAllViewBox();
    applyViewBox();
  }

  function focusNode(id) {
    const el = nodeById.get(id);
    if (!el) return;
    const nx = Number(el.dataset.nodeX) || 0;
    const ny = Number(el.dataset.nodeY) || 0;
    const nw = Number(el.dataset.nodeW) || 216;
    const nh = Number(el.dataset.nodeH) || 50;
    const stageAspect = getStageAspect();
    const targetW = Math.min(baseW, 1080);
    const targetH = targetW / stageAspect;
    vb = {
      x: nx + nw / 2 - targetW / 2,
      y: ny + nh / 2 - targetH / 2,
      w: targetW,
      h: targetH,
    };
    applyViewBox();
  }

  function fitChainInView(id) {
    const { ancestors, descendants } = collectChain(id);
    const chainIds = [id, ...ancestors, ...descendants];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const cid of chainIds) {
      const el = nodeById.get(cid);
      if (!el) continue;
      const x = Number(el.dataset.nodeX);
      const y = Number(el.dataset.nodeY);
      const w = Number(el.dataset.nodeW);
      const h = Number(el.dataset.nodeH);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w);
      maxY = Math.max(maxY, y + h);
    }
    if (!Number.isFinite(minX)) return;
    const pad = 72;
    const boxW = Math.max(520, maxX - minX + pad * 2);
    const boxH = Math.max(280, maxY - minY + pad * 2);
    const stageAspect = getStageAspect();
    let w, h;
    if (boxW / boxH > stageAspect) {
      w = boxW;
      h = w / stageAspect;
    } else {
      h = boxH;
      w = h * stageAspect;
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    vb = { x: cx - w / 2, y: cy - h / 2, w, h };
    applyViewBox();
  }

  // Node interactions
  for (const node of nodeEls) {
    const id = node.dataset.lineageNode;
    const showNodeTip = (ev) => {
      if (!showTooltip || !rankedMap) return;
      const item = rankedMap.get(id);
      if (!item) return;
      const upCount = (incoming.get(id) || new Set()).size;
      const downCount = (outgoing.get(id) || new Set()).size;
      showTooltip(
        ev,
        `
          <div class="viz-tooltip__title">${escapeHtml(item.title)}</div>
          <div class="viz-tooltip__meta">${escapeHtml(item.discipline)} · ${formatDate(item.date)} · ${escapeHtml(item.aiParadigm)}</div>
          <div>
            <span class="viz-tooltip__score">Impact ${item.compositeScore.toFixed(1)}/100</span>
            · ${upCount} direct upstream · ${downCount} direct downstream
          </div>
        `
      );
    };

    node.addEventListener('mouseenter', (ev) => {
      if (!pinnedNodeId) highlight(id);
      showNodeTip(ev);
    });
    node.addEventListener('mousemove', showNodeTip);
    node.addEventListener('focus', () => {
      if (!pinnedNodeId) highlight(id);
    });
    node.addEventListener('mouseleave', () => {
      if (!pinnedNodeId) highlight(null);
      if (hideTooltip) hideTooltip();
    });
    node.addEventListener('blur', () => {
      if (!pinnedNodeId) highlight(null);
      if (hideTooltip) hideTooltip();
    });
    node.addEventListener('click', (ev) => {
      if (svg.dataset.justDragged === '1') return;
      ev.stopPropagation();
      if (pinnedNodeId === id) {
        pinnedNodeId = null;
        highlight(null);
        renderInspector(null);
      } else {
        pinNode(id, false);
      }
    });
    node.addEventListener('dblclick', (ev) => {
      ev.stopPropagation();
      pinNode(id, false);
      const openBtn = inspector?.querySelector('[data-open-dossier]');
      if (openBtn) openBtn.click();
    });
    node.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        pinNode(id, false);
      }
    });
  }

  // Click empty canvas to unpin
  svg.addEventListener('click', (ev) => {
    if (svg.dataset.justDragged === '1') return;
    if (ev.target.closest('[data-lineage-node]')) return;
    if (pinnedNodeId) {
      pinnedNodeId = null;
      highlight(null);
      renderInspector(null);
    }
  });

  // Quick Node Jump search input
  const jumpInput = document.getElementById('lineage-node-jump');
  if (jumpInput) {
    const tryJump = () => {
      const q = jumpInput.value.trim().toLowerCase();
      if (!q) return;
      let matchId = nodeByLabelLower.get(q);
      if (!matchId) {
        for (const [lbl, id] of nodeByLabelLower.entries()) {
          if (lbl.includes(q)) {
            matchId = id;
            break;
          }
        }
      }
      if (matchId) {
        pinNode(matchId, true);
      }
    };
    jumpInput.addEventListener('change', tryJump);
    jumpInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        tryJump();
      }
    });
  }

  // Fullscreen toggle
  const fsBtn = document.getElementById('lineage-fullscreen-btn');
  const fsLabel = document.getElementById('lineage-fullscreen-label');
  let isFullscreen = false;

  function setFullscreen(next) {
    if (!card) return;
    isFullscreen = next;
    card.classList.toggle('viz-card--lineage-fullscreen', isFullscreen);
    document.body.classList.toggle('lineage-fullscreen-open', isFullscreen);
    if (fsBtn) fsBtn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
    if (fsLabel) fsLabel.textContent = isFullscreen ? 'Exit Fullscreen' : 'Fullscreen';
    requestAnimationFrame(() => {
      resetReadableView();
    });
  }

  if (fsBtn) fsBtn.addEventListener('click', () => setFullscreen(!isFullscreen));

  const onKeyDown = (ev) => {
    if (ev.key === 'Escape' && isFullscreen) {
      setFullscreen(false);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  const observer = new MutationObserver(() => {
    if (!document.body.contains(svg)) {
      document.body.classList.remove('lineage-fullscreen-open');
      document.removeEventListener('keydown', onKeyDown);
      observer.disconnect();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  if (zoomInBtn) zoomInBtn.addEventListener('click', () => zoomBy(1 / 1.3));
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => zoomBy(1.3));
  if (zoom100Btn) zoom100Btn.addEventListener('click', resetReadableView);
  if (zoomFitBtn) zoomFitBtn.addEventListener('click', resetFitAllView);

  // Initial readable-width view (100% scale, zero microscopic toothpick!)
  requestAnimationFrame(() => {
    resetReadableView();
  });

  const onResize = () => {
    if (!document.body.contains(svg)) {
      window.removeEventListener('resize', onResize);
      return;
    }
    applyViewBox();
  };
  window.addEventListener('resize', onResize);

  // Drag to pan
  let panState = null;
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    panState = {
      startClientX: ev.clientX,
      startClientY: ev.clientY,
      startVbX: vb.x,
      startVbY: vb.y,
      active: false,
      pointerId: ev.pointerId,
    };
  });

  svg.addEventListener('pointermove', (ev) => {
    if (!panState) return;
    const dx = ev.clientX - panState.startClientX;
    const dy = ev.clientY - panState.startClientY;
    if (!panState.active && Math.hypot(dx, dy) > 6) {
      panState.active = true;
      if (hideTooltip) hideTooltip();
      try {
        svg.setPointerCapture(panState.pointerId);
      } catch {
        // ignore
      }
    }
    if (!panState.active) return;

    const rect = svg.getBoundingClientRect();
    const scaleX = vb.w / Math.max(1, rect.width);
    const scaleY = vb.h / Math.max(1, rect.height);
    vb.x = panState.startVbX - dx * scaleX;
    vb.y = panState.startVbY - dy * scaleY;
    applyViewBox();
  });

  const endPan = () => {
    if (!panState) return;
    const wasDragging = panState.active;
    panState = null;
    if (wasDragging) {
      svg.dataset.justDragged = '1';
      setTimeout(() => {
        delete svg.dataset.justDragged;
      }, 60);
    }
  };

  svg.addEventListener('pointerup', endPan);
  svg.addEventListener('pointercancel', endPan);

  // Double-click empty canvas resets to readable view
  svg.addEventListener('dblclick', (ev) => {
    if (ev.target.closest('[data-lineage-node]')) return;
    resetReadableView();
  });

  // Wheel: Ctrl/Cmd+scroll zooms inline; plain scroll zooms in fullscreen
  svg.addEventListener(
    'wheel',
    (ev) => {
      if (!isFullscreen && !ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const rect = svg.getBoundingClientRect();
      const fx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      const fy = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
      zoomBy(ev.deltaY > 0 ? 1.2 : 1 / 1.2, fx, fy);
    },
    { passive: false }
  );
}
