# Design System — The Shadow of Janitor

**Aesthetic Direction:** Nocturnal Bioluminescence (inspired by **Firefly / Honkai: Star Rail** emerald-amber palette combined with crisp open-research architectural typography)  
**Surface Scope:** Landing Page (`GET /`) & Local Dashboard (`GET /ui`)  
**Mood:** Calm, high-contrast nocturnal slate canvas illuminated by bioluminescent emerald-mint accents and warm amber status sparks, with sharp `2px` technical geometry.

---

## 1. Three-Layer Color Token Architecture

### Layer 1: Primitive Tokens
```css
:root {
  /* Nocturnal Slate Neutrals */
  --primitive-slate-950: #0b0f12;
  --primitive-slate-900: #11171b;
  --primitive-slate-850: #172026;
  --primitive-slate-800: #23322c;

  /* Firefly Bioluminescent Emerald */
  --primitive-emerald-400: #2ee59d;
  --primitive-emerald-300: #52f0b2;
  --primitive-emerald-700: #047857;
  --primitive-emerald-950: #06140e;

  /* Warm Amber Spark */
  --primitive-amber-400: #f5c451;
  --primitive-amber-700: #b45309;

  /* Crisp Ivory / Mint-Tinted Ink */
  --primitive-ink-50: #edf5f1;
  --primitive-ink-300: #c0d1ca;
  --primitive-ink-400: #8fa69d;
}
```

### Layer 2: Semantic Tokens
```css
:root {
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
}
```
*(The Dashboard `/ui` additionally maps `light-dark()` tokens to support System, Light, and Dark modes seamlessly.)*

---

## 2. Typography Scale

| Role | Family | Weight | Tracking / Case | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display Hero** | `Oswald`, sans-serif | `500` | `-0.015em`, `uppercase` | Landing hero headline (`clamp(2.8rem, 6.2vw, 4.75rem)`) |
| **Section & Metric** | `Oswald`, sans-serif | `500` | `0.01em`, `uppercase` | Section headings, topbar brand, dashboard KPI numbers |
| **Body & Chat** | `Mona Sans`, `system-ui`, sans-serif | `400` / `500` | Normal, `72ch` max | Descriptions and chat timeline readability |
| **Technical Meta** | `ui-monospace`, monospace | `500` / `600` | `0.06em–0.12em`, `uppercase` | Nav links, role badges, token counts, payload diagrams |

---

## 3. Layout & Differentiation Rules

- **Asymmetric Split Composition:** Uses an editorial left-aligned brand header and a 2-column split hero (value proposition on the left, live context-recovery proof card on the right), avoiding full-viewport outer frames or centered symmetrical clones.
- **Sharp Technical Geometry:** `2px` border radius, `1px` hairline borders, `3px` top emerald accent bar, and `tabular-nums` for all token counters.
- **Accessible by Default:** High-contrast foregrounds (`>14:1` on dark slate), native `<dialog>` modals, `:user-invalid` post-interaction validation, and `prefers-reduced-motion` support.
