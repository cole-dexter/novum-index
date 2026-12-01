import { DISCIPLINE_META, escapeHtml, formatDate } from '../scoring.js';

export function renderLineageGraph(filteredItems, allRankedItems, opts = {}) {
  const chainDepth = opts.chainDepth === 'direct' ? 'direct' : 'full';
  const scope = opts.scope === 'all' ? 'all' : 'hubs';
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

  let relevantEdges = allEdges.filter(
    (e) => filteredSet.has(e.from) || filteredSet.has(e.to)
  );
  const fullConnectedIds = new Set();
  const degree = new Map();
  for (const e of relevantEdges) {
    fullConnectedIds.add(e.from);
    fullConnectedIds.add(e.to);
    degree.set(e.from, (degree.get(e.from) || 0) + 1);
    degree.set(e.to, (degree.get(e.to) || 0) + 1);
  }

  // In "Key Hubs" mode (when dataset is large), focus on high-connectivity hubs & major landmarks
  // so the graph stays compact, scannable, and well-proportioned.
  if (scope === 'hubs' && fullConnectedIds.size > 68) {
    const hubKeep = new Set();
    for (const id of fullConnectedIds) {
      const item = byId.get(id);
      const deg = degree.get(id) || 0;
      if (deg >= 2 || (item && item.compositeScore >= 91.5)) {
        hubKeep.add(id);
      }
    }
    const hubEdges = relevantEdges.filter((e) => hubKeep.has(e.from) && hubKeep.has(e.to));
    if (hubEdges.length >= 12) {
      relevantEdges = hubEdges;
    }
  }

  const connectedIds = new Set();
  for (const e of relevantEdges) {
    connectedIds.add(e.from);
    connectedIds.add(e.to);
  }

  const nodes = allRankedItems.filter((b) => connectedIds.has(b.id));

  if (nodes.length === 0) {
    return `
      <div class="viz-card">
        <div class="empty-state">
          <h3>No lineage edges in current filter</h3>
          <p>Reset filters to explore the cross-disciplinary influence graph connecting pre-2020 pioneers and 2020–2023 anchors to 2024–2026 breakthroughs.</p>
        </div>
      </div>
    `;
  }

  const allColumns = [
    {
      id: 'pioneers',
      title: '1969–2019 · PIONEERS',
      match: (n) => n.date < '2020-01-01',
      items: [],
    },
    {
      id: 'breakout',
      title: '2020–2023 · BREAKOUT',
      match: (n) => n.date >= '2020-01-01' && n.date < '2024-01-01',
      items: [],
    },
    {
      id: '2024',
      title: '2024 · FOUNDATIONS',
      match: (n) => n.date.startsWith('2024'),
      items: [],
    },
    {
      id: '2025',
      title: '2025 · INFLECTION',
      match: (n) => n.date.startsWith('2025'),
      items: [],
    },
    {
      id: '2026-early',
      title: 'Q1–Q3 2026 · SURGE',
      match: (n) => n.date >= '2026-01-01' && n.date < '2026-10-01',
      items: [],
    },
    {
      id: '2026-q4',
      title: 'Q4 2026 · FRONTIER',
      match: (n) => n.date >= '2026-10-01',
      items: [],
    },
  ];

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
  const width = colCount >= 6 ? 1520 : colCount >= 5 ? 1360 : colCount >= 4 ? 1200 : 1060;
  const nodeW = colCount >= 6 ? 210 : colCount >= 5 ? 222 : colCount >= 4 ? 236 : 254;
  const nodeH = 44;
  const rowGap = 8;
  const topPad = 48;
  const bottomPad = 28;
  const height = Math.max(520, topPad + maxRows * (nodeH + rowGap) + bottomPad);

  const sidePad = 24;
  const usableW = width - sidePad * 2 - nodeW;
  const colX = columns.map((_, idx) =>
    colCount === 1 ? (width - nodeW) / 2 : sidePad + (idx / (colCount - 1)) * usableW
  );

  const nodePos = new Map();
  columns.forEach((col, cIdx) => {
    const totalH = col.items.length * nodeH + Math.max(0, col.items.length - 1) * rowGap;
    const startY =
      height > 760
        ? topPad
        : topPad + Math.max(0, (height - topPad - bottomPad - totalH) / 2);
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
      <div class="viz-card__header">
        <div>
          <h2 class="viz-card__title">AI-for-Science Catalyst &amp; Influence Network</h2>
          <p class="viz-card__desc">
            Traces multi-decade lineages from 1969–2019 pioneers into 2024–2026 breakthroughs. Click any node to pin its chain, jump to a node, or expand fullscreen.
          </p>
        </div>

        <div class="viz-toolbar viz-toolbar--lineage" aria-label="Influence graph controls">
          <div class="lineage-jump-wrap">
            <input
              type="search"
              id="lineage-node-jump"
              class="lineage-jump-input"
              list="lineage-node-datalist"
              placeholder="Jump to node…"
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
          <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Graph scope">
            <button type="button" data-lineage-scope="hubs" aria-pressed="${scope === 'hubs' ? 'true' : 'false'}" title="Show major multi-link hubs and top impact milestones">Key Hubs</button>
            <button type="button" data-lineage-scope="all" aria-pressed="${scope === 'all' ? 'true' : 'false'}" title="Show all ${fullConnectedIds.size} linked breakthroughs">All (${fullConnectedIds.size})</button>
          </div>
          <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Lineage highlight depth">
            <button type="button" data-lineage-depth="full" aria-pressed="${chainDepth === 'full' ? 'true' : 'false'}" title="Trace all transitive upstream ancestors and downstream descendants">Full Chain</button>
            <button type="button" data-lineage-depth="direct" aria-pressed="${chainDepth === 'direct' ? 'true' : 'false'}" title="Highlight immediate 1-hop connections only">1-Hop</button>
          </div>
          <div class="viz-zoom-controls" role="group" aria-label="Graph zoom controls">
            <button type="button" class="viz-icon-btn" id="lineage-zoom-in" aria-label="Zoom in" title="Zoom in (+)">+</button>
            <button type="button" class="viz-icon-btn" id="lineage-zoom-out" aria-label="Zoom out" title="Zoom out (−)">−</button>
            <button type="button" class="viz-icon-btn viz-icon-btn--text" id="lineage-zoom-fit" title="Fit entire graph in view">Fit</button>
            <button type="button" class="viz-icon-btn viz-icon-btn--text" id="lineage-zoom-100" title="Zoom to crisp 1:1 readable scale">
              <span id="lineage-zoom-label">Fit</span>
            </button>
          </div>
          <button
            type="button"
            class="viz-icon-btn viz-icon-btn--text lineage-expand-btn"
            id="lineage-fullscreen-btn"
            aria-pressed="false"
            title="Expand influence graph to full screen (Esc to exit)"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span id="lineage-fullscreen-label">Expand</span>
          </button>
          <button
            type="button"
            class="viz-share-btn"
            id="share-chart-btn"
            data-share-chart="lineage"
            title="Share this influence graph as a social graphic with link"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Share</span>
          </button>
        </div>
      </div>

      <div class="viz-legend">
        ${Object.entries(DISCIPLINE_META)
          .map(
            ([name, meta]) => `
          <button type="button" class="viz-legend__item viz-legend__item--interactive lineage-legend-btn" data-lineage-legend-disc="${escapeHtml(name)}" aria-pressed="false" title="Click to isolate ${escapeHtml(name)}">
            <span class="viz-legend__dot" style="background: ${meta.colorVar};"></span>
            <span>${escapeHtml(name)}</span>
          </button>
        `
          )
          .join('')}
        <span class="viz-legend__item" style="margin-left: auto; color: var(--ink-muted);">
          <span>${nodes.length} nodes · ${relevantEdges.length} links</span>
        </span>
      </div>

      <div class="viz-stage viz-stage--interactive viz-stage--pan viz-stage--lineage" id="lineage-stage">
        <svg
          class="viz-svg viz-svg--lineage"
          id="lineage-graph-svg"
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="xMidYMid meet"
          data-base-w="${width}"
          data-base-h="${height}"
          data-chain-depth="${chainDepth}"
          role="img"
          aria-label="Directed influence graph connecting enabling scientific breakthroughs from pre-2020 pioneers through 2026"
        >
          <defs>
            <marker id="lineage-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--border-strong)" />
            </marker>
            <marker id="lineage-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent-primary)" />
            </marker>
          </defs>

          <!-- Full-canvas pan hit target -->
          <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" data-lineage-bg="1" />

          <!-- Column Headers -->
          ${columns
            .map(
              (col, idx) => `
            <text
              x="${(colX[idx] + nodeW / 2).toFixed(1)}"
              y="24"
              text-anchor="middle"
              class="viz-axis-label"
              style="font-weight: 600; letter-spacing: 0.08em;"
              pointer-events="none"
            >${col.title}</text>
            <line
              x1="${colX[idx].toFixed(1)}"
              y1="34"
              x2="${(colX[idx] + nodeW).toFixed(1)}"
              y2="34"
              class="viz-axis-line"
              opacity="0.55"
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
                  const bend = Math.min(44, Math.abs(y2 - y1) * 0.4 + 20);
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
                const maxChars = colCount >= 6 ? 27 : colCount >= 5 ? 29 : 32;
                const displayTitle =
                  rawTitle.length > maxChars
                    ? `${rawTitle.slice(0, maxChars - 1).replace(/[,(\-–—\s]+$/, '')}…`
                    : rawTitle;
                return `
                <g
                  class="lineage-node"
                  tabindex="0"
                  role="button"
                  data-lineage-node="${escapeHtml(item.id)}"
                  data-node-x="${pos.x.toFixed(1)}"
                  data-node-y="${pos.y.toFixed(1)}"
                  data-node-w="${nodeW}"
                  data-node-h="${nodeH}"
                  data-node-label="${escapeHtml(rawTitle)}"
                  data-discipline-name="${escapeHtml(item.discipline)}"
                  aria-label="${escapeHtml(item.title)} (Impact ${item.compositeScore.toFixed(1)}). Click to pin chain, double-click to open dossier."
                >
                  <rect
                    class="lineage-node__box"
                    x="${pos.x.toFixed(1)}"
                    y="${pos.y.toFixed(1)}"
                    width="${nodeW}"
                    height="${nodeH}"
                    rx="7"
                  />
                  <rect
                    x="${pos.x.toFixed(1)}"
                    y="${pos.y.toFixed(1)}"
                    width="5"
                    height="${nodeH}"
                    rx="2.5"
                    fill="${disc.colorVar}"
                  />
                  <text
                    x="${(pos.x + 13).toFixed(1)}"
                    y="${(pos.y + 20).toFixed(1)}"
                    style="font-family: var(--font-sans); font-size: 11.5px; font-weight: 600; fill: var(--ink-primary);"
                  >${escapeHtml(displayTitle)}</text>
                  <text
                    x="${(pos.x + 13).toFixed(1)}"
                    y="${(pos.y + 36).toFixed(1)}"
                    style="font-family: var(--font-mono); font-size: 9.6px; fill: var(--ink-muted);"
                  >#${String(item.rank).padStart(2, '0')} · ${item.compositeScore.toFixed(1)} · ${escapeHtml(item.aiRole)}</text>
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
        <span>Mode: <strong>${chainDepth === 'full' ? 'Full transitive chain' : '1-hop neighbors'}</strong> · Click node to pin chain · Double-click for dossier</span>
        <span>Drag to pan · + / − or Ctrl/⌘ + scroll (plain scroll in Fullscreen) to zoom · Double-click canvas to fit</span>
      </div>
    </div>
  `;
}

export function bindLineageInteractions(svg, rankedMap, callbacks = {}) {
  if (!svg) return;
  const { showTooltip, hideTooltip } = callbacks;
  const card = svg.closest('.viz-card');
  const stage = document.getElementById('lineage-stage');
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
  let pinnedDiscipline = null;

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

  function applyDisciplineHighlight(disc) {
    if (!disc) {
      nodeEls.forEach((n) => n.classList.remove('lineage-node--active', 'lineage-node--dim'));
      edgeEls.forEach((e) => {
        e.classList.remove('lineage-edge--active', 'lineage-edge--dim');
        e.setAttribute('marker-end', 'url(#lineage-arrow)');
      });
      return;
    }
    const discNodeIds = new Set();
    nodeEls.forEach((n) => {
      const match = n.dataset.disciplineName === disc;
      if (match) discNodeIds.add(n.dataset.lineageNode);
      n.classList.toggle('lineage-node--dim', !match);
      n.classList.remove('lineage-node--active');
    });
    edgeEls.forEach((e) => {
      const match = discNodeIds.has(e.dataset.edgeFrom) || discNodeIds.has(e.dataset.edgeTo);
      e.classList.toggle('lineage-edge--active', match);
      e.classList.toggle('lineage-edge--dim', !match);
      e.setAttribute('marker-end', match ? 'url(#lineage-arrow-active)' : 'url(#lineage-arrow)');
    });
  }

  function highlight(activeId) {
    if (!activeId) {
      if (pinnedDiscipline) {
        applyDisciplineHighlight(pinnedDiscipline);
        return;
      }
      nodeEls.forEach((n) => n.classList.remove('lineage-node--active', 'lineage-node--dim'));
      edgeEls.forEach((e) => {
        e.classList.remove('lineage-edge--active', 'lineage-edge--dim');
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
      n.classList.toggle('lineage-node--dim', !isRel);
    });

    edgeEls.forEach((e) => {
      const from = e.dataset.edgeFrom;
      const to = e.dataset.edgeTo;
      const isRel =
        chainDepth === 'direct'
          ? from === activeId || to === activeId
          : inChain.has(from) &&
            inChain.has(to) &&
            ((ancestors.has(from) && (ancestors.has(to) || to === activeId)) ||
              ((descendants.has(from) || from === activeId) && descendants.has(to)));

      e.classList.toggle('lineage-edge--active', isRel);
      e.classList.toggle('lineage-edge--dim', !isRel);
      e.setAttribute(
        'marker-end',
        isRel ? 'url(#lineage-arrow-active)' : 'url(#lineage-arrow)'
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
        <span class="lineage-inspector__meta">${formatDate(item.date)} · Impact ${item.compositeScore.toFixed(1)} · ${ancestors.size} upstream → ${descendants.size} downstream</span>
      </div>
      <div class="lineage-inspector__actions">
        <button type="button" class="btn btn--sm btn--primary" data-open-dossier="${escapeHtml(item.id)}">Open Dossier</button>
        <button type="button" class="btn btn--sm btn--ghost" id="lineage-inspector-fit-chain">Fit Chain</button>
        <button type="button" class="btn btn--sm btn--ghost" id="lineage-inspector-clear" aria-label="Unpin selection">Clear</button>
      </div>
    `;

    const fitChainBtn = document.getElementById('lineage-inspector-fit-chain');
    const clearBtn = document.getElementById('lineage-inspector-clear');
    if (fitChainBtn) {
      fitChainBtn.addEventListener('click', () => fitChainInView(id));
    }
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
    if (pinnedDiscipline && card) {
      pinnedDiscipline = null;
      card
        .querySelectorAll('[data-lineage-legend-disc]')
        .forEach((b) => b.setAttribute('aria-pressed', 'false'));
    }
    highlight(id);
    renderInspector(id);
    if (shouldFocus && id) {
      focusNode(id);
    }
  }

  // Smooth SVG viewBox Pan & Zoom (true viewport-filling camera)
  const baseW = Number(svg.dataset.baseW) || 1520;
  const baseH = Number(svg.dataset.baseH) || 640;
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
    return baseW / baseH;
  }

  function getFitViewBox() {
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
    return {
      x: (baseW - w) / 2,
      y: (baseH - h) / 2,
      w,
      h,
    };
  }

  function applyViewBox() {
    const fit = getFitViewBox();
    const maxW = Math.max(fit.w, baseW) * 1.15;
    const minW = baseW / 4.0;
    const stageAspect = getStageAspect();

    vb.w = Math.max(minW, Math.min(maxW, vb.w));
    vb.h = vb.w / stageAspect;

    const padX = Math.max(baseW * 0.15, (vb.w - baseW) / 2 + 40);
    const padY = Math.max(baseH * 0.15, (vb.h - baseH) / 2 + 40);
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
    const fit = getFitViewBox();
    const maxW = Math.max(fit.w, baseW) * 1.15;
    const minW = baseW / 4.0;
    const stageAspect = getStageAspect();

    const newW = Math.max(minW, Math.min(maxW, oldW * factor));
    const newH = newW / stageAspect;
    vb.x += (oldW - newW) * focusFracX;
    vb.y += (oldH - newH) * focusFracY;
    vb.w = newW;
    vb.h = newH;
    applyViewBox();
  }

  function resetFitView() {
    vb = getFitViewBox();
    applyViewBox();
  }

  function setReadable100View() {
    const stageAspect = getStageAspect();
    vb.w = baseW;
    vb.h = baseW / stageAspect;
    vb.x = 0;
    vb.y = 0;
    applyViewBox();
  }

  function focusNode(id) {
    const el = nodeById.get(id);
    if (!el) return;
    const nx = Number(el.dataset.nodeX) || 0;
    const ny = Number(el.dataset.nodeY) || 0;
    const nw = Number(el.dataset.nodeW) || 210;
    const nh = Number(el.dataset.nodeH) || 44;
    const stageAspect = getStageAspect();
    const targetW = Math.min(baseW, 980);
    const targetH = targetW / stageAspect;
    vb.w = targetW;
    vb.h = targetH;
    vb.x = nx + nw / 2 - targetW / 2;
    vb.y = ny + nh / 2 - targetH / 2;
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
    const pad = 64;
    const boxW = Math.max(480, maxX - minX + pad * 2);
    const boxH = Math.max(260, maxY - minY + pad * 2);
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

  // Node hover, click-to-pin, and double-click-to-open-dossier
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
            · ${upCount} upstream · ${downCount} downstream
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

  // Legend discipline highlight (hover preview, click to isolate)
  if (card) {
    const legendBtns = Array.from(card.querySelectorAll('[data-lineage-legend-disc]'));
    legendBtns.forEach((el) => {
      const disc = el.dataset.lineageLegendDisc;
      el.addEventListener('mouseenter', () => {
        if (!pinnedNodeId && !pinnedDiscipline) applyDisciplineHighlight(disc);
      });
      el.addEventListener('mouseleave', () => {
        if (!pinnedNodeId && !pinnedDiscipline) highlight(null);
      });
      el.addEventListener('click', () => {
        pinnedNodeId = null;
        renderInspector(null);
        if (pinnedDiscipline === disc) {
          pinnedDiscipline = null;
          el.setAttribute('aria-pressed', 'false');
          highlight(null);
        } else {
          pinnedDiscipline = disc;
          legendBtns.forEach((b) =>
            b.setAttribute('aria-pressed', b === el ? 'true' : 'false')
          );
          applyDisciplineHighlight(disc);
        }
      });
    });
  }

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

  // Fullscreen / Expanded Canvas toggle
  const fsBtn = document.getElementById('lineage-fullscreen-btn');
  const fsLabel = document.getElementById('lineage-fullscreen-label');
  let isFullscreen = false;

  function setFullscreen(next) {
    if (!card) return;
    isFullscreen = next;
    card.classList.toggle('viz-card--lineage-fullscreen', isFullscreen);
    document.body.classList.toggle('lineage-fullscreen-open', isFullscreen);
    if (fsBtn) fsBtn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
    if (fsLabel) fsLabel.textContent = isFullscreen ? 'Exit Fullscreen' : 'Expand';
    requestAnimationFrame(() => {
      resetFitView();
    });
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', () => setFullscreen(!isFullscreen));
  }

  const onKeyDown = (ev) => {
    if (ev.key === 'Escape' && isFullscreen) {
      setFullscreen(false);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // Clean up body class & Escape listener if card is removed on re-render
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
  if (zoomFitBtn) zoomFitBtn.addEventListener('click', resetFitView);
  if (zoom100Btn) zoom100Btn.addEventListener('click', setReadable100View);

  // Initial fit after layout
  requestAnimationFrame(() => {
    resetFitView();
  });

  // Re-fit smoothly on window resize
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

  // Double-click empty canvas resets to Fit view
  svg.addEventListener('dblclick', (ev) => {
    if (ev.target.closest('[data-lineage-node]')) return;
    resetFitView();
  });

  // Scroll zooms smoothly around cursor (Ctrl/Cmd+scroll inline, plain scroll in fullscreen)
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

  // Keep stage reference clean
  if (stage) {
    stage.dataset.lineageReady = '1';
  }
}
