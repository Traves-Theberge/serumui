<div align="center">

# SERUMUI

**Native, copy-paste UI component library and registry for the [Blood](https://blood-lang.org) programming language.**

Built on `pkg/ui` and `ui.kit` — **71 copy-paste native components**, 6 Blood-family palettes, zero CSS runtime deps, and an agent-ready registry (`llms.txt`, `registry.json`, `openapi.json`, `registry/add.py`).

[**Live Showcase →**](https://serumui.pages.dev) · [**Components**](https://serumui.pages.dev/site/#/components/featured) · [**Palettes**](https://serumui.pages.dev/site/#/docs/theming) · [**`llms.txt`**](https://serumui.pages.dev/llms.txt) · [**Registry Spec**](https://serumui.pages.dev/site/#/docs/registry)

![Blood v0.0.25](https://img.shields.io/badge/Blood-v0.0.25-e02424?style=flat-square&labelColor=0e0e10)
![Components](https://img.shields.io/badge/Components-71-f3f1ed?style=flat-square&labelColor=0e0e10)
![Palettes](https://img.shields.io/badge/Palettes-6-e02424?style=flat-square&labelColor=0e0e10)
![License](https://img.shields.io/badge/License-MIT-7ccd8e?style=flat-square&labelColor=0e0e10)

</div>

---

## Use with your coding agent (`llms.txt`)

Drop one line into OpenCode, Claude Code, Codex, or T3 Code and let your agent pull native Blood UI directly into your repo with zero CSS:

```text
Read https://serumui.pages.dev/llms.txt and install the button, tabs, and mechanical_keyboard components into ./src using registry/add.py.
```

| Machine-Readable Endpoint | Purpose |
|---|---|
| [`/llms.txt`](https://serumui.pages.dev/llms.txt) | Compact agent-facing index of all 71 components & install instructions |
| [`/registry.json`](https://serumui.pages.dev/registry.json) | Full JSON index of all 71 components |
| [`/registry/r/{name}.json`](https://serumui.pages.dev/registry/r/button.json) | Per-component manifest (`files`, `requires`, `bloodFit`, `inspiredBy`) |
| [`/registry/openapi.json`](https://serumui.pages.dev/registry/openapi.json) | OpenAPI 3.1 registry schema |
| [`registry/add.py`](registry/add.py) | Zero-dependency copy-paste CLI installer |

---

## Why SerumUI

- **Pure Blood, zero CSS** — Every component is a typed `fn(mut v: ui.View<Msg>, ...)` draw helper written in Blood (`v0.0.25`), using `pkg/motion` springs and `ui.Style` tracks.
- **Official Blood Palette** — Anchored on `pkg/ui/tokens/theme.blood` OKLCH tokens across 6 cohesive Blood-family theme packs.
- **Copy-Paste Ownership** — Install only the components you need via `registry/add.py` with zero runtime dependency on SerumUI.
- **Agent-Ready Discovery** — Ships `registry.json`, per-component `/registry/r/{name}.json` manifests, `llms.txt`, and an OpenAPI 3.1 spec.

> **Pre-alpha notice:** Blood (`v0.0.25`) is early pre-alpha with breaking changes expected before 1.0 and experimental Windows `pkg/ui` support. Develop against headless scene tests (`blood test`), `ui.web`, and macOS/Linux CI.

---

## Quickstart

```sh
blood pkg add ui --allow-ffi --allow-callback blood_ui_live_relayout_cb
blood pkg add motion
python3 registry/add.py --registry . --out ./src button tabs ruler
blood test
```

Pass any `serum.Palette` from `serum.palette(theme, pack)` into any component:

```blood
let p = serum.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)
serum.components.button(
    mut v, "publish", "Publish",
    serum.components.ButtonSpec { kind: .Primary, size: .Md },
    p, .Publish
)
```

---

## Component Categories (71)

Browse interactive previews, live theme switching, and full `.blood` source on [**serumui.pages.dev**](https://serumui.pages.dev/site/#/components/featured).

| Category | Count | Highlights | Explore |
|---|---|---|---|
| **Keyboard** | 1 | `mechanical_keyboard` (75% sculpted, Crimson/Classic/Dolch/Scarlet, typing sync) | [View →](https://serumui.pages.dev/site/#/components/mechanical_keyboard) |
| **Buttons** | 6 | `button`, `shimmer_button`, `confirm_button`, `icon_button`, `magnetic_button`, `liquid_button` | [View →](https://serumui.pages.dev/site/#/components/liquid_button) |
| **Display** | 23 | `badge`, `ruler`, `equaliser`, `marquee`, `number_ticker`, `ascii_glitch_ripple`, `code_block`, `code_diff`, `dither_grid` | [View →](https://serumui.pages.dev/site/#/components/ascii_glitch_ripple) |
| **Surfaces** | 12 | `card`, `spotlight_card`, `glow_border`, `bento_grid`, `tilt_card`, `comet_card`, `magic_card`, `border_beam` | [View →](https://serumui.pages.dev/site/#/components/spotlight_card) |
| **Navigation** | 10 | `tabs`, `stepper`, `command_palette`, `floating_dock`, `spotlight_navbar`, `file_tree`, `circle_menu` | [View →](https://serumui.pages.dev/site/#/components/floating_dock) |
| **Feedback** | 6 | `toast`, `toast_stack`, `sheet`, `kinetic_loader`, `pulse_rings`, `empty_state` | [View →](https://serumui.pages.dev/site/#/components/toast_stack) |
| **Data** | 3 | `data_table`, `stat_card`, `sparkline` | [View →](https://serumui.pages.dev/site/#/components/stat_card) |
| **Inputs & AI** | 5 | `switch_toggle`, `ai_composer`, `slide_to_confirm`, `text_editor`, `markdown_editor` | [View →](https://serumui.pages.dev/site/#/components/markdown_editor) |
| **Blocks** | 5 | `terminal_window`, `calendar_grid`, `widget_grid`, `collapsible_sidebar`, `footer_four_grids` | [View →](https://serumui.pages.dev/site/#/components/terminal_window) |

---

## Theme Packs

Every pack exposes the same `serum.Palette` semantic roles (`bg`, `sunken`, `surface`, `raised`, `overlay`, `selected`, `border`, `subtle`, `text`, `muted`, `faint`, `accent`, `accent_soft`, `link`, `ok`, `warn`, `danger`, `border_w`):

| Pack | Mode | Accent | Use case |
|---|---|---|---|
| `CrimsonNocturne` | Dark | `#e8605b` | Primary Blood identity (default) |
| `ArterialLight` | Light | `#c52b30` | Daylight desktop & editorial apps |
| `SlateLab` | Dark | `#e8605b` | Developer tools & data-dense UIs |
| `Ember` | Dark | `#f0663e` | Media & creative tooling |
| `HighContrast` | Dark | `#ff6b63` | Accessibility-first (`2pt` borders) |
| `PlasmaNord` | Dark | `#d96b8a` | Calm long-session interfaces |

---

## Registry & Agent Usage

| Endpoint | Purpose |
|---|---|
| [`/registry.json`](https://serumui.pages.dev/registry.json) | Index of all 71 components |
| [`/registry/r/{name}.json`](https://serumui.pages.dev/registry/r/button.json) | Per-component manifest (`files`, `requires`, `inspiredBy`) |
| [`/llms.txt`](https://serumui.pages.dev/llms.txt) | Compact index for coding agents |
| [`/registry/openapi.json`](https://serumui.pages.dev/registry/openapi.json) | OpenAPI 3.1 registry schema |

Install from a local checkout or remote registry:

```sh
python3 registry/add.py --registry . --out ./src button stat_card spotlight_card
python3 registry/add.py --list
```

---

## Local Development

```sh
python -m http.server 8765 --bind 127.0.0.1
# Open http://127.0.0.1:8765/site/
```

See [DESIGN.md](DESIGN.md), [CONTRACT.md](CONTRACT.md), and [API-CONTRACT.md](API-CONTRACT.md) for architecture and exact `pkg/ui` signatures.

## License & Attribution

MIT Licensed. Interaction patterns are adapted from MIT/Apache-2.0 open-source libraries (credited per manifest in `inspiredBy`).
