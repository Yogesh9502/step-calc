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
import { renderQuantHintsView, computeLiveConversion } from './components/quantHintsView.js';

/* ==========================================================================
   Theme Configuration (UI preference only — zero calculation data stored)
   ========================================================================== */

const THEMES = [
  { id: 'ocean', label: 'Ocean Teal', mode: 'Light', bg: '#f1f5f7', accent: '#0f766e' },
  { id: 'midnight', label: 'Midnight', mode: 'Dark', bg: '#0c1320', accent: '#14b8c4' },
  { id: 'forest', label: 'Forest Paper', mode: 'Warm', bg: '#f5f3ec', accent: '#2d6a4f' },
  { id: 'indigo', label: 'Studio Cobalt', mode: 'Cool', bg: '#f3f5fc', accent: '#2f54eb' },
];

const THEME_STORAGE_KEY = 'stepcalc_theme_v1';

function loadSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && THEMES.some((t) => t.id === saved)) return saved;
  } catch {}
  return 'ocean';
}

function applyTheme(themeId) {
  const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'ocean';
  document.documentElement.setAttribute('data-theme', valid);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const themeObj = THEMES.find((t) => t.id === valid);
  if (metaTheme && themeObj) metaTheme.setAttribute('content', themeObj.accent);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, valid);
  } catch {}
  return valid;
}

/* ==========================================================================
   Application State (calculations stay in memory only)
   ========================================================================== */

const RAIL_STORAGE_KEY = 'stepcalc_rail_v1';
function loadSavedRail() {
  try { return localStorage.getItem(RAIL_STORAGE_KEY) === '1'; } catch { return false; }
}

const state = {
  unlocked: false,
  themeId: applyTheme(loadSavedTheme()),
  themeMenuOpen: false,
  viewMode: 'calc', // 'calc' | 'hints'
  inputMode: 'math', // 'math' | 'text'
  activeTopicId: 'algebra',
  activeTabId: 'basic',
  fullPad: false,
  forcedOp: '',
  seeAllOpen: false,
  showAllExamples: false,
  sidebarOpen: false,
  sidebarCollapsed: loadSavedRail(),
  paletteOpen: false,
  paletteQuery: '',
  settingsOpen: false,
  solution: null,
  error: '',
  currentLatex: '',
  sessionHistory: [],
  activePhysicsId: 'kinematics',
  physicsValues: {},

  // Solution display controls
  stepsVisible: true,
  oneStepMode: false,
  visibleStepCount: 1,
  openAccordions: new Set([0]),

  // Quant Hints page state
  hintSearch: '',
  hintCategory: 'all',
  converterVal: '0.75',
};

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

function getActiveTheme() {
  return THEMES.find((t) => t.id === state.themeId) || THEMES[0];
}

function getOpLabel(opId) {
  if (!opId) return '';
  const found = [...QUICK_ACTIONS, ...SEE_ALL_ACTIONS].find((a) => a.id === opId);
  return found ? found.label : opId;
}

/* Global click-outside & Escape handler (registered once — zero leaks) */
document.addEventListener('click', (e) => {
  let dirty = false;
  if (state.seeAllOpen && !e.target.closest('.dropdown-wrap')) {
    state.seeAllOpen = false;
    dirty = true;
  }
  if (state.themeMenuOpen && !e.target.closest('.theme-picker')) {
    state.themeMenuOpen = false;
    dirty = true;
  }
  if (dirty) {
    state.unlocked ? renderApp() : renderLockScreen();
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && state.unlocked) {
    e.preventDefault();
    state.paletteOpen = !state.paletteOpen;
    state.paletteQuery = '';
    state.seeAllOpen = false;
    state.themeMenuOpen = false;
    renderApp();
    document.getElementById('cmd-input')?.focus();
    return;
  }
  if (e.key === 'Escape') {
    let dirty = false;
    if (state.paletteOpen) { state.paletteOpen = false; dirty = true; }
    if (state.seeAllOpen) { state.seeAllOpen = false; dirty = true; }
    if (state.themeMenuOpen) { state.themeMenuOpen = false; dirty = true; }
    if (state.settingsOpen) { state.settingsOpen = false; dirty = true; }
    if (state.sidebarOpen) { state.sidebarOpen = false; dirty = true; }
    if (dirty) {
      state.unlocked ? renderApp() : renderLockScreen();
    }
  }
});

/* ==========================================================================
   Shared Theme Picker Component
   ========================================================================== */

function renderThemePicker() {
  const active = getActiveTheme();
  return `
    <div class="theme-picker">
      <button type="button" class="theme-btn" id="theme-toggle-btn" aria-expanded="${state.themeMenuOpen}" title="Change color theme">
        <span class="swatch-dot" style="background:${active.accent};"></span>
        <span class="hide-xs">${escapeHtml(active.label)}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
      </button>
      ${
        state.themeMenuOpen
          ? `<div class="theme-menu" role="menu" aria-label="Select theme">
              ${THEMES.map(
                (t) => `
                <button type="button" class="theme-option ${t.id === state.themeId ? 'is-active' : ''}" data-theme-id="${t.id}" role="menuitem">
                  <span class="theme-preview-ring">
                    <i style="background:${t.bg};"></i>
                    <i style="background:${t.accent};"></i>
                  </span>
                  <span style="flex:1;">${escapeHtml(t.label)}</span>
                  <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(t.mode)}</span>
                </button>`
              ).join('')}
            </div>`
          : ''
      }
    </div>
  `;
}

function bindThemePicker(onAfterSwitch) {
  document.getElementById('theme-toggle-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.themeMenuOpen = !state.themeMenuOpen;
    state.seeAllOpen = false;
    onAfterSwitch();
  });

  document.querySelectorAll('[data-theme-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.themeId = applyTheme(btn.dataset.themeId);
      state.themeMenuOpen = false;
      onAfterSwitch();
      showToast(`Theme switched to ${getActiveTheme().label}`);
    });
  });
}

/* ==========================================================================
   Passcode Gate / Sign-In Screen
   ========================================================================== */

function renderLockScreen(errorMsg = '') {
  const configured = isPasscodeConfigured();
  appRoot.innerHTML = `
    <div class="lock-screen">
      <div class="lock-theme-corner">${renderThemePicker()}</div>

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
          Encrypted locally using PBKDF2-SHA256. No personal data or calculations are uploaded or saved to any server.
        </p>
      </div>
    </div>
  `;

  bindThemePicker(() => renderLockScreen(errorMsg));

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

  document.getElementById('lock-form').addEventListener('submit', async (e) => {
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

  document.getElementById('forgot-reset-btn')?.addEventListener('click', () => {
    if (confirm('Reset your local passcode on this browser? You will create a new passcode next.')) {
      resetPasscodeLock();
      state.solution = null;
      state.sessionHistory = [];
      renderLockScreen();
    }
  });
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
    <div class="app-shell ${state.sidebarCollapsed ? 'is-rail' : ''}">
      <div class="sidebar-backdrop ${state.sidebarOpen ? 'is-open' : ''}" id="sidebar-backdrop"></div>

      <!-- Left Topic Sidebar -->
      <aside class="sidebar ${state.sidebarOpen ? 'is-open' : ''}" id="sidebar">
        <div class="sidebar-header">
          <div class="topic-heading" title="StepCalc Topics">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/></svg>
            <span>Topics</span>
          </div>
          <button type="button" class="btn-ghost" id="sidebar-close-btn" style="display:${state.sidebarOpen ? 'inline-flex' : 'none'};" aria-label="Close sidebar">✕</button>
        </div>
        <nav class="topic-list" aria-label="Math Topics">
          ${TOPICS.map(
            (t) => `
            <button type="button" class="topic-btn ${state.viewMode === 'calc' && t.id === state.activeTopicId ? 'is-active' : ''}" data-topic="${t.id}" data-tooltip="${escapeHtml(t.label)}">
              <span class="topic-icon">${t.icon}</span>
              <span>${escapeHtml(t.label)}</span>
            </button>`
          ).join('')}
          <hr class="sidebar-divider" />
          <button type="button" class="topic-btn ${state.viewMode === 'hints' ? 'is-active' : ''}" id="sidebar-hints-btn" data-tooltip="Quant Hints">
            <span class="topic-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="8" x2="16" y2="8"/><line x1="9" y1="12" x2="14" y2="12"/></svg>
            </span>
            <span>Quant Hints</span>
            <span class="sidebar-nav-badge">Study</span>
          </button>
        </nav>
        <div class="sidebar-footer" title="100% Free • All Steps Unlocked">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>100% Free • All Steps Unlocked</span>
        </div>
      </aside>

      <!-- Main Workspace -->
      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              class="hamburger-btn ${state.sidebarOpen ? 'is-open' : ''} ${state.sidebarCollapsed ? 'is-collapsed' : ''}"
              id="menu-btn"
              aria-label="${state.sidebarCollapsed ? 'Expand sidebar' : 'Toggle menu'}"
              aria-expanded="${state.sidebarOpen || !state.sidebarCollapsed}"
              title="Toggle sidebar"
            >
              <span class="hamburger-box" aria-hidden="true">
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
              </span>
            </button>
            <div class="brand-inline">
              <div class="brand-mark brand-mark--sm">Σ</div>
              <span class="brand-name">StepCalc</span>
            </div>
            <span class="topic-pill">${state.viewMode === 'hints' ? 'Quant Hints' : escapeHtml(topic.label)}</span>
          </div>
          <div class="topbar-right">
            <button type="button" class="cmd-trigger" id="cmd-trigger-btn" title="Quick Jump (Ctrl+K)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <span class="cmd-label">Jump…</span>
              <span class="kbd-chip">⌘K</span>
            </button>
            <button type="button" class="btn-secondary ${state.viewMode === 'hints' ? 'is-selected' : ''}" id="topbar-hints-btn" title="Quant Hints & Cheat Sheet" style="height:34px;${state.viewMode === 'hints' ? 'background:var(--accent-soft);border-color:var(--accent);color:var(--accent);' : ''}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2h6c0-.8.3-1.5 1-2A7 7 0 0 0 12 2z"/></svg>
              <span class="hide-xs">${state.viewMode === 'hints' ? 'Calculator' : 'Hints'}</span>
            </button>
            ${renderThemePicker()}
            <button type="button" class="btn-ghost" id="settings-btn" title="Passcode & Preferences">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09c-.658.003-1.25.396-1.51 1z"/></svg>
              <span class="hide-xs">Settings</span>
            </button>
            <button type="button" class="btn-secondary" id="lock-btn" title="Lock & clear session">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span class="hide-xs">Lock</span>
            </button>
          </div>
        </header>

        <main class="workspace">
          ${
            state.viewMode === 'hints'
              ? renderQuantHintsView({
                  search: state.hintSearch,
                  activeCategory: state.hintCategory,
                  converterVal: state.converterVal,
                  renderKatex,
                  escapeHtml,
                })
              : `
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

            <div class="keypad-grid ${gridClass}">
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
              ${
                state.inputMode === 'text'
                  ? `<input
                      id="problem-text-field"
                      class="plain-problem-input"
                      type="text"
                      value="${escapeHtml(state.currentLatex)}"
                      placeholder="Try: 3/4 of 150, 25% of 480, 200 increased by 15%, 0.75"
                      aria-label="Enter a math or Quant problem"
                    />`
                  : `<math-field
                      id="problem-field"
                      class="problem-field"
                      placeholder="Enter\\;a\\;problem"
                      smart-mode="false"
                      virtual-keyboard-mode="manual"
                    ></math-field>`
              }
              <button
                type="button"
                class="mode-toggle-btn ${state.inputMode === 'text' ? 'is-active' : ''}"
                id="input-mode-btn"
                title="${state.inputMode === 'text' ? 'Switch to Math Template Editor' : 'Switch to Plain Text (great for 3/4 of 150)'}"
              >${state.inputMode === 'text' ? 'Σ Math' : 'abc'}</button>
              <button type="button" class="clear-input-btn" id="clear-input-btn" title="Clear input" aria-label="Clear input">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <button type="button" class="go-btn" id="go-btn">
              <span>Go</span>
            </button>
          </section>

          <div class="input-helper">
            <span>Tip: Use <code>abc</code> mode to type <code>3/4 of 150</code> or <code>25% of 480</code> directly, or click any template above.</span>
            <span>Session-only • Nothing saved online</span>
          </div>

          ${state.activeTopicId === 'physics' ? renderPhysicsBuilder() : ''}

          <!-- Solution / Error Region -->
          <div id="output-region">
            ${
              state.error
                ? `<div class="error-card" role="alert"><strong>Could not solve that expression</strong>${escapeHtml(state.error)}</div>`
                : state.solution
                ? renderSolutionCard(state.solution)
                : ''
            }
          </div>

          <!-- Examples Card -->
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
          `
          }
        </main>
      </div>
    </div>

    ${state.settingsOpen ? renderSettingsModal() : ''}
    ${state.paletteOpen ? renderCommandPalette() : ''}
  `;

  bindAppEvents();
}

function getPaletteItems(query) {
  const q = String(query || '').trim().toLowerCase();
  const items = [
    { group: 'Navigate', id: 'nav:hints', label: 'Quant Hints & Cheat Sheet', sub: 'Fractions, %, Formulas', run: () => { state.viewMode = 'hints'; } },
    ...TOPICS.map((t) => ({
      group: 'Topics',
      id: `topic:${t.id}`,
      label: t.label,
      sub: 'Topic',
      run: () => {
        state.viewMode = 'calc';
        state.activeTopicId = t.id;
        state.showAllExamples = false;
      },
    })),
    { group: 'Quick Solve', id: 'solve:of', label: '3/4 of 150', sub: 'Fraction of value', run: () => { state.viewMode = 'calc'; state.inputMode = 'text'; state.forcedOp = ''; runSolve('3/4 of 150'); } },
    { group: 'Quick Solve', id: 'solve:roots', label: '√1764 + 13² − ∛2197', sub: 'Prime factorization steps', run: () => { state.viewMode = 'calc'; state.inputMode = 'math'; state.forcedOp = ''; runSolve('\\sqrt{1764}+13^2-\\sqrt[3]{2197}'); } },
    { group: 'Quick Solve', id: 'solve:quad', label: 'x² − x − 6 = 0', sub: 'Quadratic equation', run: () => { state.viewMode = 'calc'; state.inputMode = 'math'; state.forcedOp = ''; runSolve('x^2-x-6=0'); } },
    { group: 'Quick Solve', id: 'solve:ineq', label: '−x + 3 > 2x + 1', sub: 'Linear inequality', run: () => { state.viewMode = 'calc'; state.inputMode = 'math'; state.forcedOp = ''; runSolve('-x+3>2x+1'); } },
    ...THEMES.map((th) => ({
      group: 'Themes',
      id: `theme:${th.id}`,
      label: `Switch theme: ${th.label}`,
      sub: th.mode,
      run: () => { state.themeId = applyTheme(th.id); showToast(`Theme switched to ${th.label}`); },
    })),
  ];
  if (!q) return items;
  return items.filter(
    (it) =>
      it.label.toLowerCase().includes(q) ||
      it.sub.toLowerCase().includes(q) ||
      it.group.toLowerCase().includes(q)
  );
}

function renderCommandPalette() {
  const items = getPaletteItems(state.paletteQuery);
  const grouped = new Map();
  for (const it of items) {
    if (!grouped.has(it.group)) grouped.set(it.group, []);
    grouped.get(it.group).push(it);
  }
  const listHtml =
    items.length === 0
      ? `<div style="padding:26px;text-align:center;color:var(--text-muted);font-size:13px;">No matches for "${escapeHtml(state.paletteQuery)}"</div>`
      : [...grouped.entries()]
          .map(
            ([grp, list]) => `
            <div class="cmd-group-label">${escapeHtml(grp)}</div>
            ${list
              .map(
                (it) => `
              <button type="button" class="cmd-item" data-cmd-id="${escapeHtml(it.id)}">
                <span>${escapeHtml(it.label)}</span>
                <span class="cmd-item-sub">${escapeHtml(it.sub)}</span>
              </button>`
              )
              .join('')}`
          )
          .join('');

  return `
    <div class="cmd-backdrop" id="cmd-backdrop">
      <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Quick Jump Command Palette">
        <div class="cmd-input-row">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            id="cmd-input"
            class="cmd-input"
            type="text"
            value="${escapeHtml(state.paletteQuery)}"
            placeholder="Jump to a topic, Quant Hints, example, or theme…"
            autocomplete="off"
          />
          <span class="kbd-chip">Esc</span>
        </div>
        <div class="cmd-list" id="cmd-list">${listHtml}</div>
        <div class="cmd-footer">
          <span>Navigate quickly without leaving the keyboard</span>
          <span>Toggle anytime with <span class="kbd-chip">Ctrl+K</span></span>
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   NEW Solution Card — Reference Layout with Expandable Accordions & One-Step Mode
   ========================================================================== */

function getActionWord(sol) {
  if (sol.actionLabel) return sol.actionLabel;
  const cat = String(sol.category || '').toLowerCase();
  if (cat.includes('derivative')) return 'derivative';
  if (cat.includes('integral')) return 'integrate';
  if (cat.includes('limit')) return 'limit';
  if (cat.includes('factor')) return 'factor';
  if (cat.includes('expand')) return 'expand';
  if (cat.includes('eigenvalue')) return 'eigenvalues';
  if (cat.includes('eigenvector')) return 'eigenvectors';
  if (cat.includes('determinant')) return 'det';
  if (cat.includes('inverse')) return 'inverse';
  if (cat.includes('inequality')) return 'solve';
  if (cat.includes('equation')) return 'solve';
  return 'simplify';
}

function renderSolutionCard(sol) {
  const graphHtml = sol.plot ? renderCoordinateGraph(sol.plot) : '';
  const hasFlow = Array.isArray(sol.flow) && sol.flow.length > 0;
  const actionWord = getActionWord(sol);
  const accordionCount = hasFlow
    ? sol.flow.filter((item) => item.type === 'accordion').length
    : sol.steps.length;

  // Build step sequence for One-step-at-a-time mode
  const allItems = hasFlow ? sol.flow : sol.steps;
  const maxVisible = state.oneStepMode ? Math.min(state.visibleStepCount, allItems.length) : allItems.length;

  let bodyHtml = '';

  if (hasFlow) {
    let accIdx = 0;
    const parts = [];
    for (let i = 0; i < maxVisible; i++) {
      const item = sol.flow[i];
      if (item.type === 'expr') {
        parts.push(`<div class="flow-expr-line">${renderKatex(item.latex)}</div>`);
      } else if (item.type === 'accordion') {
        const idx = accIdx++;
        const isOpen = state.openAccordions.has(idx);
        parts.push(`
          <div class="step-accordion ${isOpen ? 'is-open' : ''}">
            <button type="button" class="step-accordion-trigger" data-acc-idx="${idx}" aria-expanded="${isOpen}">
              <div class="step-acc-left">
                <span class="step-acc-math">${renderKatex(item.headerLatex)}</span>
                ${item.rule ? `<span class="step-acc-badge">${escapeHtml(item.rule)}</span>` : ''}
              </div>
              <svg class="step-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            ${
              isOpen
                ? `<div class="step-accordion-panel">
                    ${item.substeps
                      .map(
                        (ss) => `
                      <div class="substep-block">
                        <div class="substep-caption">${escapeHtml(ss.text)}</div>
                        <div class="substep-formula">${renderKatex(ss.latex, false)}</div>
                      </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>
        `);
      } else if (item.type === 'equation') {
        parts.push(`<div class="flow-equation-line">${renderKatex(item.latex)}</div>`);
      } else if (item.type === 'caption') {
        parts.push(`<div class="flow-caption-line">${escapeHtml(item.text)}</div>`);
      } else if (item.type === 'result') {
        parts.push(`<div class="flow-result-line">${renderKatex(item.latex)}</div>`);
      }
    }
    bodyHtml = `<div class="accordion-stack">${parts.join('')}</div>`;
  } else {
    const parts = [];
    for (let i = 0; i < maxVisible; i++) {
      const step = sol.steps[i];
      const isOpen = state.openAccordions.has(i);
      parts.push(`
        <div class="step-accordion ${isOpen ? 'is-open' : ''}">
          <button type="button" class="step-accordion-trigger" data-acc-idx="${i}" aria-expanded="${isOpen}">
            <div class="step-acc-left">
              <div class="step-acc-title-wrap">
                <span class="step-acc-badge">Step ${i + 1}</span>
                <span class="step-acc-label">${escapeHtml(step.title)}</span>
              </div>
            </div>
            <svg class="step-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          ${
            isOpen
              ? `<div class="step-accordion-panel">
                  ${step.explanation ? `<div class="substep-caption">${escapeHtml(step.explanation)}</div>` : ''}
                  <div class="substep-formula">${renderKatex(step.latex, true)}</div>
                  ${
                    step.substeps && step.substeps.length
                      ? step.substeps
                          .map(
                            (ss) => `
                          <div class="substep-block">
                            <div class="substep-caption">${escapeHtml(ss.text)}</div>
                            <div class="substep-formula">${renderKatex(ss.latex, false)}</div>
                          </div>`
                          )
                          .join('')
                      : ''
                  }
                  ${step.note ? `<div class="step-note">${escapeHtml(step.note)}</div>` : ''}
                </div>`
              : ''
          }
        </div>
      `);
    }
    bodyHtml = `<div class="accordion-stack">${parts.join('')}</div>`;
  }

  return `
    <article class="solution-card" aria-label="Solution">
      <!-- Top Summary (matches reference layout) -->
      <div class="sol-summary">
        <div class="sol-top-row">
          <div class="sol-problem-line">
            <span class="sol-action-word">${escapeHtml(actionWord)}</span>
            <span>${renderKatex(sol.problemLatex, false)}</span>
          </div>
          <div class="sol-icon-actions">
            ${
              sol.verifyLatex
                ? `<button type="button" class="icon-action-btn" id="jump-verify-btn" title="Jump to verification">
                     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="M8.5 11.5l1.8 1.8 3.7-3.7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                   </button>`
                : ''
            }
            <button type="button" class="icon-action-btn" id="copy-latex-btn" title="Copy LaTeX answer" aria-label="Copy LaTeX answer">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>
        </div>

        <div class="sol-label">Solution</div>
        <div class="sol-answer-value">${renderKatex(sol.answerLatex, false)}</div>
        ${sol.approx ? `<div class="sol-approx">Decimal: <strong>${escapeHtml(sol.approx)}</strong></div>` : ''}
      </div>

      <!-- Dashed Divider + Hide Steps / Show Steps Pill -->
      <div class="steps-divider-row">
        <button type="button" class="steps-toggle-pill ${state.stepsVisible ? '' : 'is-collapsed'}" id="toggle-steps-btn" aria-expanded="${state.stepsVisible}">
          <span>${state.stepsVisible ? 'Hide Steps' : 'Show Steps'}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
        </button>
      </div>

      <!-- Expanded Solution Steps Body (100% free & unlocked) -->
      ${
        state.stepsVisible
          ? `<div class="sol-steps-body">
              <div class="sol-steps-header">
                <h2 class="sol-steps-title">Solution steps</h2>
                <div class="sol-steps-controls">
                  <label class="toggle-control" for="one-step-toggle">
                    <input type="checkbox" id="one-step-toggle" ${state.oneStepMode ? 'checked' : ''} />
                    <span class="toggle-switch"></span>
                    <span>One step at a time</span>
                  </label>
                </div>
              </div>

              <div class="sol-utility-bar">
                <button type="button" class="btn-secondary" id="expand-all-btn" style="height:30px;font-size:12px;">
                  ${state.openAccordions.size >= accordionCount ? 'Collapse All' : 'Expand All'}
                </button>
                <button type="button" class="btn-secondary" id="copy-steps-btn" style="height:30px;font-size:12px;">
                  Copy All Steps
                </button>
                <span style="font-size:12px;color:var(--text-muted);margin-left:auto;">${escapeHtml(sol.category || '')}</span>
              </div>

              ${bodyHtml}

              ${
                state.oneStepMode
                  ? `<div class="step-pager">
                      <span class="step-progress">Showing step ${maxVisible} of ${allItems.length}</span>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button type="button" class="btn-secondary" id="prev-step-btn" ${maxVisible <= 1 ? 'disabled style="opacity:0.45;"' : ''}>← Previous</button>
                        ${
                          maxVisible < allItems.length
                            ? `<button type="button" class="btn-primary" id="next-step-btn" style="width:auto;height:36px;padding:0 16px;font-size:13px;">Next Step →</button>`
                            : `<button type="button" class="btn-secondary" id="show-all-steps-btn">Show All</button>`
                        }
                      </div>
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      ${
        sol.verifyLatex
          ? `<div class="verify-box" id="verify-box">
              <strong>✓ Verification</strong>
              <div>${renderKatex(sol.verifyLatex, false)}</div>
            </div>`
          : ''
      }

      ${graphHtml}
    </article>
  `;
}

function renderPhysicsBuilder() {
  const pf = PHYSICS_FORMULAS.find((f) => f.id === state.activePhysicsId) || PHYSICS_FORMULAS[0];
  const vals = state.physicsValues[pf.id];

  return `
    <section class="physics-card" aria-label="Physics formula templates">
      <h2 style="margin:0;font-size:15px;font-weight:700;">Physics Formula Templates</h2>
      <p style="margin:2px 0 0;font-size:12.5px;color:var(--text-secondary);">Pick a formula, enter your values, and see every substitution step.</p>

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

function renderSettingsModal() {
  return `
    <div class="modal-backdrop" id="settings-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Settings">
        <div class="modal-header">
          <h2 class="modal-title">Access &amp; Preferences</h2>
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
          <strong>Privacy Mode:</strong> Session-only. No calculations or history are saved to local storage or sent to any server (only your selected color theme is remembered on this browser). Clicking <strong>Lock</strong> wipes your session immediately.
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
  bindThemePicker(() => renderApp());

  const mf = document.getElementById('problem-field');
  const tf = document.getElementById('problem-text-field');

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

  if (tf) {
    tf.addEventListener('input', () => {
      state.currentLatex = tf.value;
    });
    tf.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runSolve();
      }
    });
  }

  document.getElementById('input-mode-btn')?.addEventListener('click', () => {
    state.inputMode = state.inputMode === 'math' ? 'text' : 'math';
    renderApp();
    if (state.inputMode === 'text') document.getElementById('problem-text-field')?.focus();
    else document.getElementById('problem-field')?.focus();
  });

  // Hamburger toggle: Desktop = collapse/expand icon rail | Mobile = open/close drawer
  const closeSidebar = () => {
    state.sidebarOpen = false;
    renderApp();
  };
  document.getElementById('menu-btn')?.addEventListener('click', () => {
    if (window.innerWidth > 820) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try { localStorage.setItem(RAIL_STORAGE_KEY, state.sidebarCollapsed ? '1' : '0'); } catch {}
    } else {
      state.sidebarOpen = !state.sidebarOpen;
    }
    renderApp();
  });
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', closeSidebar);

  // Command Palette (Ctrl+K / ⌘K)
  document.getElementById('cmd-trigger-btn')?.addEventListener('click', () => {
    state.paletteOpen = true;
    state.paletteQuery = '';
    state.seeAllOpen = false;
    state.themeMenuOpen = false;
    renderApp();
    document.getElementById('cmd-input')?.focus();
  });
  document.getElementById('cmd-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'cmd-backdrop') {
      state.paletteOpen = false;
      renderApp();
    }
  });
  document.getElementById('cmd-input')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    state.paletteQuery = e.target.value;
    renderApp();
    const inp = document.getElementById('cmd-input');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(pos, pos); } catch {}
    }
  });
  document.querySelectorAll('[data-cmd-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = getPaletteItems(state.paletteQuery).find((it) => it.id === btn.dataset.cmdId);
      state.paletteOpen = false;
      state.paletteQuery = '';
      if (target) {
        target.run();
      }
      renderApp();
    });
  });

  // Topics -> always switch back to Calculator view
  document.querySelectorAll('[data-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.viewMode = 'calc';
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

  // Quant Hints view navigation
  document.getElementById('sidebar-hints-btn')?.addEventListener('click', () => {
    state.viewMode = 'hints';
    state.sidebarOpen = false;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('topbar-hints-btn')?.addEventListener('click', () => {
    state.viewMode = state.viewMode === 'hints' ? 'calc' : 'hints';
    state.sidebarOpen = false;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('back-to-calc-btn')?.addEventListener('click', () => {
    state.viewMode = 'calc';
    renderApp();
  });

  // Quant Hints live converter (in-place DOM update so cursor never jumps)
  document.getElementById('quant-conv-input')?.addEventListener('input', (e) => {
    state.converterVal = e.target.value;
    const conv = computeLiveConversion(state.converterVal);
    const fEl = document.getElementById('conv-out-frac');
    const dEl = document.getElementById('conv-out-dec');
    const pEl = document.getElementById('conv-out-pct');
    const tryBtn = document.getElementById('conv-try-btn');
    if (fEl) fEl.textContent = conv ? conv.frac : '—';
    if (dEl) dEl.textContent = conv ? conv.dec : '—';
    if (pEl) pEl.textContent = conv ? conv.pct : '—';
    if (tryBtn && conv && conv.tryExpr) {
      tryBtn.dataset.tryExpr = conv.tryExpr;
      tryBtn.textContent = `Try "${conv.tryExpr}" →`;
    }
  });

  // Quant Hints search (preserves focus + cursor position)
  document.getElementById('hints-search-input')?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    state.hintSearch = e.target.value;
    renderApp();
    const nextInp = document.getElementById('hints-search-input');
    if (nextInp) {
      nextInp.focus();
      try { nextInp.setSelectionRange(pos, pos); } catch {}
    }
  });

  // Quant Hints category pills
  document.querySelectorAll('[data-hint-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.hintCategory = btn.dataset.hintCat;
      renderApp();
    });
  });

  // Quant Hints "Try ..." buttons jump straight into calculator & solve
  document.querySelectorAll('[data-try-expr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expr = btn.dataset.tryExpr;
      if (!expr) return;
      state.viewMode = 'calc';
      state.forcedOp = '';
      state.inputMode = expr.includes('\\') ? 'math' : 'text';
      state.currentLatex = expr;
      runSolve(expr);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Full pad toggle
  document.getElementById('full-pad-toggle')?.addEventListener('change', (e) => {
    state.fullPad = e.target.checked;
    renderApp();
  });

  // Keypad tabs
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTabId = btn.dataset.tab;
      renderApp();
    });
  });

  // Template keys (auto-switch to Math mode if clicked while in Plain Text mode)
  const insertTemplate = (insertStr, op) => {
    if (state.inputMode === 'text') {
      state.inputMode = 'math';
      if (op) state.forcedOp = op;
      renderApp();
      const nextMf = document.getElementById('problem-field');
      if (nextMf) {
        nextMf.executeCommand(['insert', insertStr, { selectionMode: 'placeholder' }]);
        state.currentLatex = nextMf.value;
        nextMf.focus();
      }
      return;
    }
    if (!mf) return;
    if (op) state.forcedOp = op;
    mf.executeCommand(['insert', insertStr, { selectionMode: 'placeholder' }]);
    state.currentLatex = mf.value;
    mf.focus();
  };

  const tab = getActiveTab();
  document.querySelectorAll('[data-key-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = tab.keys[Number(btn.dataset.keyIndex)];
      if (!k) return;
      if (k.action === 'backspace') {
        if (mf) { mf.executeCommand('deleteBackward'); state.currentLatex = mf.value; mf.focus(); }
        else if (tf) { tf.value = tf.value.slice(0, -1); state.currentLatex = tf.value; tf.focus(); }
      } else if (k.action === 'clear') {
        state.currentLatex = '';
        if (mf) { mf.value = ''; mf.focus(); }
        if (tf) { tf.value = ''; tf.focus(); }
      } else if (k.action === 'left' && mf) {
        mf.executeCommand('moveToPreviousChar');
        mf.focus();
      } else if (k.action === 'right' && mf) {
        mf.executeCommand('moveToNextChar');
        mf.focus();
      } else if (k.insert) {
        insertTemplate(k.insert, k.op);
      }
    });
  });

  document.querySelectorAll('[data-extra-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = tab.extra && tab.extra[Number(btn.dataset.extraIndex)];
      if (!k) return;
      insertTemplate(k.insert, k.op);
    });
  });

  // Quick Actions & See All dropdown
  document.querySelectorAll('[data-op]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.op;
      state.forcedOp = state.forcedOp === op ? '' : op;
      state.seeAllOpen = false;
      if (state.currentLatex.trim()) {
        runSolve(state.currentLatex);
      } else {
        renderApp();
        (document.getElementById('problem-field') || document.getElementById('problem-text-field'))?.focus();
      }
    });
  });

  document.getElementById('see-all-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.seeAllOpen = !state.seeAllOpen;
    state.themeMenuOpen = false;
    renderApp();
  });

  document.getElementById('clear-op-btn')?.addEventListener('click', () => {
    state.forcedOp = '';
    renderApp();
  });

  document.getElementById('clear-input-btn')?.addEventListener('click', () => {
    state.currentLatex = '';
    state.error = '';
    if (mf) { mf.value = ''; mf.focus(); }
    if (tf) { tf.value = ''; tf.focus(); }
  });

  document.getElementById('go-btn')?.addEventListener('click', () => runSolve());

  // Solution Steps interactive controls
  document.getElementById('toggle-steps-btn')?.addEventListener('click', () => {
    state.stepsVisible = !state.stepsVisible;
    renderApp();
  });

  document.getElementById('one-step-toggle')?.addEventListener('change', (e) => {
    state.oneStepMode = e.target.checked;
    if (state.oneStepMode) state.visibleStepCount = 1;
    renderApp();
  });

  document.getElementById('prev-step-btn')?.addEventListener('click', () => {
    state.visibleStepCount = Math.max(1, state.visibleStepCount - 1);
    renderApp();
  });

  document.getElementById('next-step-btn')?.addEventListener('click', () => {
    const sol = state.solution;
    const total = sol && sol.flow && sol.flow.length ? sol.flow.length : sol ? sol.steps.length : 1;
    state.visibleStepCount = Math.min(total, state.visibleStepCount + 1);
    // Auto-open the newly revealed accordion step
    if (sol && sol.flow && sol.flow.length) {
      let accCount = 0;
      for (let i = 0; i < state.visibleStepCount; i++) {
        if (sol.flow[i].type === 'accordion') accCount++;
      }
      if (accCount > 0) state.openAccordions.add(accCount - 1);
    } else {
      state.openAccordions.add(state.visibleStepCount - 1);
    }
    renderApp();
  });

  document.getElementById('show-all-steps-btn')?.addEventListener('click', () => {
    state.oneStepMode = false;
    renderApp();
  });

  document.querySelectorAll('[data-acc-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.accIdx);
      if (state.openAccordions.has(idx)) state.openAccordions.delete(idx);
      else state.openAccordions.add(idx);
      renderApp();
    });
  });

  document.getElementById('expand-all-btn')?.addEventListener('click', () => {
    const sol = state.solution;
    if (!sol) return;
    const count =
      sol.flow && sol.flow.length
        ? sol.flow.filter((item) => item.type === 'accordion').length
        : sol.steps.length;
    if (state.openAccordions.size >= count) {
      state.openAccordions.clear();
    } else {
      state.openAccordions = new Set(Array.from({ length: count }, (_, i) => i));
    }
    renderApp();
  });

  document.getElementById('jump-verify-btn')?.addEventListener('click', () => {
    document.getElementById('verify-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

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
      state.currentLatex = ex.latex;
      state.forcedOp = ex.op === 'solve' || ex.op === 'simplify' || ex.op === 'inequality' ? '' : ex.op;
      runSolve(ex.latex);
    });
  });

  document.getElementById('show-more-btn')?.addEventListener('click', () => {
    state.showAllExamples = !state.showAllExamples;
    renderApp();
  });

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

  document.getElementById('clear-session-btn')?.addEventListener('click', () => {
    state.sessionHistory = [];
    renderApp();
  });

  // Copy buttons
  document.getElementById('copy-latex-btn')?.addEventListener('click', async () => {
    if (!state.solution) return;
    try {
      await navigator.clipboard.writeText(state.solution.answerLatex);
      showToast('LaTeX answer copied!');
    } catch {
      showToast('Copy failed — select manually');
    }
  });

  document.getElementById('copy-steps-btn')?.addEventListener('click', async () => {
    if (!state.solution) return;
    const lines = [
      `Problem: ${state.solution.problemLatex}`,
      `Solution: ${state.solution.answerLatex}`,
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

  // Physics builder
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
  document.getElementById('phys-solve-btn')?.addEventListener('click', solveActivePhysics);

  // Lock & Settings
  document.getElementById('lock-btn')?.addEventListener('click', () => {
    state.unlocked = false;
    state.solution = null;
    state.error = '';
    state.currentLatex = '';
    state.forcedOp = '';
    state.sessionHistory = [];
    state.themeMenuOpen = false;
    state.seeAllOpen = false;
    renderLockScreen();
  });

  document.getElementById('settings-btn')?.addEventListener('click', () => {
    state.settingsOpen = true;
    state.themeMenuOpen = false;
    renderApp();
  });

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

function resetSolutionViewState(result) {
  state.stepsVisible = true;
  state.visibleStepCount = result && result.flow ? Math.min(2, result.flow.length) : 1;
  // Open first accordion by default (matches screenshot cleanly with zero blur/paywall)
  state.openAccordions = new Set([0]);
}

function runSolve(explicitLatex = null) {
  const mf = document.getElementById('problem-field');
  const tf = document.getElementById('problem-text-field');
  const raw =
    typeof explicitLatex === 'string'
      ? explicitLatex
      : tf
      ? tf.value
      : mf
      ? mf.value
      : state.currentLatex;
  state.currentLatex = raw;
  if (mf && mf.value !== raw) {
    mf.value = raw;
  }
  if (tf && tf.value !== raw) {
    tf.value = raw;
  }
  state.error = '';

  try {
    const result = solveProblem(raw, state.forcedOp);
    state.solution = result;
    resetSolutionViewState(result);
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
  const sol = {
    actionLabel: 'solve',
    category: `Physics • ${pf.name}`,
    problemLatex: pf.formulaLatex,
    answerLatex: `${pf.solveLabel} = ${Number.isInteger(out.result) ? out.result : Number(out.result.toFixed(4))}\\text{ ${pf.unit}}`,
    steps: out.steps,
  };
  state.solution = sol;
  resetSolutionViewState(sol);
  renderApp();
  document.getElementById('output-region')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ==========================================================================
   Boot
   ========================================================================== */

renderLockScreen();
