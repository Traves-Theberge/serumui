/* Serum v0.4 — Group C web demos (glass_folder_cards, collapsible_sidebar, widget_grid,
   calendar_grid, folder_stack, terminal_window, code_diff, empty_state) */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Idempotent mount helper: tears down any previous mount on the same root element.
  function prep(d) {
    if (typeof d._rvCleanup === 'function') {
      try { d._rvCleanup(); } catch (_) {}
    }
    d._rvCleanup = null;
  }
  function finish(d, fn) {
    d._rvCleanup = fn;
    return fn;
  }

  /* ───────────────────── 1. Glass Folder Cards ───────────────────── */
  const GF_ART = {
    aurora: `<svg viewBox="0 0 192 124" preserveAspectRatio="none"><defs><linearGradient id="gfa-aur" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="0.48" stop-color="#6366f1"/><stop offset="1" stop-color="#e8605b"/></linearGradient></defs><rect width="192" height="124" fill="url(#gfa-aur)"/><path d="M-10 90 C40 20 80 110 130 40 C160 0 190 30 210 10 L210 130 L-10 130 Z" fill="#0d9488" opacity="0.45"/><circle cx="142" cy="36" r="24" fill="#f0abfc" opacity="0.65"/><circle cx="46" cy="44" r="14" fill="#5eead4" opacity="0.7"/></svg>`,
    ember: `<svg viewBox="0 0 192 124" preserveAspectRatio="none"><defs><linearGradient id="gfa-emb" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f59e0b"/><stop offset="0.55" stop-color="#ef4444"/><stop offset="1" stop-color="#7c2d12"/></linearGradient></defs><rect width="192" height="124" fill="url(#gfa-emb)"/><path d="M0 100 L48 30 L86 92 L128 18 L192 96 L192 124 L0 124 Z" fill="#7c2d12" opacity="0.42"/><circle cx="64" cy="44" r="20" fill="#fde68a" opacity="0.8"/><rect x="120" y="52" width="46" height="46" rx="8" fill="#fb923c" opacity="0.55" transform="rotate(18 143 75)"/></svg>`
  };
  const GF_THUMBS = [
    `<svg viewBox="0 0 120 50" preserveAspectRatio="none"><defs><linearGradient id="gt1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><rect width="120" height="50" fill="url(#gt1)"/><circle cx="86" cy="18" r="11" fill="#fef08a"/><path d="M0 50 L34 18 L62 50 L84 28 L120 50 Z" fill="#1e1b4b" opacity="0.75"/></svg>`,
    `<svg viewBox="0 0 120 50" preserveAspectRatio="none"><rect width="120" height="50" fill="#fef3c7"/><rect x="10" y="10" width="22" height="30" rx="3" fill="#e8605b"/><rect x="38" y="10" width="34" height="12" rx="2" fill="#1f2937" opacity="0.8"/><rect x="38" y="27" width="24" height="6" rx="2" fill="#9ca3af"/><circle cx="94" cy="25" r="14" fill="#f59e0b" opacity="0.7"/></svg>`,
    `<svg viewBox="0 0 120 50" preserveAspectRatio="none"><defs><linearGradient id="gt3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#7c2d12"/></linearGradient></defs><rect width="120" height="50" fill="url(#gt3)"/><circle cx="60" cy="30" r="14" fill="#fde047"/><path d="M0 42 Q30 30 60 40 T120 38 L120 50 L0 50 Z" fill="#431407"/></svg>`,
    `<svg viewBox="0 0 120 50" preserveAspectRatio="none"><rect width="120" height="50" fill="#ede9fe"/><polygon points="60,6 92,42 28,42" fill="#8b5cf6"/><polygon points="60,16 80,42 40,42" fill="#ec4899" opacity="0.8"/><circle cx="20" cy="14" r="7" fill="#14b8a6"/></svg>`,
    `<svg viewBox="0 0 120 50" preserveAspectRatio="none"><defs><linearGradient id="gt5" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#064e3b"/><stop offset="1" stop-color="#10b981"/></linearGradient></defs><rect width="120" height="50" fill="url(#gt5)"/><path d="M12 40 L36 12 L60 34 L84 10 L110 40" fill="none" stroke="#a7f3d0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  ];

  function gfFilePool(i) {
    const pool = [
      { name: 'Tokens.blood', meta: '17 roles' },
      { name: 'Components', meta: '68 files' },
      { name: 'Palette Lab', meta: '6 themes' },
      { name: 'Motion Specs', meta: 'Spring kit' },
      { name: 'Scene Tests', meta: '19 passing' },
      { name: 'Release Notes', meta: 'Changelog' },
      { name: 'Type Specimens', meta: 'Mono & Serif' },
      { name: 'Registry Spec', meta: 'OpenAPI 3.1' }
    ];
    const f = pool[i % pool.length];
    return { name: f.name, meta: f.meta, ti: i % GF_THUMBS.length };
  }

  const glass_folder_cards = {
    html() {
      return `<div class="stage-inner rv-gfolder" id="d">
        <div class="rv-gdesk">
          <div class="rv-gdesk-hint">FROSTED FOLDERS · DESK 04</div>
          <div class="rv-gdesk-tag">SVG + backdrop-blur</div>
          <div class="rv-gf-item is-open" data-folder="0">
            <svg class="rv-gf-back" viewBox="0 0 208 174"><defs><linearGradient id="gfb0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><path d="M0 22 Q0 10 10 10 L62 10 Q70 10 75 16 L84 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="url(#gfb0)"/><path d="M0 36 Q0 26 10 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="#0f766e" opacity="0.35"/></svg>
            <div class="rv-gf-art">${GF_ART.aurora}</div>
            <div class="rv-gf-sheet"></div><div class="rv-gf-sheet s2"></div>
            <div class="rv-gf-files"></div>
            <div class="rv-gf-glass">
              <div class="rv-gf-gtop"><span class="rv-gf-chip">aurora</span><button class="rv-gf-plus" type="button" aria-label="Add file" title="Add a file"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>
              <div class="rv-gf-gbot"><div class="rv-gf-name">My Files</div><div class="rv-gf-meta" data-meta>3 files</div></div>
            </div>
          </div>
          <div class="rv-gf-item" data-folder="1">
            <svg class="rv-gf-back" viewBox="0 0 208 174"><defs><linearGradient id="gfb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><path d="M0 22 Q0 10 10 10 L62 10 Q70 10 75 16 L84 26 L198 26 Q208 26 208 36 L208 162 Q208 174 196 174 L12 174 Q0 174 0 162 Z" fill="url(#gfb1)"/></svg>
            <div class="rv-gf-art">${GF_ART.ember}</div>
            <div class="rv-gf-sheet"></div><div class="rv-gf-sheet s2"></div>
            <div class="rv-gf-files"></div>
            <div class="rv-gf-glass">
              <div class="rv-gf-gtop"><span class="rv-gf-chip">ember</span><button class="rv-gf-plus" type="button" aria-label="Add file" title="Add a file"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>
              <div class="rv-gf-gbot"><div class="rv-gf-name">Archives</div><div class="rv-gf-meta" data-meta>2 files</div></div>
            </div>
          </div>
        </div>
        <div class="rv-gfoot">HOVER TO LEAN · CLICK TO OPEN · + TO ADD</div>
        <div class="rv-out" data-out>Click a file in the open fan, or + to drop in a new one.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const items = Array.from(d.querySelectorAll('.rv-gf-item'));
      const FANS = {
        1: [[0, -98, 0]],
        2: [[-58, -92, -7], [58, -92, 7]],
        3: [[-92, -88, -11], [0, -104, 0], [92, -88, 11]],
        4: [[-116, -84, -14], [-38, -102, -5], [38, -102, 5], [116, -84, 14]]
      };
      const state = {
        folders: [
          [gfFilePool(0), gfFilePool(1), gfFilePool(2)],
          [gfFilePool(4), gfFilePool(5)]
        ],
        names: ['My Files', 'Archives'],
        counter: 3,
        timers: new Set()
      };
      function later(fn, ms) {
        const id = setTimeout(() => { state.timers.delete(id); fn(); }, ms);
        state.timers.add(id);
        return id;
      }
      function renderFan(el, dropNewest) {
        const idx = Number(el.dataset.folder);
        const all = state.folders[idx];
        const visible = all.slice(-4);
        const slots = FANS[visible.length] || FANS[4];
        const wrap = el.querySelector('.rv-gf-files');
        const meta = el.querySelector('[data-meta]');
        meta.textContent = all.length + (all.length === 1 ? ' file' : ' files');
        wrap.innerHTML = visible.map((f, i) => {
          const s = slots[i];
          const thumb = GF_THUMBS[(f.ti != null ? f.ti : i) % GF_THUMBS.length];
          return `<div class="rv-gf-file" data-name="${esc(f.name)}" style="--fx:${s[0]}px;--fy:${s[1]}px;--fr:${s[2]}deg;z-index:${i + 1};transition-delay:${i * 32}ms">
            <div class="rv-gf-thumb">${thumb}</div>
            <div class="rv-gf-ftitle" title="${esc(f.name)}">${esc(f.name)}</div>
            <div class="rv-gf-fmeta">${esc(f.meta)}</div>
          </div>`;
        }).join('');
        Array.from(wrap.children).forEach((card) => {
          card.addEventListener('click', (ev) => {
            ev.stopPropagation();
            out('file: ' + card.dataset.name);
          });
        });
        if (dropNewest && wrap.lastElementChild) {
          const last = wrap.lastElementChild;
          last.style.transitionDelay = '0ms';
          last.classList.add('rv-drop');
          later(() => { last.classList.remove('rv-drop'); last.style.transitionDelay = ''; }, 660);
        }
      }
      items.forEach((el) => {
        const idx = Number(el.dataset.folder);
        renderFan(el, false);
        el.addEventListener('pointermove', (ev) => {
          const r = el.getBoundingClientRect();
          const nx = ((ev.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
          const ny = ((ev.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
          el.style.transform = `perspective(900px) rotateX(${(-ny * 7).toFixed(2)}deg) rotateY(${(nx * 9).toFixed(2)}deg) translateY(-6px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
        el.addEventListener('click', (ev) => {
          if (ev.target.closest('.rv-gf-plus') || ev.target.closest('.rv-gf-file')) return;
          const open = el.classList.toggle('is-open');
          out((open ? 'opened ' : 'closed ') + state.names[idx]);
        });
        const plus = el.querySelector('.rv-gf-plus');
        plus.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!el.classList.contains('is-open')) el.classList.add('is-open');
          const f = gfFilePool(state.counter++);
          state.folders[idx].push(f);
          renderFan(el, true);
          out('added "' + f.name + '" to ' + state.names[idx]);
        });
      });
      return finish(d, () => { state.timers.forEach(clearTimeout); state.timers.clear(); });
    }
  };

  /* ───────────────────── 2. Collapsible Sidebar ───────────────────── */
  const AS_ICONS = {
    dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M9 10.76V2h6v8.76L19 15H5l4-4.24z"/></svg>`
  };

  const collapsible_sidebar = {
    html() {
      const links = [
        ['Dashboard', 'dashboard'],
        ['Components', 'profile'],
        ['Settings', 'settings'],
        ['Registry', 'logout']
      ];
      const kpis = [
        ['Components', '68', '+12'],
        ['Palettes', '06', 'OKLCH'],
        ['Tests', '19', 'pass'],
        ['Deps', '00', 'zero']
      ];
      const skCard = (i) => `<div class="rv-aside-kpi">
        <div class="rv-aside-kpi-top"><span>${kpis[i][0]}</span><b>${kpis[i][2]}</b></div>
        <div class="rv-aside-kpi-val">${kpis[i][1]}</div>
      </div>`;
      const bigCard = (i) => i === 4
        ? `<div class="rv-aside-kpi rv-aside-chart">
            <div class="rv-aside-kpi-top"><span>Frame time</span><b>0.42ms</b></div>
            <div class="rv-aside-bars">${[38, 52, 44, 68, 58, 82, 74, 92, 79, 88].map((h, b) => `<i style="height:${h}%;${b === 7 ? 'background:var(--accent)' : ''}"></i>`).join('')}</div>
          </div>`
        : `<div class="rv-aside-kpi rv-aside-feed">
            <div class="rv-aside-kpi-top"><span>Recent activity</span><b>LIVE</b></div>
            <div class="rv-aside-feed-row"><i></i><span>ascii_art rebuilt</span><small>now</small></div>
            <div class="rv-aside-feed-row"><i></i><span>featured route added</span><small>2m</small></div>
            <div class="rv-aside-feed-row"><i></i><span>og-image deployed</span><small>9m</small></div>
          </div>`;
      return `<div class="stage-inner rv-aside-root rv-wide" id="d">
        <div class="rv-aside-shell">
          <div class="rv-aside-bar" id="rvAsBar">
            <div class="rv-aside-head">
              <button class="rv-aside-logo" type="button" data-act="logo" title="Pin / unpin sidebar">
                <svg class="rv-aside-svgmark" viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true">
                  <path d="M16 3C16 3 6.5 13.8 6.5 20.1C6.5 25.1 10.3 29.1 15.1 29.5V15.3L24.5 19.6C23.6 13.8 16 3 16 3Z" fill="var(--accent)"/>
                  <path d="M17.3 18.8V29.4C21.5 28.8 24.9 25.6 25.4 22.3L17.3 18.8Z" fill="currentColor"/>
                </svg><span class="rv-aside-lbl rv-aside-word">SerumUI</span>
              </button>
              <button class="rv-aside-pin" type="button" data-act="pin" title="Pin sidebar open" aria-label="Pin sidebar">${AS_ICONS.pin}</button>
            </div>
            <div class="rv-aside-links">
              ${links.map(([lbl, k], i) => `<button class="rv-aside-link${i === 0 ? ' is-active' : ''}" type="button" data-idx="${i}" data-label="${lbl}">
                <span class="rv-aside-ico">${AS_ICONS[k]}</span><span class="rv-aside-lbl">${lbl}</span>
              </button>`).join('')}
            </div>
            <button class="rv-aside-user" type="button" data-act="user">
              <span class="rv-aside-avatar">SU</span><span class="rv-aside-lbl">Rishabh</span>
            </button>
          </div>
          <div class="rv-aside-dash">
            <div class="rv-aside-dtop">
              <div class="rv-aside-crumb">Overview / <b id="rvAsCrumb">Dashboard</b></div>
              <div class="rv-aside-badge" id="rvAsBadge">hover sidebar · 60px</div>
            </div>
            <div class="rv-aside-top4">${[0, 1, 2, 3].map(skCard).join('')}</div>
            <div class="rv-aside-bot2">${[4, 5].map(bigCard).join('')}</div>
          </div>
        </div>
        <div class="rv-out" data-out>Hover sidebar to expand 60px ↔ 300px · click pin to lock open</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const bar = d.querySelector('#rvAsBar');
      const pinBtn = bar.querySelector('[data-act="pin"]');
      const crumb = d.querySelector('#rvAsCrumb');
      const badge = d.querySelector('#rvAsBadge');
      let hovered = false, pinned = false;
      function sync() {
        const open = hovered || pinned;
        bar.classList.toggle('is-open', open);
        pinBtn.classList.toggle('is-pinned', pinned);
        badge.textContent = open ? (pinned ? 'pinned · 300px' : 'expanded · 300px') : 'collapsed · 60px';
      }
      const onEnter = () => { hovered = true; sync(); };
      const onLeave = () => { hovered = false; sync(); };
      bar.addEventListener('mouseenter', onEnter);
      bar.addEventListener('mouseleave', onLeave);
      const onPin = (ev) => {
        ev.stopPropagation();
        pinned = !pinned;
        sync();
        out(pinned ? 'sidebar pinned open (300px)' : 'sidebar unpinned (hover to expand)');
      };
      bar.querySelector('[data-act="pin"]').addEventListener('click', onPin);
      bar.querySelector('[data-act="logo"]').addEventListener('click', (ev) => {
        ev.stopPropagation();
        pinned = !pinned;
        sync();
        out(pinned ? 'SerumUI logo clicked · pinned open' : 'unpinned sidebar');
      });
      bar.querySelector('[data-act="user"]').addEventListener('click', () => {
        out('navigate: Rishabh (profile)');
      });
      bar.querySelectorAll('.rv-aside-link').forEach((btn) => {
        btn.addEventListener('click', () => {
          bar.querySelectorAll('.rv-aside-link').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const lbl = btn.dataset.label;
          crumb.textContent = lbl;
          out('navigate: ' + lbl);
        });
      });
      sync();
      return finish(d, () => {
        bar.removeEventListener('mouseenter', onEnter);
        bar.removeEventListener('mouseleave', onLeave);
      });
    }
  };

  /* ───────────────────── 3. Widget Grid ───────────────────── */
  const widget_grid = {
    html() {
      const heatVals = [18, 35, 60, 85, 100, 24, 42, 72, 95, 65, 15, 30, 55, 80, 92];
      const bars14 = [34, 52, 44, 68, 58, 86, 74, 48, 92, 66, 78, 54, 96, 82];
      const b30 = Array.from({ length: 30 }, (_, i) => `<div class="rv-wg-b30${i === 9 || i === 22 ? ' amber' : ''}" style="height:${i === 9 || i === 22 ? 78 : 100}%"></div>`).join('');
      const traces = [
        ['#34d399', 'tr_8f2a', 'planner', 52, '62ms', '#34d399'],
        ['#fbbf24', 'tr_91cd', 'retriever', 84, '118ms', '#f59e0b'],
        ['#34d399', 'tr_a04e', 'synth', 34, '41ms', '#10b981']
      ];
      return `<div class="stage-inner rv-wgrid-root rv-wide" id="d">
        <div class="rv-wgrid-wrap">
          <div class="rv-wgrid-hint"><span>Drag and rearrange widgets to customize the layout.</span><span>observability / prod</span></div>
          <div class="rv-wgrid" id="rvWGrid">
            <div class="rv-wg-card wide" data-id="runs">
              <div class="rv-wg-head"><span class="rv-wg-title">Runs today</span><span class="rv-wg-meta">24h</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row">
                  <div><div class="rv-wg-metric">12,482</div><div class="rv-wg-sub">+12% yesterday</div></div>
                  <div class="rv-wg-heat">${heatVals.map((v) => `<div class="rv-wg-hcell" style="--a:${v}%"></div>`).join('')}</div>
                </div>
              </div>
            </div>
            <div class="rv-wg-card" data-id="health">
              <div class="rv-wg-head"><span class="rv-wg-title">System status</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-metric" style="font-size:23px">99.98%</div>
                <div><span class="rv-wg-pill-ok"><span class="rv-wg-tdot" style="background:var(--ok)"></span>Operational</span></div>
                <div class="rv-wg-bars30">${b30}</div>
              </div>
            </div>
            <div class="rv-wg-card" data-id="cost">
              <div class="rv-wg-head"><span class="rv-wg-title">Total cost</span><span class="rv-wg-meta">USD</span></div>
              <div class="rv-wg-body">
                <div><div class="rv-wg-metric" style="font-size:23px">$3,842</div><div class="rv-wg-sub warn">+8% MoM</div></div>
                <div class="rv-wg-bars14">${bars14.map((h, i) => `<div class="rv-wg-b14${i < 3 ? ' muted' : ''}" style="height:${h}%"></div>`).join('')}</div>
              </div>
            </div>
            <div class="rv-wg-card wide" data-id="traces">
              <div class="rv-wg-head"><span class="rv-wg-title">Recent traces</span><span class="rv-wg-live"><span class="rv-wg-livedot"></span>live</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row" style="align-items:baseline"><div class="rv-wg-metric" style="font-size:20px">p50 84ms</div><span class="rv-wg-meta">3,104 spans/min</span></div>
                <div class="rv-wg-tlist">${traces.map(([c, id, name, w, ms, bc]) => `<div class="rv-wg-trow">
                  <span class="rv-wg-tdot" style="background:${c}"></span><span class="rv-wg-tid">${id}</span><span class="rv-wg-tname">${name}</span>
                  <div class="rv-wg-tbarwrap"><div class="rv-wg-tbar" style="width:${w}%;background:${bc}"></div></div><span class="rv-wg-tms">${ms}</span>
                </div>`).join('')}</div>
              </div>
            </div>
            <div class="rv-wg-card wide" data-id="models">
              <div class="rv-wg-head"><span class="rv-wg-title">Token usage by model</span><span class="rv-wg-meta">by model · 24h</span></div>
              <div class="rv-wg-body">
                <div class="rv-wg-row" style="align-items:baseline"><div class="rv-wg-metric">12.3M</div><span class="rv-wg-meta">tokens</span></div>
                <div class="rv-wg-seg"><i style="width:46%;background:#3b82f6"></i><i style="width:30%;background:#60a5fa"></i><i style="width:16%;background:#93c5fd"></i><i style="width:8%;background:#52525b"></i></div>
                <div class="rv-wg-legend">
                  <span class="rv-wg-leg"><i style="background:#3b82f6"></i>gpt-5 46%</span>
                  <span class="rv-wg-leg"><i style="background:#60a5fa"></i>sonnet 30%</span>
                  <span class="rv-wg-leg"><i style="background:#93c5fd"></i>mini 16%</span>
                  <span class="rv-wg-leg"><i style="background:#52525b"></i>other 8%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="rv-out" data-out>Pick up any widget card and drag it over another slot.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const grid = d.querySelector('#rvWGrid');
      let drag = null;
      const cleanups = [];

      function flipsBefore() {
        const map = new Map();
        Array.from(grid.children).forEach((c) => {
          if (c._rvFlip) { c._rvFlip.cancel(); c._rvFlip = null; }
          map.set(c, c.getBoundingClientRect());
        });
        return map;
      }
      function flipsAfter(before, skipEl) {
        Array.from(grid.children).forEach((c) => {
          if (c === skipEl) return;
          const prev = before.get(c);
          if (!prev) return;
          const now = c.getBoundingClientRect();
          const dx = prev.left - now.left;
          const dy = prev.top - now.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          if (c._rvFlip) c._rvFlip.cancel();
          c._rvFlip = c.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
            { duration: 330, easing: 'cubic-bezier(.22,1,.36,1)' }
          );
        });
      }

      function onMove(ev) {
        if (!drag) return;
        const dist = Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy);
        if (!drag.active && dist < 5) return;
        if (!drag.active) {
          drag.active = true;
          drag.el.classList.add('rv-dragging');
          out('moving "' + drag.el.dataset.id + '" — release to drop');
        }
        const el = drag.el;
        el.style.transform = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
        const r = el.getBoundingClientRect();
        const px = ev.clientX, py = ev.clientY;
        let target = null;
        Array.from(grid.children).forEach((c) => {
          if (c === el) return;
          const b = c.getBoundingClientRect();
          if (px >= b.left - 6 && px <= b.right + 6 && py >= b.top - 6 && py <= b.bottom + 6) target = c;
        });
        if (!target) {
          // fall back to dragged card center
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          Array.from(grid.children).forEach((c) => {
            if (c === el) return;
            const b = c.getBoundingClientRect();
            if (cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom) target = c;
          });
        }
        if (target) {
          const b = target.getBoundingClientRect();
          const sameBand = py > b.top + 14 && py < b.bottom - 14;
          const insertBefore = sameBand ? px < b.left + b.width / 2 : py < b.top + b.height / 2;
          const refNode = insertBefore ? target : target.nextSibling;
          const alreadyThere = refNode === el ||
            (insertBefore && el.nextSibling === target) ||
            (!insertBefore && el.previousSibling === target);
          if (!alreadyThere) {
            // keep dragged card visually glued across layout shift
            const layoutBeforeLeft = r.left - drag.tx;
            const layoutBeforeTop = r.top - drag.ty;
            const before = flipsBefore();
            grid.insertBefore(el, refNode);
            el.style.transition = 'none';
            const rAfter = el.getBoundingClientRect();
            drag.tx += layoutBeforeLeft - rAfter.left;
            drag.ty += layoutBeforeTop - rAfter.top;
            el.style.transform = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
            flipsAfter(before, el);
          }
        }
      }

      function endDrag(ev) {
        if (!drag) return;
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        window.removeEventListener('keydown', onKey, true);
        const el = drag.el;
        if (drag.active) {
          const fromT = `translate(${drag.tx}px, ${drag.ty}px) scale(1.03)`;
          el.classList.remove('rv-dragging');
          el.style.transform = '';
          el.style.transition = '';
          if (el._rvDrop) el._rvDrop.cancel();
          el._rvDrop = el.animate(
            [{ transform: fromT }, { transform: 'translate(0px, 0px) scale(1)' }],
            { duration: 420, easing: 'cubic-bezier(.22,1.28,.36,1)' }
          );
          out('dropped "' + el.dataset.id + '" · layout saved');
        }
        drag = null;
      }
      function onUp() { endDrag(); }
      function onKey(ev) { if (ev.key === 'Escape') endDrag(); }

      function onDown(ev) {
        if (ev.button !== 0) return;
        const card = ev.target.closest('.rv-wg-card');
        if (!card || !grid.contains(card)) return;
        if (drag) endDrag();
        ev.preventDefault();
        drag = { el: card, sx: ev.clientX, sy: ev.clientY, tx: 0, ty: 0, active: false };
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onUp, true);
        window.addEventListener('keydown', onKey, true);
      }
      grid.addEventListener('pointerdown', onDown);
      cleanups.push(() => grid.removeEventListener('pointerdown', onDown));
      return finish(d, () => {
        endDrag();
        cleanups.forEach((fn) => fn());
        Array.from(grid.children).forEach((c) => {
          if (c._rvFlip) c._rvFlip.cancel();
          if (c._rvDrop) c._rvDrop.cancel();
        });
      });
    }
  };

  /* ───────────────────── 4. Glass Calendar ───────────────────── */
  const calendar_grid = {
    html() {
      const dotDays = { 4: '#7dd3fc', 11: '#f0abfc', 17: '#fde047', 24: '#6ee7b7', 29: '#93c5fd' };
      const days = [];
      for (let d = 1; d <= 31; d++) {
        const dt = new Date(2026, 11, d);
        const wd = dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
        days.push(`<button class="rv-gcal-day" type="button" data-day="${d}" aria-label="December ${d}, ${wd}">
          <span class="rv-gcal-wd">${wd}</span>
          <span class="rv-gcal-num">${d}</span>
          <span class="rv-gcal-dots">${dotDays[d] ? `<span class="rv-gcal-dot" data-dot style="background:${dotDays[d]}"></span>` : ''}</span>
        </button>`);
      }
      return `<div class="stage-inner rv-gcal-root" id="d">
        <div class="rv-gcal-stage">
          <div class="rv-gcal-wall">
            <svg viewBox="0 0 700 400" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="gcw-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#090609"/><stop offset="0.52" stop-color="#3a0b16"/><stop offset="1" stop-color="#0c0810"/></linearGradient>
                <radialGradient id="gcw-b1" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#e11d48"/><stop offset="1" stop-color="#e11d48" stop-opacity="0"/></radialGradient>
                <radialGradient id="gcw-b2" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#f97316" stop-opacity="0"/></radialGradient>
                <radialGradient id="gcw-b3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#9f1239"/><stop offset="1" stop-color="#9f1239" stop-opacity="0"/></radialGradient>
                <radialGradient id="gcw-b4" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#4c1d95"/><stop offset="1" stop-color="#4c1d95" stop-opacity="0"/></radialGradient>
              </defs>
              <rect width="700" height="400" fill="url(#gcw-bg)"/>
              <circle cx="150" cy="96" r="220" fill="url(#gcw-b1)" opacity="0.65"/>
              <circle cx="570" cy="116" r="200" fill="url(#gcw-b2)" opacity="0.45"/>
              <circle cx="510" cy="340" r="230" fill="url(#gcw-b3)" opacity="0.65"/>
              <circle cx="120" cy="336" r="190" fill="url(#gcw-b4)" opacity="0.4"/>
              <path d="M-40 260 C120 120 260 360 430 190 S660 80 760 210" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="38" stroke-linecap="round"/>
              <path d="M-40 120 C150 240 300 30 480 140 S680 260 760 120" fill="none" stroke="rgba(253,164,175,0.14)" stroke-width="22" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="rv-gcal-card">
            <div class="rv-gcal-head">
              <div class="rv-gcal-title"><div class="rv-gcal-mon">December</div><div class="rv-gcal-yr">2026 · WINTER</div></div>
              <div class="rv-gcal-nav">
                <button class="rv-gcal-btn" type="button" data-step="-1" aria-label="Previous day">‹</button>
                <button class="rv-gcal-btn" type="button" data-step="1" aria-label="Next day">›</button>
              </div>
            </div>
            <div class="rv-gcal-strip" id="rvGcStrip">
              <div class="rv-gcal-pill" id="rvGcPill"></div>
              ${days.join('')}
            </div>
            <div class="rv-gcal-foot"><span id="rvGcRead">Selected · Thursday, Dec 17</span><span class="rv-gcal-evt" id="rvGcEvt"></span></div>
          </div>
        </div>
        <div class="rv-out" data-out>Select a day in the strip — pill glides &amp; strip centers smoothly.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const strip = d.querySelector('#rvGcStrip');
      const pill = d.querySelector('#rvGcPill');
      const read = d.querySelector('#rvGcRead');
      const evt = d.querySelector('#rvGcEvt');
      const dayEls = Array.from(strip.querySelectorAll('.rv-gcal-day'));
      const events = { 4: 'Design review', 11: 'Release v0.4', 17: 'Winter gala · 19:00', 24: 'Holiday offsite', 29: 'Year-end retro' };
      let sel = 17;

      function selectDay(dayNum, smooth, announce) {
        sel = Math.max(1, Math.min(31, dayNum));
        const el = dayEls[sel - 1];
        if (!el) return;
        dayEls.forEach((n, i) => n.classList.toggle('is-sel', i === sel - 1));
        pill.style.width = el.offsetWidth + 'px';
        pill.style.transform = `translateX(${el.offsetLeft}px)`;
        const targetLeft = el.offsetLeft - strip.clientWidth / 2 + el.offsetWidth / 2;
        if (smooth) strip.scrollTo({ left: targetLeft, behavior: 'smooth' });
        else strip.scrollTo({ left: targetLeft, behavior: 'instant' });
        const dt = new Date(2026, 11, sel);
        const full = dt.toLocaleDateString('en-US', { weekday: 'long' });
        const short = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        read.textContent = 'Selected · ' + full + ', ' + short;
        evt.textContent = events[sel] || '';
        if (announce) out('selected Dec ' + sel + ' (' + full + ')' + (events[sel] ? ' · ' + events[sel] : ''));
      }
      // Let layout settle before positioning initial pill
      selectDay(17, false, false);
      requestAnimationFrame(() => selectDay(sel, false, false));

      dayEls.forEach((el) => {
        el.addEventListener('click', () => selectDay(Number(el.dataset.day), true, true));
      });
      d.querySelectorAll('.rv-gcal-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = Number(btn.dataset.step);
          const next = sel + step < 1 ? 31 : (sel + step > 31 ? 1 : sel + step);
          selectDay(next, true, true);
        });
      });
      const onResize = () => selectDay(sel, false, false);
      window.addEventListener('resize', onResize);
      return finish(d, () => window.removeEventListener('resize', onResize));
    }
  };

  /* ───────────────────── 5. 3D Folder Stack ───────────────────── */
  const F3_THUMBS = {
    Lumnia: `<svg viewBox="0 0 132 76" preserveAspectRatio="none"><defs><linearGradient id="f3l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset="1" stop-color="#f43f5e"/></linearGradient></defs><rect width="132" height="76" fill="url(#f3l)"/><circle cx="86" cy="34" r="20" fill="#fff1d6"/><path d="M0 58 Q40 44 80 58 T132 52 L132 76 L0 76 Z" fill="#7f1d1d" opacity="0.75"/><text x="12" y="30" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#fff8ee">Lu</text></svg>`,
    Prism: `<svg viewBox="0 0 132 76" preserveAspectRatio="none"><rect width="132" height="76" fill="#0f1020"/><line x1="4" y1="36" x2="54" y2="38" stroke="#ffffff" stroke-width="2.5"/><polygon points="66,12 44,62 88,62" fill="none" stroke="#e2e8f0" stroke-width="2.2" stroke-linejoin="round"/><polygon points="86,37 130,22 130,30" fill="#ef4444"/><polygon points="86,38 130,30 130,38" fill="#f59e0b"/><polygon points="86,39 130,38 130,46" fill="#22c55e"/><polygon points="86,40 130,46 130,54" fill="#3b82f6"/><polygon points="86,41 130,54 130,62" fill="#8b5cf6"/></svg>`,
    Vertex: `<svg viewBox="0 0 132 76" preserveAspectRatio="none"><defs><linearGradient id="f3v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#064e3b"/><stop offset="1" stop-color="#0d9488"/></linearGradient></defs><rect width="132" height="76" fill="url(#f3v)"/><g stroke="#6ee7b7" stroke-width="1" opacity="0.75"><polygon points="22,54 44,18 66,52" fill="rgba(52,211,153,0.2)"/><polygon points="44,18 90,26 66,52" fill="rgba(110,231,183,0.18)"/><polygon points="90,26 114,56 66,52" fill="rgba(20,184,166,0.3)"/><polygon points="22,54 66,52 48,70" fill="none"/><line x1="44" y1="18" x2="114" y2="56"/></g><g fill="#ecfdf5"><circle cx="22" cy="54" r="2.6"/><circle cx="44" cy="18" r="3"/><circle cx="90" cy="26" r="2.8"/><circle cx="66" cy="52" r="3.4"/><circle cx="114" cy="56" r="2.6"/></g></svg>`
  };

  const folder_stack = {
    html() {
      const projects = ['Lumnia', 'Prism', 'Vertex'];
      return `<div class="stage-inner rv-f3-root" id="d">
        <div class="rv-f3-stage" id="rvF3Stage">
          <div class="rv-f3-floor"></div>
          <div class="rv-f3-wrap" id="rvF3Wrap" role="button" tabindex="0" aria-label="Branding folder">
            <svg class="rv-f3-back" viewBox="0 0 250 182">
              <defs><linearGradient id="f3back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d49d49"/><stop offset="1" stop-color="#b77d2c"/></linearGradient></defs>
              <path d="M0 22 Q0 10 10 10 L70 10 Q79 10 85 17 L94 28 L238 28 Q250 28 250 40 L250 170 Q250 182 238 182 L12 182 Q0 182 0 170 Z" fill="url(#f3back)"/>
              <path d="M6 32 L244 32 L244 174 L6 174 Z" fill="#8a5a19" opacity="0.16"/>
            </svg>
            <div class="rv-f3-paper"></div><div class="rv-f3-paper p2"></div>
            <div class="rv-f3-cards">
              ${projects.map((p, i) => `<div class="rv-f3-card c${i}" data-proj="${p}">
                <div class="rv-f3-thumb">${F3_THUMBS[p]}</div>
                <div class="rv-f3-cap"><span>${p}</span><span>↗</span></div>
              </div>`).join('')}
            </div>
            <div class="rv-f3-front">
              <div class="rv-f3-shine"></div>
              <div class="rv-f3-flabel"><div class="rv-f3-fname">Branding</div><div class="rv-f3-fmeta">3 projects</div></div>
            </div>
          </div>
        </div>
        <div class="rv-f3-cap-row">
          <div class="rv-f3-cap-title">Branding</div>
          <div class="rv-f3-cap-hint">hover to open · click folder to pin · click card to open</div>
        </div>
        <div class="rv-out" data-out>Folder closed — 3 projects inside.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const stage = d.querySelector('#rvF3Stage');
      const wrap = d.querySelector('#rvF3Wrap');
      let hovered = false, pinned = false, wasOpen = false;
      function sync() {
        const open = hovered || pinned;
        stage.classList.toggle('is-open', open);
        wrap.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open !== wasOpen) {
          wasOpen = open;
          out(open ? 'folder open — Lumnia, Prism, Vertex' : 'folder closed — 3 projects inside');
        }
      }
      const onEnter = () => { hovered = true; sync(); };
      const onLeave = () => { hovered = false; sync(); };
      wrap.addEventListener('mouseenter', onEnter);
      wrap.addEventListener('mouseleave', onLeave);
      wrap.addEventListener('click', (ev) => {
        const card = ev.target.closest('.rv-f3-card');
        if (card) {
          ev.stopPropagation();
          out('open project: ' + card.dataset.proj);
          return;
        }
        pinned = !pinned;
        sync();
        out(pinned ? 'pinned Branding folder open' : 'unpinned Branding folder');
      });
      wrap.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          pinned = !pinned;
          sync();
          out(pinned ? 'pinned Branding folder open' : 'unpinned Branding folder');
        }
      });
      return finish(d, () => {
        wrap.removeEventListener('mouseenter', onEnter);
        wrap.removeEventListener('mouseleave', onLeave);
      });
    }
  };

  /* ───────────────────── 6. Terminal Window ───────────────────── */
  const terminal_window = {
    html() {
      return `<div class="stage-inner rv-term-root" id="d">
        <div class="rv-twin">
          <div class="rv-twin-bar">
            <div class="rv-twin-dots"><span class="rv-twin-dot r"></span><span class="rv-twin-dot y"></span><span class="rv-twin-dot g"></span></div>
            <div class="rv-twin-title">serum — blood — 80×24</div>
            <button class="rv-twin-replay" type="button" id="rvTwReplay">Replay ↻</button>
          </div>
          <pre class="rv-twin-body" id="rvTwBody"></pre>
        </div>
        <div class="rv-out" data-out>Typewriter session · blood pkg lock → check → test</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const body = d.querySelector('#rvTwBody');
      const replay = d.querySelector('#rvTwReplay');
      const timers = new Set();
      let dead = false;
      function later(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!dead) fn();
        }, ms);
        timers.add(id);
        return id;
      }
      function clearAll() {
        timers.forEach(clearTimeout);
        timers.clear();
      }
      const script = [
        { cmd: 'blood pkg lock', outs: [['✓ locked 8 dependencies', 'ok'], ['  ui · motion · std.net +5 more', 'dim']] },
        { cmd: 'blood check', outs: [['✓ checked 75 files (0 errors) in 0.42s', 'ok']] },
        { cmd: 'blood test', outs: [['→ running 128 headless ui tests...', 'info'], ['✓ passed 128 / 128 · 0 failed · 1.94s', 'ok']] },
        { cmd: 'serum build --native', outs: [['✓ serum.app ready in 1.8s · 4.2 MB', 'ok']] }
      ];
      function play() {
        clearAll();
        body.innerHTML = '';
        let stepIdx = 0;
        function nextStep() {
          if (dead || stepIdx >= script.length) {
            const idle = document.createElement('span');
            idle.className = 'rv-tl';
            idle.innerHTML = '<span class="rv-tp">$</span> ';
            idle.appendChild(cur);
            body.appendChild(idle);
            out('session complete — click Replay to run again');
            return;
          }
          const s = script[stepIdx++];
          const line = document.createElement('span');
          line.className = 'rv-tl';
          const prompt = document.createElement('span');
          prompt.className = 'rv-tp';
          prompt.textContent = '$ ';
          const cmdSpan = document.createElement('span');
          cmdSpan.className = 'rv-tc';
          line.appendChild(prompt);
          line.appendChild(cmdSpan);
          line.appendChild(cur);
          body.appendChild(line);
          let ci = 0;
          function typeChar() {
            if (dead) return;
            if (ci < s.cmd.length) {
              cmdSpan.textContent += s.cmd[ci++];
              later(typeChar, 34 + ((ci * 17) % 23));
            } else {
              later(() => {
                cur.remove();
                s.outs.forEach(([txt, cls], oi) => {
                  const ol = document.createElement('span');
                  ol.className = 'rv-tl';
                  const glyph = txt.startsWith('✓') ? '<span class="rv-tok">✓</span>' + esc(txt.slice(1)) : cls === 'info' ? '<span class="rv-tinfo">→</span>' + esc(txt.slice(1)) : '<span class="rv-tdim">' + esc(txt) + '</span>';
                  ol.innerHTML = glyph;
                  later(() => {
                    ol.style.display = 'block';
                    body.appendChild(ol);
                    body.scrollTop = body.scrollHeight;
                  }, oi * 220);
                });
                later(nextStep, s.outs.length * 220 + 360);
              }, 260);
            }
          }
          cur.style.display = 'inline-block';
          typeChar();
        }
        const cur = document.createElement('span');
        cur.className = 'rv-tcur';
        nextStep();
      }
      // Keep cursor positioned cleanly: helper spans managed per line
      replay.addEventListener('click', () => { out('replaying terminal session...'); play(); });
      play();
      return finish(d, () => { dead = true; clearAll(); });
    }
  };

  /* ───────────────────── 7. Code Diff ───────────────────── */
  function hlCode(raw) {
    // Simple deterministic tokenizer for Blood code (strings, comments, keywords, numbers)
    const escRaw = esc(raw);
    const parts = escRaw.split(/(&quot;.*?&quot;)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('&quot;')) return `<span class="rv-tk-st">${part}</span>`;
      if (part.trim().startsWith('//')) return `<span class="rv-tk-cm">${part}</span>`;
      return part.split(/(\b(?:pub|priv|fn|let|if|else|return|for|in|true|false|match|struct)\b|\b\d+(?:\.\d+)?\b|\b(?:ui|f32|u64|bool|str)\b|serum\.Palette)/g).map((tok) => {
        if (!tok) return '';
        if (/^(pub|priv|fn|let|if|else|return|for|in|true|false|match)$/.test(tok)) return `<span class="rv-tk-kw">${tok}</span>`;
        if (/^(ui|f32|u64|bool|str|serum\.Palette)$/.test(tok)) return `<span class="rv-tk-ty">${tok}</span>`;
        if (/^\d/.test(tok)) return `<span class="rv-tk-num">${tok}</span>`;
        return tok;
      }).join('');
    }).join('');
  }

  const code_diff = {
    html() {
      const rows = [
        { t: 'hunk', text: '@@ -14,10 +14,11 @@ pub fn focus_ring(p: serum.Palette, focus: bool) -> ui.Style' },
        { t: 'ctx', old: 14, nw: 14, code: '    let base = ui.Style {' },
        { t: 'del', old: 15, nw: '', code: '        border: .Some(p.border)' },
        { t: 'del', old: 16, nw: '', code: '        border_w: 1.0' },
        { t: 'del', old: 17, nw: '', code: '        radius: 8.0' },
        { t: 'add', old: '', nw: 15, code: '        border: .Some(if focus { p.accent } else { p.border })' },
        { t: 'add', old: '', nw: 16, code: '        border_w: if focus { 1.5 } else { 1.0 }' },
        { t: 'add', old: '', nw: 17, code: '        radius: 10.0' },
        { t: 'ctx', old: 18, nw: 18, code: '        animate: true' },
        { t: 'fold', n: 4 },
        { t: 'ctx', old: 23, nw: 24, code: '    }' },
        { t: 'del', old: 24, nw: '', code: '    return base.with_alpha(0.85)' },
        { t: 'add', old: '', nw: 25, code: '    return base.shadow(if focus { 12.0 } else { 0.0 })' }
      ];
      const hiddenRows = [
        { t: 'ctx', old: 19, nw: 19, code: '        pad: ui.Insets.all(8.0)' },
        { t: 'ctx', old: 20, nw: 20, code: '        hover_bg: .Some(p.accent_soft)' },
        { t: 'ctx', old: 21, nw: 21, code: '        // shared across native and web shells' },
        { t: 'ctx', old: 22, nw: 23, code: '        color: .Some(p.text)' }
      ];
      function renderRow(r) {
        if (r.t === 'hunk') return `<div class="rv-dline hunk"><span class="rv-dg"></span><span class="rv-dg"></span><span class="rv-dsign"></span><span class="rv-dcode">${esc(r.text)}</span></div>`;
        if (r.t === 'fold') return `<div class="rv-dline hunk rv-dexp" data-exp role="button" tabindex="0"><span class="rv-dg">⋯</span><span class="rv-dg">⋯</span><span class="rv-dsign">⌄</span><span class="rv-dcode">Show ${r.n} hidden lines</span></div>`;
        const sign = r.t === 'add' ? '+' : r.t === 'del' ? '-' : '';
        return `<div class="rv-dline ${r.t === 'add' ? 'add' : r.t === 'del' ? 'del' : ''}" data-kind="${r.t}">
          <span class="rv-dg">${r.old}</span><span class="rv-dg">${r.nw}</span><span class="rv-dsign">${sign}</span><span class="rv-dcode">${hlCode(r.code)}</span>
        </div>`;
      }
      return `<div class="stage-inner rv-cdiff-root" id="d">
        <div class="rv-dcard">
          <div class="rv-dhead">
            <div class="rv-dfile">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span>src/theme.blood</span>
            </div>
            <div class="rv-dmeta-r">
              <span class="rv-dadd">+5</span><span class="rv-ddel">−4</span>
              <button class="rv-dbtn" type="button" id="rvDCollapse">Collapse diff</button>
            </div>
          </div>
          <div class="rv-dcollapse" id="rvDColl">
            <div class="rv-dinner">
              <div class="rv-dlines" id="rvDLines">${rows.map(renderRow).join('')}</div>
            </div>
          </div>
          <div class="rv-dfoot">
            <label class="rv-dviewed"><input type="checkbox" id="rvDViewed"> Viewed</label>
            <span id="rvDCount">+5 additions · −4 deletions · 2 gutters</span>
          </div>
        </div>
        <div class="rv-out" data-out>Click the ⋯ hunk to expand hidden context, or Collapse diff.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const coll = d.querySelector('#rvDColl');
      const cbtn = d.querySelector('#rvDCollapse');
      const viewed = d.querySelector('#rvDViewed');
      const lines = d.querySelector('#rvDLines');
      const hidden = [
        [19, 19, '        pad: ui.Insets.all(8.0)'],
        [20, 20, '        hover_bg: .Some(p.accent_soft)'],
        [21, 21, '        // shared across native and web shells'],
        [22, 23, '        color: .Some(p.text)']
      ];
      let collapsed = false, expanded = false;

      function setCollapsed(next) {
        collapsed = next;
        coll.classList.toggle('is-closed', collapsed);
        cbtn.textContent = collapsed ? 'Expand diff' : 'Collapse diff';
        out(collapsed ? 'diff collapsed' : 'diff expanded');
      }
      cbtn.addEventListener('click', () => {
        viewed.checked = collapsed ? viewed.checked : false;
        if (!collapsed) viewed.checked = false;
        setCollapsed(!collapsed);
      });
      viewed.addEventListener('change', () => setCollapsed(viewed.checked));

      function bindExp() {
        const btn = lines.querySelector('[data-exp]');
        if (!btn) return;
        const toggle = () => {
          expanded = !expanded;
          if (expanded) {
            const html = hidden.map(([o, n, code]) => `<div class="rv-dline" data-hidden="1"><span class="rv-dg">${o}</span><span class="rv-dg">${n}</span><span class="rv-dsign"></span><span class="rv-dcode">${hlCode(code)}</span></div>`).join('');
            btn.insertAdjacentHTML('afterend', html);
            btn.querySelector('.rv-dcode').textContent = 'Hide 4 unchanged lines';
            out('expanded 4 hidden context lines');
          } else {
            lines.querySelectorAll('[data-hidden]').forEach((n) => n.remove());
            btn.querySelector('.rv-dcode').textContent = 'Show 4 hidden lines';
            out('collapsed unchanged context');
          }
        };
        btn.addEventListener('click', toggle);
        btn.addEventListener('keydown', (e) => { if (e.key === 'Enter') toggle(); });
      }
      bindExp();
      return finish(d, () => {});
    }
  };

  /* ───────────────────── 8. Empty State ───────────────────── */
  const FOLDER_PLUS_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`;
  const CHECK_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const empty_state = {
    html() {
      return `<div class="stage-inner rv-es-root" id="d">
        <div class="rv-es-stage"><div class="rv-es-card" id="rvEsCard"></div></div>
        <div class="rv-out" data-out>Empty → populated state transition · click “+ New project”.</div>
      </div>`;
    },
    mount(d, out) {
      prep(d);
      const card = d.querySelector('#rvEsCard');
      function renderEmpty() {
        card.innerHTML = `<div class="rv-es-in">
          <div class="rv-es-tile">${FOLDER_PLUS_SVG}</div>
          <div class="rv-es-title">No projects yet</div>
          <div class="rv-es-desc">Get started by creating a new project. All indexing runs locally on your device.</div>
          <div class="rv-es-actions">
            <button class="btn primary" type="button" id="rvEsNew">+ New project</button>
            <button class="btn secondary" type="button" id="rvEsImport">Import existing</button>
          </div>
        </div>`;
        card.querySelector('#rvEsNew').addEventListener('click', () => { out('action: CreateProject → created aurora-index'); renderCreated('aurora-index', 'created'); });
        card.querySelector('#rvEsImport').addEventListener('click', () => { out('imported local workspace ~/workspaces/blood-lsp'); renderCreated('blood-lsp', 'imported'); });
      }
      function renderCreated(name, mode) {
        card.innerHTML = `<div class="rv-es-in">
          <div class="rv-es-tile ok">${CHECK_SVG}</div>
          <div class="rv-es-title">Project ready</div>
          <div class="rv-es-desc">${mode === 'created' ? 'Your workspace is indexed and ready to search.' : 'Existing folder imported and indexed locally.'}</div>
          <div class="rv-es-proj">
            <div class="rv-es-proj-row">
              <span class="rv-es-pname"><span class="rv-es-gdot"></span>${esc(name)}</span>
              <span class="rv-es-pmeta">Ready</span>
            </div>
            <div class="rv-es-bar"><i></i></div>
            <div class="rv-es-proj-row"><span class="rv-es-pmeta">~/projects/${esc(name)}</span><span class="rv-es-pmeta">just now · 0 errors</span></div>
          </div>
          <div class="rv-es-actions">
            <button class="btn primary" type="button" id="rvEsOpen">Open project →</button>
          </div>
          <button class="rv-es-reset" type="button" id="rvEsReset">Reset to empty state</button>
        </div>`;
        card.querySelector('#rvEsOpen').addEventListener('click', () => out('open project: ' + name));
        card.querySelector('#rvEsReset').addEventListener('click', () => { renderEmpty(); out('reset to empty state'); });
      }
      renderEmpty();
      return finish(d, () => {});
    }
  };

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    glass_folder_cards,
    collapsible_sidebar,
    widget_grid,
    calendar_grid,
    folder_stack,
    terminal_window,
    code_diff,
    empty_state
  });
})();
