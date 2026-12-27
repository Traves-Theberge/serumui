# Serum — design contract

**Serum** is a Blood-themed component library for the Blood language (`pkg/ui` / `ui.kit`).
Positioning: *shadcn/ui for Blood* — copy-paste components with an agent-friendly registry,
a live Blood gallery, and headless interaction tests.

Everything here is written in **Blood** (`v0.0.23` syntax), not React/CSS. See `API-CONTRACT.md`.

---

## 1. What "Blood theme" means here

Two things are locked together:

1. **Official Blood UI palette.** `pkg/ui/tokens/theme.blood` already defines the language's
   visual identity in OKLCH. We anchor on it rather than inventing a foreign palette:

   | Role | Dark hex | Light hex | OKLCH (dark) |
   |---|---|---|---|
   | Sunken / base bg | `#080b0f` / `#0f1216` | `#ffffff` / `#f4f7fb` | L .148 / .180, C .010, H 255 |
   | Raised surface | `#15191e` | `#ebeff4` | L .212, C .011, H 255 |
   | Overlay | `#1d2126` | `#e2e7ed` | L .245, C .012, H 255 |
   | Selected | `#232930` | `#d4dbe5` | L .278, C .016, H 255 |
   | Title / text | `#dee2e7` | `#1e2227` | L .910, C .008, H 255 |
   | Quiet / faint | `#9a9fa6` / `#73787f` | `#4e5359` / `#73787f` | L .700 / .570 |
   | **Blood accent** | **`#e8605b`** | **`#c52b30`** | **L .660, C .170, H 25** |
   | Link | `#93baed` | `#215da5` | L .780, C .085, H 255 |
   | Ok / Warn / Danger | `#7ccd8e` / `#e0ae57` / `#fb9890` | `#206b38` / `#7e4f04` / `#8e3e3a` | L .780, C .120 |

2. **Blood-inspired visual language.** Clinical precision, arterial crimson, hairline borders,
   measured spring motion, high contrast. No gaudy neon, no WebGL, no CSS-3D.
   The accent is used sparingly: primary actions, active indicators, progress fills,
   focus rings, and error/danger states.

### 6 theme packs (all Blood-family)

| Pack | Mode | Accent | Surfaces | Use |
|---|---|---|---|---|
| **Crimson Nocturne** (default) | Dark | `#e8605b` | official `ui.Theme.dark()` ladder | Primary identity, matches Blood docs |
| **Arterial Light** | Light | `#c52b30` | official `ui.Theme.light()` ladder | Daylight desktop apps |
| **Slate Lab** | Dark | `#e8605b` | cooler `#0a0d12` → `#252c36` | Developer tools, data-dense UIs |
| **Ember** | Dark | `#f0663e` | warm `#100c0b` → `#2b211d` | Media / creative tools |
| **High Contrast** | Dark | `#ff6b63` | `#000000` → `#1a1a1a`, 2pt borders | Accessibility-first |
| **Plasma Nord** | Dark | `#d96b8a` | nordic `#0e1218` → `#28303c` | Calm, long-session apps |

Every pack exposes the same semantic roles: `bg`, `sunken`, `surface`, `raised`, `overlay`,
`selected`, `border`, `subtle`, `text`, `muted`, `faint`, `accent`, `accent_soft`,
`link`, `ok`, `warn`, `danger`.

---

## 2. Reference synthesis

### Awwwards MCP (queried 27 Dec 2026)

**Tool behavior / honesty note:** `search_sites` and `search_motion` returned cached site cards and
motion corpus; live `get_site_details` was blocked (HTTP 403 on awwwards.com) and `get_motion_dna`
live capture requires Playwright, which is not installed on the MCP host. The element gallery
(`search_elements`, `get_element`) worked and supplied the component-level references below.

*Site cards (cached):* DOMINIK FOJCIK — PORTFOLIO (CRT/grid editorial dark), RÜPAL – Rückerl
Paletten (full-bleed dark frame + single warm accent + capsule CTA), Spark Plugin, Offsite Attio,
Stay22, MarkAge360.

*Element gallery:*
- **Ruler Navigation** (Nesil's Lucid Dreams) → tick-mark ruler as both nav and scroll progress.
  *Serum translation:* `serum.ruler` — a 1pt hairline with active crimson ticks and a progress fill,
  used in headers and the gallery.
- **Slide Up Case Study Viewer** → bottom-edge sheet rising over content.
  *Serum translation:* `serum.sheet` / `serum.command` overlay with `Style.overlay: true`.
- **Sound Toggle with Equaliser** → tiny animated bar meter as state feedback.
  *Serum translation:* `serum.equaliser` — canvas/static-bar micro-feedback for audio/loading state.
- **Contact Page** (Nesil's Lucid Dreams), **Chapter Title Cards** (Nicolás Zarcero — Box Office),
  **Selected Work Track**, **Figma Selection Box Intro**, **Eyes That Follow**,
  **Homepage & main navigation** (Cartier – Le Chœur des Pierres) → editorial framing,
  selection outlines, and restrained hover reactivity.

*Motion DNA corpus:* dominant easing `cubic-bezier(0.76, 0, 0.24, 1)` (symmetric in-out) and
`cubic-bezier(0.25, 0.74, 0.22, 0.99)`, `lenis` smooth scrolling.
*Serum translation:* `pkg/motion` springs — `motion.SETTLE` for hover/press, `motion.SNAP.enter`
for overlay enter, `v.spring_size()` for progress/expand. Never keyframe strings.

### Component libraries (`COMPONENT-CATALOG.md`, 28 libraries)

| Source | What Serum takes |
|---|---|
| **shadcn/ui** | Registry/CLI philosophy, copy-paste ownership, primitive variants, Kbd |
| **Magic UI** | Shimmer button, Number Ticker, spotlight/marquee motion ideas |
| **Aceternity UI** | Spotlight card, Bento grid, magnetic/hover attention (2D only) |
| **ObsidianUI / Vengeance UI** | Agent-friendly registry: `/r/{name}.json`, `llms.txt`, OpenAPI, MCP; Spotlight/Notch nav |
| **Kokonut UI** | AI-era patterns: AI Composer, Tool Approval, Slide to Confirm |
| **Kibo UI / Origin UI** | Complex inputs: Combobox, Color Picker, Date Picker |
| **Tremor** | StatCard, KPI + sparkline, compact charts (via `v.canvas`) |
| **Untitled UI React / Mantine / Ant** | Dense desktop ergonomics: AppShell, Toolbar, Settings Rows, DataTable |
| **Radix / Base UI / React Aria** | Interaction semantics: focus, disabled, keyboard, `v.describe` |

---

## 3. Visual rules

- **Hairlines:** 1pt borders at `subtle.with_alpha(0.22)`; selected state steps up one surface tone.
- **Radii:** 6pt controls, 8pt cards, 10–12pt panels, `.Capsule` for pills/tabs, `.Squircle` for hero cards.
- **Spacing:** 4pt base grid. Control heights: Sm 26 / Md 32 / Lg 40 (from `ui.kit.ButtonSize`).
- **Type:** `ui.FACE_REGULAR`, `ui.FACE_MEDIUM`, `ui.FACE_SEMIBOLD`, `ui.FACE_TABULAR_MONO`
  for numbers and Kbd. Never below 11pt for body, 10pt only for micro-labels.
- **Hover/press:** `hover_bg` / `pressed_bg` via `ui.Color.over_srgb(bg, fg, 0.07 / 0.14)`,
  plus `scale: 0.985` + `animate: true` on press where appropriate.
- **Motion:** only `pkg/motion` springs and `v.spring_size()`. `animate: true` or
  `transition: .Curve(spring)` opts a style into animation; `.Inherit` is default, `.Snap` cancels.
- **Canvas budget:** `v.canvas` ≤ 256 strokes / 128 triangles. Sparklines, simple charts,
  ruler ticks, equaliser, and decorative glows only. No shader/3D backgrounds.
- **Accessibility:** stable string keys, `focus_for: v.scope_id().child(key)`, `v.describe`,
  `v.on_click` (pointer + keyboard), `v.key(ui.KeyIn.Escape, ui.Mods {}, .Close)`.
- **Testing:** every component ships a `*_tests.blood` using `ui.Scene.open`, `ui.FakeShell`,
  `ui.OutlineText`, `w.step_with`, `w.input_with`.

---

## 4. v0.1 scope

- **Tokens & themes:** `serum.tokens`, `serum.theme`, `serum.motion` — 6 packs, shared style helpers.
- **Primitives (10):** Button (+ Shimmer, Hold, SlideToConfirm), Badge, Card, Surface,
  Kbd, Divider, Skeleton, Avatar, Progress, StatusDot + Ruler + Equaliser.
- **Composites (9):** CommandPalette, DataTable, Combobox, Tabs, Stepper, Toast,
  Dialog/Sheet, StatCard, Sparkline.
- **Gallery:** a single Blood app (`serum.gallery.main`) rendering every component across themes,
  with keyboard theme switch and a live ruler progress bar.
- **Registry:** `registry.json` + `registry/r/*.json` + `llms.txt` + `README.md`.
