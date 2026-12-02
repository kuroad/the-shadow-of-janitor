export function renderDashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <script>
    try {
      const saved = localStorage.getItem("color-scheme");
      if (saved === "light" || saved === "dark") {
        document.querySelector('meta[name="color-scheme"]').content = saved;
      }
    } catch {}
  </script>
  <title>The Shadow of Janitor — Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400;500;600;700&family=Oswald:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/dashboard.css">
</head>
<body>
  <div class="app-shell">
    <!-- Static Side Navigation Panel -->
    <aside class="side-panel" aria-label="Main Sidebar">
      <div>
        <a href="/" class="side-brand" aria-label="Back to Landing Page">
          <span class="side-brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 6H19M12 6V18M8 18H16" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
              <circle cx="12" cy="12" r="2.2" fill="var(--warn)"/>
            </svg>
          </span>
          <span class="side-brand-title">The Shadow of Janitor</span>
        </a>

        <nav class="side-nav" aria-label="Dashboard Sections">
          <button type="button" class="nav-item" data-view="sessions" aria-current="page">
            Sessions &amp; Timeline
          </button>
          <button type="button" class="nav-item" data-view="key-builder" aria-current="false">
            API Key Builder
          </button>
          <button type="button" class="nav-item" data-view="tunnel" aria-current="false">
            Cloudflared Tunnel
          </button>
          <button type="button" class="nav-item" data-view="guide" aria-current="false">
            Quick Setup Guide
          </button>
        </nav>
      </div>

      <div class="side-footer">
        <div class="field" style="margin-bottom:0;">
          <label for="theme-select" class="stat-label">Color Theme</label>
          <select id="theme-select" style="margin-top:0.35rem;">
            <option value="light dark">System Default</option>
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
          </select>
        </div>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <span id="status-badge" class="badge badge-ok">Loading...</span>
          <span id="env-badge" class="badge">...</span>
        </div>
      </div>
    </aside>

    <!-- Main Content Area with Top Panel -->
    <div class="main-area">
      <header class="top-panel">
        <div class="top-title-group">
          <h1 id="active-view-title" class="top-title">Sessions &amp; Timeline</h1>
        </div>
        <div class="actions">
          <button type="button" id="seed-demo-btn" hidden>Create Demo Session</button>
          <button type="button" id="refresh-btn" class="primary">Refresh</button>
        </div>
      </header>

      <div class="view-container">
        <!-- View 1: Dynamic Sessions & Timeline -->
        <div data-view-panel="sessions">
          <section class="stats-grid" aria-label="Session Metrics">
            <div class="card">
              <div class="stat-label">Total Sessions</div>
              <div id="stat-sessions" class="stat-value">0</div>
              <div class="stat-sub">Stored in local SQLite</div>
            </div>
            <div class="card">
              <div class="stat-label">Active Messages</div>
              <div id="stat-messages" class="stat-value">0</div>
              <div id="stat-messages-sub" class="stat-sub">Select a chat session</div>
            </div>
            <div class="card">
              <div class="stat-label">Estimated Tokens</div>
              <div id="stat-tokens" class="stat-value">0</div>
              <div id="stat-tokens-sub" class="stat-sub">Selected chat history</div>
            </div>
            <div class="card">
              <div class="stat-label">Active Upstream</div>
              <div id="stat-upstream" class="stat-value" style="font-size:0.95rem; word-break:break-all; font-family:ui-monospace, monospace; margin-top:0.4rem;">-</div>
              <div class="stat-sub">OpenAI-compatible target</div>
            </div>
          </section>

          <main class="workspace">
            <aside class="card sidebar-card" aria-label="Chat Sessions">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-family:'Oswald', sans-serif; text-transform:uppercase; letter-spacing:0.03em;">Chat Sessions</strong>
                <span id="session-count-label" class="stat-label">0 sessions</span>
              </div>
              <div class="field" style="margin-top:0.65rem; margin-bottom:0;">
                <label for="session-search" class="visually-hidden">Search sessions</label>
                <input id="session-search" type="text" placeholder="Search by API key name or ID...">
              </div>
              <div id="session-list" class="session-list">
                <div class="empty-state">No sessions recorded yet.</div>
              </div>
            </aside>

            <section class="card timeline-card" aria-label="Conversation Timeline">
              <div id="timeline-empty" class="empty-state">
                Select a chat session on the left to inspect its full history, export backups, or restore previous swiped replies.
              </div>

              <div id="timeline-view" hidden>
                <div class="timeline-header">
                  <div>
                    <strong id="active-session-title" style="font-size:1.05rem;">Session</strong>
                    <div id="active-session-meta" class="stat-label" style="margin-top:0.15rem;"></div>
                  </div>
                  <div class="actions">
                    <label style="display:inline-flex; align-items:center; gap:0.35rem; font-size:0.82rem; cursor:pointer;">
                      <input type="checkbox" id="toggle-inactive"> Show swiped/old
                    </label>
                    <button type="button" id="scroll-latest-btn">Latest</button>
                    <a id="export-md-link" class="btn" href="#">Export .md</a>
                    <a id="export-json-link" class="btn" href="#">Export .json</a>
                    <button type="button" id="delete-session-btn" class="danger">Delete</button>
                  </div>
                </div>

                <div id="messages-container" class="messages-scroll"></div>
              </div>
            </section>
          </main>
        </div>

        <!-- View 2: Dedicated API Key Builder Panel -->
        <section data-view-panel="key-builder" hidden>
          <div class="panel-grid-2">
            <div class="card">
              <h2 style="margin-top:0; font-family:'Oswald', sans-serif; text-transform:uppercase;">Compound API Key Builder</h2>
              <p class="hint" style="margin-bottom:1.25rem;">
                Format your JanitorAI API key as <code>api-key-identifier::api-key-provider</code> so each character keeps an isolated Shadow History without saving provider secrets in the database.
              </p>

              <form id="key-helper-form" novalidate>
                <div class="field">
                  <label for="session-label-input">API Key Identifier (Session Name)</label>
                  <span id="session-label-hint" class="hint">2–32 characters: letters, numbers, hyphens (-), or underscores (_).</span>
                  <input
                    id="session-label-input"
                    type="text"
                    required
                    minlength="2"
                    pattern="[a-zA-Z0-9_-]{2,32}"
                    placeholder="e.g. miyuki-rp"
                    aria-describedby="session-label-hint"
                    data-error="session-label-error"
                  >
                  <div id="session-label-error" class="error-msg">
                    <span role="img" aria-label="Error">❌</span> Use 2–32 characters (letters, numbers, - or _ only).
                  </div>
                </div>

                <div class="field">
                  <label for="real-key-input">Provider API Key (DeepSeek / OpenRouter / Custom)</label>
                  <span id="real-key-hint" class="hint">Processed locally in your browser only; never sent to external servers.</span>
                  <input
                    id="real-key-input"
                    type="password"
                    required
                    minlength="6"
                    placeholder="sk-..."
                    aria-describedby="real-key-hint"
                    data-error="real-key-error"
                  >
                  <div id="real-key-error" class="error-msg">
                    <span role="img" aria-label="Error">❌</span> Enter an API key with at least 6 characters.
                  </div>
                </div>

                <div class="actions">
                  <button type="submit" class="primary">Build &amp; Copy API Key</button>
                  <button type="button" id="toggle-key-visibility-btn">Show</button>
                </div>
              </form>
            </div>

            <div class="card">
              <h2 style="margin-top:0; font-family:'Oswald', sans-serif; text-transform:uppercase;">Live Format Preview</h2>
              <p class="hint">Paste the generated string into JanitorAI's <strong>API Key</strong> field:</p>
              <div class="mono-box">
                <span id="key-builder-preview" class="mono-url">api-key-identifier::api-key-provider</span>
              </div>
              <div style="margin-top:1.25rem; font-size:0.88rem; color:var(--text-muted);">
                <strong>How it works:</strong>
                <ul style="padding-left:1.25rem; margin:0.4rem 0 0;">
                  <li>Left side (<code>api-key-identifier</code>) names and isolates your chat session in the sidebar.</li>
                  <li>Right side (<code>api-key-provider</code>) is forwarded directly to your upstream provider and is never stored on disk.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- View 3: Dedicated Optional Cloudflared Tunnel Panel -->
        <section data-view-panel="tunnel" hidden>
          <div class="card" style="max-width:720px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap;">
              <h2 style="margin:0; font-family:'Oswald', sans-serif; text-transform:uppercase;">Cloudflared Quick Tunnel (Optional)</h2>
              <span id="tunnel-status-badge" class="badge">Checking...</span>
            </div>
            <p class="hint" style="margin:0.65rem 0 1.25rem;">
              Optional helper for exposing this local proxy over HTTPS so browser-based JanitorAI can reach it. Dashboard routes (<code>/ui</code> and <code>/api/*</code>) remain automatically blocked over the public tunnel.
            </p>

            <div class="actions" style="margin-bottom:1rem;">
              <button type="button" id="tunnel-start-btn" class="primary">Start Tunnel</button>
              <button type="button" id="tunnel-stop-btn" class="danger" disabled>Stop Tunnel</button>
            </div>

            <div id="tunnel-unavailable-msg" class="guide-step" hidden>
              <strong>cloudflared CLI not found</strong>
              This feature is optional. If you want to use it, install <code>cloudflared</code> on your system and restart the server.
            </div>

            <div id="tunnel-url-box" hidden>
              <div class="stat-label">Public Proxy URL for JanitorAI</div>
              <div class="mono-box">
                <span id="tunnel-url-text" class="mono-url">-</span>
                <button type="button" id="copy-tunnel-url-btn">Copy</button>
              </div>
            </div>
          </div>
        </section>

        <!-- View 4: Static Quick Setup Guide -->
        <section data-view-panel="guide" hidden>
          <div class="card">
            <h2 style="margin-top:0; font-family:'Oswald', sans-serif; text-transform:uppercase;">Quick Setup Guide (3 Steps)</h2>
            <div class="guide-steps">
              <div class="guide-step">
                <strong>1. Copy Proxy URL</strong>
                Paste this local URL (or start a Cloudflared Tunnel if using JanitorAI in the browser):
                <div class="mono-box">
                  <span id="proxy-url-text" class="mono-url">...</span>
                  <button type="button" id="copy-proxy-url-btn">Copy</button>
                </div>
              </div>
              <div class="guide-step">
                <strong>2. Set Session API Key</strong>
                Use the <strong>API Key Builder</strong> tab to generate <code>api-key-identifier::api-key-provider</code> so every character has its own isolated history.
              </div>
              <div class="guide-step">
                <strong>3. Chat Normally</strong>
                Leave JanitorAI's context slider at 128k. Shadow preserves your full history up to <span id="max-ctx-guide">1,000,000</span> tokens and keeps prefix caches warm.
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>

  <!-- Confirmation Dialog for Destructive Action (modern-web-guidance: native dialog, Cancel autofocused) -->
  <dialog id="confirm-delete-dialog" closedby="any" aria-labelledby="delete-dialog-title">
    <h1 id="delete-dialog-title" style="margin-top:0; font-size:1.15rem;">Delete this session?</h1>
    <p style="margin:0.5rem 0 0; color:var(--text-muted); font-size:0.9rem;">
      All stored messages in this session will be permanently removed from the local database. This action cannot be undone.
    </p>
    <form method="dialog" class="dialog-actions">
      <button value="cancel" autofocus>Cancel</button>
      <button value="delete" class="danger">Delete Permanently</button>
    </form>
  </dialog>

  <div id="toast-region" role="region" aria-label="Notifications"></div>
  <div id="aria-announcer" class="visually-hidden" aria-live="polite"></div>

  <script src="/assets/dashboard.js" defer></script>
</body>
</html>`
}
