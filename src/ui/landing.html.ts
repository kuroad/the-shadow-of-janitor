export function renderLandingHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark">
  <title>The Shadow of Janitor — Lossless 1M Context Proxy</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400;500;600;700&family=Oswald:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    :root {
      /* Firefly (HSR) Inspired Palette — Emerald Bioluminescence + Warm Amber + Nocturnal Slate */
      --primitive-slate-950: #0b0f12;
      --primitive-slate-900: #11171b;
      --primitive-slate-850: #172026;
      --primitive-slate-800: #23322c;

      --primitive-emerald-400: #2ee59d;
      --primitive-emerald-300: #52f0b2;
      --primitive-emerald-950: #06140e;

      --primitive-amber-400: #f5c451;

      --primitive-ink-50: #edf5f1;
      --primitive-ink-300: #c0d1ca;
      --primitive-ink-400: #8fa69d;

      --bg-canvas: var(--primitive-slate-950);
      --bg-surface: var(--primitive-slate-900);
      --bg-elevated: var(--primitive-slate-850);
      --border-hairline: var(--primitive-slate-800);
      --text-primary: var(--primitive-ink-50);
      --text-secondary: var(--primitive-ink-300);
      --text-muted: var(--primitive-ink-400);
      --accent-primary: var(--primitive-emerald-400);
      --accent-hover: var(--primitive-emerald-300);
      --accent-contrast: var(--primitive-emerald-950);
      --accent-warm: var(--primitive-amber-400);

      color-scheme: dark;
      scrollbar-color: var(--border-hairline) var(--bg-canvas);
      scrollbar-width: thin;
    }

    * { box-sizing: border-box; }

    ::selection {
      background: color-mix(in srgb, var(--accent-primary) 28%, transparent);
      color: var(--text-primary);
    }

    html { scroll-behavior: smooth; }

    body {
      margin: 0;
      min-height: 100vh;
      background-color: var(--bg-canvas);
      background-image: radial-gradient(circle at 82% 14%, rgb(46 229 157 / 0.08), transparent 42%);
      color: var(--text-primary);
      font-family: "Mona Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
      line-height: 1.6;
      border-top: 3px solid var(--accent-primary);
    }

    :focus-visible {
      outline: 2px solid var(--accent-primary);
      outline-offset: 3px;
    }

    .container {
      width: 100%;
      max-width: 1140px;
      margin: 0 auto;
      padding: 0 1.5rem;
    }

    .site-header {
      border-bottom: 1px solid var(--border-hairline);
      padding: 1rem 0;
    }

    .header-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand-link {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      text-decoration: none;
      color: var(--text-primary);
    }

    .brand-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.25rem;
      border: 1px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--accent-primary);
    }

    .brand-name {
      font-family: "Oswald", sans-serif;
      font-size: 1.15rem;
      font-weight: 500;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }

    .nav-links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1.5rem;
    }

    .nav-link {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.78rem;
      font-weight: 500;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--text-muted);
      text-decoration: none;
      transition: color 140ms ease;
    }

    .nav-link:hover { color: var(--accent-primary); }

    .btn {
      font-family: "Oswald", sans-serif;
      font-size: 0.88rem;
      font-weight: 500;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      min-height: 40px;
      padding: 0.6rem 1.25rem;
      border-radius: 2px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      border: 1px solid var(--border-hairline);
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .btn-primary {
      background: var(--accent-primary);
      color: var(--accent-contrast);
      border-color: var(--accent-primary);
    }

    .btn-primary:hover {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }

    .btn-secondary {
      background: var(--bg-surface);
      color: var(--text-primary);
    }

    .btn-secondary:hover {
      background: var(--bg-elevated);
      border-color: var(--accent-primary);
    }

    .hero {
      padding: 4rem 0 3.5rem;
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 2.5rem;
      align-items: center;
    }

    .hero-meta {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--accent-warm);
      border: 1px solid color-mix(in srgb, var(--accent-warm) 45%, var(--border-hairline));
      background: color-mix(in srgb, var(--accent-warm) 8%, var(--bg-surface));
      padding: 0.25rem 0.65rem;
      margin-bottom: 1rem;
    }

    .hero-title {
      font-family: "Oswald", sans-serif;
      font-weight: 500;
      font-size: clamp(2.8rem, 6.2vw, 4.75rem);
      line-height: 0.98;
      letter-spacing: -0.015em;
      text-transform: uppercase;
      margin: 0 0 1.25rem;
    }

    .hero-title .accent {
      color: var(--accent-primary);
    }

    .hero-copy {
      max-width: 54ch;
      margin: 0 0 1.75rem;
      font-size: 1.02rem;
      color: var(--text-secondary);
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }

    .proof-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      padding: 1.35rem;
      border-radius: 2px;
    }

    .proof-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-muted);
      padding-bottom: 0.75rem;
      border-bottom: 1px solid var(--border-hairline);
      margin-bottom: 1rem;
    }

    .proof-step {
      padding: 0.75rem;
      background: var(--bg-canvas);
      border: 1px solid var(--border-hairline);
      margin-bottom: 0.75rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.78rem;
    }

    .proof-step:last-child { margin-bottom: 0; }

    .proof-step.highlight {
      border-color: var(--accent-primary);
      background: color-mix(in srgb, var(--accent-primary) 7%, var(--bg-canvas));
    }

    .proof-label {
      display: block;
      font-size: 0.7rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      margin-bottom: 0.25rem;
      color: var(--text-muted);
    }

    .proof-step.highlight .proof-label { color: var(--accent-primary); }
    .proof-label.warn { color: var(--accent-warm); }

    .telemetry-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1px;
      background: var(--border-hairline);
      border: 1px solid var(--border-hairline);
      margin-bottom: 3.5rem;
    }

    .telemetry-cell {
      background: var(--bg-surface);
      padding: 1rem 1.25rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.78rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }

    .dot-ok { color: var(--accent-primary); }
    .dot-warm { color: var(--accent-warm); }

    .section {
      padding: 3.25rem 0;
      border-top: 1px solid var(--border-hairline);
    }

    .section-title {
      font-family: "Oswald", sans-serif;
      font-size: clamp(1.75rem, 3.4vw, 2.35rem);
      font-weight: 500;
      text-transform: uppercase;
      margin: 0 0 0.65rem;
    }

    .section-lead {
      max-width: 60ch;
      color: var(--text-muted);
      margin: 0 0 2rem;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.25rem;
    }

    .panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 2px;
      padding: 1.4rem;
    }

    .panel.accent {
      border-color: color-mix(in srgb, var(--accent-primary) 60%, var(--border-hairline));
    }

    .panel-tag {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent-warm);
      margin-bottom: 0.55rem;
      display: block;
    }

    .panel h3 {
      font-family: "Oswald", sans-serif;
      font-size: 1.3rem;
      font-weight: 500;
      text-transform: uppercase;
      margin: 0 0 0.55rem;
    }

    .panel p {
      margin: 0;
      font-size: 0.94rem;
      color: var(--text-secondary);
    }

    .stack-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
      margin-top: 1.5rem;
    }

    .stack-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 0.35rem 0.7rem;
      border: 1px solid var(--border-hairline);
      background: var(--bg-surface);
      color: var(--text-secondary);
    }

    .site-footer {
      border-top: 1px solid var(--border-hairline);
      padding: 2rem 0 2.5rem;
      margin-top: 1.5rem;
    }

    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.76rem;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .footer-links {
      display: flex;
      gap: 1.25rem;
    }

    .footer-links a {
      color: var(--accent-primary);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    @media (max-width: 880px) {
      .hero { grid-template-columns: 1fr; padding: 2.5rem 0; }
      .telemetry-strip, .grid-2, .grid-3 { grid-template-columns: 1fr; }
      .nav-links { gap: 1rem; }
    }

    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .nav-link, .btn { transition: none; }
    }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-link" href="/">
        <span class="brand-mark">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 6H19M12 6V18M8 18H16" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>
            <circle cx="12" cy="12" r="2.2" fill="#f5c451"/>
          </svg>
        </span>
        <span class="brand-name">The Shadow of Janitor</span>
      </a>

      <nav class="nav-links" aria-label="Main navigation">
        <a class="nav-link" href="#mechanism">Mechanism</a>
        <a class="nav-link" href="#quickstart">Quick Start</a>
        <a class="nav-link" href="https://github.com/kuroad/the-shadow-of-janitor" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a class="btn btn-primary" href="/ui">Open Dashboard</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <section class="hero" aria-labelledby="hero-heading">
      <div>
        <div class="hero-meta">Open Source · MIT License</div>
        <h1 id="hero-heading" class="hero-title">
          Lossless Memory<br>
          <span class="accent">Beyond 128K</span>
        </h1>
        <p class="hero-copy">
          An OpenAI-compatible Shadow History Proxy for JanitorAI that persists your entire conversation in local SQLite, recovers client-truncated turns automatically, and keeps LLM prefix caches warm up to 1,000,000 tokens.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="/ui">Open Local Dashboard</a>
          <a class="btn btn-secondary" href="#mechanism">How It Works</a>
        </div>
      </div>

      <aside class="proof-card" aria-label="Shadow History Flow Simulation">
        <div class="proof-header">
          <span>Context Recovery Flow</span>
          <span style="color:var(--accent-primary);">1M READY</span>
        </div>
        <div class="proof-step">
          <span class="proof-label warn">1. JanitorAI Client (128k Truncated)</span>
          <code>[System] + [Msg #72 .. #470]</code>
        </div>
        <div class="proof-step">
          <span class="proof-label">2. Shadow Proxy (SQLite Multi-Anchor)</span>
          <code>Match anchor #72 → Restore #1..#71</code>
        </div>
        <div class="proof-step highlight">
          <span class="proof-label">3. Output to DeepSeek / Upstream</span>
          <code>[System] + [Msg #1 .. #470] · CACHE HIT</code>
        </div>
      </aside>
    </section>

    <div class="telemetry-strip" role="region" aria-label="Core Guarantees">
      <div class="telemetry-cell"><span class="dot-ok">●</span> 100% Lossless (Zero Auto-Summary)</div>
      <div class="telemetry-cell"><span class="dot-warm">●</span> Automatic Swipe &amp; Edit Recovery</div>
      <div class="telemetry-cell"><span class="dot-ok">●</span> Sticky Block-Aligned Prefix Cache</div>
    </div>

    <section id="mechanism" class="section">
      <h2 class="section-title">Why Shadow History, Not RAG?</h2>
      <p class="section-lead">
        Long-form roleplay relies on chronological continuity and consistent prose from turn one—not fragmented vector snippets or lossy summaries.
      </p>
      <div class="grid-2">
        <article class="panel">
          <span class="panel-tag">Without Shadow Proxy</span>
          <h3>Early Context Is Silently Dropped</h3>
          <p>
            Once a chat crosses JanitorAI's 128k client cap, older messages are stripped before leaving your browser—even if your backend model supports 200k–1M tokens.
          </p>
        </article>
        <article class="panel accent">
          <span class="panel-tag">With The Shadow of Janitor</span>
          <h3>Full Chronology &amp; Warm Prefix Caches</h3>
          <p>
            Shadow restores every turn from local SQLite, soft-deletes discarded swipes cleanly, and keeps message prefixes identical so upstream context caching stays hit.
          </p>
        </article>
      </div>
    </section>

    <section id="quickstart" class="section">
      <h2 class="section-title">Start in 3 Steps</h2>
      <p class="section-lead">
        Built for everyday roleplayers as well as power users running DeepSeek, OpenRouter, or custom OpenAI-compatible LLM routers.
      </p>
      <div class="grid-3">
        <article class="panel">
          <span class="panel-tag">Step 01</span>
          <h3>Run the Proxy</h3>
          <p>Clone the repository, set <code>UPSTREAM_BASE_URL</code> in <code>.env</code>, and start with Bun. Monitor sessions locally at <code>/ui</code>.</p>
        </article>
        <article class="panel">
          <span class="panel-tag">Step 02</span>
          <h3>Connect JanitorAI</h3>
          <p>Paste your Proxy URL and use <code>api-key-identifier::api-key-provider</code> so each character session stays cleanly isolated.</p>
        </article>
        <article class="panel">
          <span class="panel-tag">Step 03</span>
          <h3>Chat Past 128K</h3>
          <p>Leave JanitorAI's context slider as-is. Shadow stitches the full history up to your configured <code>MODEL_MAX_CONTEXT</code>.</p>
        </article>
      </div>

      <div class="stack-row" aria-label="Built With">
        <span class="stack-chip">Bun 1.4+</span>
        <span class="stack-chip">TypeScript Strict</span>
        <span class="stack-chip">Hono</span>
        <span class="stack-chip">SQLite (bun:sqlite WAL)</span>
        <span class="stack-chip">Zod Validation</span>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© 2026 The Shadow of Janitor</span>
      <span>Open Source · MIT License · Feedback &amp; PRs Welcome</span>
      <div class="footer-links">
        <a href="/ui">Dashboard</a>
        <a href="https://github.com/kuroad/the-shadow-of-janitor" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </div>
  </footer>
</body>
</html>`
}
