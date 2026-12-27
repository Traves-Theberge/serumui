/* Group A — Aceternity faithful web demos (tilt_card, ascii_art, cards_block,
   text_hover_effect, comet_card, container_text_flip, draggable_card, footer_four_grids) */
(function () {
  "use strict";

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {});

  var uidCounter = 0;
  function uid(prefix) {
    uidCounter += 1;
    return "rv-" + prefix + "-" + uidCounter;
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function makeLifecycle(d) {
    if (typeof d._rvCleanup === "function") {
      try { d._rvCleanup(); } catch (e) { /* noop */ }
      d._rvCleanup = null;
    }
    var cleanups = [];
    var done = false;
    return {
      on: function (target, ev, fn, opts) {
        if (!target) return;
        target.addEventListener(ev, fn, opts);
        cleanups.push(function () { target.removeEventListener(ev, fn, opts); });
      },
      add: function (fn) { cleanups.push(fn); },
      finish: function () {
        var run = function () {
          if (done) return;
          done = true;
          cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* noop */ } });
          cleanups = [];
          if (d._rvCleanup === run) d._rvCleanup = null;
        };
        d._rvCleanup = run;
        return run;
      }
    };
  }

  /* ─────────────────────────────────────────────────────────────────────────
     1. tilt_card — Aceternity 3D Card Effect (.refs/3d-card.tsx)
  ───────────────────────────────────────────────────────────────────────── */
  var TILT_ART_SVG = (function () {
    return '' +
      '<svg viewBox="0 0 304 176" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
        '<linearGradient id="tc-sky" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#140b2e"/><stop offset="45%" stop-color="#4a1238"/>' +
          '<stop offset="78%" stop-color="#a81c3c"/><stop offset="100%" stop-color="#f05a3c"/>' +
        '</linearGradient>' +
        '<radialGradient id="tc-sun" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#fff5eb"/><stop offset="45%" stop-color="#ffb38a"/>' +
          '<stop offset="80%" stop-color="#ef4444" stop-opacity=".65"/><stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="tc-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7c1d4e"/><stop offset="100%" stop-color="#2b0d2e"/></linearGradient>' +
        '<linearGradient id="tc-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4a123a"/><stop offset="100%" stop-color="#160720"/></linearGradient>' +
        '<linearGradient id="tc-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#230a26"/><stop offset="100%" stop-color="#0b0414"/></linearGradient>' +
      '</defs>' +
      '<rect width="304" height="176" fill="url(#tc-sky)"/>' +
      '<circle cx="212" cy="70" r="68" fill="url(#tc-sun)" opacity=".85"/>' +
      '<circle cx="212" cy="70" r="29" fill="#ffe7d1"/>' +
      '<circle cx="212" cy="70" r="29" fill="#ff8c69" opacity=".28"/>' +
      '<g fill="#ffffff" opacity=".7">' +
        '<circle cx="22" cy="22" r="1"/><circle cx="58" cy="38" r=".8"/><circle cx="91" cy="18" r="1.1"/>' +
        '<circle cx="124" cy="30" r=".7"/><circle cx="156" cy="14" r="1"/><circle cx="268" cy="24" r="1.1"/>' +
        '<circle cx="285" cy="48" r=".8"/><circle cx="44" cy="58" r=".7"/><circle cx="182" cy="34" r=".7"/>' +
      '</g>' +
      '<path d="M0 128 L32 96 L56 112 L92 76 L126 110 L158 88 L196 118 L236 92 L274 114 L304 98 L304 176 L0 176 Z" fill="url(#tc-far)"/>' +
      '<path d="M92 76 L104 92 L92 88 L80 96 Z" fill="#f59e8b" opacity=".38"/>' +
      '<path d="M0 146 L38 118 L74 136 L118 104 L152 132 L186 110 L232 142 L272 120 L304 136 L304 176 L0 176 Z" fill="url(#tc-mid)"/>' +
      '<path d="M118 104 L130 120 L118 115 L106 122 Z" fill="#fda4af" opacity=".28"/>' +
      '<path d="M0 162 L46 138 L86 154 L138 128 L182 152 L228 134 L272 156 L304 148 L304 176 L0 176 Z" fill="url(#tc-near)"/>' +
      '<g stroke="#f43f5e" stroke-opacity=".22" stroke-width="1" fill="none">' +
        '<path d="M0 170 Q76 160 152 170 T304 168"/><path d="M0 175 Q90 168 180 175 T304 173"/>' +
      '</g>' +
      '</svg>';
  })();

  var tilt_card = {
    html: function () {
      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-tilt-persp">' +
          '<div class="rv-tilt-rot rv-tilt-body" data-rot>' +
            '<div class="rv-tilt-sheen"></div>' +
            '<div class="rv-tilt-item rv-tilt-z50">' +
              '<h3 class="rv-tilt-title">Make things float in air</h3>' +
              '<p class="rv-tilt-sub">Hover over this card to unleash the power of CSS perspective</p>' +
            '</div>' +
            '<div class="rv-tilt-item rv-tilt-z80">' +
              '<div class="rv-tilt-hero">' + TILT_ART_SVG + '</div>' +
            '</div>' +
            '<div class="rv-tilt-bottom">' +
              '<div class="rv-tilt-item rv-tilt-z30"><button type="button" class="rv-tilt-cta-dark" data-try>Try now →</button></div>' +
              '<div class="rv-tilt-item rv-tilt-z30"><button type="button" class="rv-tilt-cta-ghost" data-sign>Sign up</button></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Hover card to lift Z layers (50 / 80 / 30px) · /25° rotation</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var persp = d.querySelector(".rv-tilt-persp");
      var rot = d.querySelector("[data-rot]");
      var tryBtn = d.querySelector("[data-try]");
      var signBtn = d.querySelector("[data-sign]");
      var entered = false;

      lc.on(persp, "mouseenter", function () {
        entered = true;
        rot.classList.add("rv-is-entered");
        out("tilt_card: isMouseEntered = true · translateZ(50/80/30px) active");
      });
      lc.on(persp, "mousemove", function (e) {
        var r = rot.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = (e.clientX - r.left - r.width / 2) / 25;
        var y = (e.clientY - r.top - r.height / 2) / 25;
        rot.style.transform = "rotateY(" + x.toFixed(2) + "deg) rotateX(" + y.toFixed(2) + "deg)";
        rot.style.setProperty("--rv-sx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        rot.style.setProperty("--rv-sy", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
        if (entered) out("rotateY(" + x.toFixed(1) + "deg) rotateX(" + y.toFixed(1) + "deg) · Z-lift 50/80/30");
      });
      lc.on(persp, "mouseleave", function () {
        entered = false;
        rot.classList.remove("rv-is-entered");
        rot.style.transform = "rotateY(0deg) rotateX(0deg)";
        out("tilt_card: reset to rotateY(0deg) rotateX(0deg)");
      });
      lc.on(tryBtn, "click", function (e) {
        e.stopPropagation();
        out("message emitted: .TryNow → Try now clicked");
      });
      lc.on(signBtn, "click", function (e) {
        e.stopPropagation();
        out("message emitted: .SignUp → Sign up clicked");
      });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     2. ascii_art — Aceternity ASCII Art (.refs/ascii-art.tsx)
  ───────────────────────────────────────────────────────────────────────── */
  var ASCII_CHARSETS = {
    standard: " .,:;i1tfLCG08@",
    blocks: " ░▒▓█",
    binary: " 01",
    dots: " ·•●"
  };
  var MATRIX_CHARS = "ﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ";

  function drawAsciiArtwork(kind) {
    var c = document.createElement("canvas");
    c.width = 300;
    c.height = 300;
    var g = c.getContext("2d");
    var i, grad;

    // Deep space sky
    g.fillStyle = "#050509";
    g.fillRect(0, 0, 300, 300);

    if (kind === "helmet") {
      // Ambient crimson nebula glow behind subject
      grad = g.createRadialGradient(160, 135, 10, 160, 135, 165);
      grad.addColorStop(0, "rgba(225,48,60,0.42)");
      grad.addColorStop(0.55, "rgba(120,20,50,0.18)");
      grad.addColorStop(1, "rgba(5,5,9,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 300, 300);

      for (i = 0; i < 110; i++) {
        var sx = (i * 73.13) % 300;
        var sy = (i * 41.77) % 235;
        g.fillStyle = "rgba(255,255,255," + (0.15 + (i % 5) * 0.12) + ")";
        g.fillRect(sx, sy, i % 9 === 0 ? 2 : 1.2, i % 9 === 0 ? 2 : 1.2);
      }

      // Suit shoulders
      grad = g.createLinearGradient(40, 210, 260, 300);
      grad.addColorStop(0, "#aeb4c0");
      grad.addColorStop(0.45, "#5d6372");
      grad.addColorStop(1, "#1d2029");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(22, 300);
      g.bezierCurveTo(26, 232, 66, 212, 108, 206);
      g.lineTo(192, 206);
      g.bezierCurveTo(234, 212, 274, 232, 278, 300);
      g.closePath();
      g.fill();

      // Chest dark panel + crimson light strip
      g.fillStyle = "#181b24";
      g.fillRect(105, 240, 90, 60);
      g.fillStyle = "#ff4b52";
      g.fillRect(116, 250, 30, 4);
      g.fillStyle = "#cfd5e2";
      g.fillRect(158, 250, 24, 4);

      // Neck ring
      grad = g.createLinearGradient(0, 198, 0, 226);
      grad.addColorStop(0, "#d8dde8");
      grad.addColorStop(0.5, "#7c8393");
      grad.addColorStop(1, "#262a34");
      g.fillStyle = grad;
      g.beginPath();
      g.roundRect(78, 196, 144, 28, 14);
      g.fill();

      // Helmet shell (bright dome -> high luminance ring)
      grad = g.createRadialGradient(112, 86, 12, 150, 132, 108);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.32, "#e8ecf4");
      grad.addColorStop(0.66, "#aab2c2");
      grad.addColorStop(0.88, "#555c6d");
      grad.addColorStop(1, "#2d3240");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(150, 130, 94, 0, Math.PI * 2);
      g.fill();

      // Crimson rim light on helmet edge
      g.strokeStyle = "#ff3b47";
      g.lineWidth = 5;
      g.beginPath();
      g.arc(150, 130, 90, -0.35, 1.05);
      g.stroke();

      // Visor outer bezel
      g.fillStyle = "#1d222e";
      g.beginPath();
      g.ellipse(150, 136, 73, 63, 0, 0, Math.PI * 2);
      g.fill();

      // Glossy dark visor
      grad = g.createLinearGradient(95, 82, 205, 188);
      grad.addColorStop(0, "#141b29");
      grad.addColorStop(0.3, "#070b14");
      grad.addColorStop(1, "#020307");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(150, 136, 66, 56, 0, 0, Math.PI * 2);
      g.fill();

      // Visor reflection: subtle horizon glow low in visor + crisp specular highlight
      grad = g.createLinearGradient(0, 156, 0, 188);
      grad.addColorStop(0, "rgba(255,80,70,0.55)");
      grad.addColorStop(0.6, "rgba(150,40,70,0.18)");
      grad.addColorStop(1, "rgba(5,6,12,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(150, 168, 50, 22, 0, 0, Math.PI);
      g.fill();

      g.strokeStyle = "rgba(255,170,150,0.75)";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(104, 156); g.quadraticCurveTo(150, 146, 196, 158);
      g.stroke();

      g.fillStyle = "#e9efff";
      g.beginPath();
      g.ellipse(128, 102, 32, 11, -0.32, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(255,255,255,0.55)";
      g.beginPath();
      g.ellipse(172, 108, 12, 5, 0.25, 0, Math.PI * 2);
      g.fill();
    } else if (kind === "orb") {
      grad = g.createRadialGradient(150, 130, 8, 150, 130, 150);
      grad.addColorStop(0, "rgba(255,120,80,0.5)");
      grad.addColorStop(0.5, "rgba(140,30,70,0.2)");
      grad.addColorStop(1, "rgba(5,5,9,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 300, 300);

      // Orbital rings
      g.save();
      g.translate(150, 130);
      g.rotate(-0.36);
      g.strokeStyle = "rgba(255,214,170,0.85)";
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(0, 0, 128, 30, 0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(255,90,90,0.5)";
      g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(0, 0, 104, 22, 0, 0, Math.PI * 2); g.stroke();
      g.restore();

      // Radiant orb
      grad = g.createRadialGradient(134, 112, 4, 150, 130, 64);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.32, "#ffe9c9");
      grad.addColorStop(0.62, "#ff7a45");
      grad.addColorStop(0.9, "#c81e3c");
      grad.addColorStop(1, "#5c0f2b");
      g.fillStyle = grad;
      g.beginPath(); g.arc(150, 130, 62, 0, Math.PI * 2); g.fill();

      // Moon
      g.fillStyle = "#f4f1ff";
      g.beginPath(); g.arc(248, 44, 15, 0, Math.PI * 2); g.fill();

      // Horizon mountains
      g.fillStyle = "#151022";
      g.beginPath();
      g.moveTo(0, 236); g.lineTo(44, 196); g.lineTo(86, 224); g.lineTo(132, 202);
      g.lineTo(176, 232); g.lineTo(224, 190); g.lineTo(272, 218); g.lineTo(300, 206);
      g.lineTo(300, 300); g.lineTo(0, 300); g.closePath();
      g.fill();
      g.strokeStyle = "rgba(255,150,120,0.75)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 236); g.lineTo(44, 196); g.lineTo(86, 224); g.lineTo(132, 202);
      g.stroke();
      g.beginPath(); g.moveTo(176, 232); g.lineTo(224, 190); g.lineTo(272, 218); g.stroke();

      // Reflective sea
      grad = g.createLinearGradient(0, 244, 0, 300);
      grad.addColorStop(0, "#2b1628");
      grad.addColorStop(1, "#07070d");
      g.fillStyle = grad;
      g.fillRect(0, 244, 300, 56);
      g.fillStyle = "rgba(255,150,100,0.55)";
      for (i = 0; i < 14; i++) {
        var w = 46 - i * 2.4;
        g.fillRect(150 - w / 2, 248 + i * 3.6, w, 1.8);
      }
    } else {
      // Crimson Peak under bright moon
      grad = g.createLinearGradient(0, 0, 0, 300);
      grad.addColorStop(0, "#090d1f");
      grad.addColorStop(0.6, "#2d1530");
      grad.addColorStop(1, "#0c0a14");
      g.fillStyle = grad;
      g.fillRect(0, 0, 300, 300);

      grad = g.createRadialGradient(228, 62, 10, 228, 62, 90);
      grad.addColorStop(0, "rgba(255,230,220,0.5)");
      grad.addColorStop(1, "rgba(255,120,120,0)");
      g.fillStyle = grad;
      g.fillRect(120, 0, 180, 170);
      g.fillStyle = "#fff6f0";
      g.beginPath(); g.arc(228, 62, 28, 0, Math.PI * 2); g.fill();

      // Far ridge
      g.fillStyle = "#3b2447";
      g.beginPath();
      g.moveTo(0, 210); g.lineTo(58, 150); g.lineTo(104, 186); g.lineTo(192, 132);
      g.lineTo(268, 184); g.lineTo(300, 164); g.lineTo(300, 300); g.lineTo(0, 300);
      g.closePath(); g.fill();

      // Main lit face (bright crimson snow -> dense chars)
      grad = g.createLinearGradient(120, 60, 160, 270);
      grad.addColorStop(0, "#fff0ea");
      grad.addColorStop(0.4, "#ff8c78");
      grad.addColorStop(1, "#a52a45");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(150, 52); g.lineTo(248, 262); g.lineTo(150, 282); g.lineTo(64, 252);
      g.closePath(); g.fill();

      // Shadow face
      g.fillStyle = "#1d1830";
      g.beginPath();
      g.moveTo(150, 52); g.lineTo(124, 148); g.lineTo(144, 186); g.lineTo(118, 262);
      g.lineTo(64, 252); g.closePath(); g.fill();

      // Foreground dark slopes
      g.fillStyle = "#0d0b17";
      g.beginPath();
      g.moveTo(0, 268); g.lineTo(92, 226); g.lineTo(182, 268); g.lineTo(256, 232); g.lineTo(300, 250);
      g.lineTo(300, 300); g.lineTo(0, 300); g.closePath(); g.fill();
    }
    return c;
  }

  var ascii_art = {
    html: function () {
      var charBtns = ["standard", "blocks", "binary", "dots"].map(function (k) {
        var label = k.charAt(0).toUpperCase() + k.slice(1);
        return '<button type="button" class="rv-pill-btn' + (k === "standard" ? " rv-on" : "") + '" data-cs="' + k + '">' + label + '</button>';
      }).join("");
      var animBtns = ["fade", "typewriter", "matrix"].map(function (a) {
        var label = a.charAt(0).toUpperCase() + a.slice(1);
        return '<button type="button" class="rv-pill-btn' + (a === "fade" ? " rv-on" : "") + '" data-anim="' + a + '">' + label + '</button>';
      }).join("");
      var artBtns = [["helmet", "Helmet"], ["orb", "Orb"], ["peak", "Peak"]].map(function (pair, i) {
        return '<button type="button" class="rv-pill-btn' + (i === 0 ? " rv-on" : "") + '" data-art="' + pair[0] + '">' + pair[1] + '</button>';
      }).join("");
      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-ascii-frame">' +
          '<div class="rv-ascii-hd">' +
            '<span class="rv-ascii-hd-l"><span class="rv-ascii-dots"><i></i><i></i><i></i></span><span>ascii-art · resolution 76</span></span>' +
            '<span data-meta>standard · fade</span>' +
          '</div>' +
          '<div class="rv-ascii-viewport"><pre class="rv-ascii-pre" data-pre></pre><div class="rv-ascii-scan"></div></div>' +
        '</div>' +
        '<div class="rv-ascii-controls">' +
          '<div class="rv-ctrl-row"><span class="rv-ctrl-label">Charset</span>' + charBtns +
            '<span style="width:6px"></span><button type="button" class="rv-pill-btn" data-color>Colored</button></div>' +
          '<div class="rv-ctrl-row"><span class="rv-ctrl-label">Anim</span>' + animBtns +
            '<span style="width:6px"></span><span class="rv-ctrl-label">Src</span>' + artBtns + '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Luminance → " .,:;i1tfLCG08@" · hover buttons to replay</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var pre = d.querySelector("[data-pre]");
      var meta = d.querySelector("[data-meta]");
      var COLS = 76;
      var ROWS = 44;
      var sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = COLS;
      sampleCanvas.height = ROWS;
      var sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      var arts = {
        helmet: drawAsciiArtwork("helmet"),
        orb: drawAsciiArtwork("orb"),
        peak: drawAsciiArtwork("peak")
      };

      var state = { cs: "standard", anim: "fade", art: "helmet", colored: false };
      var grid = []; // flat cells: { ch, lum, cr, cg, cb }
      var raf = 0;
      var fadeRows = null;

      function resample() {
        sctx.drawImage(arts[state.art], 0, 0, 300, 300, 0, 0, COLS, ROWS);
        var data = sctx.getImageData(0, 0, COLS, ROWS).data;
        var chars = ASCII_CHARSETS[state.cs];
        var n = chars.length;
        grid = new Array(COLS * ROWS);
        for (var i = 0; i < COLS * ROWS; i++) {
          var r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
          var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.pow(lum, 0.92);
          var idx = Math.min(n - 1, Math.max(0, Math.round(lum * (n - 1))));
          grid[i] = { ch: lum < 0.045 ? " " : chars[idx], r: r, g: g, b: b, lum: lum };
        }
      }

      function baseRgb(cell) {
        if (!state.colored) return "242,215,213";
        var r = Math.min(255, Math.round(cell.r * 1.15 + 18));
        var g = Math.min(255, Math.round(cell.g * 1.15 + 18));
        var b = Math.min(255, Math.round(cell.b * 1.15 + 18));
        // quantize slightly so adjacent cells merge into longer runs
        r = Math.round(r / 16) * 16; if (r > 255) r = 255;
        g = Math.round(g / 16) * 16; if (g > 255) g = 255;
        b = Math.round(b / 16) * 16; if (b > 255) b = 255;
        return r + "," + g + "," + b;
      }

      function renderStatic() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        fadeRows = null;
        pre.innerHTML = buildStaticHTML();
      }

      // Single pass builder with run-length color grouping
      function buildStaticHTML() {
        var outHtml = "";
        for (var y = 0; y < ROWS; y++) {
          var curColor = null, buf = "";
          for (var x = 0; x < COLS; x++) {
            var cell = grid[y * COLS + x];
            var col = cell.ch === " " ? null : "rgb(" + baseRgb(cell) + ")";
            if (col !== curColor) {
              if (buf) outHtml += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
              buf = "";
              curColor = col;
            }
            buf += cell.ch;
          }
          if (buf) outHtml += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
          if (y < ROWS - 1) outHtml += "\n";
        }
        return outHtml;
      }

      function playAnimation(kind) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        fadeRows = null;
        if (kind === "fade") {
          pre.innerHTML = buildStaticHTML();
          // Wrap each row's HTML into a display:block span for GPU-accelerated stagger fade
          var rowHTMLs = [];
          for (var y = 0; y < ROWS; y++) {
            var curColor = null, buf = "", rh = "";
            for (var x = 0; x < COLS; x++) {
              var cell = grid[y * COLS + x];
              var col = cell.ch === " " ? null : "rgb(" + baseRgb(cell) + ")";
              if (col !== curColor) {
                if (buf) rh += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
                buf = ""; curColor = col;
              }
              buf += cell.ch;
            }
            if (buf) rh += curColor ? '<span style="color:' + curColor + '">' + buf + '</span>' : buf;
            rowHTMLs.push('<span style="display:block;opacity:0">' + rh + '</span>');
          }
          pre.innerHTML = rowHTMLs.join("");
          fadeRows = Array.prototype.slice.call(pre.children);
          var delays = fadeRows.map(function (_, ri) { return (ri / ROWS) * 380 + Math.random() * 220; });
          var t0 = performance.now();
          var stepFade = function (now) {
            var el = now - t0;
            var allDone = true;
            for (var i = 0; i < fadeRows.length; i++) {
              var p = (el - delays[i]) / 520;
              if (p < 1) allDone = false;
              if (p <= 0) { fadeRows[i].style.opacity = "0"; continue; }
              var a = p >= 1 ? 1 : (1 - Math.pow(1 - p, 3));
              fadeRows[i].style.opacity = a.toFixed(3);
            }
            if (!allDone) raf = requestAnimationFrame(stepFade);
            else { raf = 0; fadeRows = null; renderStatic(); }
          };
          raf = requestAnimationFrame(stepFade);
        } else if (kind === "typewriter") {
          var total = COLS * ROWS;
          var t1 = performance.now();
          var dur = 1100;
          var stepTw = function (now) {
            var p = Math.min(1, (now - t1) / dur);
            var front = Math.floor(p * (total + 30));
            var html = "";
            for (var y = 0; y < ROWS; y++) {
              var curC = null, b = "";
              for (var x = 0; x < COLS; x++) {
                var idx = y * COLS + x;
                var c = grid[idx];
                var ch = idx < front ? c.ch : " ";
                var col = null;
                if (idx < front && ch !== " ") {
                  col = idx > front - 45 ? "rgb(255,90,90)" : "rgb(" + baseRgb(c) + ")";
                }
                if (col !== curC) {
                  if (b) html += curC ? '<span style="color:' + curC + '">' + b + '</span>' : b;
                  b = ""; curC = col;
                }
                b += ch;
              }
              if (b) html += curC ? '<span style="color:' + curC + '">' + b + '</span>' : b;
              if (y < ROWS - 1) html += "\n";
            }
            pre.innerHTML = html;
            if (p < 1) raf = requestAnimationFrame(stepTw);
            else { raf = 0; renderStatic(); }
          };
          raf = requestAnimationFrame(stepTw);
        } else {
          // Matrix: katakana scramble resolving into luminance glyphs
          var seed = new Array(totalLen());
          function totalLen() { return COLS * ROWS; }
          for (var k = 0; k < seed.length; k++) {
            var h = ((k * 2654435761) >>> 0) % 10000 / 10000;
            var start = ((k % COLS) / COLS) * 0.22 + ((k / COLS | 0) / ROWS) * 0.18 + h * 0.2;
            seed[k] = { start: start, lock: Math.min(0.94, start + 0.24 + (1 - h) * 0.26) };
          }
          var t2 = performance.now();
          var mDur = 1250;
          var stepMx = function (now) {
            var p = Math.min(1, (now - t2) / mDur);
            var frameNo = Math.floor((now - t2) / 45);
            var html = "";
            for (var y = 0; y < ROWS; y++) {
              var curC = null, b = "";
              for (var x = 0; x < COLS; x++) {
                var idx = y * COLS + x;
                var cell = grid[idx];
                var s = seed[idx];
                var ch, col;
                if (p >= s.lock) {
                  ch = cell.ch;
                  col = ch === " " ? null : "rgb(" + baseRgb(cell) + ")";
                } else if (p >= s.start) {
                  if (cell.ch === " ") { ch = " "; col = null; }
                  else {
                    var mh = (idx * 31 + frameNo * 17) >>> 0;
                    ch = MATRIX_CHARS[mh % MATRIX_CHARS.length];
                    col = "rgb(74,222,128)";
                  }
                } else {
                  ch = " ";
                  col = null;
                }
                if (col !== curC) {
                  if (b) html += curC ? '<span style="color:' + curC + '">' + b + '</span>' : b;
                  b = ""; curC = col;
                }
                b += ch;
              }
              if (b) html += curC ? '<span style="color:' + curC + '">' + b + '</span>' : b;
              if (y < ROWS - 1) html += "\n";
            }
            pre.innerHTML = html;
            if (p < 1) raf = requestAnimationFrame(stepMx);
            else { raf = 0; renderStatic(); }
          };
          raf = requestAnimationFrame(stepMx);
        }
        meta.textContent = state.cs + " · " + kind + (state.colored ? " · colored" : "");
      }

      lc.add(function () { if (raf) cancelAnimationFrame(raf); fadeRows = null; });

      d.querySelectorAll("[data-cs]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-cs]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.cs = btn.getAttribute("data-cs");
          resample();
          playAnimation(state.anim);
          out("ascii-art: charset=" + state.cs + " · cols=" + COLS);
        });
      });
      d.querySelectorAll("[data-anim]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-anim]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.anim = btn.getAttribute("data-anim");
          playAnimation(state.anim);
          out("ascii-art: animationStyle=\"" + state.anim + "\" replaying");
        });
      });
      d.querySelectorAll("[data-art]").forEach(function (btn) {
        lc.on(btn, "click", function () {
          d.querySelectorAll("[data-art]").forEach(function (b) { b.classList.remove("rv-on"); });
          btn.classList.add("rv-on");
          state.art = btn.getAttribute("data-art");
          resample();
          playAnimation(state.anim);
          out("ascii-art: source=\"" + state.art + "\" · luminance resampled");
        });
      });
      var colorBtn = d.querySelector("[data-color]");
      lc.on(colorBtn, "click", function () {
        state.colored = !state.colored;
        colorBtn.classList.toggle("rv-on", state.colored);
        renderStatic();
        meta.textContent = state.cs + " · static" + (state.colored ? " · colored" : "");
        out("ascii-art: colored=" + state.colored + " (" + (state.colored ? "per-pixel sampled RGB" : "monochrome #f2d7d5") + ")");
      });

      resample();
      playAnimation("fade");
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     3. cards_block — Content Card & Background Overlay Card
  ───────────────────────────────────────────────────────────────────────── */
  var CB_SCENE_1 = (function () {
    return '<svg viewBox="0 0 340 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="cb1-sky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#0b1d3a"/><stop offset="40%" stop-color="#1d3b6e"/>' +
          '<stop offset="74%" stop-color="#6d4c8e"/><stop offset="100%" stop-color="#f28c6b"/>' +
        '</linearGradient>' +
        '<linearGradient id="cb1-m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3c3c78"/><stop offset="100%" stop-color="#1a1f47"/></linearGradient>' +
        '<linearGradient id="cb1-m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#232852"/><stop offset="100%" stop-color="#0f1229"/></linearGradient>' +
      '</defs>' +
      '<rect width="340" height="320" fill="url(#cb1-sky)"/>' +
      '<path d="M0 70 Q90 30 170 66 T340 44" stroke="#6ee7b7" stroke-width="24" fill="none" opacity=".14"/>' +
      '<path d="M0 96 Q110 46 210 86 T340 68" stroke="#a78bfa" stroke-width="18" fill="none" opacity=".16"/>' +
      '<circle cx="248" cy="118" r="46" fill="#ffd7a8" opacity=".18"/>' +
      '<circle cx="248" cy="118" r="27" fill="#ffe6c7" opacity=".92"/>' +
      '<g fill="#fff" opacity=".55"><circle cx="30" cy="40" r="1.2"/><circle cx="84" cy="62" r="1"/><circle cx="140" cy="28" r="1.4"/><circle cx="206" cy="44" r="1"/><circle cx="300" cy="58" r="1.2"/></g>' +
      '<path d="M0 210 L48 148 L88 180 L142 118 L196 178 L242 140 L298 192 L340 164 L340 320 L0 320 Z" fill="url(#cb1-m1)"/>' +
      '<path d="M142 118 L164 142 L142 136 L124 146 Z" fill="#ffe4d6" opacity=".55"/>' +
      '<path d="M0 248 L62 196 L114 232 L172 188 L232 236 L288 200 L340 238 L340 320 L0 320 Z" fill="url(#cb1-m2)"/>' +
      '<rect y="268" width="340" height="52" fill="#0a0e22"/>' +
      '<path d="M0 272 Q80 264 170 273 T340 270 L340 320 L0 320 Z" fill="#141c3d" opacity=".7"/>' +
    '</svg>';
  })();

  var CB_SCENE_2 = (function () {
    return '<svg viewBox="0 0 340 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="cb2-sky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#101828"/><stop offset="52%" stop-color="#27374f"/>' +
          '<stop offset="100%" stop-color="#4a5568"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect width="340" height="320" fill="url(#cb2-sky)"/>' +
      '<circle cx="92" cy="112" r="38" fill="#cbd5e1" opacity=".5"/>' +
      '<path d="M0 228 Q80 178 176 216 T340 204 L340 320 L0 320 Z" fill="#1e293b"/>' +
      '<path d="M0 268 Q110 228 214 260 T340 250 L340 320 L0 320 Z" fill="#0f172a"/>' +
    '</svg>';
  })();

  var AVATAR_SVG = '<svg viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><linearGradient id="cb-av" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#be123c"/></linearGradient></defs>' +
    '<rect width="34" height="34" fill="url(#cb-av)"/>' +
    '<circle cx="17" cy="13" r="6" fill="#ffe4d6" opacity=".92"/>' +
    '<path d="M4 34 C6 23 28 23 30 34 Z" fill="#fff1eb" opacity=".95"/>' +
  '</svg>';

  var cards_block = {
    html: function () {
      return '<div class="stage-inner rv-wide" id="d">' +
        '<div class="rv-cb-grid">' +
          '<div class="rv-cb-cell">' +
            '<div class="rv-cb-label">Content Card</div>' +
            '<div class="rv-cb-card rv-cb-content" data-card="Content Card" tabindex="0" role="button">' +
              '<div class="rv-cb-bg rv-cb-zoom">' + CB_SCENE_1 + '</div>' +
              '<div class="rv-cb-dim"></div><div class="rv-cb-scrim-grad"></div>' +
              '<div class="rv-cb-top">' +
                '<div class="rv-cb-author">' +
                  '<div class="rv-cb-avatar">' + AVATAR_SVG + '</div>' +
                  '<div><div class="rv-cb-name">Maya Lindqvist</div><div class="rv-cb-read">4 min read</div></div>' +
                '</div>' +
                '<div class="rv-cb-bookmark"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg></div>' +
              '</div>' +
              '<div class="rv-cb-bottom">' +
                '<h3 class="rv-cb-title">Chasing light beyond the ridge</h3>' +
                '<p class="rv-cb-desc">Aurora trails, glacier valleys, and the quiet craft of building interfaces that feel alive.</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="rv-cb-cell">' +
            '<div class="rv-cb-label">Background Overlay</div>' +
            '<div class="rv-cb-card rv-cb-overlay" data-card="Background Overlay" tabindex="0" role="button">' +
              '<div class="rv-cb-bg">' + CB_SCENE_2 + '</div>' +
              '<div class="rv-cb-dyn"><canvas data-cb-canvas></canvas></div>' +
              '<div class="rv-cb-scrim-grad"></div>' +
              '<div class="rv-cb-hover-scrim"></div>' +
              '<div class="rv-cb-top"><span class="rv-cb-badge"><i></i>Hover to animate</span></div>' +
              '<div class="rv-cb-bottom">' +
                '<h3 class="rv-cb-title">Motion, on demand</h3>' +
                '<p class="rv-cb-desc">Flowing ribbons and drifting particles emerge beneath a soft overlay.</p>' +
                '<div class="rv-cb-cta">Explore component →</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Hover cards: 500ms scale 1.06 + rgba(0,0,0,0.6) / animated ribbon scene</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      d.querySelectorAll(".rv-cb-card").forEach(function (card) {
        lc.on(card, "click", function () {
          out("cards_block: clicked \"" + card.getAttribute("data-card") + "\" → .SelectCard");
        });
        lc.on(card, "keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            out("cards_block: activated \"" + card.getAttribute("data-card") + "\" via keyboard");
          }
        });
      });
      d.querySelectorAll(".rv-cb-content .rv-cb-bookmark").forEach(function (bm) {
        lc.on(bm, "click", function (e) { e.stopPropagation(); });
      });

      var canvas = d.querySelector("[data-cb-canvas]");
      var ctx = canvas.getContext("2d");
      var raf = 0;
      var particles = [];
      for (var i = 0; i < 34; i++) {
        particles.push({
          x: (i * 67.3) % 340, y: (i * 43.9) % 320,
          r: 1.2 + (i % 4) * 0.9, s: 0.25 + (i % 5) * 0.12,
          c: i % 3 === 0 ? "255,120,90" : (i % 3 === 1 ? "110,231,249" : "196,181,253")
        });
      }
      function resize() {
        var rect = canvas.parentNode.getBoundingClientRect();
        canvas.width = Math.max(10, Math.round(rect.width));
        canvas.height = Math.max(10, Math.round(rect.height));
      }
      resize();
      lc.on(window, "resize", resize);

      var drawRibbon = function (t, baseY, amp, colA, colB, phase) {
        var w = canvas.width, h = canvas.height;
        ctx.beginPath();
        for (var x = -10; x <= w + 10; x += 8) {
          var y = baseY + Math.sin(x * 0.018 + t * 0.0011 + phase) * amp + Math.cos(x * 0.031 - t * 0.0007 + phase) * amp * 0.45;
          if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (var x2 = w + 10; x2 >= -10; x2 -= 8) {
          var y2 = baseY + 44 + Math.sin(x2 * 0.016 + t * 0.0013 + phase + 1.4) * (amp * 1.15);
          ctx.lineTo(x2, y2);
        }
        ctx.closePath();
        var g = ctx.createLinearGradient(0, baseY - amp, w, baseY + amp);
        g.addColorStop(0, colA);
        g.addColorStop(1, colB);
        ctx.fillStyle = g;
        ctx.fill();
      };

      var loop = function (t) {
        var w = canvas.width, h = canvas.height;
        var bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#1a0b2e");
        bg.addColorStop(0.5, "#3b0f3f");
        bg.addColorStop(1, "#0b1528");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        drawRibbon(t, h * 0.34, 26, "rgba(236,72,153,0.72)", "rgba(99,102,241,0.28)", 0);
        drawRibbon(t, h * 0.5, 32, "rgba(56,189,248,0.62)", "rgba(244,63,94,0.42)", 2.1);
        drawRibbon(t, h * 0.66, 24, "rgba(251,146,60,0.55)", "rgba(139,92,246,0.45)", 4.2);

        particles.forEach(function (p) {
          p.y -= p.s;
          if (p.y < -4) p.y = h + 4;
          ctx.fillStyle = "rgba(" + p.c + ",0.8)";
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(t * 0.001 + p.r) * 6, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      lc.add(function () { if (raf) cancelAnimationFrame(raf); });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     4. text_hover_effect — Aceternity TextHoverEffect (.refs/text-hover-effect.tsx)
  ───────────────────────────────────────────────────────────────────────── */
  var text_hover_effect = {
    html: function () {
      var u = uid("the");
      var text = "BLOOD";
      return '<div class="stage-inner rv-the-wrap" id="d">' +
        '<div class="rv-the-box" data-box>' +
          '<svg viewBox="0 0 340 120" width="100%" class="rv-svg" data-svg xmlns="http://www.w3.org/2000/svg">' +
            '<defs>' +
              '<linearGradient id="' + u + '-grad" x1="0%" y1="0%" x2="100%" y2="0%">' +
                '<stop offset="0%" stop-color="#eab308"/>' +
                '<stop offset="25%" stop-color="#ef4444"/>' +
                '<stop offset="50%" stop-color="#3b82f6"/>' +
                '<stop offset="75%" stop-color="#06b6d4"/>' +
                '<stop offset="100%" stop-color="#8b5cf6"/>' +
              '</linearGradient>' +
              '<radialGradient id="' + u + '-rg" gradientUnits="userSpaceOnUse" r="72" cx="170" cy="60">' +
                '<stop offset="0%" stop-color="white"/>' +
                '<stop offset="100%" stop-color="black"/>' +
              '</radialGradient>' +
              '<mask id="' + u + '-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="120">' +
                '<rect x="0" y="0" width="340" height="120" fill="url(#' + u + '-rg)"/>' +
              '</mask>' +
            '</defs>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rv-the-base" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent; stroke:var(--border)" stroke-width="0.8" opacity="0.5">' + text + '</text>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rv-the-draw" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent; stroke:var(--text)" stroke-width="0.8" stroke-dasharray="1000" stroke-dashoffset="1000">' + text + '</text>' +
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="font:700 76px Helvetica, Arial, sans-serif; fill:transparent" stroke="url(#' + u + '-grad)" stroke-width="1.4" mask="url(#' + u + '-mask)">' + text + '</text>' +
          '</svg>' +
        '</div>' +
        '<div class="rv-ctrl-row">' +
          '<button type="button" class="rv-pill-btn rv-on" data-auto>Auto</button>' +
          '<button type="button" class="rv-pill-btn" data-hover>Hover</button>' +
          '<span class="rv-ctrl-label" style="margin-left:6px">Radial spotlight r=72</span>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Auto Lissajous sweep active · move pointer over letters to take control</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var svg = d.querySelector("[data-svg]");
      var rg = svg.querySelector("radialGradient");
      var autoBtn = d.querySelector("[data-auto]");
      var hoverBtn = d.querySelector("[data-hover]");
      var autoMode = true;
      var hovered = false;
      var curX = 170, curY = 60;
      var tgtX = 170, tgtY = 60;
      var raf = 0;

      var tickFn = function (now) {
        var t = now * 0.001;
        if (autoMode && !hovered) {
          tgtX = 170 + Math.sin(t * 1.05) * 108;
          tgtY = 60 + Math.sin(t * 1.85) * 26;
        }
        curX += (tgtX - curX) * 0.22;
        curY += (tgtY - curY) * 0.22;
        rg.setAttribute("cx", curX.toFixed(2));
        rg.setAttribute("cy", curY.toFixed(2));
        raf = requestAnimationFrame(tickFn);
      };
      raf = requestAnimationFrame(tickFn);
      lc.add(function () { if (raf) cancelAnimationFrame(raf); });

      var toViewBox = function (clientX, clientY) {
        var r = svg.getBoundingClientRect();
        var scale = Math.min(r.width / 340, r.height / 120) || 1;
        var offX = (r.width - 340 * scale) / 2;
        var offY = (r.height - 120 * scale) / 2;
        return {
          x: Math.max(0, Math.min(340, (clientX - r.left - offX) / scale)),
          y: Math.max(0, Math.min(120, (clientY - r.top - offY) / scale))
        };
      };

      lc.on(svg, "mouseenter", function () {
        hovered = true;
        if (!autoMode) out("text_hover_effect: spotlight follows pointer");
      });
      lc.on(svg, "mousemove", function (e) {
        var p = toViewBox(e.clientX, e.clientY);
        tgtX = p.x; tgtY = p.y;
        if (!autoMode || hovered) {
          out("mask cx=" + p.x.toFixed(0) + " cy=" + p.y.toFixed(0) + " · rainbow gradient reveal");
        }
      });
      lc.on(svg, "mouseleave", function () {
        hovered = false;
        if (autoMode) out("text_hover_effect: auto sweep resumed");
      });
      lc.on(autoBtn, "click", function () {
        autoMode = true;
        autoBtn.classList.add("rv-on");
        hoverBtn.classList.remove("rv-on");
        out("text_hover_effect: automatic sweep enabled");
      });
      lc.on(hoverBtn, "click", function () {
        autoMode = false;
        hoverBtn.classList.add("rv-on");
        autoBtn.classList.remove("rv-on");
        if (!hovered) { tgtX = 170; tgtY = 60; }
        out("text_hover_effect: hover-only mode · sweep paused");
      });
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     5. comet_card — Aceternity CometCard (.refs/comet-card.tsx)
        rotateDepth = 17.5, translateDepth = 20, spring tilt + translate + glare
  ───────────────────────────────────────────────────────────────────────── */
  var COMET_ART_SVG = (function () {
    return '<svg viewBox="0 0 300 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<radialGradient id="cm-neb" cx="55%" cy="42%" r="65%">' +
          '<stop offset="0%" stop-color="#6d28d9"/><stop offset="35%" stop-color="#3b1052"/>' +
          '<stop offset="72%" stop-color="#190a24"/><stop offset="100%" stop-color="#09080f"/>' +
        '</radialGradient>' +
        '<linearGradient id="cm-chrome" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#ffffff"/><stop offset="22%" stop-color="#c4b5fd"/>' +
          '<stop offset="46%" stop-color="#312e81"/><stop offset="58%" stop-color="#f43f5e"/>' +
          '<stop offset="78%" stop-color="#fda4af"/><stop offset="100%" stop-color="#0ea5e9"/>' +
        '</linearGradient>' +
        '<radialGradient id="cm-orb" cx="36%" cy="30%" r="70%">' +
          '<stop offset="0%" stop-color="#fff7ed"/><stop offset="18%" stop-color="#fb7185"/>' +
          '<stop offset="52%" stop-color="#7c3aed"/><stop offset="85%" stop-color="#1e1b4b"/>' +
          '<stop offset="100%" stop-color="#090714"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<rect width="300" height="360" fill="url(#cm-neb)"/>' +
      '<g fill="none" stroke="#a78bfa" stroke-opacity=".22">' +
        '<circle cx="150" cy="158" r="112"/><circle cx="150" cy="158" r="94" stroke-dasharray="3 5"/>' +
      '</g>' +
      '<g transform="rotate(-24 150 158)">' +
        '<ellipse cx="150" cy="158" rx="118" ry="40" fill="none" stroke="url(#cm-chrome)" stroke-width="9" opacity=".92"/>' +
        '<ellipse cx="150" cy="158" rx="118" ry="40" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-opacity=".7"/>' +
      '</g>' +
      '<circle cx="150" cy="158" r="58" fill="url(#cm-orb)"/>' +
      '<path d="M108 134 A48 48 0 0 1 172 112" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".55"/>' +
      '<g transform="rotate(28 150 158)">' +
        '<ellipse cx="150" cy="158" rx="126" ry="26" fill="none" stroke="url(#cm-chrome)" stroke-width="4" opacity=".65"/>' +
      '</g>' +
      '<g fill="#ffffff" opacity=".7">' +
        '<circle cx="44" cy="90" r="1.3"/><circle cx="262" cy="76" r="1.1"/><circle cx="248" cy="240" r="1.4"/>' +
        '<circle cx="52" cy="236" r="1"/><circle cx="86" cy="52" r="1"/><circle cx="226" cy="42" r="1.2"/>' +
      '</g>' +
      '<rect x="0" y="0" width="300" height="360" fill="url(#cm-fade)" opacity="0"/>' +
      '<path d="M0 276 Q150 236 300 276 L300 360 L0 360 Z" fill="#0a0912" opacity=".55"/>' +
    '</svg>';
  })();

  var comet_card = {
    html: function () {
      return '<div class="stage-inner rv-tilt-stage" id="d">' +
        '<div class="rv-comet-stage">' +
          '<div class="rv-comet" data-comet>' +
            '<div class="rv-comet-inner">' +
              '<div class="rv-comet-art">' + COMET_ART_SVG + '</div>' +
              '<div class="rv-comet-top"><span>ACETERNITY</span><span class="rv-comet-tag-r">№ 05 / 17.5°</span></div>' +
              '<div class="rv-comet-bottom">' +
                '<h3 class="rv-comet-title">Comet Card</h3>' +
                '<div class="rv-comet-sub">17.5° spring rotation · radial glare</div>' +
              '</div>' +
            '</div>' +
            '<div class="rv-comet-glare" data-glare></div>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Spring 3D tilt: rotateDepth=17.5 · translateDepth=20 · move cursor over card</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var card = d.querySelector("[data-comet]");
      var glare = d.querySelector("[data-glare]");
      // Spring state for normalized pointer (x, y in [-0.5, 0.5]) and scale delta
      var x = 0, y = 0, vx = 0, vy = 0, s = 0, vs = 0;
      var tx = 0, ty = 0, ts = 0;
      var hovering = false;
      var raf = 0;
      var lastT = 0;

      function render() {
        var rotateX = y * 35;       // [-17.5, 17.5] mapped from y [-0.5, 0.5]
        var rotateY = -x * 35;      // [17.5, -17.5] mapped from x [-0.5, 0.5]
        var translateX = x * 40;    // [-20, 20]
        var translateY = -y * 40;   // [20, -20]
        var scale = 1 + s;          // spring toward 0.05 on hover, 0 on leave
        card.style.transform =
          "translate3d(" + translateX.toFixed(2) + "px," + translateY.toFixed(2) + "px,0) " +
          "rotateX(" + rotateX.toFixed(2) + "deg) rotateY(" + rotateY.toFixed(2) + "deg) " +
          "scale(" + scale.toFixed(4) + ")";
        var gx = Math.max(0, Math.min(100, (x + 0.5) * 100));
        var gy = Math.max(0, Math.min(100, (y + 0.5) * 100));
        glare.style.background =
          "radial-gradient(circle at " + gx.toFixed(1) + "% " + gy.toFixed(1) + "%, " +
          "rgba(255,255,255,.85) 0%, rgba(255,255,255,.35) 22%, transparent 65%)";
      }

      function wake() {
        if (!raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(step);
        }
      }

      function step(now) {
        raf = 0;
        var dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;
        var k = 180, c = 22; // stiffness, damping (spec: stiffness ~180, damping ~22)
        // Substep for numerical stability
        var sub = Math.max(1, Math.ceil(dt / (1 / 120)));
        var h = dt / sub;
        for (var i = 0; i < sub; i++) {
          vx += (-k * (x - tx) - c * vx) * h;
          vy += (-k * (y - ty) - c * vy) * h;
          vs += (-k * (s - ts) - c * vs) * h;
          x += vx * h;
          y += vy * h;
          s += vs * h;
        }
        render();
        var resting = Math.abs(x - tx) < 0.0004 && Math.abs(y - ty) < 0.0004 && Math.abs(s - ts) < 0.0004 &&
                      Math.abs(vx) < 0.0008 && Math.abs(vy) < 0.0008 && Math.abs(vs) < 0.0008;
        if (!resting || hovering) {
          raf = requestAnimationFrame(step);
        } else {
          x = tx; y = ty; s = ts;
          render();
        }
      }

      lc.add(function () { if (raf) cancelAnimationFrame(raf); });

      lc.on(card, "mouseenter", function () {
        hovering = true;
        ts = 0.05;
        wake();
        out("comet_card: hover → scale 1.05 · spring stiffness 180 / damping 22");
      });
      lc.on(card, "mousemove", function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        wake();
      });
      lc.on(card, "mouseleave", function () {
        hovering = false;
        tx = 0; ty = 0; ts = 0;
        wake();
        out("comet_card: mouseleave → spring settle to identity");
      });
      lc.on(card, "click", function () {
        out("comet_card: clicked · transform " + card.style.transform.slice(0, 64) + "…");
      });
      render();
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     6. container_text_flip — Aceternity ContainerTextFlip
  ───────────────────────────────────────────────────────────────────────── */
  var container_text_flip = {
    html: function () {
      return '<div class="stage-inner rv-wide rv-flip-wrap" id="d">' +
        '<p class="rv-flip-line">Make interfaces feel' +
          '<button type="button" class="rv-flip-pill" data-pill aria-live="polite">' +
            '<span class="rv-flip-word" data-word></span>' +
            '<span class="rv-flip-sizer" data-sizer></span>' +
          '</button>' +
        '</p>' +
        '<div class="rv-flip-dots" data-dots>' +
          '<i class="rv-flip-dot rv-on"></i><i class="rv-flip-dot"></i><i class="rv-flip-dot"></i><i class="rv-flip-dot"></i>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Cycling ["better","modern","beautiful","awesome"] every 2700ms · click pill to advance</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var pill = d.querySelector("[data-pill]");
      var wordEl = d.querySelector("[data-word]");
      var sizer = d.querySelector("[data-sizer]");
      var dots = Array.prototype.slice.call(d.querySelectorAll(".rv-flip-dot"));
      var words = ["better", "modern", "beautiful", "awesome"];
      var idx = 0;
      var timer = null;
      var letterTimer = null;

      function settleLetters() {
        wordEl.querySelectorAll(".rv-flip-letter").forEach(function (el) {
          if (el.getAnimations) {
            el.getAnimations().forEach(function (a) {
              try { a.finish(); } catch (err) { /* noop */ }
            });
          }
          el.style.animation = "none";
          el.style.opacity = "1";
          el.style.filter = "none";
        });
      }

      function applyWord(first) {
        var word = words[idx];
        if (letterTimer) clearTimeout(letterTimer);
        sizer.textContent = word;
        var w = sizer.offsetWidth + 30;
        pill.style.width = Math.round(w) + "px";
        wordEl.innerHTML = Array.prototype.map.call(word, function (ch, i) {
          return '<span class="rv-flip-letter" style="animation-delay:' + (i * 0.02).toFixed(2) + 's">' + esc(ch) + '</span>';
        }).join("");
        // Safety settle so lagging/paused compositor frames never leave hidden glyphs
        letterTimer = setTimeout(settleLetters, 700 + word.length * 20 + 80);
        dots.forEach(function (el, i) { el.classList.toggle("rv-on", i === idx); });
        metaReport(first);
      }
      function metaReport(first) {
        if (!first) out("container_text_flip → word[" + idx + "] = \"" + words[idx] + "\" (width " + pill.style.width + ")");
      }
      function schedule() {
        if (timer) clearInterval(timer);
        timer = setInterval(function () {
          idx = (idx + 1) % words.length;
          applyWord(false);
        }, 2700);
      }
      lc.on(pill, "click", function () {
        idx = (idx + 1) % words.length;
        applyWord(false);
        schedule();
      });
      // Single delegated listener clears blur filter after each glyph settles
      lc.on(pill, "animationend", function (e) {
        if (e.target && e.target.classList && e.target.classList.contains("rv-flip-letter")) {
          e.target.style.animation = "none";
          e.target.style.opacity = "1";
          e.target.style.filter = "none";
        }
      });
      lc.on(window, "resize", function () {
        var prev = pill.style.transition;
        pill.style.transition = "none";
        sizer.textContent = words[idx];
        pill.style.width = Math.round(sizer.offsetWidth + 30) + "px";
        pill.getBoundingClientRect();
        pill.style.transition = prev;
      });
      lc.add(function () { if (timer) clearInterval(timer); if (letterTimer) clearTimeout(letterTimer); });

      applyWord(true);
      pill.style.width = Math.round(sizer.offsetWidth + 30) + "px";
      schedule();
      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     7. draggable_card — Aceternity DraggableCard (Polaroid collection)
  ───────────────────────────────────────────────────────────────────────── */
  var POLA_SCENES = {
    iceland: (function () {
      return '<svg viewBox="0 0 148 165" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<linearGradient id="pl-isl-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e3a5f"/><stop offset="100%" stop-color="#7cc4d4"/></linearGradient>' +
          '<linearGradient id="pl-isl-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2ba6b8"/><stop offset="100%" stop-color="#0d4f6e"/></linearGradient>' +
        '</defs>' +
        '<rect width="148" height="165" fill="url(#pl-isl-sky)"/>' +
        '<circle cx="116" cy="34" r="14" fill="#fff8eb" opacity=".9"/>' +
        '<path d="M0 86 L26 54 L52 78 L78 48 L112 80 L134 62 L148 76 L148 95 L0 95 Z" fill="#dceef7"/>' +
        '<path d="M0 86 L26 54 L30 86 Z M78 48 L86 86 L78 80 Z" fill="#9ec6db"/>' +
        '<rect y="88" width="148" height="77" fill="url(#pl-isl-sea)"/>' +
        '<polygon points="18,108 32,86 56,90 64,108" fill="#f0fbff"/>' +
        '<polygon points="32,86 56,90 48,108 40,100" fill="#a9e4f2"/>' +
        '<polygon points="88,118 104,96 128,102 134,118" fill="#e6faff"/>' +
        '<polygon points="104,96 128,102 122,118 108,112" fill="#8fd8ec"/>' +
        '<g stroke="#b8f3ff" stroke-opacity=".45" stroke-width="1.4">' +
          '<line x1="12" y1="126" x2="62" y2="126"/><line x1="80" y1="134" x2="138" y2="134"/><line x1="28" y1="146" x2="98" y2="146"/>' +
        '</g>' +
      '</svg>';
    })(),
    japan: (function () {
      return '<svg viewBox="0 0 148 165" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><linearGradient id="pl-jp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="55%" stop-color="#fda4af"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs>' +
        '<rect width="148" height="165" fill="url(#pl-jp-sky)"/>' +
        '<circle cx="82" cy="70" r="34" fill="#e11d48"/>' +
        '<path d="M10 132 L72 48 L134 132 Z" fill="#2b1a3a"/>' +
        '<path d="M72 48 L96 80 L84 76 L74 84 L62 75 L50 79 Z" fill="#fff7f5"/>' +
        '<path d="M0 130 Q74 118 148 130 L148 165 L0 165 Z" fill="#1d122b"/>' +
        '<g stroke="#23142c" stroke-width="4" fill="none" stroke-linecap="round"><path d="M0 28 Q38 22 74 48"/><path d="M26 26 Q44 40 50 58"/></g>' +
        '<g fill="#ffe4e6"><circle cx="24" cy="24" r="6"/><circle cx="44" cy="32" r="7"/><circle cx="64" cy="44" r="6"/><circle cx="38" cy="52" r="5"/><circle cx="14" cy="38" r="5"/><circle cx="82" cy="52" r="4.5"/></g>' +
        '<g fill="#e11d48" opacity=".85"><circle cx="26" cy="25" r="2"/><circle cx="46" cy="32" r="2.2"/><circle cx="64" cy="44" r="2"/></g>' +
      '</svg>';
    })(),
    norway: (function () {
      return '<svg viewBox="0 0 148 165" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><linearGradient id="pl-nw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#060d24"/><stop offset="100%" stop-color="#12314a"/></linearGradient>' +
        '<linearGradient id="pl-nw-au" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#34d399" stop-opacity="0"/><stop offset="35%" stop-color="#4ade80" stop-opacity=".85"/><stop offset="70%" stop-color="#2dd4bf" stop-opacity=".7"/><stop offset="100%" stop-color="#34d399" stop-opacity="0"/></linearGradient></defs>' +
        '<rect width="148" height="165" fill="url(#pl-nw-sky)"/>' +
        '<g fill="#fff" opacity=".65"><circle cx="20" cy="22" r="1"/><circle cx="56" cy="14" r="1.2"/><circle cx="98" cy="26" r="1"/><circle cx="130" cy="18" r="1.3"/></g>' +
        '<path d="M0 96 C32 40 62 74 92 30 C114 8 132 36 148 22 L148 96 Z" fill="url(#pl-nw-au)"/>' +
        '<path d="M0 112 L32 58 L62 108 Z" fill="#0d1c30"/><path d="M32 58 L44 74 L32 70 L24 76 Z" fill="#c9e6f5"/>' +
        '<path d="M64 112 L108 48 L148 112 Z" fill="#10253d"/><path d="M108 48 L124 70 L108 64 L96 74 Z" fill="#d9f0ff"/>' +
        '<rect y="112" width="148" height="53" fill="#071728"/>' +
        '<path d="M0 116 L36 124 L64 116 L108 122 L148 116" stroke="#34d399" stroke-opacity=".45" stroke-width="4" fill="none"/>' +
        '<rect x="66" y="106" width="12" height="8" fill="#7c2d12"/><rect x="70" y="109" width="3" height="3" fill="#fbbf24"/>' +
      '</svg>';
    })(),
    switzerland: (function () {
      return '<svg viewBox="0 0 148 165" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><linearGradient id="pl-ch-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>' +
        '<rect width="148" height="165" fill="url(#pl-ch-sky)"/>' +
        '<path d="M4 128 L56 34 L118 128 Z" fill="#334155"/>' +
        '<path d="M56 34 L118 128 L72 128 L56 84 Z" fill="#e2e8f0"/>' +
        '<path d="M56 34 L42 62 L56 58 L66 70 L72 62 Z" fill="#ffffff"/>' +
        '<path d="M0 136 L34 82 L76 136 Z" fill="#475569"/><path d="M34 82 L24 98 L36 96 L44 104 Z" fill="#f8fafc"/>' +
        '<rect y="126" width="148" height="39" fill="#14532d"/>' +
        '<g fill="#0f3d24"><polygon points="12,140 20,118 28,140"/><polygon points="28,146 38,118 48,146"/><polygon points="110,144 120,114 130,144"/><polygon points="126,148 136,120 146,148"/></g>' +
      '</svg>';
    })(),
    nz: (function () {
      return '<svg viewBox="0 0 148 165" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><linearGradient id="pl-nz-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="60%" stop-color="#fcd34d"/><stop offset="100%" stop-color="#fef3c7"/></linearGradient></defs>' +
        '<rect width="148" height="165" fill="url(#pl-nz-sky)"/>' +
        '<circle cx="44" cy="64" r="20" fill="#fffbeb"/>' +
        '<path d="M0 100 Q42 70 88 96 T148 92 L148 118 L0 118 Z" fill="#3f6212"/>' +
        '<path d="M0 112 Q60 88 118 108 L148 106 L148 124 L0 124 Z" fill="#2f4f1f"/>' +
        '<rect y="116" width="148" height="49" fill="#0e7490"/>' +
        '<path d="M0 120 Q70 114 148 120" stroke="#fef08a" stroke-opacity=".5" stroke-width="3" fill="none"/>' +
        '<g stroke="#3f2a18" stroke-width="3"><line x1="26" y1="124" x2="92" y2="146"/><line x1="42" y1="128" x2="42" y2="144"/><line x1="66" y1="136" x2="66" y2="152"/><line x1="90" y1="144" x2="90" y2="158"/></g>' +
      '</svg>';
    })()
  };

  var draggable_card = {
    html: function () {
      return '<div class="stage-inner rv-wide" id="d" style="gap:10px">' +
        '<div class="rv-drag-arena" data-arena>' +
          '<div class="rv-drag-hud">' +
            '<span class="rv-drag-tagline">If its your first day at Fight Club, you have to fight.</span>' +
            '<button type="button" class="rv-pill-btn rv-drag-reset" data-reset>Reset</button>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out>Drag &amp; fling polaroids — velocity inertia + bounds bounce · hover for 3D tilt &amp; glare</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      var arena = d.querySelector("[data-arena]");
      var resetBtn = d.querySelector("[data-reset]");

      var defs = [
        { name: "Iceland", sub: "Jökulsárlón · 64.04°N", art: POLA_SCENES.iceland, nx: -0.30, ny: -0.10, r: -11 },
        { name: "Japan", sub: "Mt Fuji · 35.36°N", art: POLA_SCENES.japan, nx: -0.16, ny: 0.16, r: 8 },
        { name: "Norway", sub: "Lofoten · 68.20°N", art: POLA_SCENES.norway, nx: 0.0, ny: -0.11, r: -4 },
        { name: "Switzerland", sub: "Zermatt · 46.02°N", art: POLA_SCENES.switzerland, nx: 0.16, ny: 0.16, r: 13 },
        { name: "New Zealand", sub: "Lake Wanaka · 44.70°S", art: POLA_SCENES.nz, nx: 0.31, ny: -0.09, r: -6 }
      ];

      var arenaW = 640, arenaH = 430;
      function measureArena() {
        var r = arena.getBoundingClientRect();
        arenaW = r.width || 640;
        arenaH = r.height || 430;
      }
      measureArena();

      var zCounter = 10;
      var cards = defs.map(function (def, i) {
        var el = document.createElement("div");
        el.className = "rv-polaroid";
        el.innerHTML = '<div class="rv-pola-photo">' + def.art + '</div>' +
          '<div class="rv-pola-cap">' + esc(def.name) + '</div>' +
          '<div class="rv-pola-sub">' + esc(def.sub) + '</div>' +
          '<div class="rv-pola-glare"></div>';
        el.style.zIndex = String(10 + i);
        arena.appendChild(el);
        var c = {
          el: el,
          glare: el.querySelector(".rv-pola-glare"),
          def: def,
          x: 0, y: 0, vx: 0, vy: 0, // position offset from arena center (px) + velocity (px/s)
          tx: 0, ty: 0,             // spring targets
          rx: 0, ry: 0, vrx: 0, vry: 0, trx: 0, try_: 0, // tilt rotation X/Y + targets
          scale: 1, tscale: 1, vscale: 0,
          glareO: 0, tglare: 0,
          baseR: def.r,
          hovering: false,
          dragging: false,
          settling: false,
          z: 10 + i
        };
        bindCard(c);
        return c;
      });

      function initialPos(c) {
        var maxX = Math.max(20, arenaW / 2 - 102);
        var maxY = Math.max(20, arenaH / 2 - 122);
        var ix = Math.max(-maxX, Math.min(maxX, c.def.nx * arenaW * 1.25));
        var minY = -arenaH / 2 + 142; // keep top HUD tagline / Reset clear
        var iy = Math.max(minY, Math.min(maxY, c.def.ny * arenaH * 1.55 + 14));
        return { x: ix, y: iy };
      }

      function placeInitial(c) {
        var p = initialPos(c);
        c.x = p.x; c.y = p.y; c.tx = p.x; c.ty = p.y;
        c.vx = 0; c.vy = 0;
        c.rx = 0; c.ry = 0; c.trx = 0; c.try_ = 0; c.vrx = 0; c.vry = 0;
        c.scale = 1; c.tscale = 1; c.vscale = 0;
        c.glareO = 0; c.tglare = 0;
        c.settling = false; c.dragging = false;
      }

      cards.forEach(placeInitial);

      function applyTransform(c) {
        c.el.style.transform =
          "translate3d(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px,0) " +
          "rotateZ(" + (c.baseR * (c.dragging ? 0.5 : 1)).toFixed(2) + "deg) " +
          "rotateX(" + c.rx.toFixed(2) + "deg) rotateY(" + c.ry.toFixed(2) + "deg) " +
          "scale(" + c.scale.toFixed(4) + ")";
        c.glare.style.opacity = c.glareO.toFixed(3);
      }
      cards.forEach(applyTransform);

      var raf = 0;
      var lastT = 0;
      function anyActive() {
        return cards.some(function (c) {
          return c.dragging || c.hovering || c.settling;
        });
      }
      function wake() {
        if (!raf) {
          lastT = performance.now();
          raf = requestAnimationFrame(loop);
        }
      }

      function loop(now) {
        raf = 0;
        var dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;

        cards.forEach(function (c) {
          // Smooth spring for hover/drag tilt (stiffness 100, damping 20 approximation)
          var lerpK = Math.min(1, dt * 14);
          c.rx += (c.trx - c.rx) * lerpK;
          c.ry += (c.try_ - c.ry) * lerpK;
          c.scale += (c.tscale - c.scale) * lerpK;
          c.glareO += (c.tglare - c.glareO) * lerpK;

          if (!c.dragging && c.settling) {
            // Real spring integrator (stiffness 50, damping 10) toward fling target
            var sub = Math.max(1, Math.ceil(dt / (1 / 120)));
            var h = dt / sub;
            for (var s = 0; s < sub; s++) {
              var ax = 50 * (c.tx - c.x) - 10 * c.vx;
              var ay = 50 * (c.ty - c.y) - 10 * c.vy;
              c.vx += ax * h;
              c.vy += ay * h;
              c.x += c.vx * h;
              c.y += c.vy * h;

              // Bounds bounce: keep cards mostly inside arena, reverse velocity on hit
              var halfCW = c.el.offsetWidth * 0.5;
              var halfCH = c.el.offsetHeight * 0.5;
              var bx = Math.max(10, arenaW / 2 - halfCW - 10);
              var by = Math.max(10, arenaH / 2 - halfCH - 10);
              var bounced = false;
              if (c.x < -bx) { c.x = -bx + (-bx - c.x) * 0.25; c.vx = Math.abs(c.vx) * 0.48; c.tx = Math.max(-bx + 4, c.tx); bounced = true; }
              else if (c.x > bx) { c.x = bx - (c.x - bx) * 0.25; c.vx = -Math.abs(c.vx) * 0.48; c.tx = Math.min(bx - 4, c.tx); bounced = true; }
              if (c.y < -by) { c.y = -by + (-by - c.y) * 0.25; c.vy = Math.abs(c.vy) * 0.48; c.ty = Math.max(-by + 4, c.ty); bounced = true; }
              else if (c.y > by) { c.y = by - (c.y - by) * 0.25; c.vy = -Math.abs(c.vy) * 0.48; c.ty = Math.min(by - 4, c.ty); bounced = true; }
              if (bounced && now - (c._lastBounce || 0) > 180) {
                c._lastBounce = now;
                out("bounds bounce · " + c.def.name);
              }
            }
            if (Math.abs(c.tx - c.x) < 0.25 && Math.abs(c.ty - c.y) < 0.25 &&
                Math.abs(c.vx) < 3 && Math.abs(c.vy) < 3 &&
                Math.abs(c.trx - c.rx) < 0.1 && Math.abs(c.try_ - c.ry) < 0.1) {
              c.x = c.tx; c.y = c.ty; c.rx = c.trx; c.ry = c.try_;
              c.vx = 0; c.vy = 0;
              if (!c.hovering) c.settling = false;
            }
          }
          applyTransform(c);
        });

        if (anyActive()) raf = requestAnimationFrame(loop);
      }

      var drag = null; // { c, pid, lastX, lastY, startX, startY, offX, offY, lastTime, vx, vy, moved }

      function bindCard(c) {
        lc.on(c.el, "pointerdown", function (e) {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          e.preventDefault();
          e.stopPropagation();
          measureArena();
          var ar = arena.getBoundingClientRect();
          c.dragging = true;
          c.settling = false;
          c.hovering = true;
          c.z = ++zCounter;
          c.el.style.zIndex = String(c.z);
          c.el.classList.add("rv-dragging");
          c.tscale = 1.05;
          document.body.style.cursor = "grabbing";
          drag = {
            c: c, pid: e.pointerId,
            lastX: e.clientX, lastY: e.clientY,
            vx: 0, vy: 0, lastTime: e.timeStamp || performance.now(),
            moved: 0
          };
          out("dragging " + c.def.name + "… release to fling");
          wake();
        });
        lc.on(c.el, "pointerenter", function () {
          if (c.dragging) return;
          c.hovering = true;
          c.tscale = 1.04;
          wake();
        });
        lc.on(c.el, "pointermove", function (e) {
          if (c.dragging || drag) return;
          var r = c.el.getBoundingClientRect();
          var centerX = r.left + r.width / 2;
          var centerY = r.top + r.height / 2;
          var dx = e.clientX - centerX;
          var dy = e.clientY - centerY;
          c.trx = -dy / 300 * 25;
          c.try_ = dx / 300 * 25;
          c.tglare = Math.min(0.22, Math.abs(dx) / 300 * 0.22);
          wake();
        });
        lc.on(c.el, "pointerleave", function () {
          if (c.dragging) return;
          c.hovering = false;
          c.trx = 0; c.try_ = 0;
          c.tscale = c.settling ? 1 : 1;
          c.tglare = 0;
          wake();
        });
      }

      lc.on(window, "pointermove", function (e) {
        if (!drag || e.pointerId !== drag.pid) return;
        var c = drag.c;
        var nowT = e.timeStamp || performance.now();
        var dtMs = Math.max(6, nowT - drag.lastTime);
        var dx = e.clientX - drag.lastX;
        var dy = e.clientY - drag.lastY;
        c.x += dx;
        c.y += dy;
        // Exponential moving average of velocity (px/s)
        var ivx = dx / dtMs * 1000;
        var ivy = dy / dtMs * 1000;
        drag.vx = drag.vx * 0.55 + ivx * 0.45;
        drag.vy = drag.vy * 0.55 + ivy * 0.45;
        c.vx = drag.vx;
        c.vy = drag.vy;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.lastTime = nowT;
        drag.moved += Math.abs(dx) + Math.abs(dy);

        // Velocity tilt while dragging
        c.try_ = Math.max(-25, Math.min(25, drag.vx * 0.03));
        c.trx = Math.max(-25, Math.min(25, -drag.vy * 0.03));
        c.tglare = Math.min(0.18, Math.abs(drag.vx) * 0.00006);
        applyTransform(c);
      });

      function endDrag(e, cancelled) {
        if (!drag || (e && e.pointerId !== drag.pid)) return;
        var c = drag.c;
        c.dragging = false;
        c.el.classList.remove("rv-dragging");
        document.body.style.cursor = "";
        drag = null;

        c.trx = 0; c.try_ = 0;
        c.tscale = c.hovering ? 1.04 : 1;
        c.tglare = 0;

        if (!cancelled) {
          // Fling inertia: advance target by velocity * 180ms then spring settle
          c.tx = c.x + c.vx * 0.18;
          c.ty = c.y + c.vy * 0.18;
          // Clamp targets inside arena bounds so captions land cleanly in frame
          var bx = Math.max(10, arenaW / 2 - c.el.offsetWidth / 2 - 10);
          var by = Math.max(10, arenaH / 2 - c.el.offsetHeight / 2 - 10);
          c.tx = Math.max(-bx, Math.min(bx, c.tx));
          c.ty = Math.max(-by, Math.min(by, c.ty));
        }
        c.settling = true;
        out(c.def.name + " released · fling velocity (" + Math.round(c.vx) + ", " + Math.round(c.vy) + ") px/s");
        wake();
      }
      lc.on(window, "pointerup", function (e) { endDrag(e, false); });
      lc.on(window, "pointercancel", function (e) { endDrag(e, true); });
      lc.on(window, "blur", function () { endDrag(null, true); });
      lc.on(window, "resize", function () { measureArena(); wake(); });

      lc.on(resetBtn, "click", function (e) {
        e.stopPropagation();
        zCounter = 10;
        cards.forEach(function (c, i) {
          var p = initialPos(c);
          c.tx = p.x; c.ty = p.y;
          c.vx = 0; c.vy = 0;
          c.trx = 0; c.try_ = 0;
          c.tscale = 1; c.tglare = 0;
          c.z = 10 + i;
          c.el.style.zIndex = String(c.z);
          c.settling = true;
        });
        out("Reset polaroids → initial scattered positions");
        wake();
      });

      lc.add(function () {
        if (raf) cancelAnimationFrame(raf);
        document.body.style.cursor = "";
        cards.forEach(function (c) { if (c.el.parentNode) c.el.parentNode.removeChild(c.el); });
      });

      return lc.finish();
    }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     8. footer_four_grids — Simple Footer With Four Grids
  ───────────────────────────────────────────────────────────────────────── */
  var footer_four_grids = {
    html: function () {
      var cols = [
        { h: "Pages", links: ["Products", "Studio", "Clients", "Pricing"] },
        { h: "Socials", links: ["Facebook", "Instagram", "Twitter", "LinkedIn"] },
        { h: "Legal", links: ["Privacy", "Terms", "Cookies"] },
        { h: "Account", links: ["Sign Up", "Login"] }
      ];
      var colHTML = cols.map(function (c) {
        var links = c.links.map(function (l) {
          return '<a href="#" class="rv-f4-link" data-link="' + esc(l) + '">' + esc(l) + '</a>';
        }).join("");
        return '<div><div class="rv-f4-heading">' + esc(c.h) + '</div>' + links + '</div>';
      }).join("");

      return '<div class="stage-inner rv-footer" id="d">' +
        '<div class="rv-f4-main">' +
          '<div class="rv-f4-brand">' +
            '<div class="rv-f4-logo-row">' +
              '<span class="rv-f4-logo-mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2.5C12 2.5 5.5 10.5 5.5 15.5a6.5 6.5 0 0 0 13 0C18.5 10.5 12 2.5 12 2.5Z" fill="#fff"/><path d="M12 11v9.5" stroke="#e02424" stroke-width="2.2" stroke-linecap="round"/></svg></span>' +
              '<span class="rv-f4-wordmark">Serum</span>' +
            '</div>' +
            '<div class="rv-f4-tagline">Precision native interfaces for the Blood language. Crafted with ownership and zero GC.</div>' +
          '</div>' +
          '<div class="rv-f4-cols">' + colHTML + '</div>' +
        '</div>' +
        '<div class="rv-f4-bottom">' +
          '<span class="rv-f4-copy">© 2026 Serum Labs. All rights reserved.</span>' +
          '<div class="rv-f4-meta">' +
            '<span class="rv-f4-status"><i></i>All systems operational</span>' +
            '<a href="#" class="rv-f4-icon" data-link="GitHub" aria-label="GitHub" title="GitHub"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.18-1.49 3.14-1.18 3.14-1.18.63 1.59.24 2.76.12 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg></a>' +
            '<a href="#" class="rv-f4-icon" data-link="X" aria-label="X" title="X"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>' +
          '</div>' +
        '</div>' +
        '<div class="rv-out mono" data-out style="margin-top:14px;text-align:left">Four link grids · click any link to emit message</div>' +
      '</div>';
    },
    mount: function (d, out) {
      var lc = makeLifecycle(d);
      d.querySelectorAll("[data-link]").forEach(function (a) {
        lc.on(a, "click", function (e) {
          e.preventDefault();
          var label = a.getAttribute("data-link");
          out("footer: " + label);
        });
      });
      return lc.finish();
    }
  };

  window.V04_DEMOS = Object.assign(window.V04_DEMOS || {}, {
    tilt_card: tilt_card,
    ascii_art: ascii_art,
    cards_block: cards_block,
    text_hover_effect: text_hover_effect,
    comet_card: comet_card,
    container_text_flip: container_text_flip,
    draggable_card: draggable_card,
    footer_four_grids: footer_four_grids
  });
})();
