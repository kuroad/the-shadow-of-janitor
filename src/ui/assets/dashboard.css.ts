export const DASHBOARD_CSS = `
:root {
  /* Firefly (HSR) Inspired Palette — Emerald Bioluminescence + Warm Amber + Nocturnal Slate */
  --bg-page-light: #f3f7f5;
  --bg-page-dark: #0b0f12;
  --bg-surface-light: #ffffff;
  --bg-surface-dark: #11171b;
  --bg-muted-light: #e7efe9;
  --bg-muted-dark: #172026;
  --text-main-light: #101815;
  --text-main-dark: #edf5f1;
  --text-muted-light: #4a5d55;
  --text-muted-dark: #8fa69d;
  --border-light: #c6d6ce;
  --border-dark: #23322c;

  --brand-light: #047857;
  --brand-dark: #2ee59d;
  --brand-hover-light: #065f46;
  --brand-hover-dark: #52f0b2;
  --brand-text-light: #ffffff;
  --brand-text-dark: #06140e;

  --ok-light: #059669;
  --ok-dark: #34d399;
  --warn-light: #b45309;
  --warn-dark: #f5c451;
  --danger-light: #dc2626;
  --danger-dark: #f87171;

  --bg-page: var(--bg-page-light);
  --bg-surface: var(--bg-surface-light);
  --bg-muted: var(--bg-muted-light);
  --text-main: var(--text-main-light);
  --text-muted: var(--text-muted-light);
  --border: var(--border-light);
  --brand: var(--brand-light);
  --brand-hover: var(--brand-hover-light);
  --brand-text: var(--brand-text-light);
  --ok: var(--ok-light);
  --warn: var(--warn-light);
  --danger: var(--danger-light);

  @media (prefers-color-scheme: dark) {
    --bg-page: var(--bg-page-dark);
    --bg-surface: var(--bg-surface-dark);
    --bg-muted: var(--bg-muted-dark);
    --text-main: var(--text-main-dark);
    --text-muted: var(--text-muted-dark);
    --border: var(--border-dark);
    --brand: var(--brand-dark);
    --brand-hover: var(--brand-hover-dark);
    --brand-text: var(--brand-text-dark);
    --ok: var(--ok-dark);
    --warn: var(--warn-dark);
    --danger: var(--danger-dark);
  }

  @supports (color: light-dark(white, black)) {
    --bg-page: light-dark(var(--bg-page-light), var(--bg-page-dark));
    --bg-surface: light-dark(var(--bg-surface-light), var(--bg-surface-dark));
    --bg-muted: light-dark(var(--bg-muted-light), var(--bg-muted-dark));
    --text-main: light-dark(var(--text-main-light), var(--text-main-dark));
    --text-muted: light-dark(var(--text-muted-light), var(--text-muted-dark));
    --border: light-dark(var(--border-light), var(--border-dark));
    --brand: light-dark(var(--brand-light), var(--brand-dark));
    --brand-hover: light-dark(var(--brand-hover-light), var(--brand-hover-dark));
    --brand-text: light-dark(var(--brand-text-light), var(--brand-text-dark));
    --ok: light-dark(var(--ok-light), var(--ok-dark));
    --warn: light-dark(var(--warn-light), var(--warn-dark));
    --danger: light-dark(var(--danger-light), var(--danger-dark));
  }

  color-scheme: light dark;
  accent-color: var(--brand);
  scrollbar-color: var(--border) transparent;
  scrollbar-width: thin;

  &:has(> head > meta[name="color-scheme"][content="dark"]) {
    color-scheme: dark;
  }
  &:has(> head > meta[name="color-scheme"][content="light"]) {
    color-scheme: light;
  }
}

* { box-sizing: border-box; }

::selection {
  background: color-mix(in srgb, var(--brand) 28%, transparent);
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: "Mona Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  background: var(--bg-page);
  color: var(--text-main);
  line-height: 1.55;
  border-top: 3px solid var(--brand);
}

:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

/* App Shell: Side Panel + Top Panel + Main View */
.app-shell {
  display: grid;
  grid-template-columns: 250px 1fr;
  min-height: calc(100vh - 3px);
}

.side-panel {
  background: var(--bg-surface);
  border-right: 1px solid var(--border);
  padding: 1.15rem 1rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.5rem;
}

.side-brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  text-decoration: none;
  color: var(--text-main);
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.side-brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.3rem;
  border: 1px solid var(--border);
  background: var(--bg-page);
  color: var(--brand);
}

.side-brand-title {
  font-family: "Oswald", sans-serif;
  font-size: 1.05rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  line-height: 1.15;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-top: 1rem;
}

.nav-item {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
  padding: 0.55rem 0.75rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.86rem;
  font-weight: 600;
}

.nav-item:hover {
  background: var(--bg-muted);
  color: var(--text-main);
  border-color: var(--border);
}

.nav-item[aria-current="page"] {
  background: color-mix(in srgb, var(--brand) 12%, var(--bg-surface));
  color: var(--brand);
  border-color: var(--brand);
}

.side-footer {
  border-top: 1px solid var(--border);
  padding-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.main-area {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.top-panel {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  padding: 0.9rem 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
}

.top-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
}

.top-title {
  margin: 0;
  font-family: "Oswald", sans-serif;
  font-size: 1.3rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.view-container {
  padding: 1.25rem 1.5rem;
  flex: 1;
}

@media (max-width: 960px) {
  .app-shell {
    grid-template-columns: 1fr;
  }
  .side-panel {
    border-right: none;
    border-bottom: 1px solid var(--border);
    padding: 0.85rem 1rem;
    gap: 0.75rem;
  }
  .side-nav {
    flex-direction: row;
    flex-wrap: wrap;
    margin-top: 0.5rem;
  }
  .nav-item {
    width: auto;
  }
  .side-footer {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    padding-top: 0.75rem;
  }
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.18rem 0.55rem;
  border-radius: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
  border: 1px solid var(--border);
  background: var(--bg-page);
}

.badge-ok { color: var(--ok); border-color: var(--ok); }
.badge-warn { color: var(--warn); border-color: var(--warn); }
.badge-user { color: var(--brand); border-color: var(--brand); }
.badge-assistant { color: var(--warn); border-color: var(--warn); }

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

button, .btn {
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  min-height: 36px;
  padding: 0.4rem 0.85rem;
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-main);
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

button:hover, .btn:hover {
  background: var(--bg-muted);
  border-color: var(--brand);
}
button:disabled { opacity: 0.6; cursor: not-allowed; }

button.primary {
  background: var(--brand);
  color: var(--brand-text);
  border-color: var(--brand);
}

button.primary:hover {
  background: var(--brand-hover);
  border-color: var(--brand-hover);
}

button.danger {
  color: var(--danger);
  border-color: var(--danger);
}

button.danger:hover {
  background: color-mix(in srgb, var(--danger) 12%, var(--bg-surface));
}

@media (prefers-reduced-motion: reduce) {
  button, .btn { transition: none; }
}

.card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 2px;
  padding: 1rem 1.25rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.9rem;
  margin-bottom: 1.15rem;
}

@media (max-width: 1080px) {
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 540px) {
  .stats-grid { grid-template-columns: 1fr; }
}

.stat-label {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.stat-value {
  font-family: "Oswald", sans-serif;
  font-size: 1.6rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  margin-top: 0.15rem;
}

.stat-sub {
  font-size: 0.76rem;
  color: var(--text-muted);
  margin-top: 0.15rem;
}

.workspace {
  display: grid;
  grid-template-columns: 330px 1fr;
  gap: 1.15rem;
  align-items: stretch;
}

@media (max-width: 960px) {
  .workspace { grid-template-columns: 1fr; }
}

.sidebar-card, .timeline-card {
  display: flex;
  flex-direction: column;
  min-height: 520px;
  max-height: 70vh;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  overflow-y: auto;
  margin-top: 0.75rem;
  padding-right: 0.2rem;
  flex: 1;
}

.session-item {
  text-align: left;
  width: 100%;
  display: block;
  white-space: normal;
  padding: 0.75rem 0.85rem;
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--bg-page);
}

.session-item[aria-current="true"] {
  border-color: var(--brand);
  background: color-mix(in srgb, var(--brand) 10%, var(--bg-surface));
}

.session-title-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.session-name {
  font-weight: 700;
  font-size: 0.92rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-id-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.7rem;
  color: var(--text-muted);
  flex-shrink: 0;
}

.session-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.4rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  margin-top: 0.35rem;
}

.session-meta span { white-space: nowrap; }

progress {
  width: 100%;
  height: 0.38rem;
  margin-top: 0.45rem;
}

.timeline-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid var(--border);
  margin-bottom: 0.95rem;
}

#timeline-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

#timeline-view[hidden] { display: none; }

.messages-scroll {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  overflow-y: auto;
  padding-right: 0.35rem;
  flex: 1;
}

.msg {
  padding: 0.95rem 1.15rem;
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--bg-page);
}

.msg.user {
  background: color-mix(in srgb, var(--brand) 6%, var(--bg-page));
}

.msg.inactive {
  opacity: 0.62;
  border-style: dashed;
}

.msg-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  margin-bottom: 0.5rem;
}

.msg-body {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 0.93rem;
  line-height: 1.65;
  max-width: 72ch;
}

.cutoff-banner {
  text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--warn);
  border: 1px dashed var(--warn);
  background: color-mix(in srgb, var(--warn) 8%, var(--bg-page));
  border-radius: 2px;
  padding: 0.5rem 0.75rem;
}

.empty-state {
  text-align: center;
  padding: 3rem 1.25rem;
  color: var(--text-muted);
  margin: auto 0;
}

.panel-grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 1.15rem;
  align-items: start;
}

.guide-steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
}

.guide-step {
  background: var(--bg-muted);
  border: 1px solid var(--border);
  padding: 1rem;
  border-radius: 2px;
  font-size: 0.9rem;
}

.guide-step strong {
  display: block;
  margin-bottom: 0.35rem;
  color: var(--brand);
}

.mono-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: 2px;
  padding: 0.45rem 0.65rem;
  margin-top: 0.5rem;
}

.mono-url {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.8rem;
  word-break: break-all;
  min-width: 0;
}

/* Native Dialog Rules (modern-web-guidance) */
dialog[open] {
  border: 1px solid var(--brand);
  border-radius: 2px;
  background: var(--bg-surface);
  color: var(--text-main);
  padding: 1.25rem 1.5rem;
  max-width: 480px;
  width: calc(100% - 2rem);
}

dialog:modal { overscroll-behavior: contain; }

dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgb(0 0 0 / 0.55);
  backdrop-filter: blur(3px);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 1.25rem;
}

/* Form validation after interaction (modern-web-guidance) */
.field { margin-bottom: 1rem; }

.field label {
  display: block;
  font-weight: 600;
  font-size: 0.875rem;
}

.hint {
  display: block;
  color: var(--text-muted);
  font-size: 0.8rem;
  margin: 0.15rem 0 0.35rem;
}

input[type="text"], input[type="password"], select {
  width: 100%;
  padding: 0.5rem 0.65rem;
  border-radius: 2px;
  border: 1px solid var(--border);
  background: var(--bg-page);
  color: var(--text-main);
  font: inherit;
}

.error-msg {
  display: none;
  color: var(--danger);
  font-size: 0.8rem;
  margin-top: 0.25rem;
}

:is(:user-invalid, .user-invalid-fallback) { border-color: var(--danger); }
:is(:user-invalid, .user-invalid-fallback) + .error-msg { display: block; }
input:user-valid { border-color: var(--ok); }

/* Persistent Toast Notifications */
#toast-region {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  z-index: 100;
  max-width: 340px;
}

.toast-item {
  position: static;
  margin: 0;
  border: 1px solid var(--brand);
  border-radius: 2px;
  background: var(--bg-surface);
  color: var(--text-main);
  padding: 0.75rem 0.9rem;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.85rem;
}

.toast-item:is(:popover-open, .\:popover-open) { display: flex; }

.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}
`
