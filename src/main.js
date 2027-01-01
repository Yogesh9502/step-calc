import 'katex/dist/katex.min.css';
import { MathfieldElement } from 'mathlive';
import katex from 'katex';
import './styles/main.css';

MathfieldElement.soundsDirectory = null;

import { TOPICS, PHYSICS_FORMULAS } from './data/topics.js';
import { KEYPAD_TABS, QUICK_ACTIONS, SEE_ALL_ACTIONS } from './data/keypads.js';
import {
  isPasscodeConfigured,
  setupPasscode,
  verifyPasscode,
  changePasscode,
  resetPasscodeLock,
} from './utils/auth.js';
import { solveProblem } from './solver/stepEngine.js';
import { renderCoordinateGraph } from './components/graph.js';

/* ==========================================================================
   Application State (in-memory session only — nothing saved externally)
   ========================================================================== */

const state = {
  unlocked: false,
  activeTopicId: 'algebra',
  activeTabId: 'basic',
  fullPad: false,
  forcedOp: '',
  seeAllOpen: false,
  showAllExamples: false,
  sidebarOpen: false,
  settingsOpen: false,
  solution: null,
  error: '',
  currentLatex: '',
  sessionHistory: [],
  activePhysicsId: 'kinematics',
  physicsValues: {},
};

// Initialize default physics values
for (const pf of PHYSICS_FORMULAS) {
  state.physicsValues[pf.id] = Object.fromEntries(pf.fields.map((f) => [f.key, f.defaultVal]));
}

const appRoot = document.getElementById('app');
let toastTimer = null;

function renderKatex(latex, displayMode = false) {
  try {
    return katex.renderToString(String(latex || ''), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return escapeHtml(latex);
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 2200);
}

function getActiveTopic() {
  return TOPICS.find((t) => t.id === state.activeTopicId) || TOPICS[1];
}

function getActiveTab() {
  return KEYPAD_TABS.find((t) => t.id === state.activeTabId) || KEYPAD_TABS[0];
}

function getOpLabel(opId) {
  if (!opId) return '';
  const found = [...QUICK_ACTIONS, ...SEE_ALL_ACTIONS].find((a) => a.id === opId);
  return found ? found.label : opId;
}

/* ==========================================================================
   Passcode Gate / Sign-In Screen
   ========================================================================== */

function renderLockScreen(errorMsg = '') {
  const configured = isPasscodeConfigured();
  appRoot.innerHTML = `
    <div class="lock-screen">
      <div class="lock-card">
        <div class="lock-brand">
          <div class="brand-mark">Σ</div>
          <div>
            <div class="brand-name" style="font-size:18px;">StepCalc</div>
            <div style="font-size:12px;color:var(--text-muted);">Personal Step-by-Step Calculator</div>
          </div>
        </div>

        <h1 class="lock-title">${configured ? 'Unlock your calculator' : 'Set your personal passcode'}</h1>
        <p class="lock-subtitle">
          ${
            configured
              ? 'Enter your passcode to open your private session. Calculations stay in memory only and clear when you lock.'
              : 'Create a private passcode (4+ characters) to lock access on this browser. No account, no email, and zero paid services required.'
          }
        </p>

        <form id="lock-form" autocomplete="off">
          <div class="field-group">
            <label class="field-label" for="passcode-input">${configured ? 'Passcode' : 'New Passcode'}</label>
            <div class="input-wrap">
              <input
                id="passcode-input"
                class="text-input"
                type="password"
                placeholder="${configured ? 'Enter your passcode' : 'At least 4 characters'}"
                required
                autofocus
              />
              <button type="button" class="input-toggle" id="toggle-pw-1" aria-label="Show passcode">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          ${
            !configured
              ? `
          <div class="field-group">
            <label class="field-label" for="passcode-confirm">Confirm Passcode</label>
            <div class="input-wrap">
              <input
                id="passcode-confirm"
                class="text-input"
                type="password"
                placeholder="Re-enter your passcode"
                required
              />
              <button type="button" class="input-toggle" id="toggle-pw-2" aria-label="Show confirm passcode">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>`
              : ''
          }

          ${errorMsg ? `<div class="lock-error" role="alert">${escapeHtml(errorMsg)}</div>` : ''}

          <button type="submit" class="btn-primary" id="lock-submit-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            ${configured ? 'Unlock Calculator' : 'Save Passcode & Open'}
          </button>
        </form>

        ${
          configured
            ? `<div style="text-align:center;margin-top:12px;">
                 <button type="button" class="btn-ghost" id="forgot-reset-btn" style="font-size:12px;color:var(--text-muted);">Reset passcode on this device</button>
               </div>`
            : ''
        }

        <p class="lock-note">
          Encrypted locally using PBKDF2-SHA256. No personal data or calculations are uploaded or saved to any external server.
        </p>
      </div>
    </div>
  `;

  const bindToggle = (btnId, inputId) => {
    const btn = document.getElementById(btnId);
    const inp = document.getElementById(inputId);
    if (btn && inp) {
      btn.addEventListener('click', () => {
        inp.type = inp.type === 'password' ? 'text' : 'password';
        inp.focus();
      });
    }
  };
  bindToggle('toggle-pw-1', 'passcode-input');
  bindToggle('toggle-pw-2', 'passcode-confirm');

  const form = document.getElementById('lock-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = document.getElementById('passcode-input').value;
    try {
      if (!configured) {
        const confirmPw = document.getElementById('passcode-confirm').value;
        if (pw.trim().length < 4) {
          renderLockScreen('Passcode must be at least 4 characters.');
          return;
        }
        if (pw !== confirmPw) {
          renderLockScreen('Passcodes do not match. Please try again.');
          return;
        }
        await setupPasscode(pw);
        state.unlocked = true;
        renderApp();
        showToast('Passcode set — welcome to StepCalc!');
      } else {
        const ok = await verifyPasscode(pw);
        if (!ok) {
          renderLockScreen('Incorrect passcode. Please try again.');
          return;
        }
        state.unlocked = true;
        renderApp();
      }
    } catch (err) {
      renderLockScreen(err.message || 'Unable to verify passcode.');
    }
  });

  const resetBtn = document.getElementById('forgot-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Reset your local passcode on this browser? You will create a new passcode next.')) {
        resetPasscodeLock();
        state.solution = null;
        state.sessionHistory = [];
        renderLockScreen();
      }
    });
  }
}

/* ==========================================================================
   Main Calculator Shell
   ========================================================================== */

function renderApp() {
  const topic = getActiveTopic();
  const tab = getActiveTab();
  const visibleExamples = state.showAllExamples ? topic.examples : topic.examples.slice(0, 3);
  const gridClass = tab.gridClass || (tab.columns <= 8 ? 'keypad-grid--compact' : '');

  appRoot.innerHTML = `
    <div class="app-shell">
      <div class="sidebar-backdrop ${state.sidebarOpen ? 'is-open' : ''}" id="sidebar-backdrop"></div>

      <!-- Left Topic Sidebar -->
      <aside class="sidebar ${state.sidebarOpen ? 'is-open' : ''}" id="sidebar">
        <div class="sidebar-header">
          <div class="topic-heading">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
            <span>Topic</span>
          </div>
          <button type="button" class="btn-ghost" id="sidebar-close-btn" style="display:${state.sidebarOpen ? 'inline-flex' : 'none'};" aria-label="Close sidebar">✕</button>
        </div>
        <nav class="topic-list" aria-label="Math Topics">
          ${TOPICS.map(
            (t) => `
            <button type="button" class="topic-btn ${t.id === state.activeTopicId ? 'is-active' : ''}" data-topic="${t.id}">
              <span class="topic-icon">${t.icon}</span>
              <span>${escapeHtml(t.label)}</span>
            </button>`
          ).join('')}
        </nav>
        <div class="sidebar-footer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>100% Free • Private Session</span>
        </div>
      </aside>

      <!-- Main Workspace -->
      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-btn" id="menu-btn" aria-label="Open topics">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div class="brand-inline">
              <div class="brand-mark brand-mark--sm">Σ</div>
              <span class="brand-name">StepCalc</span>
            </div>
            <span class="topic-pill">${escapeHtml(topic.label)}</span>
          </div>
          <div class="topbar-right">
            <button type="button" class="btn-ghost" id="settings-btn" title="Passcode & Preferences">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09c-.658.003-1.25.396-1.51 1z"/></svg>
              <span class="hide-xs">Settings</span>
            </button>
            <button type="button" class="btn-secondary" id="lock-btn" title="Lock & clear session">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span>Lock</span>
            </button>
          </div>
        </header>

        <main class="workspace">
          <!-- Keypad Toolbar -->
          <div class="keypad-toolbar">
            <div class="toolbar-status">
              <span class="status-dot"></span>
              <span>${escapeHtml(topic.description)}</span>
            </div>
            <label class="toggle-control" for="full-pad-toggle">
              <span>Full pad</span>
              <input type="checkbox" id="full-pad-toggle" ${state.fullPad ? 'checked' : ''} />
              <span class="toggle-switch"></span>
            </label>
          </div>

          <!-- Tabbed Math Template Keypad -->
          <section class="keypad-card" aria-label="Math template keypad">
            <div class="keypad-tabs" role="tablist">
              ${KEYPAD_TABS.map(
                (kt) => `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${kt.id === state.activeTabId}"
                  class="keypad-tab ${kt.id === state.activeTabId ? 'is-active' : ''}"
                  data-tab="${kt.id}"
                >${kt.htmlLabel || escapeHtml(kt.label)}</button>`
              ).join('')}
            </div>

            <div class="keypad-grid ${gridClass}" style="--cols:${tab.columns || 11};">
              ${tab.keys
                .map((k, idx) => {
                  const content = k.text ? escapeHtml(k.text) : renderKatex(k.label);
                  return `<button
                    type="button"
                    class="key-btn ${k.className || ''}"
                    data-key-index="${idx}"
                    title="${escapeHtml(k.title || k.label || k.text || '')}"
                  >${content}</button>`;
                })
                .join('')}
            </div>

            ${
              state.fullPad && tab.extra
                ? `<div class="keypad-extra">
                    ${tab.extra
                      .map(
                        (k, idx) => `<button
                          type="button"
                          class="key-btn"
                          data-extra-index="${idx}"
                          title="${escapeHtml(k.title || k.label)}"
                        >${renderKatex(k.label)}</button>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </section>

          <!-- Quick Actions + See All Dropdown -->
          <section class="actions-row" aria-label="Calculation actions">
            ${QUICK_ACTIONS.map(
              (act) => `
              <button
                type="button"
                class="action-pill ${state.forcedOp === act.id ? 'is-selected' : ''}"
                data-op="${act.id}"
                title="${escapeHtml(act.hint)}"
              >${escapeHtml(act.label)}</button>`
            ).join('')}

            <div class="dropdown-wrap">
              <button type="button" class="action-pill" id="see-all-btn" aria-expanded="${state.seeAllOpen}">
                <span>See All</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
              </button>
              ${
                state.seeAllOpen
                  ? `<div class="see-all-menu" role="menu">
                      ${SEE_ALL_ACTIONS.map(
                        (act) => `
                        <button type="button" class="see-all-item" data-op="${act.id}" role="menuitem">
                          <span>${escapeHtml(act.label)}</span>
                          <span class="item-hint">${escapeHtml(act.hint)}</span>
                        </button>`
                      ).join('')}
                    </div>`
                  : ''
              }
            </div>
          </section>

          <!-- Math Problem Input Box -->
          <section class="input-row" aria-label="Enter a math problem">
            <div class="math-input-container">
              ${
                state.forcedOp
                  ? `<span class="active-op-chip">
                      ${escapeHtml(getOpLabel(state.forcedOp))}
                      <button type="button" id="clear-op-btn" aria-label="Clear operation">×</button>
                    </span>`
                  : ''
              }
              <math-field
                id="problem-field"
                class="problem-field"
                placeholder="Enter\\;a\\;problem"
                smart-mode="false"
                virtual-keyboard-mode="manual"
              ></math-field>
              <button type="button" class="clear-input-btn" id="clear-input-btn" title="Clear input" aria-label="Clear input">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <button type="button" class="go-btn" id="go-btn">
              <span>Go</span>
            </button>
          </section>

          <div class="input-helper">
            <span>Tip: Click any template above and use <code>Tab</code> to jump between boxes, or press <code>Enter</code> to solve.</span>
            <span>No data saved online</span>
          </div>

          ${state.activeTopicId === 'physics' ? renderPhysicsBuilder() : ''}

          <!-- Error / Solution Output -->
          <div id="output-region">
            ${
              state.error
                ? `<div class="error-card" role="alert"><strong>Could not solve that expression</strong>${escapeHtml(state.error)}</div>`
                : state.solution
                ? renderSolutionCard(state.solution)
                : ''
            }
          </div>

          <!-- Examples Card (matches reference screenshot) -->
          <section class="examples-card" aria-label="Examples">
            <div class="examples-header">
              <h2 class="examples-title">Examples</h2>
              <span style="font-size:12px;color:var(--text-muted);">${escapeHtml(topic.label)}</span>
            </div>
            <div class="examples-list">
              ${visibleExamples
                .map(
                  (ex, i) => `
                <button type="button" class="example-row" data-example-index="${i}">
                  <span class="example-expr">${renderKatex(ex.latex)}</span>
                  <span class="example-badge">${escapeHtml(ex.label)}</span>
                </button>`
                )
                .join('')}
            </div>
            ${
              topic.examples.length > 3
                ? `<button type="button" class="show-more-btn" id="show-more-btn">
                    ${state.showAllExamples ? 'Show Less' : 'Show More'}
                  </button>`
                : ''
            }
          </section>

          <!-- In-Memory Session History -->
          ${
            state.sessionHistory.length > 0
              ? `<section class="session-card" aria-label="Current session history">
                  <div class="session-header">
                    <h3 class="session-title">This Session (clears on Lock / refresh)</h3>
                    <button type="button" class="btn-ghost" id="clear-session-btn" style="height:26px;font-size:12px;">Clear</button>
                  </div>
                  <div class="session-chips">
                    ${state.sessionHistory
                      .map(
                        (item, idx) => `
                      <button type="button" class="session-chip" data-history-index="${idx}">
                        <span>${renderKatex(item.latex)}</span>
                      </button>`
                      )
                      .join('')}
                  </div>
                </section>`
              : ''
          }
        </main>
      </div>
    </div>

    ${state.settingsOpen ? renderSettingsModal() : ''}
  `;

  bindAppEvents();
}

function renderPhysicsBuilder() {
  const pf = PHYSICS_FORMULAS.find((f) => f.id === state.activePhysicsId) || PHYSICS_FORMULAS[0];
  const vals = state.physicsValues[pf.id];

  return `
    <section class="physics-card" aria-label="Physics formula templates">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0;font-size:15px;font-weight:700;">Physics Formula Templates</h2>
          <p style="margin:2px 0 0;font-size:12.5px;color:var(--text-secondary);">Pick a formula, enter your values, and see every substitution step.</p>
        </div>
      </div>

      <div class="physics-grid">
        ${PHYSICS_FORMULAS.map(
          (f) => `
          <button type="button" class="physics-tile ${f.id === pf.id ? 'is-active' : ''}" data-physics-id="${f.id}">
            <div class="physics-tile-name">${escapeHtml(f.name)}</div>
            <div style="font-size:15px;">${renderKatex(f.formulaLatex)}</div>
          </button>`
        ).join('')}
      </div>

      <div class="physics-inputs">
        ${pf.fields
          .map(
            (field) => `
          <div class="physics-field">
            <label for="phys-${field.key}">${escapeHtml(field.label)}</label>
            <input id="phys-${field.key}" type="number" step="any" data-phys-key="${field.key}" value="${escapeHtml(vals[field.key])}" />
          </div>`
          )
          .join('')}
        <button type="button" class="btn-primary" id="phys-solve-btn" style="width:auto;padding:0 20px;height:38px;">
          Solve for ${escapeHtml(pf.solveLabel)}
        </button>
      </div>
    </section>
  `;
}

function renderSolutionCard(sol) {
  const graphHtml = sol.plot ? renderCoordinateGraph(sol.plot) : '';
  return `
    <article class="solution-card" aria-label="Solution">
      <div class="solution-header">
        <div class="solution-meta">
          <span class="solution-tag">${escapeHtml(sol.category || 'Solution')}</span>
          <div class="solution-problem">${renderKatex(sol.problemLatex, false)}</div>
        </div>
        <div class="solution-actions">
          <button type="button" class="btn-secondary" id="copy-latex-btn" title="Copy LaTeX answer">Copy LaTeX</button>
          <button type="button" class="btn-secondary" id="copy-steps-btn" title="Copy all steps as text">Copy Steps</button>
        </div>
      </div>

      <div class="answer-banner">
        <span class="answer-label">Final Answer</span>
        <div class="answer-math">${renderKatex(sol.answerLatex, true)}</div>
        ${sol.approx ? `<div class="answer-approx">Decimal approximation: <strong>${escapeHtml(sol.approx)}</strong></div>` : ''}
      </div>

      <div class="steps-section">
        <h2 class="steps-heading">
          <span>Step-by-Step Solution</span>
          <span class="steps-count">${sol.steps.length} ${sol.steps.length === 1 ? 'step' : 'steps'}</span>
        </h2>

        <div class="steps-list">
          ${sol.steps
            .map((step, i) => {
              const isFinal = i === sol.steps.length - 1;
              return `
              <div class="step-row ${isFinal ? 'step-row--final' : ''}">
                <div class="step-num">${i + 1}</div>
                <div class="step-body">
                  <div class="step-top">
                    <span class="step-title">${escapeHtml(step.title)}</span>
                    ${step.rule ? `<span class="step-rule">${escapeHtml(step.rule)}</span>` : ''}
                  </div>
                  ${step.explanation ? `<p class="step-desc">${escapeHtml(step.explanation)}</p>` : ''}
                  <div class="step-math">${renderKatex(step.latex, true)}</div>
                  ${
                    step.substeps && step.substeps.length
                      ? `<div class="step-substeps">
                          ${step.substeps
                            .map(
                              (ss) => `
                            <div class="substep-item">
                              <div>${escapeHtml(ss.text)}</div>
                              <div class="substep-math">${renderKatex(ss.latex, false)}</div>
                            </div>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                  ${step.note ? `<div class="step-note">${escapeHtml(step.note)}</div>` : ''}
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      ${
        sol.verifyLatex
          ? `<div class="verify-box">
              <strong>✓ Verification</strong>
              <div>${renderKatex(sol.verifyLatex, false)}</div>
            </div>`
          : ''
      }

      ${graphHtml}
    </article>
  `;
}

function renderSettingsModal() {
  return `
    <div class="modal-backdrop" id="settings-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Settings">
        <div class="modal-header">
          <h2 class="modal-title">Access &amp; Security</h2>
          <button type="button" class="btn-ghost" id="close-settings-btn" aria-label="Close settings">✕</button>
        </div>

        <form id="change-pw-form" autocomplete="off">
          <div class="field-group">
            <label class="field-label" for="curr-pw">Current Passcode</label>
            <input id="curr-pw" class="text-input" type="password" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="new-pw">New Passcode (4+ characters)</label>
            <input id="new-pw" class="text-input" type="password" required />
          </div>
          <div id="settings-error"></div>
          <button type="submit" class="btn-primary">Update Passcode</button>
        </form>

        <hr class="modal-divider" />

        <div class="modal-note">
          <strong>Privacy Mode:</strong> Session-only. No calculations, history, or templates are saved to local storage or sent to any server. Closing the tab or clicking <strong>Lock</strong> wipes your session immediately.
        </div>

        <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;">
          <button type="button" class="btn-danger-outline" id="reset-lock-btn">Reset Passcode Lock</button>
          <button type="button" class="btn-secondary" id="done-settings-btn">Done</button>
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */

function bindAppEvents() {
  const mf = document.getElementById('problem-field');
  if (mf) {
    mf.value = state.currentLatex;
    mf.addEventListener('input', () => {
      state.currentLatex = mf.value;
    });
    mf.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        runSolve();
      }
    });
  }

  // Mobile sidebar toggle
  const menuBtn = document.getElementById('menu-btn');
  const backdrop = document.getElementById('sidebar-backdrop');
  const closeSide = document.getElementById('sidebar-close-btn');
  const closeSidebar = () => {
    state.sidebarOpen = false;
    renderApp();
  };
  if (menuBtn) menuBtn.addEventListener('click', () => { state.sidebarOpen = true; renderApp(); });
  if (backdrop) backdrop.addEventListener('click', closeSidebar);
  if (closeSide) closeSide.addEventListener('click', closeSidebar);

  // Topics
  document.querySelectorAll('[data-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTopicId = btn.dataset.topic;
      state.showAllExamples = false;
      state.sidebarOpen = false;
      if (state.activeTopicId === 'calculus') state.activeTabId = 'calculus';
      else if (state.activeTopicId === 'linear-algebra') state.activeTabId = 'matrix';
      else if (state.activeTopicId === 'trigonometry') state.activeTabId = 'trig';
      else state.activeTabId = 'basic';
      renderApp();
    });
  });

  // Full pad toggle
  const fullPadToggle = document.getElementById('full-pad-toggle');
  if (fullPadToggle) {
    fullPadToggle.addEventListener('change', (e) => {
      state.fullPad = e.target.checked;
      renderApp();
    });
  }

  // Keypad tabs
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTabId = btn.dataset.tab;
      renderApp();
    });
  });

  // Template keys insert into MathLive field
  const tab = getActiveTab();
  document.querySelectorAll('[data-key-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = tab.keys[Number(btn.dataset.keyIndex)];
      if (!mf || !k) return;
      if (k.action === 'backspace') {
        mf.executeCommand('deleteBackward');
      } else if (k.action === 'clear') {
        mf.value = '';
        state.currentLatex = '';
      } else if (k.action === 'left') {
        mf.executeCommand('moveToPreviousChar');
      } else if (k.action === 'right') {
        mf.executeCommand('moveToNextChar');
      } else if (k.insert) {
        if (k.op) state.forcedOp = k.op;
        mf.executeCommand(['insert', k.insert, { selectionMode: 'placeholder' }]);
        state.currentLatex = mf.value;
      }
      mf.focus();
    });
  });

  document.querySelectorAll('[data-extra-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = tab.extra && tab.extra[Number(btn.dataset.extraIndex)];
      if (!mf || !k) return;
      mf.executeCommand(['insert', k.insert, { selectionMode: 'placeholder' }]);
      state.currentLatex = mf.value;
      mf.focus();
    });
  });

  // Action pills & See All dropdown
  document.querySelectorAll('[data-op]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.op;
      state.forcedOp = state.forcedOp === op ? '' : op;
      state.seeAllOpen = false;
      if (state.currentLatex.trim()) {
        runSolve();
      } else {
        renderApp();
        document.getElementById('problem-field')?.focus();
      }
    });
  });

  const seeAllBtn = document.getElementById('see-all-btn');
  if (seeAllBtn) {
    seeAllBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.seeAllOpen = !state.seeAllOpen;
      renderApp();
    });
  }

  document.addEventListener(
    'click',
    (e) => {
      if (state.seeAllOpen && !e.target.closest('.dropdown-wrap')) {
        state.seeAllOpen = false;
        renderApp();
      }
    },
    { once: true }
  );

  const clearOpBtn = document.getElementById('clear-op-btn');
  if (clearOpBtn) {
    clearOpBtn.addEventListener('click', () => {
      state.forcedOp = '';
      renderApp();
    });
  }

  const clearInputBtn = document.getElementById('clear-input-btn');
  if (clearInputBtn) {
    clearInputBtn.addEventListener('click', () => {
      state.currentLatex = '';
      state.error = '';
      if (mf) mf.value = '';
      mf?.focus();
    });
  }

  // Go button
  const goBtn = document.getElementById('go-btn');
  if (goBtn) goBtn.addEventListener('click', runSolve);

  // Examples
  const topic = getActiveTopic();
  document.querySelectorAll('[data-example-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ex = topic.examples[Number(btn.dataset.exampleIndex)];
      if (!ex) return;
      if (ex.op === 'physics') {
        state.activePhysicsId = ex.latex.replace('\\text{physics:', '').replace('}', '');
        renderApp();
        solveActivePhysics();
        return;
      }
      const nextOp = ex.op === 'solve' || ex.op === 'simplify' || ex.op === 'inequality' ? '' : ex.op;
      state.currentLatex = ex.latex;
      state.forcedOp = nextOp;
      runSolve(ex.latex);
    });
  });

  const showMoreBtn = document.getElementById('show-more-btn');
  if (showMoreBtn) {
    showMoreBtn.addEventListener('click', () => {
      state.showAllExamples = !state.showAllExamples;
      renderApp();
    });
  }

  // Session history chips
  document.querySelectorAll('[data-history-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.sessionHistory[Number(btn.dataset.historyIndex)];
      if (!item) return;
      state.currentLatex = item.latex;
      state.forcedOp = item.op || '';
      runSolve(item.latex);
    });
  });

  const clearSessionBtn = document.getElementById('clear-session-btn');
  if (clearSessionBtn) {
    clearSessionBtn.addEventListener('click', () => {
      state.sessionHistory = [];
      renderApp();
    });
  }

  // Copy buttons
  const copyLatexBtn = document.getElementById('copy-latex-btn');
  if (copyLatexBtn && state.solution) {
    copyLatexBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.solution.answerLatex);
        showToast('LaTeX answer copied!');
      } catch {
        showToast('Copy failed — select manually');
      }
    });
  }

  const copyStepsBtn = document.getElementById('copy-steps-btn');
  if (copyStepsBtn && state.solution) {
    copyStepsBtn.addEventListener('click', async () => {
      const lines = [
        `Problem: ${state.solution.problemLatex}`,
        `Answer: ${state.solution.answerLatex}`,
        '',
        ...state.solution.steps.map((s, i) => `${i + 1}. ${s.title}\n   ${s.latex}`),
      ];
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        showToast('All steps copied!');
      } catch {
        showToast('Copy failed — select manually');
      }
    });
  }

  // Physics builder events
  document.querySelectorAll('[data-physics-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePhysicsId = btn.dataset.physicsId;
      renderApp();
    });
  });
  document.querySelectorAll('[data-phys-key]').forEach((inp) => {
    inp.addEventListener('input', () => {
      state.physicsValues[state.activePhysicsId][inp.dataset.physKey] = inp.value;
    });
  });
  const physSolveBtn = document.getElementById('phys-solve-btn');
  if (physSolveBtn) physSolveBtn.addEventListener('click', solveActivePhysics);

  // Lock & Settings
  const lockBtn = document.getElementById('lock-btn');
  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      state.unlocked = false;
      state.solution = null;
      state.error = '';
      state.currentLatex = '';
      state.forcedOp = '';
      state.sessionHistory = [];
      renderLockScreen();
    });
  }

  const settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) settingsBtn.addEventListener('click', () => { state.settingsOpen = true; renderApp(); });

  const closeSettings = () => { state.settingsOpen = false; renderApp(); };
  document.getElementById('close-settings-btn')?.addEventListener('click', closeSettings);
  document.getElementById('done-settings-btn')?.addEventListener('click', closeSettings);
  document.getElementById('settings-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'settings-backdrop') closeSettings();
  });

  document.getElementById('change-pw-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const curr = document.getElementById('curr-pw').value;
    const next = document.getElementById('new-pw').value;
    const errEl = document.getElementById('settings-error');
    try {
      await changePasscode(curr, next);
      state.settingsOpen = false;
      renderApp();
      showToast('Passcode updated!');
    } catch (err) {
      errEl.innerHTML = `<div class="lock-error">${escapeHtml(err.message)}</div>`;
    }
  });

  document.getElementById('reset-lock-btn')?.addEventListener('click', () => {
    if (confirm('Reset your passcode lock on this device? You will be signed out to set a new passcode.')) {
      resetPasscodeLock();
      state.unlocked = false;
      state.settingsOpen = false;
      state.solution = null;
      state.sessionHistory = [];
      renderLockScreen();
    }
  });
}

function runSolve(explicitLatex = null) {
  const mf = document.getElementById('problem-field');
  const raw = typeof explicitLatex === 'string' ? explicitLatex : mf ? mf.value : state.currentLatex;
  state.currentLatex = raw;
  if (mf && mf.value !== raw) {
    mf.value = raw;
  }
  state.error = '';

  try {
    const result = solveProblem(raw, state.forcedOp);
    state.solution = result;
    // Keep up to 8 items in memory only
    const exists = state.sessionHistory.some((h) => h.latex === raw && h.op === state.forcedOp);
    if (!exists && raw.trim()) {
      state.sessionHistory.unshift({ latex: raw, op: state.forcedOp });
      if (state.sessionHistory.length > 8) state.sessionHistory.pop();
    }
  } catch (err) {
    state.solution = null;
    state.error = err.message || 'Unable to parse this problem. Try one of the examples below.';
  }
  renderApp();
  document.getElementById('output-region')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function solveActivePhysics() {
  const pf = PHYSICS_FORMULAS.find((f) => f.id === state.activePhysicsId) || PHYSICS_FORMULAS[0];
  const rawVals = state.physicsValues[pf.id];
  const nums = {};
  for (const field of pf.fields) {
    const n = Number(rawVals[field.key]);
    if (!Number.isFinite(n)) {
      state.error = `Please enter a valid number for ${field.label}.`;
      state.solution = null;
      renderApp();
      return;
    }
    nums[field.key] = n;
  }
  const out = pf.compute(nums);
  state.error = '';
  state.solution = {
    category: `Physics • ${pf.name}`,
    problemLatex: pf.formulaLatex,
    answerLatex: `${pf.solveLabel} = ${Number.isInteger(out.result) ? out.result : Number(out.result.toFixed(4))}\\text{ ${pf.unit}}`,
    steps: out.steps,
  };
  renderApp();
  document.getElementById('output-region')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ==========================================================================
   Boot
   ========================================================================== */

renderLockScreen();
