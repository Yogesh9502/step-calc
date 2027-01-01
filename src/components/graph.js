/**
 * Lightweight, crisp SVG math plotter & 1D inequality number line renderer.
 * Zero external charting APIs or paid dependencies.
 */

import * as math from 'mathjs';

function niceStep(range) {
  const rough = range / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-6))));
  const frac = rough / pow;
  if (frac <= 1.5) return pow;
  if (frac <= 3.5) return 2 * pow;
  if (frac <= 7.5) return 5 * pow;
  return 10 * pow;
}

function fmtTick(v) {
  if (Math.abs(v) < 1e-9) return '0';
  return Number.isInteger(v) ? String(v) : Number(v.toFixed(2)).toString();
}

export function renderCoordinateGraph(plot) {
  if (!plot) return '';
  if (plot.type === 'numberline') {
    return renderNumberLine(plot);
  }

  const W = 680;
  const H = 310;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  let xMin = plot.xMin ?? -6;
  let xMax = plot.xMax ?? 6;
  if (plot.shade && Array.isArray(plot.shade)) {
    const [a, b] = plot.shade;
    const span = Math.max(Math.abs(b - a), 2);
    xMin = Math.min(xMin, a - span * 0.45);
    xMax = Math.max(xMax, b + span * 0.45);
  }

  const compiledFns = (plot.curves || []).map((c) => {
    try {
      return { ...c, compiled: math.compile(c.expr) };
    } catch {
      return null;
    }
  }).filter(Boolean);

  if (compiledFns.length === 0) return '';

  const samples = 260;
  const ysAll = [];
  const curveSamples = compiledFns.map((c) => {
    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const x = xMin + (i / samples) * (xMax - xMin);
      try {
        const y = c.compiled.evaluate({ x });
        if (typeof y === 'number' && Number.isFinite(y) && Math.abs(y) < 1e5) {
          pts.push({ x, y });
          if (c.includeInBounds !== false) ysAll.push(y);
        } else {
          pts.push(null);
        }
      } catch {
        pts.push(null);
      }
    }
    return { ...c, pts };
  });

  if (ysAll.length === 0) return '';
  ysAll.sort((a, b) => a - b);
  let yMin = plot.yMin ?? ysAll[Math.floor(ysAll.length * 0.04)];
  let yMax = plot.yMax ?? ysAll[Math.floor(ysAll.length * 0.96)];
  if (plot.points) {
    for (const p of plot.points) {
      if (Number.isFinite(p.y)) {
        yMin = Math.min(yMin, p.y);
        yMax = Math.max(yMax, p.y);
      }
    }
  }
  // Ensure axes visible if close
  if (yMin > -0.5 && yMin < 5) yMin = -1;
  if (yMax < 0.5 && yMax > -5) yMax = 1;
  const ySpan = Math.max(yMax - yMin, 2);
  yMin -= ySpan * 0.14;
  yMax += ySpan * 0.14;

  const tx = (x) => padL + ((x - xMin) / (xMax - xMin)) * innerW;
  const ty = (y) => padT + ((yMax - y) / (yMax - yMin)) * innerH;

  // Gridlines
  const xStep = niceStep(xMax - xMin);
  const yStep = niceStep(yMax - yMin);
  const grid = [];
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
    const px = tx(x);
    grid.push(`<line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${H - padB}" stroke="#edf0f5" stroke-width="1"/>`);
    grid.push(`<text x="${px.toFixed(1)}" y="${H - padB + 16}" text-anchor="middle" font-size="11" fill="#768196">${fmtTick(x)}</text>`);
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
    const py = ty(y);
    grid.push(`<line x1="${padL}" y1="${py.toFixed(1)}" x2="${W - padR}" y2="${py.toFixed(1)}" stroke="#edf0f5" stroke-width="1"/>`);
    grid.push(`<text x="${padL - 8}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#768196">${fmtTick(y)}</text>`);
  }

  // Main axes
  const axisX = yMin <= 0 && yMax >= 0 ? `<line x1="${padL}" y1="${ty(0).toFixed(1)}" x2="${W - padR}" y2="${ty(0).toFixed(1)}" stroke="#98a2b3" stroke-width="1.4"/>` : '';
  const axisY = xMin <= 0 && xMax >= 0 ? `<line x1="${tx(0).toFixed(1)}" y1="${padT}" x2="${tx(0).toFixed(1)}" y2="${H - padB}" stroke="#98a2b3" stroke-width="1.4"/>` : '';

  // Asymptotes
  const asymMarkup = [];
  if (plot.verticalAsymptotes) {
    for (const vx of plot.verticalAsymptotes) {
      if (vx >= xMin && vx <= xMax) {
        const px = tx(vx);
        asymMarkup.push(`<line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${H - padB}" stroke="#d97706" stroke-width="1.4" stroke-dasharray="5,4"/>`);
      }
    }
  }
  if (plot.horizontalAsymptotes) {
    for (const hy of plot.horizontalAsymptotes) {
      if (hy >= yMin && hy <= yMax) {
        const py = ty(hy);
        asymMarkup.push(`<line x1="${padL}" y1="${py.toFixed(1)}" x2="${W - padR}" y2="${py.toFixed(1)}" stroke="#0284c7" stroke-width="1.4" stroke-dasharray="5,4"/>`);
      }
    }
  }

  // Shaded area for definite integral
  let shadeMarkup = '';
  if (plot.shade && curveSamples[0]) {
    const [a, b] = plot.shade;
    const base = ty(0);
    const areaPts = [];
    const fn = curveSamples[0].compiled;
    const n = 100;
    for (let i = 0; i <= n; i++) {
      const x = a + (i / n) * (b - a);
      try {
        const y = fn.evaluate({ x });
        if (typeof y === 'number' && Number.isFinite(y)) {
          areaPts.push(`${tx(x).toFixed(1)},${ty(Math.max(yMin, Math.min(yMax, y))).toFixed(1)}`);
        }
      } catch {}
    }
    if (areaPts.length > 1) {
      const d = `M ${tx(a).toFixed(1)},${base.toFixed(1)} L ${areaPts.join(' L ')} L ${tx(b).toFixed(1)},${base.toFixed(1)} Z`;
      shadeMarkup = `<path d="${d}" fill="rgba(200, 30, 58, 0.16)" stroke="none"/>`;
    }
  }

  // Curve paths
  const paths = curveSamples.map((c) => {
    const segs = [];
    let current = [];
    let prevY = null;
    for (const p of c.pts) {
      if (!p || (prevY !== null && Math.abs(p.y - prevY) > ySpan * 1.4)) {
        if (current.length > 1) segs.push('M ' + current.join(' L '));
        current = [];
      }
      if (p) {
        current.push(`${tx(p.x).toFixed(1)},${ty(p.y).toFixed(1)}`);
        prevY = p.y;
      } else {
        prevY = null;
      }
    }
    if (current.length > 1) segs.push('M ' + current.join(' L '));
    const dash = c.dashed ? 'stroke-dasharray="6,4"' : '';
    return `<path d="${segs.join(' ')}" fill="none" stroke="${c.color || '#c81e3a'}" stroke-width="${c.width || 2.4}" ${dash} stroke-linecap="round"/>`;
  });

  // Key Points
  const pointMarkup = (plot.points || []).map((p) => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return '';
    if (p.x < xMin || p.x > xMax || p.y < yMin || p.y > yMax) return '';
    const px = tx(p.x);
    const py = ty(p.y);
    const isVertex = p.label && p.label.toLowerCase().includes('vertex');
    const dy = isVertex ? 18 : -10;
    const dx = isVertex ? 0 : 8;
    const anchor = isVertex ? 'middle' : 'start';
    return `
      <g>
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${p.color || '#0d7a5f'}" stroke="#fff" stroke-width="2"/>
        ${p.label ? `<text x="${(px + dx).toFixed(1)}" y="${(py + dy).toFixed(1)}" text-anchor="${anchor}" font-size="11.5" font-weight="600" fill="#1b2230" stroke="#fff" stroke-width="3.5" paint-order="stroke">${escapeHtml(p.label)}</text>` : ''}
      </g>
    `;
  });

  const legendItems = compiledFns.map(
    (c) => `<span><i class="legend-dot" style="background:${c.color || '#c81e3a'}"></i>${escapeHtml(c.label || c.expr)}</span>`
  );

  return `
    <div class="graph-section">
      <div class="graph-header">
        <span>${escapeHtml(plot.title || 'Interactive Graph')}</span>
        <div class="graph-legend">${legendItems.join('')}</div>
      </div>
      <svg class="graph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(plot.title || 'Graph')}">
        <defs>
          <clipPath id="plot-clip">
            <rect x="${padL}" y="${padT}" width="${innerW}" height="${innerH}"/>
          </clipPath>
        </defs>
        ${grid.join('')}
        ${axisX}
        ${axisY}
        <g clip-path="url(#plot-clip)">
          ${asymMarkup.join('')}
          ${shadeMarkup}
          ${paths.join('')}
          ${pointMarkup.join('')}
        </g>
      </svg>
    </div>
  `;
}

function renderNumberLine(plot) {
  const W = 680;
  const H = 120;
  const boundary = plot.boundary;
  const op = plot.op; // '<', '<=', '>', '>='
  const center = Math.round(boundary);
  const min = center - 5;
  const max = center + 5;
  const padX = 48;
  const y = 64;
  const tx = (x) => padX + ((x - min) / (max - min)) * (W - 2 * padX);

  const bx = Math.max(padX, Math.min(W - padX, tx(boundary)));
  const isLeft = op === '<' || op === '<=';
  const isClosed = op === '<=' || op === '>=';

  const ticks = [];
  for (let i = min; i <= max; i++) {
    const px = tx(i);
    ticks.push(`<line x1="${px}" y1="${y - 6}" x2="${px}" y2="${y + 6}" stroke="#98a2b3" stroke-width="1.4"/>`);
    ticks.push(`<text x="${px}" y="${y + 24}" text-anchor="middle" font-size="11.5" fill="#647084">${i}</text>`);
  }

  const rayX1 = isLeft ? padX - 18 : bx;
  const rayX2 = isLeft ? bx : W - padX + 18;
  const arrow = isLeft
    ? `<polygon points="${rayX1 - 6},${y} ${rayX1 + 6},${y - 6} ${rayX1 + 6},${y + 6}" fill="#c81e3a"/>`
    : `<polygon points="${rayX2 + 6},${y} ${rayX2 - 6},${y - 6} ${rayX2 - 6},${y + 6}" fill="#c81e3a"/>`;

  return `
    <div class="graph-section">
      <div class="graph-header">
        <span>Number Line</span>
        <div class="graph-legend">
          <span><i class="legend-dot" style="background:#c81e3a"></i>${escapeHtml(plot.label || '')}</span>
        </div>
      </div>
      <svg class="graph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Inequality number line">
        <line x1="${padX - 18}" y1="${y}" x2="${W - padX + 18}" y2="${y}" stroke="#cbd5e1" stroke-width="2.5"/>
        ${ticks.join('')}
        <line x1="${rayX1}" y1="${y}" x2="${rayX2}" y2="${y}" stroke="#c81e3a" stroke-width="5" opacity="0.88"/>
        ${arrow}
        <circle cx="${bx.toFixed(1)}" cy="${y}" r="7" fill="${isClosed ? '#c81e3a' : '#ffffff'}" stroke="#c81e3a" stroke-width="2.6"/>
        <text x="${bx.toFixed(1)}" y="${y - 16}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c81e3a">${escapeHtml(plot.boundaryLabel || String(boundary))}</text>
      </svg>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
