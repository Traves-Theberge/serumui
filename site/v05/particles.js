/* SerumUI — Particle World engine (canvas 2D, zero dependencies).
   Five shape targets — glyph (Ø ring + slash), cube, sphere, heart-tree, torus —
   sampled from the same proportions as the native Blood particle_scene suite.
   Spring-to-target physics, curl flow, pointer fluid impulse + scatter meter,
   energy heartbeat with ember bursts, glow accumulation, view-space lighting,
   orbit + pointer parallax. Theme-aware via the active Serum palette CSS vars. */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var SHAPE_NAMES = ['Blood', 'Cube', 'Sphere', 'Heart', 'Torus'];

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- shape samplers (unit space, normalized to r=0.66) ---------------- */
  function sampleGlyph(n, rand) {
    // Sculptural 3D liquid blood drop: extra-plump spherical base + C1-continuous tapered apex.
    var out = new Float32Array(n * 3);
    var R = 0.51;
    var yEq = -0.20;
    var tipH = 0.86;
    for (var i = 0; i < n; i++) {
      var y, rSurf;
      if (rand() < 0.48) {
        var z0 = -rand();
        y = yEq + z0 * R;
        rSurf = R * Math.sqrt(Math.max(0, 1 - z0 * z0));
      } else {
        var s = Math.min(Math.pow(rand(), 1.02), 0.975);
        y = yEq + s * tipH;
        rSurf = R * Math.cos(s * Math.PI * 0.5) * (1 - 0.16 * s * s);
      }
      var fill = rand() < 0.90 ? (0.945 + 0.055 * Math.sqrt(rand())) : (0.30 + 0.60 * Math.cbrt(rand()));
      var r = rSurf * fill;
      var ang = rand() * TAU;
      out[i * 3] = Math.cos(ang) * r;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = Math.sin(ang) * r;
    }
    return out;
  }

  function sampleCube(n, rand) {
    var out = new Float32Array(n * 3);
    var s = 0.62;
    for (var i = 0; i < n; i++) {
      var x, y, z;
      if (rand() < 0.32) {
        // edge-biased samples keep the cube's twelve edges crisp
        var axis = Math.floor(rand() * 3);
        var t = rand() * 2 * s - s;
        var e1 = rand() < 0.5 ? s : -s;
        var e2 = rand() < 0.5 ? s : -s;
        if (axis === 0) { x = t; y = e1; z = e2; }
        else if (axis === 1) { x = e1; y = t; z = e2; }
        else { x = e1; y = e2; z = t; }
      } else {
        var face = Math.floor(rand() * 6);
        var a = rand() * 2 * s - s;
        var b = rand() * 2 * s - s;
        if (face === 0) { x = a; y = b; z = s; }
        else if (face === 1) { x = a; y = s; z = b; }
        else if (face === 2) { x = s; y = a; z = b; }
        else if (face === 3) { x = a; y = b; z = -s; }
        else if (face === 4) { x = a; y = -s; z = b; }
        else { x = -s; y = a; z = b; }
      }
      var len = Math.sqrt(x * x + y * y + z * z) || 1;
      var tgt = s * 1.10;
      x += (x / len * tgt - x) * 0.16;
      y += (y / len * tgt - y) * 0.16;
      z += (z / len * tgt - z) * 0.16;
      out[i * 3] = x * 0.60;
      out[i * 3 + 1] = y * 0.60;
      out[i * 3 + 2] = z * 0.60;
    }
    return out;
  }

  function sampleSphere(n, rand) {
    var out = new Float32Array(n * 3);
    var r = 0.63;
    for (var i = 0; i < n; i++) {
      var u = rand() * TAU;
      var v = Math.acos(2 * rand() - 1);
      var rr = r * (0.985 + rand() * 0.03);
      out[i * 3] = rr * Math.sin(v) * Math.cos(u);
      out[i * 3 + 1] = rr * Math.cos(v);
      out[i * 3 + 2] = rr * Math.sin(v) * Math.sin(u);
    }
    return out;
  }

  function heartPoint(t) {
    var x = 16 * Math.pow(Math.sin(t), 3) / 17;
    var y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    return [x, y];
  }

  function sampleHeart(n, rand) {
    var out = new Float32Array(n * 3);
    var S = 0.78, lift = 0.10;
    for (var i = 0; i < n; i++) {
      var r = rand();
      if (r < 0.10) {
        var t = rand();
        if (t < 0.74) {
          out[i * 3] = (rand() - 0.5) * 0.06;
          out[i * 3 + 1] = -0.68 + t * 0.56;
          out[i * 3 + 2] = (rand() - 0.5) * 0.06;
        } else {
          var side = rand() < 0.5 ? -1 : 1;
          var s2 = rand();
          out[i * 3] = side * (0.10 + s2 * 0.32);
          out[i * 3 + 1] = -0.32 + s2 * 0.32;
          out[i * 3 + 2] = (rand() - 0.5) * 0.06;
        }
        continue;
      }
      if (r < 0.74) {
        var a = rand() * TAU;
        var hp = heartPoint(a);
        var j = 0.97 + rand() * 0.06;
        out[i * 3] = hp[0] * S * j;
        out[i * 3 + 1] = hp[1] * S * j + lift;
        out[i * 3 + 2] = (rand() - 0.5) * 0.10;
      } else {
        var f = Math.sqrt(rand());
        var b = rand() * TAU;
        var hp2 = heartPoint(b);
        out[i * 3] = hp2[0] * S * f * 0.90;
        out[i * 3 + 1] = hp2[1] * S * f * 0.90 + lift;
        out[i * 3 + 2] = (rand() - 0.5) * 0.22;
      }
    }
    return out;
  }

  function sampleTorus(n, rand) {
    var out = new Float32Array(n * 3);
    var R = 0.94, r = 0.24;
    for (var i = 0; i < n; i++) {
      var u = rand() * TAU;
      var v = rand() * TAU;
      var rr = r * (0.94 + rand() * 0.12);
      out[i * 3] = (R + rr * Math.cos(v)) * Math.cos(u) * 0.54;
      out[i * 3 + 1] = (R + rr * Math.cos(v)) * Math.sin(u) * 0.98 * 0.54;
      out[i * 3 + 2] = rr * Math.sin(v) * 0.54;
    }
    return out;
  }

  function normalizeShape(data) {
    var maxR2 = 0;
    for (var i = 0; i < data.length; i += 3) {
      var d = data[i] * data[i] + data[i + 1] * data[i + 1] + data[i + 2] * data[i + 2];
      if (d > maxR2) maxR2 = d;
    }
    var s = 0.66 / Math.sqrt(maxR2 || 1);
    for (var j = 0; j < data.length; j++) data[j] *= s;
    return data;
  }

  function buildShapes(count) {
    var defs = [sampleGlyph, sampleCube, sampleSphere, sampleHeart, sampleTorus];
    return defs.map(function (fn, idx) {
      var rand = mulberry32(20261105 + idx * 97);
      return normalizeShape(fn(count, rand));
    });
  }

  /* ---------------- theme reading ---------------- */
  function parseColor(str, fallback) {
    str = (str || '').trim();
    if (!str) return fallback;
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
    }
    var m2 = /^rgba?\(([^)]+)\)$/i.exec(str);
    if (m2) {
      var p = m2[1].split(',').map(function (x) { return parseFloat(x); });
      return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p.length > 3 ? p[3] : 1 };
    }
    return fallback;
  }
  function mixc(a, b, t) {
    return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 };
  }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ',' + (a === undefined ? c.a : a).toFixed(3) + ')';
  }
  function luminance(c) {
    return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
  }

  function readTheme(el, forceDark) {
    var cs = getComputedStyle(el);
    var root = getComputedStyle(document.documentElement);
    function pick(name, fb) {
      var v = (cs.getPropertyValue(name) || '').trim();
      if (!v) v = (root.getPropertyValue(name) || '').trim();
      return v || fb;
    }
    var accent = parseColor(pick('--accent', '#e8605b'), { r: 232, g: 96, b: 91, a: 1 });
    var bg = parseColor(pick('--bg', '#080b0f'), { r: 8, g: 11, b: 15, a: 1 });
    var sunken = parseColor(pick('--sunken', '#080b0f'), bg);
    var text = parseColor(pick('--text', '#dee2e7'), { r: 222, g: 226, b: 231, a: 1 });
    var isLight = forceDark ? false : luminance(bg) > 0.5;
    if (forceDark) {
      bg = { r: 5, g: 6, b: 10, a: 1 };
      sunken = bg;
      text = { r: 243, g: 239, b: 246, a: 1 };
    }
    var violet = { r: 146, g: 92, b: 255, a: 1 };
    var lavender = { r: 214, g: 170, b: 255, a: 1 };
    var warmWhite = { r: 255, g: 244, b: 242, a: 1 };
    if (isLight) {
      // Light packs: deeper, saturated dots drawn with normal blending for contrast on pale ground.
      return {
        primary: accent,
        secondary: mixc(violet, accent, 0.42),
        tertiary: mixc(accent, { r: 112, g: 34, b: 132, a: 1 }, 0.42),
        core: mixc(accent, { r: 46, g: 10, b: 18, a: 1 }, 0.38),
        deep: mixc(accent, bg, 0.42),
        glow: mixc(accent, violet, 0.35),
        white: warmWhite,
        accent: accent,
        bg: bg,
        sunken: sunken,
        text: text,
        isLight: true
      };
    }
    return {
      primary: accent,
      secondary: mixc(violet, accent, 0.18),
      tertiary: mixc(lavender, accent, 0.20),
      core: mixc(warmWhite, accent, 0.12),
      deep: mixc(accent, bg, 0.55),
      glow: mixc(accent, violet, 0.40),
      white: warmWhite,
      accent: accent,
      bg: bg,
      sunken: sunken,
      text: text,
      isLight: false
    };
  }

  function makeSprite(color, isLight, hot) {
    var s = 48;
    var c = document.createElement('canvas');
    c.width = c.height = s;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    var core = hot ? mixc(color, { r: 255, g: 255, b: 255, a: 1 }, 0.88) : (isLight ? mixc(color, { r: 30, g: 6, b: 12, a: 1 }, 0.30) : mixc(color, { r: 255, g: 246, b: 244, a: 1 }, 0.84));
    grad.addColorStop(0, rgba(core, 1));
    grad.addColorStop(0.22, rgba(core, 0.98));
    grad.addColorStop(0.46, rgba(color, isLight ? 0.9 : 0.82));
    grad.addColorStop(0.74, rgba(color, isLight ? 0.22 : 0.24));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    return c;
  }

  // Shared pose: keeps physics/pointer mapping and projection in sync.
  function pose(shape, time, yaw, pitch) {
    var spin;
    if (shape === 0) spin = Math.sin(time * 0.55) * 0.22 + yaw;
    else if (shape === 1) spin = time * 0.42 + 0.78 + yaw;
    else if (shape === 2) spin = time * 0.30 + yaw;
    else if (shape === 3) spin = Math.sin(time * 0.50) * 0.14 + yaw * 0.5;
    else spin = time * 0.42 + yaw;
    var tilt;
    if (shape === 4) tilt = 1.12 + pitch * 0.5;
    else if (shape === 1) tilt = 0.50 + pitch;
    else tilt = pitch * (shape === 3 ? 0.35 : 1);
    return { spin: spin, tilt: tilt };
  }

  /* ---------------- world ---------------- */
  function create(canvas, options) {
    if (!canvas) return null;
    var opts = Object.assign({
      shape: 0,
      count: 0,
      interactive: true,
      autoCycle: false,
      cycleMs: 4600,
      background: true,
      horizon: true,
      fit: 0.31,
      offsetX: 0,
      offsetY: 0,
      forceDark: false,
      onShape: null,
      onPulse: null
    }, options || {});

    var ctx = canvas.getContext('2d', { alpha: true });
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var reduced = false;
    try { reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    var w = 0, h = 0;
    var pal = readTheme(canvas, opts.forceDark);
    var sprites = [];
    var emberSprite = null;

    var countAuto = !(opts.count > 0);
    var count = opts.count > 0 ? opts.count : 0;
    var realSized = false;
    var shapes = null;
    var px, py, pz, vx, vy, vz, glow, scatter, hash, colIdx;
    var embers = [];
    var shape = ((opts.shape | 0) % 5 + 5) % 5;
    var time = 0;
    var burst = 0;
    var pulse = 0;
    var prevHeartbeat = false;
    var auto = !!opts.autoCycle;
    var cycleMs = opts.cycleMs;
    var paused = false;
    var visible = true;
    var dirty = true;
    var raf = 0;
    var last = 0;
    var nextAuto = 0;
    var disposed = false;

    var pointer = { x: 0, y: 0, has: false, vx: 0, vy: 0, idle: 99 };
    var smooth = { x: 0, y: 0 };
    var yaw = 0, pitch = 0;

    var bgCanvas = null;
    var bgCtx = null;

    function rebuildSprites() {
      sprites = [
        makeSprite(pal.primary, pal.isLight, false),
        makeSprite(pal.secondary, pal.isLight, false),
        makeSprite(pal.tertiary, pal.isLight, false),
        makeSprite(pal.deep, pal.isLight, false),
        makeSprite(pal.core, pal.isLight, false)
      ];
      emberSprite = makeSprite(pal.core, pal.isLight, true);
    }

    function rebuildParticles() {
      var area = Math.max(1, w * h);
      if (countAuto) count = Math.round(Math.min(2600, Math.max(1100, area / 210)));
      shapes = buildShapes(count);
      px = new Float32Array(count); py = new Float32Array(count); pz = new Float32Array(count);
      vx = new Float32Array(count); vy = new Float32Array(count); vz = new Float32Array(count);
      glow = new Float32Array(count); scatter = new Float32Array(count);
      hash = new Float32Array(count); colIdx = new Uint8Array(count);
      var rnd = mulberry32(777);
      var weights = [0.30, 0.34, 0.22, 0.09, 0.05];
      for (var i = 0; i < count; i++) {
        var u = rnd() * TAU, v = Math.acos(2 * rnd() - 1), rr = 0.8 + rnd() * 1.0;
        px[i] = rr * Math.sin(v) * Math.cos(u);
        py[i] = rr * Math.cos(v);
        pz[i] = rr * Math.sin(v) * Math.sin(u);
        hash[i] = rnd();
        var pick = rnd(), c = 0, acc = 0;
        for (var k = 0; k < weights.length; k++) { acc += weights[k]; if (pick <= acc) { c = k; break; } }
        colIdx[i] = c;
      }
    }

    function rebuildBackground() {
      bgCanvas = document.createElement('canvas');
      bgCanvas.width = Math.max(1, Math.round(w * dpr));
      bgCanvas.height = Math.max(1, Math.round(h * dpr));
      bgCtx = bgCanvas.getContext('2d');
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g;
      if (!pal.isLight) {
        g = bgCtx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, rgba(mixc(pal.bg, { r: 4, g: 5, b: 12, a: 1 }, 0.45), 1));
        g.addColorStop(0.55, rgba(pal.bg, 1));
        g.addColorStop(1, rgba(mixc(pal.bg, pal.accent, 0.09), 1));
        bgCtx.fillStyle = g;
        bgCtx.fillRect(0, 0, w, h);
        var neb1 = bgCtx.createRadialGradient(w * 0.20, h * 0.14, 0, w * 0.20, h * 0.14, Math.max(w, h) * 0.66);
        neb1.addColorStop(0, rgba(pal.secondary, 0.26));
        neb1.addColorStop(0.5, rgba(pal.secondary, 0.08));
        neb1.addColorStop(1, rgba(pal.secondary, 0));
        bgCtx.fillStyle = neb1; bgCtx.fillRect(0, 0, w, h);
        var neb2 = bgCtx.createRadialGradient(w * 0.88, h * 0.22, 0, w * 0.88, h * 0.22, Math.max(w, h) * 0.56);
        neb2.addColorStop(0, rgba(pal.primary, 0.20));
        neb2.addColorStop(0.55, rgba(pal.primary, 0.05));
        neb2.addColorStop(1, rgba(pal.primary, 0));
        bgCtx.fillStyle = neb2; bgCtx.fillRect(0, 0, w, h);
      } else {
        g = bgCtx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, rgba(pal.sunken, 1));
        g.addColorStop(1, rgba(mixc(pal.sunken, pal.accent, 0.05), 1));
        bgCtx.fillStyle = g; bgCtx.fillRect(0, 0, w, h);
        var nebL = bgCtx.createRadialGradient(w * 0.24, h * 0.2, 0, w * 0.24, h * 0.2, Math.max(w, h) * 0.6);
        nebL.addColorStop(0, rgba(pal.secondary, 0.10));
        nebL.addColorStop(1, rgba(pal.secondary, 0));
        bgCtx.fillStyle = nebL; bgCtx.fillRect(0, 0, w, h);
      }
      if (opts.horizon) {
        var hy = h * 0.80;
        var hg = bgCtx.createLinearGradient(0, hy - h * 0.02, 0, h);
        hg.addColorStop(0, rgba(pal.glow, 0));
        hg.addColorStop(0.35, rgba(pal.glow, pal.isLight ? 0.10 : 0.22));
        hg.addColorStop(1, rgba(pal.glow, pal.isLight ? 0.03 : 0.06));
        bgCtx.fillStyle = hg; bgCtx.fillRect(0, hy - 2, w, h - hy + 2);
        var line = bgCtx.createLinearGradient(0, 0, w, 0);
        line.addColorStop(0, rgba(pal.glow, 0));
        line.addColorStop(0.5, rgba(pal.glow, pal.isLight ? 0.25 : 0.5));
        line.addColorStop(1, rgba(pal.glow, 0));
        bgCtx.fillStyle = line;
        bgCtx.fillRect(0, hy, w, 1);
      }
      var sr = mulberry32(4242);
      var starN = opts.horizon ? Math.round(Math.min(180, Math.max(70, w * h / 5200))) : 46;
      for (var i = 0; i < starN; i++) {
        var sx = sr() * w;
        var sy = sr() * h * (opts.horizon ? 0.78 : 0.95);
        var sz = 0.4 + sr() * 1.05;
        var sa = 0.10 + sr() * (pal.isLight ? 0.16 : 0.42);
        var col = sr() < 0.7 ? pal.white : pal.tertiary;
        bgCtx.fillStyle = rgba(col, sa);
        bgCtx.beginPath(); bgCtx.arc(sx, sy, sz, 0, TAU); bgCtx.fill();
      }
      if (!pal.isLight) {
        var vg = bgCtx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.42)');
        bgCtx.fillStyle = vg; bgCtx.fillRect(0, 0, w, h);
      }
    }

    function resize() {
      var cw = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 0;
      var ch = canvas.clientHeight || (canvas.parentElement && canvas.parentElement.clientHeight) || 0;
      if (!cw || !ch) return;
      w = cw; h = ch;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var firstReal = !realSized && w > 0 && h > 0;
      if (firstReal) realSized = true;
      if (!shapes || (countAuto && firstReal)) rebuildParticles();
      rebuildBackground();
      dirty = true;
      if (paused || reduced) renderOnce();
    }

    function spawnEmbers(fraction) {
      var src = shapes[shape];
      var batch = Math.max(6, Math.floor(count * (fraction || 0.04)));
      var live = 0;
      for (var i = 0; i < embers.length; i++) if (embers[i].age < embers[i].life) live++;
      if (live > 420) batch = Math.min(batch, 60);
      for (var k = 0; k < batch; k++) {
        var idx = (Math.random() * count) | 0;
        var sx = src[idx * 3], sy = src[idx * 3 + 1], sz = src[idx * 3 + 2];
        var len = Math.max(0.001, Math.sqrt(sx * sx + sy * sy + sz * sz));
        var sp = 0.6 + Math.random() * 1.25;
        embers.push({
          x: sx, y: sy, z: sz,
          vx: (sx / len) * sp + (Math.random() - 0.5) * 0.5,
          vy: (sy / len) * sp + (Math.random() - 0.5) * 0.5 + 0.32,
          vz: (sz / len) * sp + (Math.random() - 0.5) * 0.5,
          age: 0, life: 1.1 + Math.random() * 1.5, phase: Math.random(),
          size: 0.5 + Math.random() * 0.7
        });
      }
    }

    function triggerPulse(strength) {
      burst = Math.max(burst, strength === undefined ? 1 : strength);
      pulse = 1;
      spawnEmbers(0.06);
      dirty = true;
      if (opts.onPulse) opts.onPulse('click');
      if (reduced) renderOnce();
    }

    function setShape(idx) {
      var next = ((idx | 0) % 5 + 5) % 5;
      if (next === shape) return;
      shape = next;
      burst = 1;
      spawnEmbers(0.055);
      dirty = true;
      if (opts.onShape) opts.onShape(shape);
      if (reduced || paused) renderOnce();
    }

    /* ---------------- simulation ---------------- */
    function update(dt) {
      time += dt;
      var step = Math.min(2, Math.max(0.2, dt * 60));
      var damp = Math.pow(0.93, step);
      var fStep = Math.min(2, Math.max(0, dt * 60));

      var hb = (time * 0.34) % 1;
      var inWin = hb > 0.8 && hb < 0.9;
      if (inWin && !prevHeartbeat) {
        pulse = 1;
        spawnEmbers(0.03);
        if (opts.onPulse) opts.onPulse('beat');
      }
      prevHeartbeat = inWin;
      pulse *= Math.pow(0.05, dt);
      if (burst > 0) burst = Math.max(0, burst - dt * 2.4);
      var effBurst = Math.max(burst, pulse * 0.16);

      if (!pointer.has) { pointer.x = 0; pointer.y = 0; }
      var kPos = 1 - Math.pow(0.8, fStep);
      smooth.x += (pointer.x - smooth.x) * kPos;
      smooth.y += (pointer.y - smooth.y) * kPos;
      pointer.vx = (pointer.vx + (pointer.x - smooth.x) * 0.5 * fStep) * Math.pow(0.6, fStep);
      pointer.vy = (pointer.vy + (pointer.y - smooth.y) * 0.5 * fStep) * Math.pow(0.6, fStep);
      pointer.idle += dt;
      var interact = opts.interactive ? (pointer.idle < 1.6 ? 1 : Math.max(0, 1 - (pointer.idle - 1.6))) : 0;

      var rotK = 1 - Math.pow(0.92, Math.min(dt * 60, 3));
      yaw += (smooth.x * 0.16 - yaw) * rotK;
      pitch += (-smooth.y * 0.12 - pitch) * rotK;

      var ps = pose(shape, time, yaw, pitch);
      var cr = Math.cos(ps.spin), sr = Math.sin(ps.spin);
      var ct = Math.cos(ps.tilt), st = Math.sin(ps.tilt);
      var src = shapes[shape];
      var pulseScale = 1 + effBurst * 0.10;

      var mx = smooth.x * 2.4;
      var my = -smooth.y * 1.8;
      var fluidX = pointer.vx * 1.45, fluidY = -pointer.vy * 1.45;
      var fluidMag = Math.min(1.5, Math.hypot(fluidX, fluidY)) * interact;
      var scatterTarget = Math.min(1, fluidMag * 1.15);
      var invFluid = Math.max(0.3, 1 - fluidMag * 0.7);

      for (var i = 0; i < count; i++) {
        var i3 = i * 3;
        var tx = src[i3] * pulseScale;
        var ty = src[i3 + 1] * pulseScale;
        var tz = src[i3 + 2] * pulseScale;
        var xr = tx * cr + tz * sr;
        var zr = -tx * sr + tz * cr;
        var yr = ty * ct - zr * st;
        var zr2 = ty * st + zr * ct;

        var x = px[i], y = py[i], z = pz[i];
        var dx = xr - x, dy = yr - y, dz = zr2 - z;
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        var sc = scatter[i];

        var hold = Math.min(1, sc * 4);
        var springRed = Math.max(0.2, invFluid * (1 - hold * 0.5));
        var amp = 1 + dist * 0.45;
        var k = 0.6 * amp * springRed;
        var vxi = vx[i] + dx * k * dt;
        var vyi = vy[i] + dy * k * dt;
        var vzi = vz[i] + dz * k * dt;

        var fx = Math.sin(y * 3.1 + time * 0.85) + Math.cos(z * 2.7 - time * 0.55);
        var fy = Math.cos(x * 2.9 - time * 0.65) + Math.sin(z * 3.3 + time * 0.5);
        var fz = Math.sin(x * 2.3 + time * 0.35) - Math.cos(y * 3.0 - time * 0.45);
        var flow = 0.00095 * (1 + fluidMag * 2.0);
        vxi += fx * flow * step;
        vyi += fy * flow * step;
        vzi += fz * flow * step;

        var near = 0;
        if (interact > 0) {
          var ddx = x - mx, ddy = y - my;
          var dd = Math.sqrt(ddx * ddx + ddy * ddy);
          near = 1 - Math.min(1, Math.max(0, (dd - 0.24) / 0.40));
          near = near * near * (3 - 2 * near);
          if (near > 0.001) {
            vxi += (fluidX * 0.052 + ddx * 0.022) * near * interact * step;
            vyi += (fluidY * 0.052 + ddy * 0.022) * near * interact * step;
            vzi += (z * 0.012) * near * interact * step;
          }
        }

        if (effBurst > 0.001) {
          var rl = Math.max(0.001, Math.sqrt(x * x + y * y + z * z));
          var kick = effBurst * 0.05 * step;
          vxi += (x / rl) * kick;
          vyi += (y / rl) * kick;
          vzi += (z / rl) * kick;
        }

        vxi *= damp; vyi *= damp; vzi *= damp;
        var vm = Math.sqrt(vxi * vxi + vyi * vyi + vzi * vzi);
        if (vm > 6) { var cl = 6 / vm; vxi *= cl; vyi *= cl; vzi *= cl; }
        x += vxi * step; y += vyi * step; z += vzi * step;
        px[i] = x; py[i] = y; pz[i] = z;
        vx[i] = vxi; vy[i] = vyi; vz[i] = vzi;

        var sTarget = Math.min(1, scatterTarget * (0.35 + near * 0.65));
        if (sTarget > sc) sc += (sTarget - sc) * Math.min(1, dt * 15);
        else sc = Math.max(0, sc - dt / 0.26);
        scatter[i] = sc;

        var speed = Math.sqrt(vxi * vxi + vyi * vyi + vzi * vzi);
        var velGlow = Math.min(1, Math.max(0, (speed - 0.05) * 2.5));
        var tGlow = Math.min(1, velGlow + sc * 0.65 + near * Math.min(1, fluidMag * 1.3) * interact + effBurst * 0.25);
        var g = glow[i];
        g += (tGlow - g) * Math.min(1, dt * (tGlow > g ? 12 : 3));
        glow[i] = g;
      }

      for (var e = embers.length - 1; e >= 0; e--) {
        var em = embers[e];
        em.age += dt;
        if (em.age >= em.life) { embers.splice(e, 1); continue; }
        var prog = em.age / em.life;
        var decel = 1 - prog * 0.6;
        em.x += em.vx * dt * decel;
        em.y += em.vy * dt * decel;
        em.z += em.vz * dt * decel;
        var ang = em.age * (2 + em.phase * 3);
        var sw = (0.18 + em.phase * 0.1) * (1 - prog);
        em.x += Math.sin(ang) * sw * dt * 1.6;
        em.y += Math.cos(ang * 0.8) * sw * dt * 1.2;
      }
    }

    /* ---------------- rendering ---------------- */
    function renderOnce() {
      if (!w || !h || !shapes) return;
      var cx = w * (0.5 + opts.offsetX);
      var cy = h * (0.5 + opts.offsetY);
      var R = Math.min(w, h) * opts.fit;
      var unit = R / 0.66;

      if (opts.background && bgCanvas) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(bgCanvas, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      var ps = pose(shape, time, yaw, pitch);
      var cr = Math.cos(ps.spin), sr = Math.sin(ps.spin);
      var ct = Math.cos(ps.tilt), st = Math.sin(ps.tilt);
      var effBurst = Math.max(burst, pulse * 0.16);
      var baseR = Math.min(6.4, Math.max(2.8, Math.min(w, h) / 122));

      ctx.globalCompositeOperation = pal.isLight ? 'source-over' : 'lighter';

      if (!pal.isLight) {
        var haloR = R * (1.6 + effBurst * 0.25);
        var hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
        hg.addColorStop(0, rgba(pal.glow, 0.20 + 0.16 * effBurst));
        hg.addColorStop(0.45, rgba(pal.glow, 0.06 + 0.05 * effBurst));
        hg.addColorStop(1, rgba(pal.glow, 0));
        ctx.fillStyle = hg;
        ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
      }

      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(pal.primary, pal.isLight ? 0.16 : 0.20);
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.24, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(pal.secondary, pal.isLight ? 0.12 : 0.14);
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.46, 0, TAU); ctx.stroke();
      var a0 = time * 0.55;
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = rgba(pal.core, pal.isLight ? 0.55 : 0.78);
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.24, a0, a0 + 0.85); ctx.stroke();
      var a1 = -time * 0.42 + 1.2;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = rgba(pal.tertiary, 0.5);
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.46, a1, a1 + 0.55); ctx.stroke();

      if (pulse > 0.02 || burst > 0.02) {
        var b = Math.max(pulse * 0.16, burst);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = rgba(pal.core, 0.40 * Math.min(1, b * 1.4));
        ctx.beginPath(); ctx.arc(cx, cy, R * (1.05 + 0.45 * (1 - Math.min(1, b))), 0, TAU); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(pal.primary, 0.26 * Math.min(1, b * 1.4));
        ctx.beginPath(); ctx.arc(cx, cy, R * (1.16 + 0.32 * (1 - Math.min(1, b))), 0, TAU); ctx.stroke();
      }

      // particles: project, light (view-space key light), shade and draw glow sprites
      var LX = 0.34, LY = 0.56, LZ = 0.76;
      for (var i = 0; i < count; i++) {
        var x = px[i], y = py[i], z = pz[i];
        var xr = x * cr + z * sr;
        var zr = -x * sr + z * cr;
        var yr = y * ct - zr * st;
        var zr2 = y * st + zr * ct;
        var persp = 1 / (1 + zr2 * 0.32);
        var sx = cx + xr * unit * persp;
        var sy = cy - yr * unit * persp;
        var depth = Math.min(1, Math.max(0, 0.5 - zr2 * 0.85));
        var gl = glow[i];
        var sc = scatter[i];

        // view-space normal lighting gives the flock a lit-solid form.
        // The cube uses its dominant-axis face normal so each face reads as a crisp plane.
        var nx, ny, nz;
        if (shape === 1) {
          var ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
          if (ax >= ay && ax >= az) { nx = x >= 0 ? 1 : -1; ny = 0; nz = 0; }
          else if (ay >= az) { nx = 0; ny = y >= 0 ? 1 : -1; nz = 0; }
          else { nx = 0; ny = 0; nz = z >= 0 ? 1 : -1; }
        } else {
          var plen = Math.sqrt(x * x + y * y + z * z) || 1;
          nx = x / plen; ny = y / plen; nz = z / plen;
        }
        var nXr = nx * cr + nz * sr;
        var nZr = -nx * sr + nz * cr;
        var nYr = ny * ct - nZr * st;
        var nZr2 = ny * st + nZr * ct;
        var lit = nXr * LX + nYr * LY + nZr2 * LZ;
        var shade = 0.40 + 0.80 * Math.max(0, lit) + 0.10 * Math.max(0, -lit);
        var rim = 1 - Math.abs(nZr2);
        shade += rim * rim * 0.16;
        if (shape === 1) {
          // cube edges: particles where a second axis sits near the face edge glow brighter
          var ax2 = Math.abs(x), ay2 = Math.abs(y), az2 = Math.abs(z);
          var mid = ax2 + ay2 + az2 - Math.max(ax2, ay2, az2) - Math.min(ax2, ay2, az2);
          var edge = Math.min(1, Math.max(0, (mid - 0.22) / 0.10));
          shade += edge * 0.55;
        }

        var r = baseR * persp * (0.74 + 0.52 * hash[i]) * (1 + gl * 0.42) * (1 + effBurst * 0.22);
        if (pal.isLight) r *= 0.82;
        var alpha = (0.24 + 0.62 * depth) * shade * (0.66 + 0.46 * gl + 0.25 * effBurst);
        if (sc > 0.2) alpha *= (1 - sc * 0.20);
        if (alpha <= 0.02) continue;
        ctx.globalAlpha = Math.min(1, alpha);
        var spr = sprites[colIdx[i]];
        ctx.drawImage(spr, sx - r, sy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      for (var e = 0; e < embers.length; e++) {
        var em = embers[e];
        var prog = em.age / em.life;
        var fade = Math.sin(Math.PI * prog);
        var exr = em.x * cr + em.z * sr;
        var ezr = -em.x * sr + em.z * cr;
        var eyr = em.y * ct - ezr * st;
        var ez2 = em.y * st + ezr * ct;
        var ep = 1 / (1 + ez2 * 0.22);
        var ex = cx + exr * unit * ep;
        var ey = cy - eyr * unit * ep;
        var er = baseR * (0.9 + em.size * 1.3) * (1 - prog * 0.55) * ep;
        ctx.globalAlpha = Math.min(1, fade * 0.85);
        ctx.drawImage(emberSprite, ex - er, ey - er, er * 2, er * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      var pr = R * 1.62;
      var ph = ((time * 0.09) % 1);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = rgba(pal.primary, pal.isLight ? 0.35 : 0.42);
      ctx.beginPath(); ctx.arc(cx, cy, pr, -Math.PI / 2, -Math.PI / 2 + TAU * ph); ctx.stroke();
    }

    function frame(now) {
      if (disposed) return;
      raf = global.requestAnimationFrame(frame);
      if (!last) last = now;
      var dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (paused || !visible || document.hidden) return;
      if (auto && cycleMs > 0) {
        nextAuto -= dt;
        if (nextAuto <= 0) {
          nextAuto = cycleMs / 1000;
          setShape((shape + 1) % 5);
        }
      }
      update(dt);
      renderOnce();
      dirty = false;
    }

    /* ---------------- pointer wiring ---------------- */
    function onPointerMove(e) {
      if (!opts.interactive) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.has = true;
      pointer.idle = 0;
    }
    function onPointerDown(e) {
      if (!opts.interactive) return;
      triggerPulse(1);
      var rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        var ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        pointer.x = nx; pointer.y = ny; pointer.has = true;
        var wx = nx * 2.4, wy = -ny * 1.8;
        for (var i = 0; i < count; i++) {
          var dx = px[i] - wx, dy = py[i] - wy;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
          if (d < 0.7) {
            var f = (1 - d / 0.7) * 0.14;
            vx[i] += (dx / d) * f;
            vy[i] += (dy / d) * f;
            vz[i] += (Math.random() - 0.5) * f * 0.5;
            scatter[i] = Math.min(1, scatter[i] + 0.55);
          }
        }
      }
    }
    function onPointerLeave() { pointer.has = false; pointer.idle = 99; }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);

    var io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (entries) {
        visible = !!(entries[0] && entries[0].isIntersecting);
        if (visible) dirty = true;
      }, { threshold: 0.01 });
      io.observe(canvas);
    }

    var ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas);
    }
    var onWinResize = function () { resize(); };
    global.addEventListener('resize', onWinResize);

    rebuildSprites();
    resize();
    if (!shapes) rebuildParticles();
    if (opts.background) rebuildBackground();
    if (reduced) {
      for (var s = 0; s < 30; s++) update(1 / 60);
      renderOnce();
    } else {
      nextAuto = cycleMs / 1000;
      raf = global.requestAnimationFrame(frame);
    }

    return {
      setShape: function (idx) { setShape(idx); },
      next: function () { setShape(shape + 1); },
      prev: function () { setShape(shape + 4); },
      pulse: function () { triggerPulse(1); },
      pause: function () { paused = true; },
      resume: function () { paused = false; last = 0; dirty = true; },
      togglePause: function () { paused = !paused; last = 0; if (!paused && !reduced && !raf) raf = global.requestAnimationFrame(frame); },
      setAuto: function (on) { auto = !!on; nextAuto = cycleMs / 1000; },
      isAuto: function () { return auto; },
      isPaused: function () { return paused; },
      getShape: function () { return shape; },
      getCount: function () { return count; },
      shapeName: function () { return SHAPE_NAMES[shape]; },
      refreshTheme: function () {
        pal = readTheme(canvas, opts.forceDark);
        rebuildSprites();
        rebuildBackground();
        dirty = true;
        if (paused || reduced) renderOnce();
      },
      resize: resize,
      dispose: function () {
        disposed = true;
        if (raf) global.cancelAnimationFrame(raf);
        raf = 0;
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        global.removeEventListener('resize', onWinResize);
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        embers = [];
      }
    };
  }

  global.SerumParticles = {
    create: create,
    SHAPE_NAMES: SHAPE_NAMES
  };
})(window);
