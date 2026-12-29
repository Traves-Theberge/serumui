---
name: serumui
description: Use SerumUI native Blood pkg/ui components and palettes in Blood apps. Activate whenever a user asks to build, style, or improve UI in Blood using SerumUI, pkg/ui, serum.Palette, or copy-paste Blood components.
license: MIT
---

# SerumUI — Agent Skill

SerumUI provides **77 copy-paste native UI components** and **6 Blood-family palettes** written in pure Blood (`v0.0.25`) on `pkg/ui` and `ui.kit` — zero CSS, zero DOM, zero runtime dependency.

## Workflow

### 1. Install SerumUI (choose one)

- **Package install (simplest):**
  ```sh
  blood pkg add github:rishabhx29/serumui
  ```
- **Copy-paste only what you need (recommended for small apps):**
  ```sh
  blood pkg add ui --allow-ffi --allow-callback blood_ui_live_relayout_cb
  blood pkg add motion
  python3 registry/add.py --registry https://serumui.pages.dev --out ./src button tabs card badge text_editor
  ```
  `registry/add.py` copies `tokens.blood`, `theme.blood`, `motion.blood` (plus `particles.blood` for particle components) automatically.

### 2. Fetch exact signatures before writing code

Do **not** guess component parameters. Read the exact source-derived signature from:
- Full API reference (single file): `https://serumui.pages.dev/llms-full.txt`
- Per-component manifest: `https://serumui.pages.dev/registry/r/{name}.json`
- Mirror: `https://serumui.bloodpkgs.org/llms-full.txt`

### 3. Pick a palette

Call `serum.palette(theme, pack)` once at the top of `draw(s: State, mut v: ui.View<Msg>)`:

```blood
let p = serum.palette(ui.tokens.Theme.Dark, .CrimsonNocturne)
```

Available `serum.Pack` variants:
- `.CrimsonNocturne` — default dark (`#080b0f` bg, `#e8605b` accent)
- `.ArterialLight` — official light (`#ffffff` bg, `#c52b30` accent)
- `.SlateLab` — cool dark (`#0a0d12` bg, `#e8605b` accent)
- `.Ember` — warm dark (`#100c0b` bg, `#f0663e` accent)
- `.HighContrast` — accessibility dark (`#000000` bg, `#ff6b63` accent, `2pt` borders)
- `.PlasmaNord` — Nordic dark (`#0e1218` bg, `#d96b8a` accent)

All packs expose `bg`, `sunken`, `surface`, `raised`, `overlay`, `selected`, `border`, `subtle`, `text`, `muted`, `faint`, `accent`, `accent_soft`, `link`, `ok`, `warn`, `danger`, and `border_w`.

### 4. Minimal working Blood `v0.0.25` starter

```blood
namespace my_app

struct State {
    tab: u64 = 0
    clicks: u64 = 0
    light: bool = false
}

@derive(Eq) enum Msg {
    Tab(u64), Clicked, ToggleTheme
}

fn draw(s: State, mut v: ui.View<Msg>) {
    let theme = if s.light { ui.tokens.Theme.Light } else { ui.tokens.Theme.Dark }
    let p = serum.palette(theme, .CrimsonNocturne)
    let primary = serum.components.ButtonSpec { kind: .Primary, size: .Md }
    let secondary = serum.components.ButtonSpec { kind: .Secondary, size: .Md }
    let root_style = v.style(ui.Style { bg: .Some(p.bg), pad: ui.Insets.all(24.0) })
    let title_style = v.style(ui.Style { font: ui.Font.sized(20.0, ui.FACE_SEMIBOLD), color: .Some(p.text) })
    let muted_style = v.style(ui.Style { font: ui.Font.sized(13.0, ui.FACE_REGULAR), color: .Some(p.muted) })

    v.col("root", ui.Box { w: .Fill, h: .Fill, gap: 16.0, style: root_style }) { mut v =>
        v.row("header", ui.Box { align: .Center, gap: 12.0 }) { mut v =>
            v.text("title", "My Blood App", title_style)
            serum.components.badge(mut v, "ver", "v0.0.25", .Accent, p)
            v.space()
            serum.components.tabs(mut v, "tabs", ["Overview", "Settings"], s.tab, 260.0, p, |i| Msg.Tab(i))
            serum.components.button(mut v, "mode", if s.light { "Dark" } else { "Light" }, secondary, p, .ToggleTheme)
        }
        serum.components.card(mut v, "main", "Ready", "Styled with SerumUI tokens", p) { mut v =>
            v.text("count", "Clicks: ${s.clicks}", muted_style)
            serum.components.button(mut v, "inc", "Increment", primary, p, .Clicked)
        }
    }
}

fn on(mut s: State, move msg: Msg, move cmds: ui.Cmds<Msg>) -> ui.Cmds<Msg> {
    match msg {
        .Tab(i) => s.tab = i
        .Clicked => s.clicks += 1u64
        .ToggleTheme => s.light = !s.light
    }
    move cmds
}

pub fn main() -> u8 {
    provide { ui.WindowHost } { ui.run("My Blood App", 960.0, 640.0, State {}, draw, on) }
}
```

### 5. Rules & common pitfalls

| Mistake | Fix in Blood `v0.0.25` |
|---|---|
| Writing CSS, HTML, JSX, or `import` statements | Use pure Blood full paths: `ui.*`, `ui.tokens.*`, `serum.*`, `serum.components.*`, `std.*`. |
| Calling `ui.Color.rgb(...)` or `ui.Color.rgba(...)` | Use `ui.Color.srgb(r, g, b, a)` (`u8` RGB, `f32` alpha) or `ui.Color.from_rgb(0xrrggbbu32, a)`. |
| Passing box/closure to `v.button(...)` | `v.button(key, label, move msg)` takes 3 args only. Use `v.col(key, box) { mut v => v.on_click(move msg); ... }` or `v.button_box(...)`. |
| Calling `v.scope_id().child("x")` outside container | Call it **inside** the parent container closure so `focus_for` matches the child node. |
| Caching `ui.StyleId` across frames | Always call `v.style(...)` inside `draw`. |
| Duplicate or unstable widget keys | Give every sibling a unique `str` key; use `v.row_ix(i, ...)` for dynamic lists. |
| Exceeding `v.canvas` limits | Keep each `v.canvas` under `256` strokes / `128` triangles (split across layers like `particle_scene`). |
| Building text editors from scratch | Use `serum.components.text_editor` or `markdown_editor` backed by `ui.SharedDocument` + `doc.mount(...)`. |

### 6. Verify

Run `blood check` and `blood test` after integrating components. On Windows, `blood check` and `blood lint` work reliably while the native D3D12 `pkg/ui` window backend is still experimental.
