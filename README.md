# Serum

**Serum** is a Blood-themed component library for the [Blood](https://blood-lang.org) programming language (`v0.0.23`), built on `pkg/ui` and `ui.kit`. Positioning: *shadcn/ui for Blood* — copy-paste components you own, a live Blood gallery, headless interaction tests, and an agent-friendly registry.

> **Warning:** Blood is early pre-alpha and changes without backward compatibility before 1.0. Its ownership checker has known gaps and its cryptography/TLS are unaudited; do not use them in production. Windows `pkg/ui` is experimental — develop against headless tests, `ui.web` and macOS/Linux CI.

Everything here is **Blood**, not React/CSS. See `CONTRACT.md` for exact signatures and `API-CONTRACT.md` for the verified `v0.0.23` UI API.

The docs/gallery website lives in `site/`. Serve this directory over HTTP and open `/site/` for categorized sidebar navigation, interactive previews, real `.blood` source in the Code tab, live theme-pack switching, and ⌘K search:

```sh
python -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/site/
```

## Design rationale

1. **Official Blood palette.** Serum anchors on `pkg/ui/tokens/theme.blood` rather than inventing a foreign color system: OKLCH dark accent `#e8605b` (L .660, C .170, H 25), light accent `#c52b30`, `#080b0f`/`#0f1216` base ladder, hairline borders, measured spring motion. Crimson is reserved for primary actions, active indicators, progress fills, focus rings and danger states.
2. **Awwwards translation (27 Dec 2026 element corpus).** Ruler Navigation → `ruler`; Slide Up Case Study Viewer → `sheet`/`command_palette`; Sound Toggle with Equaliser → `equaliser`. Motion follows the corpus's symmetric in-out easing via `pkg/motion` springs (`motion.SETTLE`, `motion.SNAP.enter`) and `v.spring_size()`, never keyframe strings. No gaudy neon, WebGL or CSS-3D.
3. **28 component libraries synthesized.** shadcn/ui (registry/CLI philosophy, Kbd), Magic UI (shimmer button), Aceternity UI (spotlight/bento framing), ObsidianUI & Vengeance UI (agent-friendly `/r/{name}.json` + `llms.txt`, notch/spotlight nav), Kokonut UI (hold / slide-to-confirm), Tremor (`stat_card`, sparklines), Untitled UI React / Mantine / Ant (dense desktop ergonomics, `data_table`), Radix / Base UI / React Aria (keyboard, focus, `v.describe` semantics).

## Quickstart

```sh
blood pkg add ui --allow-ffi --allow-callback blood_ui_live_relayout_cb
blood pkg add motion
blood test
blood run serum.gallery.main
```

Copy `src/tokens.blood`, `src/theme.blood`, `src/motion.blood` and the components you need from `src/components/` into your project. Every component takes `p: serum.Palette` from `serum.palette(theme, pack)`:

```blood
let p = serum.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)
serum.components.button(mut v, "publish", "Publish", serum.components.ButtonSpec { kind: .Primary, size: .Md }, p, .Publish)
```

`gallery/package.blood` declares `serum` as a local path dependency (`source: .Path { path: "../" }`); if you run the gallery standalone, add a `workspace.blood` with `Workspace { members: ["gallery", "."] }` or adjust the dependency after `blood check`.

## Components (68)

| Component | Category | Origin | Blood fit |
|---|---|---|---|
| `button` | buttons | shadcn/ui, Untitled UI React, Mantine | D |
| `shimmer_button` | buttons | Magic UI | A |
| `confirm_button` | buttons | Kokonut UI, React Bits | D |
| `icon_button` | buttons | shadcn/ui, Untitled UI React, Mantine | D |
| `badge` | badges | shadcn/ui, HeroUI, Mantine | D |
| `status_dot` | indicators | shadcn/ui, Verve UI | D |
| `card` | surfaces | shadcn/ui, Mantine, Verve UI | D |
| `kbd` | typography | shadcn/ui, HeroUI, Aceternity UI | D |
| `ruler` | navigation | Awwwards Ruler Navigation | A |
| `equaliser` | feedback | Awwwards Sound Toggle with Equaliser | A |
| `progress_bar` | indicators | shadcn/ui, Mantine, Verve UI | D |
| `skeleton` | feedback | shadcn/ui, Mantine, HeroUI | D |
| `command_palette` | overlays | shadcn/ui, ObsidianUI, Mantine Spotlight | D |
| `data_table` | data | shadcn/ui, Untitled UI React, Mantine, Ant Design | D |
| `stat_card` | data | Tremor, Ant Design, Untitled UI React | D |
| `sparkline` | data | Tremor | A |
| `tabs` | navigation | shadcn/ui, Radix UI, Animate UI | D |
| `stepper` | navigation | Ant Design, Mantine, Origin UI | D |
| `toast` | feedback | shadcn/ui (sonner), Mantine, HeroUI | D |
| `sheet` | overlays | Awwwards Slide Up Case Study Viewer, shadcn/ui | D |
| `magnetic_button` | buttons | Aceternity UI, ObsidianUI | A |
| `spotlight_card` | surfaces | Aceternity UI, Magic UI | A |
| `floating_dock` | navigation | Vengeance UI, ObsidianUI | A |
| `spotlight_navbar` | navigation | Vengeance UI, ObsidianUI | A |
| `marquee` | display | Magic UI, Aceternity UI | A |
| `number_ticker` | display | Magic UI, Tremor | A |
| `flip_words` | display | Aceternity UI | A |
| `glow_border` | surfaces | Magic UI | A |
| `kinetic_loader` | feedback | Vengeance UI | A |
| `animated_accordion` | navigation | shadcn/ui, Radix UI | A |
| `switch_toggle` | inputs | shadcn/ui, ui.kit.switch | D |
| `ai_composer` | inputs | Kokonut UI | A |
| `file_tree` | navigation | shadcn/ui, Untitled UI React | D |
| `code_block` | display | shadcn/ui, ObsidianUI | D |
| `liquid_button` | buttons | Vengeance UI | A |
| `ascii_glitch_ripple` | display | Vengeance UI | A |
| `highlight_grid` | navigation | Vengeance UI | A |
| `animated_beam` | display | Magic UI | A |
| `typing_animation` | display | Magic UI | A |
| `animated_list` | display | Magic UI | A |
| `sparkles_text` | display | Magic UI | A |
| `slide_to_confirm` | inputs | Kokonut UI | A |
| `bento_grid` | surfaces | Aceternity UI | A |
| `hover_reveal_list` | navigation | ObsidianUI | A |
| `toast_stack` | feedback | Sonner, shadcn/ui | A |
| `pulse_rings` | feedback | Magic UI, Aceternity UI | A |
| `tilt_card` | surfaces | Aceternity UI | A |
| `ascii_art` | display | Aceternity UI | A |
| `cards_block` | surfaces | Aceternity UI | D |
| `text_hover_effect` | display | Aceternity UI | A |
| `comet_card` | surfaces | Aceternity UI | A |
| `container_text_flip` | display | Aceternity UI | A |
| `draggable_card` | surfaces | Aceternity UI | A |
| `footer_four_grids` | blocks | Aceternity UI | D |
| `backlight` | display | Magic UI | A |
| `dither_grid` | display | Magic UI | A |
| `particle_field` | display | Magic UI | A |
| `magic_card` | surfaces | Magic UI | A |
| `glass_folder_cards` | surfaces | 21st.dev | A |
| `collapsible_sidebar` | blocks | 21st.dev | A |
| `widget_grid` | blocks | 21st.dev | A |
| `calendar_grid` | blocks | 21st.dev | A |
| `folder_stack` | surfaces | 21st.dev | A |
| `border_beam` | surfaces | 21st.dev | A |
| `circle_menu` | navigation | 21st.dev | A |
| `terminal_window` | blocks | Magic UI | D |
| `code_diff` | display | Magic UI | D |
| `empty_state` | feedback | shadcn/ui, Untitled UI React | D |

`D` = maps directly to `pkg/ui`/`ui.kit`; `A` = adapted with `v.canvas` or springs.

## Theme packs

| Pack | Mode | Accent | Surfaces | Use |
|---|---|---|---|---|
| `CrimsonNocturne` (default) | Dark | `#e8605b` | official `ui.Theme.dark()` ladder | Primary identity, matches Blood docs |
| `ArterialLight` | Light | `#c52b30` | official `ui.Theme.light()` ladder | Daylight desktop apps |
| `SlateLab` | Dark | `#e8605b` | `#0a0d12` → `#252c36` | Developer tools, data-dense UIs |
| `Ember` | Dark | `#f0663e` | `#100c0b` → `#2b211d` | Media / creative tools |
| `HighContrast` | Dark | `#ff6b63` | `#000000` → `#1a1a1a`, 2pt borders | Accessibility-first |
| `PlasmaNord` | Dark | `#d96b8a` | `#0e1218` → `#28303c` | Calm, long-session apps |

All packs expose the same `serum.Palette` roles: `bg`, `sunken`, `surface`, `raised`, `overlay`, `selected`, `border`, `subtle`, `text`, `muted`, `faint`, `accent`, `accent_soft`, `link`, `ok`, `warn`, `danger`, `border_w`.

## Registry & agent usage

`registry.json` indexes all 68 components; `registry/r/{name}.json` holds one manifest per component with `files`, `category`, `requires`, `inspiredBy`, `bloodFit` and `description`. `llms.txt` is a compact index for coding agents.

```text
https://raw.githubusercontent.com/blood-lang/serum/main/registry.json
https://raw.githubusercontent.com/blood-lang/serum/main/registry/r/{name}.json
https://raw.githubusercontent.com/blood-lang/serum/main/registry/openapi.json
```

Copy components with the included installer (works with a local path or a remote URL):

```sh
python3 registry/add.py button tabs ruler
python3 registry/add.py --registry . --out ./src button tabs
```

Replace the base URL with your published repository when self-hosting. Follow the exact signatures in `CONTRACT.md` and `API-CONTRACT.md`; do not invent UI API. Use `blood check` and `blood test` to verify changes. Gallery shortcuts: `Cmd/Ctrl+L` toggles light/dark, `Escape` closes the sheet.

## Licensing & attribution

Serum is MIT licensed. Inspiration and interaction patterns are translated from MIT/Apache-2.0 libraries and credited in each manifest's `inspiredBy`; keep those credits when copying components. Take **inspiration and patterns**, translate into Blood with an original API/name, and **never copy demo media or another library's brand assets**. Do not resell or redistribute React Bits (MIT + Commons Clause) or AGPL-3.0 coss ui components, and do not copy paid/proprietary libraries (Verve UI, Aceternity blocks/templates, Magic UI Pro, Kokonut Pro, HeroUI Pro, MUI X Pro, Untitled UI Figma/templates).
