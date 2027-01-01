/**
 * Interactive Quant Hints & Study Cheat Sheet Page.
 * Includes live Fraction <-> Decimal <-> % converter, search, category filters,
 * full tables, squares/cubes/cube-root unit-digit tricks, and one-click Try buttons.
 */

import * as math from 'mathjs';
import {
  QUANT_FRACTIONS,
  SQUARES_1_TO_30,
  CUBES_1_TO_20,
  CUBE_UNIT_HINTS,
  QUANT_SECTIONS,
} from '../data/quantHints.js';

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) [x, y] = [y, x % y];
  return x || 1;
}

export function computeLiveConversion(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  let dec = NaN;
  const pctM = s.match(/^(-?\d*\.?\d+)\s*%$/);
  const frM = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (pctM) {
    dec = Number(pctM[1]) / 100;
  } else if (frM && Number(frM[2]) !== 0) {
    dec = Number(frM[1]) / Number(frM[2]);
  } else {
    dec = Number(s);
  }
  if (!Number.isFinite(dec)) return null;

  let fracStr = '';
  let tryExpr = '';
  try {
    const f = math.fraction(dec);
    const n = Number(f.s) * Number(f.n);
    const d = Number(f.d);
    const g = gcd(n, d);
    fracStr = d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`;
    tryExpr = d / g === 1 ? `${n / g}` : `${n / g}/${d / g} of 150`;
  } catch {
    fracStr = String(Number(dec.toFixed(4)));
  }

  return {
    frac: fracStr,
    dec: Number(dec.toFixed(6)).toString(),
    pct: `${Number((dec * 100).toFixed(4))}%`,
    tryExpr,
  };
}

export function renderQuantHintsView({ search, activeCategory, converterVal, renderKatex, escapeHtml }) {
  const q = String(search || '').trim().toLowerCase();
  const pillLabels = {
    'percent-profit': 'Profit & Loss',
    'si-ci': 'SI & CI',
    'ratio-mixtures': 'Ratio & Mixtures',
    'speed-work': 'Speed & Work',
    'number-system': 'Number System',
    'algebra-series': 'Algebra & Series',
    'geometry-trig': 'Geometry & Trig',
    'pnc-prob': 'P&C & Probability',
  };
  const categories = [
    { id: 'all', label: 'All Hints' },
    { id: 'fractions', label: 'Fractions & %' },
    { id: 'squares-cubes', label: 'Squares & Cubes' },
    ...QUANT_SECTIONS.map((s) => ({ id: s.id, label: pillLabels[s.id] || s.title })),
  ];

  const matchText = (...vals) => !q || vals.some((v) => String(v || '').toLowerCase().includes(q));

  const filteredFractions = QUANT_FRACTIONS.filter((row) =>
    matchText(row.frac, row.dec, row.pct, row.note)
  );
  const conv = computeLiveConversion(converterVal);

  const showFractions = (activeCategory === 'all' || activeCategory === 'fractions') && (!q || filteredFractions.length > 0);
  const showSqCu =
    (activeCategory === 'all' || activeCategory === 'squares-cubes') &&
    (!q || matchText('square cube root 1764 2197 unit digit prime factorization', ...SQUARES_1_TO_30.map((x) => `${x.n} ${x.sq}`), ...CUBES_1_TO_20.map((x) => `${x.n} ${x.cu}`)));

  const renderedSections = QUANT_SECTIONS.filter((sec) => activeCategory === 'all' || activeCategory === sec.id)
    .map((sec) => {
      const items = sec.items.filter((it) => matchText(sec.title, sec.tag, it.title, it.formula, it.hint));
      if (items.length === 0) return '';
      return `
        <section class="hints-section-card">
          <div class="hints-section-head">
            <h2 class="hints-section-title">${escapeHtml(sec.title)}</h2>
            <span class="hints-tag">${escapeHtml(sec.tag)}</span>
          </div>
          <div class="formula-grid">
            ${items
              .map(
                (it) => `
              <div class="formula-card">
                <div class="formula-card-title">${escapeHtml(it.title)}</div>
                <div class="formula-card-math">${renderKatex(it.formula)}</div>
                <div class="formula-card-hint">${escapeHtml(it.hint)}</div>
                ${
                  it.tryExpr
                    ? `<button type="button" class="try-chip-btn" data-try-expr="${escapeHtml(it.tryExpr)}">Try "${escapeHtml(it.tryExpr)}" →</button>`
                    : ''
                }
              </div>`
              )
              .join('')}
          </div>
        </section>
      `;
    })
    .filter(Boolean);

  return `
    <div style="display:flex;flex-direction:column;gap:18px;">
      <!-- Hero + Search + Live Converter -->
      <section class="hints-hero">
        <div class="hints-hero-top">
          <div>
            <h1 class="hints-title">Quant Hints &amp; Cheat Sheet</h1>
            <p class="hints-subtitle">Quick mental-math shortcuts, fraction–decimal–% equivalents, formulas, and one-click calculator examples.</p>
          </div>
          <button type="button" class="btn-secondary" id="back-to-calc-btn">← Back to Calculator</button>
        </div>

        <!-- Instant Converter -->
        <div class="converter-card">
          <div class="converter-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
            <span>Instant Fraction ↔ Decimal ↔ Percentage Converter</span>
          </div>
          <div class="converter-row">
            <input
              id="quant-conv-input"
              class="converter-input"
              type="text"
              value="${escapeHtml(converterVal)}"
              placeholder="Type 0.75, 3/4, or 75% ..."
              aria-label="Convert fraction decimal or percentage"
            />
            ${
              conv && conv.tryExpr
                ? `<button type="button" class="btn-primary" id="conv-try-btn" data-try-expr="${escapeHtml(conv.tryExpr)}" style="width:auto;height:40px;padding:0 16px;font-size:13px;">
                     Try "${escapeHtml(conv.tryExpr)}" →
                   </button>`
                : ''
            }
          </div>
          <div class="converter-outputs" id="quant-conv-outputs">
            <div class="conv-box">
              <span class="conv-label">Fraction</span>
              <span class="conv-val" id="conv-out-frac">${conv ? escapeHtml(conv.frac) : '—'}</span>
            </div>
            <div class="conv-box">
              <span class="conv-label">Decimal</span>
              <span class="conv-val" id="conv-out-dec">${conv ? escapeHtml(conv.dec) : '—'}</span>
            </div>
            <div class="conv-box">
              <span class="conv-label">Percentage</span>
              <span class="conv-val" id="conv-out-pct">${conv ? escapeHtml(conv.pct) : '—'}</span>
            </div>
          </div>
        </div>

        <!-- Search & Filter -->
        <div class="hints-search-wrap">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            id="hints-search-input"
            class="hints-search-input"
            type="text"
            value="${escapeHtml(search)}"
            placeholder="Search hints (e.g. 0.75, 3/4, 1/7, profit, speed, train, CI, divisibility, triplets...)"
            aria-label="Search Quant hints"
          />
        </div>

        <div class="hints-pills" role="tablist">
          ${categories
            .map(
              (c) => `
            <button type="button" class="hint-pill ${c.id === activeCategory ? 'is-active' : ''}" data-hint-cat="${c.id}">
              ${escapeHtml(c.label)}
            </button>`
            )
            .join('')}
        </div>
      </section>

      <!-- Fraction / Decimal / Percentage Table -->
      ${
        showFractions
          ? `<section class="hints-section-card">
              <div class="hints-section-head">
                <h2 class="hints-section-title">Fraction ↔ Decimal ↔ Percentage Table</h2>
                <span class="hints-tag">${filteredFractions.length} values</span>
              </div>
              <div class="hints-table-wrap">
                <table class="hints-table">
                  <thead>
                    <tr>
                      <th>Fraction</th>
                      <th>Decimal</th>
                      <th>Percentage</th>
                      <th>Study Hint</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredFractions
                      .map(
                        (row) => `
                      <tr>
                        <td class="cell-frac">${escapeHtml(row.frac)}</td>
                        <td>${escapeHtml(row.dec)}</td>
                        <td><strong>${escapeHtml(row.pct)}</strong></td>
                        <td style="color:var(--text-secondary);">${escapeHtml(row.note)}</td>
                        <td style="text-align:right;">
                          <button type="button" class="try-chip-btn" data-try-expr="${escapeHtml(row.frac)} of 150">Try</button>
                        </td>
                      </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </section>`
          : ''
      }

      <!-- Squares, Cubes & Cube-Root Unit-Digit Trick -->
      ${
        showSqCu
          ? `<section class="hints-section-card">
              <div class="hints-section-head">
                <h2 class="hints-section-title">Squares (1–30) &amp; Cubes (1–20)</h2>
                <span class="hints-tag">Mental Math</span>
              </div>
              <h3 style="margin:0 0 8px;font-size:13.5px;color:var(--text-secondary);">Squares n²</h3>
              <div class="num-grid" style="margin-bottom:18px;">
                ${SQUARES_1_TO_30.map((x) => `<div class="num-tile">${x.n}² = <strong>${x.sq}</strong></div>`).join('')}
              </div>
              <h3 style="margin:0 0 8px;font-size:13.5px;color:var(--text-secondary);">Cubes n³</h3>
              <div class="num-grid" style="margin-bottom:18px;">
                ${CUBES_1_TO_20.map((x) => `<div class="num-tile">${x.n}³ = <strong>${x.cu}</strong></div>`).join('')}
              </div>
              <h3 style="margin:0 0 8px;font-size:13.5px;color:var(--text-secondary);">Cube Root Unit-Digit Trick (e.g. ∛2197 ends in 7 → root ends in 3 → 13!)</h3>
              <div class="num-grid">
                ${CUBE_UNIT_HINTS.map((u) => `<div class="num-tile">Ends <strong>${u.ends}</strong> → <strong>${u.root}</strong></div>`).join('')}
              </div>
            </section>`
          : ''
      }

      <!-- Formula & Trick Cards -->
      ${renderedSections.join('')}

      ${
        !showFractions && !showSqCu && renderedSections.length === 0
          ? `<div class="hints-section-card" style="text-align:center;color:var(--text-muted);padding:34px;">
               No hints matched "<strong>${escapeHtml(search)}</strong>". Try clearing the search box.
             </div>`
          : ''
      }
    </div>
  `;
}
