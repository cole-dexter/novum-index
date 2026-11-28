/**
 * Novum Index — Live Chart-to-Social-Graphic Exporter & Share Modal
 *
 * Captures any active inline SVG visualization exactly as currently configured
 * (including active filters, theme, cadence, scale, and live pan/zoom viewport),
 * composes a high-DPI (2x retina) editorial PNG card with title, active configuration
 * summary, series legend, brand mark, and link attribution, and offers 1-click
 * Copy Image, Download PNG, Post on X (with clipboard image + deep link),
 * Native OS Share (when supported), and Copy Original Link.
 */

import { escapeHtml } from '../scoring.js';
import { BRAND_MARK_SVG } from './brandMarkSvg.js';

const CANONICAL_ORIGIN = 'https://novumindex.org';

function resolveCssVars(str, rootStyle) {
  if (!str || !str.includes('var(')) return str;
  return str.replace(/var\(\s*(--[a-zA-Z0-9-_]+)\s*(?:,\s*([^)]+))?\)/g, (_, name, fallback) => {
    const val = rootStyle.getPropertyValue(name).trim();
    return val || (fallback ? fallback.trim() : '');
  });
}

function getCssColor(rootStyle, varName, fallback) {
  const v = rootStyle.getPropertyValue(varName).trim();
  return v || fallback;
}

/**
 * Clone a live SVG DOM element and inline all computed styles & CSS custom properties
 * so the serialized standalone SVG renders identically in Light or Dark mode.
 */
function serializeStyledSvg(svgEl, rootStyle) {
  const clone = svgEl.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  // Preserve exact live viewBox (captures interactive pan/zoom on Timeline & Lineage!)
  let vb = svgEl.getAttribute('viewBox');
  if (!vb) {
    const rect = svgEl.getBoundingClientRect();
    vb = `0 0 ${Math.round(rect.width || 1000)} ${Math.round(rect.height || 460)}`;
    clone.setAttribute('viewBox', vb);
  }
  const vbParts = vb
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  let vbX = Number.isFinite(vbParts[0]) ? vbParts[0] : 0;
  let vbY = Number.isFinite(vbParts[1]) ? vbParts[1] : 0;
  let vbW = vbParts[2] > 0 ? vbParts[2] : 1000;
  let vbH = vbParts[3] > 0 ? vbParts[3] : 460;

  // If the SVG lives inside a vertically scrolled stage (e.g., tall Influence Graph),
  // capture the exact full-width visible window the user is currently viewing so node labels stay crisp & readable.
  const stageEl = svgEl.parentElement;
  if (stageEl && vbH / vbW > 0.9) {
    const stageRect = stageEl.getBoundingClientRect();
    const svgRect = svgEl.getBoundingClientRect();
    if (svgRect.height > stageRect.height + 24 && stageRect.height > 120) {
      const topRatio = Math.max(0, Math.min(1, (stageRect.top - svgRect.top) / svgRect.height));
      const visRatio = Math.max(0.15, Math.min(1, stageRect.height / svgRect.height));
      const desiredH = Math.min(vbH, Math.max(vbH * visRatio, vbW * 0.56));
      const cropY = Math.max(vbY, Math.min(vbY + vbH - desiredH, vbY + topRatio * vbH));
      vbY = cropY;
      vbH = desiredH;
      clone.setAttribute('viewBox', `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`);
    }
  }

  clone.setAttribute('width', String(Math.round(vbW)));
  clone.setAttribute('height', String(Math.round(vbH)));

  // Walk live & cloned trees in lockstep to inline computed styles and resolve CSS vars
  const STYLE_PROPS = [
    'fill',
    'fill-opacity',
    'stroke',
    'stroke-width',
    'stroke-dasharray',
    'stroke-linecap',
    'stroke-linejoin',
    'stroke-opacity',
    'opacity',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'letter-spacing',
    'text-anchor',
    'dominant-baseline',
    'visibility',
    'display',
  ];

  const ATTR_VAR_KEYS = ['fill', 'stroke', 'stop-color', 'style'];

  const liveNodes = [svgEl, ...svgEl.querySelectorAll('*')];
  const cloneNodes = [clone, ...clone.querySelectorAll('*')];

  for (let i = 0; i < liveNodes.length && i < cloneNodes.length; i++) {
    const liveNode = liveNodes[i];
    const cloneNode = cloneNodes[i];
    const tag = liveNode.tagName.toLowerCase();

    // Remove transient selection marquee rectangles if present
    if (cloneNode.classList?.contains('scatter-brush-rect')) {
      cloneNode.setAttribute('opacity', '0');
      continue;
    }

    // Resolve any var(--...) directly in attributes first (critical for <defs>/<pattern>/<marker>)
    for (const attr of ATTR_VAR_KEYS) {
      const raw = cloneNode.getAttribute(attr);
      if (raw && raw.includes('var(')) {
        cloneNode.setAttribute(attr, resolveCssVars(raw, rootStyle));
      }
    }

    if (
      tag === 'defs' ||
      tag === 'pattern' ||
      tag === 'marker' ||
      tag === 'clippath' ||
      tag === 'lineargradient' ||
      tag === 'radialgradient' ||
      tag === 'stop' ||
      tag === 'title'
    ) {
      continue;
    }

    const cs = window.getComputedStyle(liveNode);
    const inlineParts = [];
    for (const prop of STYLE_PROPS) {
      const val = cs.getPropertyValue(prop);
      if (!val || (val === 'none' && prop !== 'fill' && prop !== 'stroke' && prop !== 'display')) {
        continue;
      }
      if (prop === 'visibility' && val === 'visible') continue;
      if (prop === 'opacity' && val === '1') continue;
      if (prop === 'stroke-dasharray' && val === 'none') continue;
      if (prop === 'font-style' && val === 'normal') continue;
      if (prop === 'letter-spacing' && val === 'normal') continue;
      inlineParts.push(`${prop}:${val}`);
    }
    if (inlineParts.length > 0) {
      const existing = cloneNode.getAttribute('style');
      const resolvedExisting = existing ? resolveCssVars(existing, rootStyle) : '';
      cloneNode.setAttribute(
        'style',
        resolvedExisting ? `${inlineParts.join(';')};${resolvedExisting}` : inlineParts.join(';')
      );
    }
  }

  const serializer = new XMLSerializer();
  const svgMarkup = serializer.serializeToString(clone);
  return { svgMarkup, vbW, vbH };
}

function loadSvgAsImage(svgMarkup) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err || new Error('Failed to rasterize SVG'));
    };
    img.src = url;
  });
}

function buildThemedBrandMarkMarkup(rootStyle, isDark) {
  const temp = document.createElement('div');
  temp.innerHTML = BRAND_MARK_SVG.trim();
  const svg = temp.querySelector('svg');
  if (!svg) return null;

  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', '64');
  svg.setAttribute('height', '64');

  const classMap = {
    'bm-bg': ['fill', isDark ? '#0a0a0d' : getCssColor(rootStyle, '--bg-canvas', '#f7f4ee')],
    'bm-frame': ['stroke', getCssColor(rootStyle, '--border-strong', '#cfc6b5')],
    'bm-axis': ['stroke', getCssColor(rootStyle, '--ink-muted', '#766e62')],
    'bm-math': ['stroke', getCssColor(rootStyle, '--disc-math', '#1e4b8f')],
    'bm-math-fill': ['fill', getCssColor(rootStyle, '--disc-math', '#1e4b8f')],
    'bm-cs': ['stroke', getCssColor(rootStyle, '--disc-cs', '#0f766e')],
    'bm-cs-fill': ['fill', getCssColor(rootStyle, '--disc-cs', '#0f766e')],
    'bm-physics': ['stroke', getCssColor(rootStyle, '--disc-physics', '#b45309')],
    'bm-physics-fill': ['fill', getCssColor(rootStyle, '--disc-physics', '#b45309')],
    'bm-bio': ['stroke', getCssColor(rootStyle, '--disc-bio', '#2e6b47')],
    'bm-bio-fill': ['fill', getCssColor(rootStyle, '--disc-bio', '#2e6b47')],
    'bm-chem': ['stroke', getCssColor(rootStyle, '--disc-chem', '#9a3b3b')],
    'bm-chem-fill': ['fill', getCssColor(rootStyle, '--disc-chem', '#9a3b3b')],
    'bm-core': ['fill', getCssColor(rootStyle, '--ink-primary', '#1c1915')],
  };

  for (const el of svg.querySelectorAll('*')) {
    for (const cls of el.classList) {
      const mapping = classMap[cls];
      if (mapping) {
        el.setAttribute(mapping[0], mapping[1]);
      }
    }
  }
  return new XMLSerializer().serializeToString(svg);
}

/**
 * Extract legend items (dot/line/diamond/ring color + label) from the chart's .viz-card container.
 */
function extractLegendItems(vizCardEl) {
  if (!vizCardEl) return [];
  const legendEl = vizCardEl.querySelector('.viz-legend');
  if (!legendEl) return [];

  const items = [];
  for (const itemEl of legendEl.querySelectorAll('.viz-legend__item')) {
    const label = itemEl.textContent.replace(/\s+/g, ' ').trim();
    if (!label) continue;

    const dot = itemEl.querySelector('.viz-legend__dot');
    const firstSpan = itemEl.querySelector('span');
    let swatchType = 'none';
    let color = '';
    let borderColor = '';

    if (dot) {
      const cs = window.getComputedStyle(dot);
      color = cs.backgroundColor;
      borderColor = cs.borderColor;
      const isDiamond = cs.transform && cs.transform !== 'none';
      const isRing =
        cs.borderStyle !== 'none' &&
        (color === 'rgba(0, 0, 0, 0)' || color === 'transparent');
      swatchType = isRing ? 'ring' : isDiamond ? 'diamond' : 'dot';
    } else if (firstSpan && firstSpan.style && firstSpan.style.height && firstSpan.style.width) {
      const cs = window.getComputedStyle(firstSpan);
      color = cs.backgroundColor;
      borderColor = cs.borderColor;
      const isDiamond = cs.transform && cs.transform !== 'none';
      const isRing =
        cs.borderStyle !== 'none' &&
        (color === 'rgba(0, 0, 0, 0)' || color === 'transparent');
      swatchType = isRing ? 'ring' : isDiamond ? 'diamond' : 'line';
    }

    items.push({ label, swatchType, color, borderColor });
  }
  return items;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${cur} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
    }
  }
  lines.push(cur);
  return lines;
}

/**
 * Render the active chart SVG into an editorial high-DPI PNG graphic Blob.
 */
export async function renderChartToPng({
  svgEl,
  vizCardEl,
  title,
  subtitle,
  editionDate,
  displayUrl,
}) {
  if (!svgEl) throw new Error('Chart SVG not found');

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // non-fatal
    }
  }

  const rootStyle = window.getComputedStyle(document.documentElement);
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  const bgCanvas = getCssColor(rootStyle, '--bg-canvas', isDark ? '#000000' : '#f7f4ee');
  const bgSurface = getCssColor(rootStyle, '--bg-surface', isDark ? '#0a0a0c' : '#fcfbf8');
  const inkPrimary = getCssColor(rootStyle, '--ink-primary', isDark ? '#f4f2ee' : '#1c1915');
  const inkSecondary = getCssColor(rootStyle, '--ink-secondary', isDark ? '#b8b5ae' : '#4e483f');
  const inkMuted = getCssColor(rootStyle, '--ink-muted', isDark ? '#8a8780' : '#766e62');
  const borderSubtle = getCssColor(rootStyle, '--border-subtle', isDark ? '#1f1f24' : '#e4ddd0');
  const accentPrimary = getCssColor(rootStyle, '--accent-primary', isDark ? '#6da1f2' : '#1e4b8f');
  const fontSerif = getCssColor(rootStyle, '--font-serif', 'Newsreader, Georgia, serif');
  const fontSans = getCssColor(rootStyle, '--font-sans', 'Plus Jakarta Sans, sans-serif');
  const fontMono = getCssColor(rootStyle, '--font-mono', 'JetBrains Mono, monospace');

  const { svgMarkup, vbW, vbH } = serializeStyledSvg(svgEl, rootStyle);
  const chartImg = await loadSvgAsImage(svgMarkup);

  let brandImg = null;
  try {
    const brandMarkup = buildThemedBrandMarkMarkup(rootStyle, isDark);
    if (brandMarkup) brandImg = await loadSvgAsImage(brandMarkup);
  } catch {
    brandImg = null;
  }

  const legendItems = extractLegendItems(vizCardEl);

  // Canvas dimensions (logical 1400px rendered at 1.5x = 2100px ultra-crisp social graphic)
  const W = 1400;
  const SCALE = 1.5;
  const outerPad = 34;
  const cardX = outerPad;
  const cardY = outerPad;
  const cardW = W - outerPad * 2;
  const innerPadX = 40;
  const innerPadTop = 34;
  const contentW = cardW - innerPadX * 2;

  // Measure dynamic header & legend heights using a tiny scratch canvas
  const mCanvas = document.createElement('canvas');
  const mCtx = mCanvas.getContext('2d');

  mCtx.font = `500 32px ${fontSerif}`;
  const titleLines = wrapTextLines(mCtx, title, contentW);

  mCtx.font = `400 15.5px ${fontSans}`;
  const subLines = wrapTextLines(mCtx, subtitle, contentW);

  // Layout legend items into wrapped rows
  mCtx.font = `500 13.5px ${fontSans}`;
  const legendRows = [];
  if (legendItems.length > 0) {
    let row = [];
    let rowW = 0;
    for (const item of legendItems) {
      const swatchW = item.swatchType === 'line' ? 24 : item.swatchType === 'none' ? 0 : 16;
      const itemW = swatchW + mCtx.measureText(item.label).width + 22;
      if (row.length > 0 && rowW + itemW > contentW) {
        legendRows.push(row);
        row = [];
        rowW = 0;
      }
      row.push({ ...item, swatchW, itemW });
      rowW += itemW;
    }
    if (row.length > 0) legendRows.push(row);
  }

  // Fit SVG cleanly into contentW with sensible height bounds (handles tall lineage graphs too)
  const aspect = vbH / Math.max(1, vbW);
  const maxChartH = 820;
  const minChartH = 420;
  let drawChartW = contentW;
  let drawChartH = Math.round(contentW * aspect);
  if (drawChartH > maxChartH) {
    drawChartH = maxChartH;
    drawChartW = Math.round(drawChartH / aspect);
  } else if (drawChartH < minChartH) {
    drawChartH = Math.min(maxChartH, Math.round(contentW * aspect * 1.1));
    drawChartW = Math.min(contentW, Math.round(drawChartH / aspect));
  }

  const mastheadH = 38;
  const titleBlockH = titleLines.length * 38;
  const subBlockH = subLines.length > 0 ? 8 + subLines.length * 22 : 0;
  const legendBlockH = legendRows.length > 0 ? 18 + legendRows.length * 24 : 0;
  const footerH = 54;

  const cardH =
    innerPadTop +
    mastheadH +
    12 +
    titleBlockH +
    subBlockH +
    legendBlockH +
    16 +
    drawChartH +
    22 +
    footerH;
  const H = cardH + outerPad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * SCALE);
  canvas.height = Math.round(H * SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);

  // Outer archival backdrop
  ctx.fillStyle = bgCanvas;
  ctx.fillRect(0, 0, W, H);

  // Inner editorial card surface
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = bgSurface;
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = borderSubtle;
  ctx.stroke();

  let cursorY = cardY + innerPadTop;
  const leftX = cardX + innerPadX;
  const rightX = cardX + cardW - innerPadX;

  // Masthead row: Brand Mark + NOVUM INDEX + Edition Date
  if (brandImg) {
    ctx.drawImage(brandImg, leftX, cursorY + 2, 28, 28);
  }
  ctx.fillStyle = inkPrimary;
  ctx.font = `600 18px ${fontSerif}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Novum Index', leftX + (brandImg ? 38 : 0), cursorY + 16);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 11.5px ${fontMono}`;
  const kickerText = `OPEN SCIENTIFIC LEDGER · UPDATED ${editionDate || '2026-11-28'}`;
  ctx.textAlign = 'right';
  ctx.fillText(kickerText, rightX, cursorY + 16);
  ctx.textAlign = 'left';

  cursorY += mastheadH + 12;

  // Chart Title
  ctx.fillStyle = inkPrimary;
  ctx.font = `500 32px ${fontSerif}`;
  ctx.textBaseline = 'top';
  for (const line of titleLines) {
    ctx.fillText(line, leftX, cursorY);
    cursorY += 38;
  }

  // Active Configuration Subtitle
  if (subLines.length > 0) {
    cursorY += 6;
    ctx.fillStyle = inkSecondary;
    ctx.font = `400 15.5px ${fontSans}`;
    for (const line of subLines) {
      ctx.fillText(line, leftX, cursorY);
      cursorY += 22;
    }
  }

  // Series Legend Strip
  if (legendRows.length > 0) {
    cursorY += 16;
    ctx.font = `500 13.5px ${fontSans}`;
    ctx.textBaseline = 'middle';
    for (const row of legendRows) {
      let lx = leftX;
      const midY = cursorY + 9;
      for (const item of row) {
        if (item.swatchType === 'dot') {
          ctx.beginPath();
          ctx.arc(lx + 5, midY, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = item.color || accentPrimary;
          ctx.fill();
        } else if (item.swatchType === 'diamond') {
          ctx.save();
          ctx.translate(lx + 5, midY);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = item.color || inkMuted;
          ctx.fillRect(-3.5, -3.5, 7, 7);
          ctx.restore();
        } else if (item.swatchType === 'ring') {
          ctx.beginPath();
          ctx.arc(lx + 5, midY, 4.5, 0, Math.PI * 2);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = item.borderColor || accentPrimary;
          ctx.stroke();
        } else if (item.swatchType === 'line') {
          ctx.fillStyle = item.color || accentPrimary;
          ctx.fillRect(lx, midY - 1.5, 16, 3);
        }
        ctx.fillStyle = inkSecondary;
        ctx.fillText(item.label, lx + item.swatchW, midY);
        lx += item.itemW;
      }
      cursorY += 24;
    }
  }

  // Main Chart SVG
  cursorY += 14;
  const chartDrawX = leftX + Math.round((contentW - drawChartW) / 2);
  ctx.drawImage(chartImg, chartDrawX, cursorY, drawChartW, drawChartH);
  cursorY += drawChartH + 18;

  // Footer Attribution Divider & Interactive Link
  ctx.beginPath();
  ctx.moveTo(leftX, cursorY);
  ctx.lineTo(rightX, cursorY);
  ctx.lineWidth = 1;
  ctx.strokeStyle = borderSubtle;
  ctx.stroke();

  const footerMidY = cursorY + footerH / 2;
  ctx.textBaseline = 'middle';

  ctx.fillStyle = inkMuted;
  ctx.font = `500 12.5px ${fontMono}`;
  const prefix = 'Interactive original: ';
  ctx.fillText(prefix, leftX, footerMidY);
  const prefixW = ctx.measureText(prefix).width;

  ctx.fillStyle = accentPrimary;
  ctx.font = `600 12.5px ${fontMono}`;
  const maxUrlW = contentW - prefixW - 220;
  let shownUrl = displayUrl || 'novumindex.org';
  while (shownUrl.length > 20 && ctx.measureText(shownUrl).width > maxUrlW) {
    shownUrl = `${shownUrl.slice(0, -2)}…`;
  }
  ctx.fillText(shownUrl, leftX + prefixW, footerMidY);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 12px ${fontMono}`;
  ctx.textAlign = 'right';
  ctx.fillText('MIT Open Data · novumindex.org', rightX, footerMidY);
  ctx.textAlign = 'left';

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Canvas PNG export failed'));
    }, 'image/png');
  });

  return {
    blob,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Build canonical https://novumindex.org/... share URL preserving exact current query & hash.
 */
export function buildCanonicalShareUrl() {
  const { pathname, search, hash, hostname, href } = window.location;
  if (hostname === '127.0.0.1' || hostname === 'localhost') {
    const cleanPath = pathname === '/index.html' ? '/' : pathname;
    return `${CANONICAL_ORIGIN}${cleanPath}${search}${hash}`;
  }
  return href;
}

/**
 * Open the interactive Chart Share Graphic modal for any active visualization.
 */
export async function openChartShareModal({
  svgEl,
  vizCardEl,
  title,
  subtitle,
  shareText,
  filenameSlug,
  editionDate,
  onToast,
}) {
  closeChartShareModal();

  const shareUrl = buildCanonicalShareUrl();
  const displayUrl = shareUrl.replace(/^https?:\/\//, '');
  const filename = `novum-index-${filenameSlug || 'chart'}-${editionDate || '2026-11-28'}.png`;

  const backdrop = document.createElement('div');
  backdrop.className = 'chart-share-backdrop';
  backdrop.id = 'chart-share-modal-backdrop';
  backdrop.setAttribute('role', 'presentation');
  backdrop.innerHTML = `
    <div
      class="chart-share-modal"
      id="chart-share-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chart-share-title"
    >
      <div class="chart-share-modal__head">
        <div>
          <h2 class="chart-share-modal__title" id="chart-share-title">Share Chart Graphic</h2>
          <p class="chart-share-modal__sub">Captures your exact current chart view, filters, and theme with a link to the interactive original.</p>
        </div>
        <button type="button" class="icon-btn" id="chart-share-close-btn" aria-label="Close share dialog" title="Close (Esc)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          <span>Close</span>
        </button>
      </div>

      <div class="chart-share-modal__preview" id="chart-share-preview-box">
        <div class="chart-share-modal__loading">Rendering high-resolution social graphic…</div>
      </div>

      <div class="chart-share-modal__actions" id="chart-share-actions">
        <button type="button" class="nav-btn nav-btn--primary" id="chart-share-copy-img-btn" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span>Copy Image</span>
        </button>

        <button type="button" class="nav-btn" id="chart-share-download-btn" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Download PNG</span>
        </button>

        <button type="button" class="nav-btn" id="chart-share-x-btn" disabled>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          <span>Post on X</span>
        </button>

        <button type="button" class="nav-btn" id="chart-share-native-btn" hidden>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          <span>Share Graphic…</span>
        </button>
      </div>

      <div class="chart-share-modal__link-row">
        <label class="chart-share-modal__link-label" for="chart-share-url-input">Interactive Original Link</label>
        <div class="chart-share-modal__link-group">
          <input
            type="text"
            readonly
            id="chart-share-url-input"
            class="chart-share-modal__url-input mono"
            value="${escapeHtml(shareUrl)}"
            aria-label="Shareable link to interactive chart"
          />
          <button type="button" class="nav-btn" id="chart-share-copy-link-btn">Copy Link</button>
        </div>
        <p class="chart-share-modal__hint">
          Tip: Click <strong>Copy Image</strong> or <strong>Post on X</strong>, then paste (<code>Ctrl/⌘+V</code>) the graphic right into your social post alongside the link.
        </p>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  let currentBlob = null;
  let previewUrl = null;
  const controller = new AbortController();
  const { signal } = controller;

  const cleanup = () => {
    controller.abort();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    backdrop.remove();
    if (!document.getElementById('dossier-dialog')) {
      document.body.style.overflow = '';
    }
  };

  backdrop._cleanup = cleanup;

  backdrop.addEventListener(
    'click',
    (e) => {
      if (e.target === backdrop || e.target.closest('#chart-share-close-btn')) {
        cleanup();
      }
    },
    { signal }
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
      }
    },
    { signal }
  );

  const notify = (msg) => {
    if (typeof onToast === 'function') onToast(msg);
  };

  const triggerDownload = (blob) => {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const tryCopyImageToClipboard = async (blob) => {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof window.ClipboardItem === 'function'
    ) {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      return true;
    }
    return false;
  };

  // Wire up Copy Link immediately
  backdrop.querySelector('#chart-share-copy-link-btn')?.addEventListener(
    'click',
    async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
        notify('Copied interactive chart link');
      } catch {
        const inp = backdrop.querySelector('#chart-share-url-input');
        inp?.select();
        notify('Selected link — press Ctrl/⌘+C to copy');
      }
    },
    { signal }
  );

  backdrop.querySelector('#chart-share-url-input')?.addEventListener(
    'click',
    (e) => e.target.select(),
    { signal }
  );

  try {
    const { blob } = await renderChartToPng({
      svgEl,
      vizCardEl,
      title,
      subtitle,
      editionDate,
      displayUrl,
    });

    if (signal.aborted) return;

    currentBlob = blob;
    previewUrl = URL.createObjectURL(blob);

    const previewBox = backdrop.querySelector('#chart-share-preview-box');
    if (previewBox) {
      previewBox.innerHTML = `<img src="${previewUrl}" alt="${escapeHtml(title)} graphic preview" class="chart-share-modal__img" />`;
    }

    const copyImgBtn = backdrop.querySelector('#chart-share-copy-img-btn');
    const downloadBtn = backdrop.querySelector('#chart-share-download-btn');
    const xBtn = backdrop.querySelector('#chart-share-x-btn');
    const nativeBtn = backdrop.querySelector('#chart-share-native-btn');

    if (copyImgBtn) copyImgBtn.disabled = false;
    if (downloadBtn) downloadBtn.disabled = false;
    if (xBtn) xBtn.disabled = false;

    // Show Native Share button when OS supports sharing image files (iOS, Android, macOS)
    const pngFile = new File([blob], filename, { type: 'image/png' });
    if (
      nativeBtn &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pngFile] })
    ) {
      nativeBtn.hidden = false;
      nativeBtn.addEventListener(
        'click',
        async () => {
          try {
            await navigator.share({
              title,
              text: `${shareText || title} — Interactive original:`,
              url: shareUrl,
              files: [pngFile],
            });
          } catch (err) {
            if (err?.name !== 'AbortError') {
              triggerDownload(currentBlob);
              notify('Downloaded PNG graphic');
            }
          }
        },
        { signal }
      );
    }

    copyImgBtn?.addEventListener(
      'click',
      async () => {
        try {
          const ok = await tryCopyImageToClipboard(currentBlob);
          if (ok) {
            notify('Chart graphic copied — paste (Ctrl/⌘+V) into your post');
          } else {
            triggerDownload(currentBlob);
            notify('Browser blocked image clipboard — downloaded PNG instead');
          }
        } catch {
          triggerDownload(currentBlob);
          notify('Downloaded PNG graphic');
        }
      },
      { signal }
    );

    downloadBtn?.addEventListener(
      'click',
      () => {
        triggerDownload(currentBlob);
        notify(`Downloaded ${filename}`);
      },
      { signal }
    );

    xBtn?.addEventListener(
      'click',
      async () => {
        let copied = false;
        try {
          copied = await tryCopyImageToClipboard(currentBlob);
        } catch {
          copied = false;
        }
        const postBody = `${shareText || title} — interactive chart on Novum Index:`;
        const intentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(postBody)}&url=${encodeURIComponent(shareUrl)}`;
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
        notify(
          copied
            ? 'Graphic copied! Paste (Ctrl/⌘+V) into your X post'
            : 'Opened X composer — attach the downloaded PNG graphic'
        );
        if (!copied) triggerDownload(currentBlob);
      },
      { signal }
    );
  } catch (err) {
    const previewBox = backdrop.querySelector('#chart-share-preview-box');
    if (previewBox) {
      previewBox.innerHTML = `<div class="chart-share-modal__loading">Unable to render preview (${escapeHtml(err.message)}). You can still share the interactive link below.</div>`;
    }
  }
}

export function closeChartShareModal() {
  const existing = document.getElementById('chart-share-modal-backdrop');
  if (existing) {
    if (typeof existing._cleanup === 'function') existing._cleanup();
    else existing.remove();
  }
}
