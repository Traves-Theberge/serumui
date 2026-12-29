/* SerumUI — Particle World, exact WebGL2 port of the Studio heroScene particle world.
   GPGPU ping-pong simulation (velocity + position passes), lit-sphere particle shaders,
   the five shape targets (glyph Ø, cube, sphere, heart-tree, torus), deep-space dome,
   star shells, planet cap, dust and embers — plus the exact pointer fluid hover physics.
   The periodic heartbeat pulse is intentionally left out; shape switches still burst.
   Exposes window.SerumParticles (same API as the 2D fallback engine) when WebGL2 +
   float render targets are available. */
(function (global) {
  'use strict';

  /* ---------------- constants (from the Studio scene) ---------------- */
  var SPRING_STIFFNESS = 0.6;
  var VISCOSITY = 0.15;
  var VELOCITY_DAMPING = 0.93;
  var FLOW_STRENGTH = 0.00008;
  var FLOW_SCALE = 0.9;
  var FLOW_SPEED = 0.5;
  var REPULSION_STRENGTH = 0.005;
  var REPULSION_RADIUS = 0.0008;
  var SCATTER_DURATION = 0.35;
  var RETURN_SHARPNESS = 4;
  var PARTICLE_SIZE = 0.44;
  var MARK_Y = 2.2;
  var GROUND_Y = -22;
  var PLANET_RADIUS = 2200;
  var PLANET_CENTER = [0, GROUND_Y - PLANET_RADIUS, 0];
  var CAMERA_POSITION = [5.44, 3.4, 34];
  var ORBIT_RADIUS = Math.hypot(CAMERA_POSITION[0], CAMERA_POSITION[2]);
  var ORBIT_INITIAL_ANGLE = Math.atan2(CAMERA_POSITION[0], CAMERA_POSITION[2]);
  var ORBIT_Y = CAMERA_POSITION[1];
  var ORBIT_CLOSE_FACTOR = 0.6;
  var LOOKAT_OFFSETS = [[0, -1.1, 0], [0, 2.5, 2.5], [0, 0.6, 2], [0, 1.6, 1.6], [0, 0, 0]];
  var SHAPE_ROTATIONS = [0, 0, 0, -(77 * Math.PI) / 180, 0];
  var WORLD_SCALE = 7.15;
  var NARROW_SCALE = 0.42;
  var FOV = 50;
  var STATION_P = [0.09, 0.29, 0.525, 0.705, 0.82];
  var SHAPE_NAMES = ['Blood', 'Cube', 'Sphere', 'Heart', 'Torus'];

  /* ---------------- theme derivation (follows the active Serum palette) ---------------- */
  function parseCssColor(str, fb) {
    str = (str || '').trim();
    if (!str) return fb;
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    var m2 = /^rgba?\(([^)]+)\)$/i.exec(str);
    if (m2) {
      var p = m2[1].split(',').map(function (x) { return parseFloat(x); });
      return [(p[0] || 0) / 255, (p[1] || 0) / 255, (p[2] || 0) / 255];
    }
    return fb;
  }
  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function themeFromColors(accent, link, bg, text) {
    var white = [1, 1, 1];
    return {
      PALETTE: {
        PRIMARY: mix3(accent, white, 0.06),
        SECONDARY: mix3(accent, bg, 0.34),
        TERTIARY: mix3(accent, white, 0.28),
        DEEP: mix3(accent, bg, 0.72),
        WHITE: mix3(text, white, 0.45)
      },
      CENTER_GLOW_COLOR: mix3(accent, text, 0.48),
      RIM_COLOR_COOL: mix3(link, accent, 0.35),
      RIM_COLOR_WARM: mix3(accent, white, 0.42),
      SPEC_COLOR: mix3(accent, white, 0.78),
      GLOW_COLOR: accent,
      TINT_COLOR: mix3(accent, text, 0.34),
      ENERGY_COLOR: mix3(accent, white, 0.22),
      ACCENT: accent,
      DUST_COLOR: mix3(accent, white, 0.32)
    };
  }
  function readTheme(el) {
    var cs = getComputedStyle(el || document.documentElement);
    var root = getComputedStyle(document.documentElement);
    function pick(name, fb) {
      var v = (cs.getPropertyValue(name) || '').trim();
      if (!v) v = (root.getPropertyValue(name) || '').trim();
      return v || fb;
    }
    var accent = parseCssColor(pick('--accent', '#e02424'), [0xe0 / 255, 0x24 / 255, 0x24 / 255]);
    var link = parseCssColor(pick('--link', '#93baed'), [0x93 / 255, 0xba / 255, 0xed / 255]);
    var bg = parseCssColor(pick('--bg', '#060607'), [6 / 255, 6 / 255, 7 / 255]);
    var text = parseCssColor(pick('--text', '#f3f1ed'), [0xf3 / 255, 0xf1 / 255, 0xed / 255]);
    return themeFromColors(accent, link, bg, text);
  }
  var LIGHT_DIR = (function () { var l = [0.5, 0.8, 0.6]; var n = Math.hypot(l[0], l[1], l[2]); return [l[0] / n, l[1] / n, l[2] / n]; })();
  var HALF_DIR = (function () { var l = [LIGHT_DIR[0], LIGHT_DIR[1], LIGHT_DIR[2] + 1]; var n = Math.hypot(l[0], l[1], l[2]); return [l[0] / n, l[1] / n, l[2] / n]; })();

  var easeSmooth = function (x) { return x * x * (3 - 2 * x); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- shape sampling (verbatim from the Studio scene) ---------------- */
  function sampleCube(n, rand) {
    var s = 0.62, out = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var face = Math.floor(rand() * 6);
      var a = rand() * 2 * s - s, b = rand() * 2 * s - s;
      var vx = a, vy = b, vz = face < 3 ? s : -s;
      if (face % 3 === 1) { vx = a; vy = face === 1 ? s : -s; vz = b; }
      if (face % 3 === 2) { vx = face === 2 ? s : -s; vy = a; vz = b; }
      var len = Math.hypot(vx, vy, vz) || 1;
      var tx = vx / len * s * 1.12, ty = vy / len * s * 1.12, tz = vz / len * s * 1.12;
      out[i * 3] = vx + (tx - vx) * 0.22;
      out[i * 3 + 1] = vy + (ty - vy) * 0.22;
      out[i * 3 + 2] = vz + (tz - vz) * 0.22;
    }
    return out;
  }

  function sampleSphere(n, rand) {
    var r = 0.62, out = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var u = rand() * Math.PI * 2;
      var v = Math.acos(2 * rand() - 1);
      var rr = r * (0.99 + rand() * 0.02);
      out[i * 3] = rr * Math.sin(v) * Math.cos(u);
      out[i * 3 + 1] = rr * Math.cos(v);
      out[i * 3 + 2] = rr * Math.sin(v) * Math.sin(u);
    }
    return out;
  }

  function sampleHeart(n, rand) {
    var S = 0.78, out = new Float32Array(n * 3);
    function heartPt(t) {
      return [16 * Math.pow(Math.sin(t), 3) / 17,
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17];
    }
    for (var i = 0; i < n; i++) {
      var r = rand();
      if (r < 0.16) {
        var t = rand();
        if (t < 0.78) {
          out[i * 3] = (rand() - 0.5) * 0.06;
          out[i * 3 + 1] = -0.62 + t * 0.5;
          out[i * 3 + 2] = (rand() - 0.5) * 0.06;
        } else {
          var side = rand() < 0.5 ? -1 : 1;
          var s2 = rand();
          out[i * 3] = side * (0.1 + s2 * 0.34);
          out[i * 3 + 1] = -0.28 + s2 * 0.3;
          out[i * 3 + 2] = (rand() - 0.5) * 0.05;
        }
        continue;
      }
      var tt = rand() * Math.PI * 2;
      var hp = heartPt(tt);
      if (r < 0.68) {
        var j = 0.96 + rand() * 0.08;
        out[i * 3] = hp[0] * S * j;
        out[i * 3 + 1] = hp[1] * S * j + 0.42;
        out[i * 3 + 2] = (rand() - 0.5) * 0.18;
      } else {
        var f = Math.sqrt(rand());
        var hp2 = heartPt(rand() * Math.PI * 2);
        out[i * 3] = hp2[0] * S * f * 0.92;
        out[i * 3 + 1] = hp2[1] * S * f * 0.92 + 0.42;
        out[i * 3 + 2] = (rand() - 0.5) * 0.34;
      }
    }
    return out;
  }

  function sampleTorus(n, rand) {
    var R = 0.9, r = 0.3, out = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var u = rand() * Math.PI * 2, v = rand() * Math.PI * 2;
      var rr = r * (0.94 + rand() * 0.12);
      out[i * 3] = (R + rr * Math.cos(v)) * Math.cos(u);
      out[i * 3 + 1] = (R + rr * Math.cos(v)) * Math.sin(u) * 0.98;
      out[i * 3 + 2] = rr * Math.sin(v);
    }
    return out;
  }

  function sampleBloodLogo(n, rand) {
    // Sculptural 3D liquid blood drop: extra-plump spherical base joined with C1 continuity
    // to a silky tapered apex, tightly shell-weighted with a translucent subsurface core.
    var out = new Float32Array(n * 3);
    var R = 0.51;
    var yEq = -0.20;
    var tipH = 0.86;
    var TAU = Math.PI * 2;
    for (var i = 0; i < n; i++) {
      var y, rSurf;
      if (rand() < 0.48) {
        // Extra-plump spherical lower belly (uniform area distribution via z0 = -rand)
        var z0 = -rand();
        y = yEq + z0 * R;
        rSurf = R * Math.sqrt(Math.max(0, 1 - z0 * z0));
      } else {
        // C1-continuous teardrop taper: smooth shoulder into refined silky point
        var s = Math.pow(rand(), 1.02);
        s = Math.min(s, 0.975);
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

  function sampleGlyph(n, rand) {
    return sampleBloodLogo(n, rand);
  }

  /* ---------------- GLSL sources ---------------- */
  var FS_VERT = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  var SIM_COMMON = `precision highp float;
precision highp int;
in vec2 vUv;
uniform float time;
uniform float delta;
uniform float springStiffness;
uniform float damping;
uniform float viscosity;
uniform float flowStrength;
uniform float flowScale;
uniform float flowSpeed;
uniform float returnSharpness;
uniform float scatterDuration;
uniform float pulseAmplitude;
uniform float burstIntensity;
uniform vec2 uMouseUV;
uniform vec2 uMouseVel;
uniform float uAspect;
uniform float uImpulseScale;
uniform mat4 uMVP;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uInteractForce;
uniform float repulsionStrength;
uniform float repulsionRadius;
uniform sampler2D texturePosition;
uniform sampler2D textureVelocity;
uniform sampler2D textureTarget;
uvec2 _pcg3d16(uvec3 p) {
  uvec3 v = p * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v.x += v.y * v.z; v.y += v.z * v.x;
  return v.xy;
}
vec3 _gradient3d(uint hash) {
  vec3 g = vec3(uvec3(hash) & uvec3(0x80000u, 0x40000u, 0x20000u));
  return g * (1.0 / vec3(0x40000, 0x20000, 0x10000)) - 1.0;
}
vec3 BitangentNoise3D(vec3 p) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(p + dot(p, C.yyy));
  vec3 x0 = p - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, i1);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = i + 32768.5;
  uvec2 hash0 = _pcg3d16(uvec3(i));
  uvec2 hash1 = _pcg3d16(uvec3(i + i1));
  uvec2 hash2 = _pcg3d16(uvec3(i + i2));
  uvec2 hash3 = _pcg3d16(uvec3(i + 1.0));
  vec3 p00 = _gradient3d(hash0.x); vec3 p01 = _gradient3d(hash0.y);
  vec3 p10 = _gradient3d(hash1.x); vec3 p11 = _gradient3d(hash1.y);
  vec3 p20 = _gradient3d(hash2.x); vec3 p21 = _gradient3d(hash2.y);
  vec3 p30 = _gradient3d(hash3.x); vec3 p31 = _gradient3d(hash3.y);
  vec4 m = clamp(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0, 1.0);
  vec4 mt = m * m;
  vec4 m4 = mt * mt;
  mt = mt * m;
  vec4 pdotx = vec4(dot(p00, x0), dot(p10, x1), dot(p20, x2), dot(p30, x3));
  vec4 temp = mt * pdotx;
  vec3 gradient0 = -8.0 * (temp.x * x0 + temp.y * x1 + temp.z * x2 + temp.w * x3);
  gradient0 += m4.x * p00 + m4.y * p10 + m4.z * p20 + m4.w * p30;
  pdotx = vec4(dot(p01, x0), dot(p11, x1), dot(p21, x2), dot(p31, x3));
  temp = mt * pdotx;
  vec3 gradient1 = -8.0 * (temp.x * x0 + temp.y * x1 + temp.z * x2 + temp.w * x3);
  gradient1 += m4.x * p01 + m4.y * p11 + m4.z * p21 + m4.w * p31;
  return cross(gradient0, gradient1) * 3918.76;
}`;

  var SIM_VEL_FRAG = SIM_COMMON + `
layout(location = 0) out vec4 outVelocity;
void main() {
  vec2 uv = vUv;
  vec4 posData = texture(texturePosition, uv);
  vec4 velData = texture(textureVelocity, uv);
  vec3 pos = posData.xyz;
  vec3 vel = velData.xyz;
  vec3 target = texture(textureTarget, uv).xyz;

  float pulse = 1.0 + burstIntensity * pulseAmplitude * 0.15;
  target *= pulse;
  vel += normalize(pos + vec3(0.001)) * burstIntensity * pulseAmplitude * 0.08;

  vec4 clipPos = uMVP * vec4(pos, 1.0);
  float interactMask = 0.0;
  if (clipPos.w > 0.0) {
    vec2 screenUV = clamp((clipPos.xy / clipPos.w) * 0.5 + 0.5, 0.001, 0.999);
    vec2 d = screenUV - uMouseUV;
    d.x *= uAspect;
    interactMask = 1.0 - smoothstep(0.025, 0.06, length(d));
  }
  vec2 fluidVelXY = vec2(uMouseVel.x * uAspect, uMouseVel.y) * 50.0 * uImpulseScale * interactMask;
  float rawLen = length(fluidVelXY);
  fluidVelXY *= min(1.0, 1.5 / max(rawLen, 1e-4));
  float fluidMag = min(rawLen, 1.5) * uInteractForce;

  vec3 fluidDisp = uCamRight * fluidVelXY.x + uCamUp * fluidVelXY.y;
  vel += fluidDisp * 0.07 * uInteractForce;

  vec3 toTarget = target - pos;
  float dist = length(toTarget);
  float scatter = velData.w;
  float threshold = 1.0 / max(returnSharpness, 1.0);
  float holdFactor = smoothstep(0.0, threshold, scatter);
  float invFluidStrength = max(0.3, 1.0 - fluidMag * 0.8);
  float springReduction = invFluidStrength * (1.0 - holdFactor * 0.6);
  springReduction = max(springReduction, 0.2);
  float distAmp = mix(1.0 + dist * 0.5, 1.0, scatter);
  float springK = springStiffness * distAmp * springReduction;
  vel += toTarget * springK * delta;

  vec3 flowPos = pos * flowScale + vec3(0.0, 0.0, time * flowSpeed);
  float mouseFlowBoost = 1.0 + fluidMag * 2.6;
  vel += BitangentNoise3D(flowPos) * flowStrength * mouseFlowBoost;

  ivec2 texSize = textureSize(texturePosition, 0);
  vec2 repUvStep = vec2(1.0 / float(texSize.x), 1.0 / float(texSize.y)) * 2.0;
  vec3 repulsionForce = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 off = i == 0 ? vec2(1.0, 1.0) : vec2(-1.0, -1.0);
    vec3 neighborPos = texture(texturePosition, uv + off * repUvStep).xyz;
    vec3 diff = pos - neighborPos;
    float neighborDist = length(diff);
    if (neighborDist > 0.001 && neighborDist < repulsionRadius * 10.0) {
      float repulse = 1.0 / (neighborDist * neighborDist + 0.1);
      repulsionForce += normalize(diff) * repulse * repulsionStrength;
    }
  }
  vel += repulsionForce;

  float uvStep = 1.0 / float(texSize.x);
  vec3 velSum = vel;
  velSum += texture(textureVelocity, uv + vec2(uvStep, uvStep)).xyz;
  velSum += texture(textureVelocity, uv + vec2(-uvStep, -uvStep)).xyz;
  vel = mix(vel, velSum / 3.0, viscosity);
  vel *= damping;
  float vMag = length(vel);
  vel *= min(1.0, 6.0 / max(vMag, 1e-4));

  float targetScatter = clamp(fluidMag * 2.5, 0.0, 1.0);
  float newScatter;
  if (targetScatter > scatter) newScatter = scatter + (targetScatter - scatter) * min(1.0, delta * 15.0);
  else newScatter = scatter - delta / max(scatterDuration, 0.01);
  outVelocity = vec4(vel, clamp(newScatter, 0.0, 1.0));
}`;

  var SIM_POS_FRAG = SIM_COMMON + `
layout(location = 0) out vec4 outPosition;
void main() {
  vec2 uv = vUv;
  vec4 posData = texture(texturePosition, uv);
  vec4 velNew = texture(textureVelocity, uv);
  vec3 pos = posData.xyz;
  float dt60 = delta * 60.0;
  vec3 newPos = pos + velNew.xyz * dt60;

  float prevGlow = posData.w;
  float speed = length(velNew.xyz);
  float velGlow = clamp((speed - 0.05) * 2.5, 0.0, 1.0);
  float scatterGlow = velNew.w * 0.7;
  vec4 clipPos = uMVP * vec4(pos, 1.0);
  float interactMask = 0.0;
  if (clipPos.w > 0.0) {
    vec2 screenUV = clamp((clipPos.xy / clipPos.w) * 0.5 + 0.5, 0.001, 0.999);
    vec2 d = screenUV - uMouseUV;
    d.x *= uAspect;
    interactMask = 1.0 - smoothstep(0.025, 0.06, length(d));
  }
  float impulseMag = length(uMouseVel) * 50.0 * uImpulseScale * interactMask;
  float proxGlow = min(impulseMag * 1.5, 0.8) * uInteractForce;
  float targetGlow = clamp(velGlow + proxGlow + scatterGlow, 0.0, 1.0);
  float glow;
  if (targetGlow > prevGlow) glow = prevGlow + (targetGlow - prevGlow) * min(1.0, delta * 12.0);
  else glow = prevGlow + (targetGlow - prevGlow) * min(1.0, delta * 3.0);
  outPosition = vec4(newPos, clamp(glow, 0.0, 1.0));
}`;

  var RENDER_VERT = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D positionTexture;
uniform sampler2D velocityTexture;
uniform mat4 uView;
uniform mat4 uModel;
uniform mat4 uProjection;
uniform mat3 uNormalMat;
uniform float extrapolateTau;
uniform float size;
uniform float pixelRatio;
uniform float centerGlowSize;
uniform float centerGlowPulse;
uniform float centerGlowBoost;
uniform float burstIntensity;
uniform float uTime;
uniform float uOrganic;
uniform float uIsDrop;
uniform vec3 GLOW_COLOR_U;
uniform vec3 CENTER_GLOW_COLOR_U;
uniform float CENTER_GLOW_OPACITY_U;
uniform vec3 TINT_COLOR_U;
uniform vec3 ENERGY_COLOR_U;
layout(location = 0) in vec2 aTexCoord;
layout(location = 1) in vec3 aColor;
layout(location = 2) in float aHash;
out vec3 vColor;
out vec3 vAddColor;
out vec3 vBoostColor;
out vec3 vFx;
out vec3 vLight;
out vec3 vDropShade;
out vec3 vNormalS;
out float vHash;
out float vSeam;
out float vFacet;
void main() {
  vec4 posData = texture(positionTexture, aTexCoord);
  vec4 velData = texture(velocityTexture, aTexCoord);
  vec3 currVel = velData.xyz;
  vec3 pos = posData.xyz + currVel * extrapolateTau;
  // Subtle organic liquid breathing ripple on the blood drop
  float waveY = sin(pos.y * 5.2 - uTime * 1.9) * 0.5 + 0.5;
  pos += normalize(pos + vec3(0.0001)) * (uIsDrop * (sin(uTime * 1.45 + pos.y * 3.4) * 0.007 + 0.003 * sin(uTime * 2.9 - pos.y * 6.0)));
  float glow = posData.w;
  float scatter = velData.w;
  float speed = length(currVel);
  vColor = aColor;
  vHash = aHash;
  vec3 nObj = normalize(pos + vec3(0.0001));
  if (uIsDrop > 0.5) {
    // Continuous C1 outward teardrop normal (zero crease/seam between base & taper)
    float hNorm = clamp((pos.y + 0.69) / 1.37, 0.0, 1.0);
    float xzLen = length(pos.xz) + 0.0001;
    vec3 rXZ = vec3(pos.x / xzLen, 0.0, pos.z / xzLen);
    float ny = mix(-0.88, 0.58, smoothstep(0.0, 1.0, hNorm));
    nObj = normalize(rXZ * sqrt(max(0.08, 1.0 - ny * ny)) + vec3(0.0, ny, 0.0));
  }
  vec3 nS = normalize(uNormalMat * nObj);
  vNormalS = nS;
  vec3 nQ = normalize(uNormalMat * normalize(floor(nObj * 5.0) + 0.5));
  vec3 nLit = mix(nQ, nS, uOrganic);
  vec3 keyDir = normalize((uView * vec4(0.55, 0.82, 0.45, 0.0)).xyz);
  vec3 fillDir = normalize((uView * vec4(-0.68, 0.28, 0.42, 0.0)).xyz);
  float NdL = dot(nLit, keyDir);
  float NdFill = max(dot(nS, fillDir), 0.0);
  float fresnel = pow(clamp(1.0 - abs(nS.z), 0.0, 1.0), 2.15);
  vLight = vec3(
    smoothstep(-0.52, 0.82, NdL),
    pow(max(NdL, 0.0), mix(20.0, 28.0, uOrganic)),
    fresnel
  );
  // Sculptural liquid blood-drop shading: subsurface height, glossy wet-glass crescent, depth
  float dropH = clamp((pos.y + 0.69) / 1.37, 0.0, 1.0);
  // Curved upper-left primary wet-glass specular lobe + subtle lower-right bounce sheen
  vec3 wetDir = normalize(vec3(-0.46, 0.36, 0.81));
  vec3 wetDir2 = normalize(vec3(0.56, -0.34, 0.75));
  float wetSpec = pow(max(dot(nS, wetDir), 0.0), 18.0) * 1.18
                + pow(max(dot(nS, wetDir), 0.0), 56.0) * 1.35
                + pow(max(dot(nS, wetDir2), 0.0), 18.0) * 0.32;
  float sss = (0.30 + 0.70 * smoothstep(0.08, 0.90, dropH)) * (0.48 + 0.52 * fresnel)
            + pow(clamp(1.0 - abs(nS.z), 0.0, 1.0), 1.55) * 0.36
            + NdFill * 0.24;
  vDropShade = vec3(dropH, wetSpec, sss + waveY * 0.09 * uIsDrop);

  vec3 cellD = abs(fract(nObj * 5.0) - 0.5);
  vSeam = (1.0 - smoothstep(0.04, 0.115, min(min(cellD.x, cellD.y), cellD.z))) * (1.0 - uOrganic);
  vec3 cellId = floor(nObj * 5.0);
  vFacet = mix(0.90 + 0.20 * fract(sin(dot(cellId, vec3(12.9898, 78.233, 37.719))) * 43758.5453), 1.0, uOrganic);
  float distToCenter = length(pos);
  float glowRadius = centerGlowSize * centerGlowPulse;
  float centerGlow = 1.0 - smoothstep(0.0, glowRadius, distToCenter);
  centerGlow *= centerGlow;
  float speedMix = smoothstep(0.05, 0.5, speed) * 0.5;
  float cgOpacity = CENTER_GLOW_OPACITY_U * (1.0 + centerGlowBoost * 1.2);
  vAddColor = GLOW_COLOR_U * glow * 0.52
    + mix(CENTER_GLOW_COLOR_U, vec3(1.0), centerGlowBoost * 0.55) * centerGlow * cgOpacity * mix(0.55, 0.36, uIsDrop)
    + ENERGY_COLOR_U * speedMix * 0.65;
  vBoostColor = TINT_COLOR_U * (mix(1.30, 1.18, uIsDrop) * (1.0 + glow * 0.42 + centerGlow * 0.25 + burstIntensity * 0.9));
  float blowoutKey = clamp(
    glow * 0.7 + burstIntensity * 0.5 + scatter * 0.45 + smoothstep(0.08, 0.45, speed) * 0.45, 0.0, 1.0);
  vFx = vec3(1.0 + 0.05 * sin(uTime * 1.5 + aHash * 6.28318), scatter * 0.14,
    smoothstep(0.42, 0.88, blowoutKey) * 0.32);
  vec4 mvPosition = uView * uModel * vec4(pos, 1.0);
  gl_Position = uProjection * mvPosition;
  float sizeAttenuation = 350.0 / -mvPosition.z;
  float bloomScale = 1.0 + glow * 0.38;
  float dropSizeBoost = mix(1.0, 1.18, uIsDrop);
  gl_PointSize = clamp(
    size * dropSizeBoost * pixelRatio * sizeAttenuation * bloomScale * (0.78 + 0.44 * aHash), 2.0, 100.0) * 0.84;
}`;

  var RENDER_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
in vec3 vAddColor;
in vec3 vBoostColor;
in vec3 vFx;
in vec3 vLight;
in vec3 vDropShade;
in vec3 vNormalS;
in float vHash;
in float vSeam;
in float vFacet;
uniform vec3 lightDirView;
uniform vec3 halfDirView;
uniform float uPresence;
uniform float uOrganic;
uniform float uIsDrop;
uniform vec3 rimColorCool;
uniform vec3 rimColorWarm;
uniform vec3 specColor;
uniform vec3 uAccent;
out vec4 outColor;
void main() {
  vec2 uv = (gl_PointCoord - 0.5) * 0.84;
  float dist = length(uv);
  float solidEdge = 0.42;
  if (dist > solidEdge) discard;
  float z = sqrt(max(0.0, 0.25 - dist * dist));
  vec3 normal = vec3(uv.x, -uv.y, z) * 2.0;
  float NdotL = max(dot(normal, lightDirView), 0.0);
  float diffuse = NdotL * 0.42 + 0.58;
  float shadow = smoothstep(-0.3, 0.4, normal.y) * 0.26 + 0.74;
  float rim = 1.0 - max(normal.z, 0.0);
  float rim2 = rim * rim;
  float rimGlow = rim2 * rim * 0.42;
  vec3 baseColor = vColor * diffuse * shadow * 1.16;
  float backLit = 1.0 - NdotL;
  baseColor += vColor * (backLit * backLit * 0.16);
  vec3 rimMix = mix(rimColorWarm, rimColorCool, rim2);
  baseColor += rimMix * rimGlow * 0.24;
  float sN = max(dot(normal, halfDirView), 0.0);
  float s2 = sN * sN;
  float s4 = s2 * s2;
  float s8 = s4 * s4;
  float s16 = s8 * s8;
  float spec = s16 * s8 * 0.11;
  baseColor += specColor * spec;
  if (uIsDrop > 0.5) {
    // Rich translucent liquid-blood lighting: dark oxblood core -> ruby mid -> scarlet rim
    // Specular & Fresnel highlights are added AFTER body tint so wet reflections stay crisp pearl-white!
    vec3 deepOxblood = uAccent * vec3(0.11, 0.035, 0.045);
    vec3 rubyMid = mix(uAccent * 0.92, vColor * 0.88, 0.35);
    vec3 scarletTip = mix(uAccent * 1.30, specColor, 0.18);
    float bodyGrad = smoothstep(0.04, 0.86, vDropShade.x * 0.58 + vLight.x * 0.50);
    vec3 bodyCol = mix(deepOxblood, rubyMid, bodyGrad);
    // Deep liquid wine interior contrast so the drop feels genuinely thick & glassy
    float thickness = smoothstep(0.20, 0.96, max(vNormalS.z, 0.0)) * (1.0 - vDropShade.x * 0.52);
    bodyCol *= mix(1.0, 0.44, thickness * 0.85);
    // Subsurface glow concentrated along thin rim & tapered apex
    bodyCol += scarletTip * vDropShade.z * 0.36;
    // Individual micro-bead lighting preserves crisp 3D particle texture
    bodyCol *= (0.72 + 0.38 * diffuse) * (0.86 + 0.28 * vHash);
    // Apply tint/boost ONLY to the colored body, preserving white highlights
    vec3 tintedBody = bodyCol * mix(vBoostColor, vec3(1.12), 0.35) + vAddColor * 0.65;
    // Razor-sharp wet glass crescent specular highlight (true pearl-white!)
    vec3 wetHighlight = mix(specColor, vec3(1.0, 0.97, 0.96), 0.72);
    tintedBody += wetHighlight * vDropShade.y * 0.68;
    // Micro-bead wet glint on every individual particle sphere
    tintedBody += wetHighlight * s16 * 0.34;
    // Crisp glowing Fresnel outline rim catching ambient crimson sky
    tintedBody += mix(uAccent * 1.45, wetHighlight, 0.38) * vLight.z * 0.68;
    // Subtle burst flash during pulse/morph
    float luma = dot(tintedBody, vec3(0.299, 0.587, 0.114));
    tintedBody = mix(tintedBody, vec3(luma), vFx.y);
    tintedBody *= vFx.x;
    tintedBody = mix(tintedBody, vec3(1.55, 1.35, 1.32), vFx.z * 0.75);
    float ditherNoise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    tintedBody += ditherNoise / 255.0;
    float alpha = 1.0 - smoothstep(0.36, solidEdge, dist);
    outColor = vec4(tintedBody, alpha * uPresence);
    return;
  }
  baseColor *= 0.18 + 1.52 * vLight.x;
  baseColor *= vFacet;
  baseColor *= 0.88 + 0.24 * vHash;
  baseColor += mix(specColor, vec3(1.0), 0.35) * vLight.y * 0.28;
  baseColor += mix(uAccent, rimColorWarm, 0.45) * vLight.z * 0.36;
  baseColor += mix(rimColorCool, vec3(0.62, 0.68, 1.0), 0.35) * vSeam * 0.20 * (0.20 + 0.80 * vLight.x);
  baseColor += vAddColor;
  float luma = dot(baseColor, vec3(0.299, 0.587, 0.114));
  baseColor = mix(baseColor, vec3(luma), vFx.y);
  baseColor *= vFx.x;
  vec3 boosted = baseColor * vBoostColor;
  baseColor = mix(boosted, vec3(1.8), vFx.z);
  float ditherNoise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  baseColor += ditherNoise / 255.0;
  float alpha = 1.0 - smoothstep(0.36, solidEdge, dist);
  outColor = vec4(baseColor, alpha * uPresence);
}`;

  var EMBER_VERT = `#version 300 es
precision highp float;
uniform float time;
uniform float size;
uniform float pixelRatio;
uniform mat4 uView;
uniform mat4 uModel;
uniform mat4 uProjection;
layout(location = 0) in float aSpawnTime;
layout(location = 1) in float aLifetime;
layout(location = 2) in vec3 aVelocity;
layout(location = 3) in vec3 aSpawnPos;
layout(location = 4) in float aPhase;
out float vAlpha;
out float vAge;
void main() {
  float age = time - aSpawnTime;
  float progress = clamp(age / aLifetime, 0.0, 1.0);
  if (progress >= 1.0 || aSpawnTime < 0.0) {
    gl_Position = vec4(0.0, 0.0, -999.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vAge = 0.0;
    return;
  }
  float decel = 1.0 - progress * 0.6;
  vec3 pos = aSpawnPos + aVelocity * age * decel;
  float swirlAngle = age * (2.0 + aPhase * 3.0);
  vec3 radial = normalize(pos + vec3(0.001));
  vec3 up = abs(radial.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(radial, up));
  vec3 bitangent = cross(radial, tangent);
  float swirlRadius = (0.18 + aPhase * 0.1) * (1.0 - progress);
  pos += tangent * sin(swirlAngle) * swirlRadius + bitangent * cos(swirlAngle) * swirlRadius;
  float waveFreq = 3.0 + aPhase * 4.0;
  float waveAmp = 0.08 * (1.0 - progress * 0.8);
  pos.x += sin(age * waveFreq + aPhase * 6.28) * waveAmp;
  pos.y += cos(age * waveFreq * 0.7 + aPhase * 4.0) * waveAmp * 0.6;
  float fadeIn = smoothstep(0.0, 0.05, progress);
  float fadeOut = 1.0 - smoothstep(0.4, 1.0, progress);
  vAlpha = fadeIn * fadeOut;
  vAge = progress;
  vec4 mvPosition = uView * uModel * vec4(pos, 1.0);
  gl_Position = uProjection * mvPosition;
  float sizeScale = (1.0 - progress * 0.7) * (0.7 + aPhase * 0.6);
  float sizeAttenuation = 350.0 / -mvPosition.z;
  gl_PointSize = size * pixelRatio * sizeAttenuation * sizeScale;
  gl_PointSize = clamp(gl_PointSize, 1.0, 60.0);
}`;

  var EMBER_FRAG = `#version 300 es
precision highp float;
in float vAlpha;
in float vAge;
uniform vec3 color;
uniform vec3 glowColor;
out vec4 outColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.05, d);
  vec3 col = mix(color, glowColor, clamp(vAge * 1.4, 0.0, 1.0));
  col = mix(col, vec3(1.0), core * 0.55);
  outColor = vec4(col, vAlpha * core);
}`;

  var DOME_FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv;
uniform vec3 uCamPos;
uniform vec3 uCamFwd;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uTime;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
uniform float uReveal;
uniform float uPulse;
uniform vec3 uMarkWorld;
uniform vec3 uThemeAccent;
out vec4 outColor;
vec3 themeShift(vec3 c){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(c, uThemeAccent * (l * 2.15), 0.86);
}
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 p){
  vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
  float n000=hash(i), n100=hash(i+vec3(1.0,0.0,0.0)), n010=hash(i+vec3(0.0,1.0,0.0)), n110=hash(i+vec3(1.0,1.0,0.0));
  float n001=hash(i+vec3(0.0,0.0,1.0)), n101=hash(i+vec3(1.0,0.0,1.0)), n011=hash(i+vec3(0.0,1.0,1.0)), n111=hash(i+vec3(1.0,1.0,1.0));
  return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y), mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
}
float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s += a*vnoise(p); p*=2.03; a*=0.5; } return s; }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 d = normalize(uCamFwd + uCamRight * (ndc.x * uAspect * uTanHalfFov) + uCamUp * (ndc.y * uTanHalfFov));
  float h = d.y;
  vec3 zenith  = vec3(0.008, 0.007, 0.021);
  vec3 mid     = vec3(0.018, 0.013, 0.040);
  vec3 horizon = vec3(0.040, 0.028, 0.086);
  vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.55, h));
  col = mix(mid, col, smoothstep(0.02, 0.22, h));

  vec3 zenithB  = vec3(0.012, 0.036, 0.082);
  vec3 midB     = vec3(0.022, 0.062, 0.136);
  vec3 horizonB = vec3(0.105, 0.245, 0.430);
  vec3 colB = mix(horizonB, zenithB, smoothstep(0.0, 0.55, h));
  colB = mix(midB, colB, smoothstep(0.02, 0.22, h));
  col = mix(col, colB, uReveal);

  vec3 np = d * 2.3 + vec3(0.0, uTime * 0.003, 0.0);
  float n1 = fbm(np);
  float n2 = fbm(d * 5.1 + vec3(11.3, 4.7, -2.1));
  float neb = smoothstep(0.42, 0.88, n1) * 0.85 + smoothstep(0.52, 0.92, n2) * 0.40;
  neb *= smoothstep(0.0, 0.38, h) * (1.0 - smoothstep(0.75, 1.0, h));
  vec3 nebV = mix(vec3(0.075, 0.045, 0.165), vec3(0.135, 0.090, 0.245), n2);
  vec3 nebB = mix(vec3(0.055, 0.130, 0.300), vec3(0.160, 0.310, 0.520), n2);
  col += mix(nebV, nebB, uReveal) * neb * 0.70;

  float zd = abs(dot(d, normalize(vec3(0.85, 0.50, 0.15))));
  float zband = exp(-pow(zd / 0.20, 2.0));
  float zclump = 0.45 + 0.55 * smoothstep(0.35, 0.85, n2);
  col += mix(vec3(0.085, 0.065, 0.150), vec3(0.060, 0.095, 0.170), uReveal) * zband * zclump * 0.70;
  col += vec3(0.75, 0.72, 0.95) * zband * smoothstep(0.93, 1.0, hash(d * 890.0)) * 0.18;

  vec3 oc = uCamPos - uPlanetCenter;
  vec3 up = normalize(oc);
  float hgt = length(oc) - uPlanetRadius;
  float delta = acos(clamp(uPlanetRadius / (uPlanetRadius + hgt), -1.0, 1.0));
  float elev = asin(clamp(dot(d, up), -1.0, 1.0));
  float above = max(elev + delta, 0.0);
  float halo = exp(-pow(above / 0.0065, 2.0));
  float wide = exp(-above / 0.016);
  vec3 haloV = mix(vec3(0.34, 0.25, 0.72), vec3(0.86, 0.89, 1.0), halo);
  vec3 haloB = mix(vec3(0.32, 0.60, 1.00), vec3(0.90, 0.97, 1.0), halo);
  col += mix(haloV, haloB, uReveal) * halo * mix(0.46, 0.64, uReveal);
  col += mix(vec3(0.16, 0.12, 0.30), vec3(0.12, 0.25, 0.46), uReveal) * wide * 0.12;
  col += vec3(0.10, 0.20, 0.38) * exp(-above / 0.085) * uReveal * 0.30;

  vec2 az = normalize(vec2(d.x, d.z) + vec2(0.0001));
  float azim = atan(az.y, az.x);
  float band = above - (0.022 + 0.007 * sin(azim * 2.0 + uTime * 0.16));
  float aurora = exp(-pow(band / 0.010, 2.0));
  float shimmer = 0.45 + 0.55 * sin(azim * 5.0 - uTime * 0.26 + sin(azim * 2.0 + uTime * 0.11) * 2.0);
  col += mix(vec3(0.30, 0.33, 0.74), vec3(0.36, 0.68, 1.00), uReveal) * aurora * shimmer * 0.20;

  vec2 azDir = vec2(cos(azim), sin(azim));
  float rays = vnoise(vec3(azDir * 4.5 + vec2(uTime * 0.03, -uTime * 0.02), above * 3.0 - uTime * 0.06)) * 0.60
             + vnoise(vec3(azDir * 10.5 - vec2(uTime * 0.04, 0.0), above * 6.0 + 4.2)) * 0.40;
  float curtain = smoothstep(0.004, 0.020, above) * (1.0 - smoothstep(0.045, 0.160, above));
  curtain *= smoothstep(0.32, 0.62, vnoise(vec3(azDir * 1.3 + uTime * 0.008, 5.1)));
  curtain *= pow(max(rays, 0.0), 1.45);
  vec3 aurV = mix(vec3(0.22, 0.16, 0.55), vec3(0.30, 0.55, 0.95), smoothstep(0.02, 0.10, above));
  vec3 aurB = mix(vec3(0.18, 0.38, 0.75), vec3(0.35, 0.70, 1.00), smoothstep(0.02, 0.10, above));
  col += mix(aurV, aurB, uReveal) * curtain * 0.72;
  // Soft volumetric backlight halo directly behind the hovering sculpture
  vec3 toMark = normalize(uMarkWorld - uCamPos);
  float backDot = max(dot(d, toMark), 0.0);
  float backHalo = pow(backDot, 14.0) * (0.34 + uPulse * 0.50);
  float backCore = pow(backDot, 64.0) * (0.28 + uPulse * 0.40);
  col = themeShift(col) + uThemeAccent * (backHalo * 0.58 + backCore * 0.42);
  outColor = vec4(col, 1.0);
}`;

  var STAR_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP;
uniform float uTime;
uniform float uPixelRatio;
uniform float uAlpha;
uniform float uTwinkle;
layout(location = 0) in vec3 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in float aPhase;
layout(location = 3) in float aTemp;
out float vA;
out float vTemp;
void main() {
  float tw = 0.55 + 0.45 * sin(uTime * uTwinkle * (0.5 + aPhase) + aPhase * 6.28318);
  vA = (0.25 + tw * 0.65) * uAlpha;
  vTemp = aTemp;
  gl_Position = uVP * vec4(aPos, 1.0);
  gl_PointSize = aSize * uPixelRatio * (0.85 + 0.3 * tw);
}`;

  var STAR_FRAG = `#version 300 es
precision highp float;
in float vA;
in float vTemp;
uniform float uSpikes;
uniform vec3 uThemeAccent;
out vec4 outColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5; float d = length(uv);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.05, d);
  vec3 col = mix(vec3(0.72, 0.64, 1.0), vec3(1.0), a);
  float alpha = a * vA;
  if (uSpikes > 0.5) {
    vec3 tint = mix(vec3(0.66, 0.74, 1.0), vec3(1.0, 0.90, 0.82), vTemp * vTemp);
    float core = pow(a, 1.7);
    float sx = exp(-abs(uv.y) * 9.0) * pow(max(0.0, 1.0 - abs(uv.x) * 2.0), 1.5);
    float sy = exp(-abs(uv.x) * 9.0) * pow(max(0.0, 1.0 - abs(uv.y) * 2.0), 1.5);
    float spike = (sx + sy) * 0.85;
    col = tint * (core + spike * 0.7) + vec3(1.0) * pow(core, 3.0) * 0.6;
    alpha = (core + spike) * vA;
  }
  outColor = vec4(mix(col, col * (0.45 + uThemeAccent), 0.35), alpha);
}`;

  var PLANET_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP;
layout(location = 0) in vec3 aPos;
out vec3 vWorld;
void main() {
  vWorld = aPos;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

  var PLANET_FRAG = `#version 300 es
precision highp float;
precision highp int;
in vec3 vWorld;
uniform vec3 uCamPos;
uniform vec3 uCenter;
uniform vec2 uCam;
uniform vec2 uMark;
uniform float uTime;
uniform float uPulse;
uniform float uWaves[4];
uniform float uReveal;
uniform vec3 uThemeAccent;
out vec4 outColor;
vec3 themeShift(vec3 c){
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(c, uThemeAccent * (l * 2.15), 0.86);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  float a=hash(i), b=hash(i+vec2(1.0,0.0)), c=hash(i+vec2(0.0,1.0)), d=hash(i+vec2(1.0,1.0));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float terrain(vec2 q){
  return n2(q * 0.016) * 0.45 + n2(q * 0.062) * 0.33 + n2(q * 0.26) * 0.22;
}
void main(){
  vec3 Ng = normalize(vWorld - uCenter);
  vec3 V  = normalize(uCamPos - vWorld);
  vec2 q = vWorld.xz;
  float e = 0.12;
  float h0 = terrain(q);
  float hx = terrain(q + vec2(e, 0.0));
  float hz = terrain(q + vec2(0.0, e));
  vec3 N = normalize(Ng + vec3((h0 - hx) * 6.0, 0.0, (h0 - hz) * 6.0));
  vec3 L = normalize(vec3(-0.55, 0.50, 0.40));
  float diff = max(dot(N, L), 0.0);

  vec3 rock = mix(vec3(0.016, 0.015, 0.028), vec3(0.105, 0.097, 0.128), smoothstep(0.18, 0.86, h0));
  rock = mix(rock, vec3(0.150, 0.142, 0.176), smoothstep(0.78, 1.0, h0));
  float grain = n2(q * 1.1) * 0.6 + n2(q * 3.7) * 0.4;
  vec3 col = rock * (0.30 + 1.35 * diff) * (0.78 + grain * 0.44);
  col *= 0.86 + 0.28 * n2(q * 0.55);
  col = mix(col, col * vec3(0.80, 0.93, 1.20) + vec3(0.004, 0.014, 0.036), uReveal * 0.8);
  float ridge = 1.0 - abs(2.0 * n2(q * 0.055 + 17.0) - 1.0);
  ridge = pow(ridge, 4.0);
  col += vec3(0.055, 0.050, 0.070) * ridge * (0.35 + 0.65 * diff);
  col += vec3(0.022, 0.015, 0.050) * (0.5 + 0.5 * Ng.y);

  float dist = length(q - uCam);
  float haze = smoothstep(60.0, 320.0, dist);
  vec3 hazeCol = mix(vec3(0.055, 0.038, 0.100), vec3(0.045, 0.140, 0.310), uReveal);
  col = mix(col, hazeCol, haze * mix(0.85, 0.92, uReveal));

  float mu = max(dot(Ng, V), 0.0);
  vec3 rimCol = mix(vec3(0.70, 0.68, 1.0), vec3(0.58, 0.82, 1.0), uReveal);
  col += rimCol * pow(1.0 - mu, 40.0) * mix(1.25, 1.55, uReveal);
  col += mix(vec3(0.30, 0.24, 0.55), vec3(0.16, 0.36, 0.66), uReveal) * pow(1.0 - mu, 6.0) * 0.35;

  float md = length(q - uMark);
  float core = exp(-md * md / 40.0);
  float halo = exp(-md * md / 340.0);
  float breathe = 0.88 + 0.12 * sin(uTime * 1.45);
  vec3 baseCol = themeShift(col);
  // Crisp reflective caustic pool beneath the hovering blood drop
  baseCol += uThemeAccent * (halo * 0.22 + core * 0.44) * breathe * (1.0 + uPulse * 1.25);
  baseCol += mix(uThemeAccent, vec3(1.0), 0.55) * core * core * 0.20 * (1.0 + uPulse);
  float rings = 0.0;
  for (int i = 0; i < 4; i++) {
    float t = (uTime - uWaves[i]) / 1.45;
    if (t > 0.0 && t < 1.0) {
      float r = 2.0 + t * 56.0;
      float crest = smoothstep(3.0, 0.0, abs(md - r));
      float wake = smoothstep(10.0, 0.0, r - md) * step(0.0, r - md) * 0.25;
      rings += (crest + wake) * (1.0 - t) * (1.0 - t * 0.65);
    }
  }
  baseCol += mix(uThemeAccent, vec3(1.0, 0.90, 0.88), 0.45) * rings * 0.92;
  outColor = vec4(baseCol, 1.0);
}`;

  var DUST_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP;
uniform float uPixelRatio;
uniform float uHeight;
layout(location = 0) in vec3 aPos;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  gl_PointSize = clamp(0.07 * (uHeight * uPixelRatio * 0.5) / max(1.0, -gl_Position.w), 0.0, 2.0);
}`;

  var DUST_FRAG = `#version 300 es
precision highp float;
uniform float uOpacity;
uniform vec3 uDustColor;
out vec4 outColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  outColor = vec4(uDustColor, smoothstep(0.5, 0.1, d) * uOpacity);
}`;

  /* ---------------- GL helpers ---------------- */
  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('shader compile: ' + log);
    }
    return sh;
  }
  function program(gl, vsSrc, fsSrc) {
    var vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('program link: ' + gl.getProgramInfoLog(p));
    }
    var u = {};
    var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(p, i);
      if (!info) continue;
      var name = info.name.replace(/\[0\]$/, '');
      u[name] = gl.getUniformLocation(p, name);
    }
    return { prog: p, u: u };
  }
  function makeTex(gl, w, h, data) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data || null);
    return t;
  }
  function makeFBO(gl, tex) {
    var f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) throw new Error('fbo incomplete');
    return f;
  }

  /* ---------------- mat4 helpers (column-major) ---------------- */
  function perspective(out, fovY, aspect, near, far) {
    var f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }
  function lookAt(out, eye, target, up) {
    var zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    var zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    var xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    var xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }
  function mul(out, a, b) {
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }
  function modelMatrix(out, tx, ty, tz, ry, s) {
    var c = Math.cos(ry), sn = Math.sin(ry);
    out[0] = c * s; out[1] = 0; out[2] = -sn * s; out[3] = 0;
    out[4] = 0; out[5] = s; out[6] = 0; out[7] = 0;
    out[8] = sn * s; out[9] = 0; out[10] = c * s; out[11] = 0;
    out[12] = tx; out[13] = ty; out[14] = tz; out[15] = 1;
    return out;
  }

  /* ---------------- engine ---------------- */
  function create(canvas, options) {
    if (!canvas) return null;
    var opts = Object.assign({
      shape: 0,
      tex: 0,
      autoCycle: false,
      cycleMs: 4600,
      interactive: true,
      zoom: 1.0,
      compose: false,
      composeX: 3.6,
      composeY: 1.0,
      onShape: null,
      onPulse: null
    }, options || {});

    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return null;
    if (!gl.getExtension('EXT_color_buffer_float')) return null;

    var theme = readTheme(canvas);
    var dpr = Math.min(global.devicePixelRatio || 1, 1.75);
    var tierHigh = (navigator.hardwareConcurrency || 4) >= 8;
    var TEX = opts.tex || (tierHigh ? 280 : 220);
    var COUNT = TEX * TEX;
    var EMBER_N = tierHigh ? 3000 : 2000;
    var DUST_N = 280;
    var DUST_CEIL = 30;

    var reduced = false;
    try { reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    var w = 0, h = 0, aspect = 1;
    var disposed = false;
    var visible = true;
    var paused = false;
    var raf = 0;
    var last = 0;
    var elapsed = 0;
    var time = 0;

    var shape = ((opts.shape | 0) % 5 + 5) % 5;
    var auto = !!opts.autoCycle;
    var cycleMs = opts.cycleMs;
    var nextAuto = cycleMs / 1000;
    var progressCur = STATION_P[shape];
    var progressTarget = STATION_P[shape];
    var burst = 0;
    var springScale = 1;
    var waveTimes = new Float32Array([-10, -10, -10, -10]);
    var waveIdx = 0;
    function triggerWave() {
      waveTimes[waveIdx] = elapsed;
      waveIdx = (waveIdx + 1) & 3;
    }

    var pointerNDC = [0, 0];
    var mouseUV = [0.5, 0.5];
    var smoothNDC = [0, 0];
    var mouseVel = [0, 0];
    var pointerSeeded = false;
    var pointerIdle = 999;
    var smoothedYaw = 0, smoothedPitch = 0;
    var interactRef = 0;

    /* ---- compile programs ---- */
    var fsProg, simVel, simPos, partProg, emberProg, domeProg, starProgs = [], planetProg, dustProg;
    try {
      fsProg = program(gl, FS_VERT, '#version 300 es\nprecision highp float;\nout vec4 o;\nin vec2 vUv;\nvoid main(){ o = vec4(0.0); }');
      simVel = program(gl, FS_VERT, '#version 300 es\n' + SIM_VEL_FRAG);
      simPos = program(gl, FS_VERT, '#version 300 es\n' + SIM_POS_FRAG);
      partProg = program(gl, RENDER_VERT, RENDER_FRAG);
      emberProg = program(gl, EMBER_VERT, EMBER_FRAG);
      domeProg = program(gl, FS_VERT, DOME_FRAG);
      planetProg = program(gl, PLANET_VERT, PLANET_FRAG);
      dustProg = program(gl, DUST_VERT, DUST_FRAG);
    } catch (err) {
      try { console.warn('[SerumParticlesGL] shader init failed:', err.message); } catch (e) {}
      return null;
    }

    /* ---- fullscreen triangle ---- */
    var fsVao = gl.createVertexArray();
    gl.bindVertexArray(fsVao);
    var fsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    /* ---- shapes & target textures ---- */
    var rand = mulberry32(20261105);
    var SHAPES = [
      sampleGlyph(COUNT, rand),
      sampleCube(COUNT, rand),
      sampleSphere(COUNT, rand),
      sampleHeart(COUNT, rand),
      sampleTorus(COUNT, rand)
    ];
    for (var si = 0; si < SHAPES.length; si++) {
      var data = SHAPES[si], maxR2 = 0;
      for (var ii = 0; ii < data.length; ii += 3) {
        maxR2 = Math.max(maxR2, data[ii] * data[ii] + data[ii + 1] * data[ii + 1] + data[ii + 2] * data[ii + 2]);
      }
      var sc = 0.66 / Math.sqrt(maxR2 || 1);
      for (var jj = 0; jj < data.length; jj++) data[jj] *= sc;
    }
    var targetTextures = SHAPES.map(function (data) {
      var rgba = new Float32Array(COUNT * 4);
      for (var i = 0; i < COUNT; i++) {
        rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = 1;
      }
      return makeTex(gl, TEX, TEX, rgba);
    });

    /* ---- sim ping-pong targets ---- */
    var initPos = new Float32Array(COUNT * 4);
    for (var pi = 0; pi < COUNT; pi++) {
      initPos[pi * 4] = SHAPES[0][pi * 3];
      initPos[pi * 4 + 1] = SHAPES[0][pi * 3 + 1];
      initPos[pi * 4 + 2] = SHAPES[0][pi * 3 + 2];
      initPos[pi * 4 + 3] = 0;
    }
    var rtPos = [makeTex(gl, TEX, TEX, initPos), makeTex(gl, TEX, TEX, null)];
    var rtVel = [makeTex(gl, TEX, TEX, null), makeTex(gl, TEX, TEX, null)];
    var fboPos = [makeFBO(gl, rtPos[0]), makeFBO(gl, rtPos[1])];
    var fboVel = [makeFBO(gl, rtVel[0]), makeFBO(gl, rtVel[1])];
    var ping = 0;

    /* ---- particle points geometry ---- */
    var texCoords = new Float32Array(COUNT * 2);
    var colors = new Float32Array(COUNT * 3);
    var hashes = new Float32Array(COUNT);
    (function () {
      var r2 = mulberry32(777);
      var pal = [theme.PALETTE.PRIMARY, theme.PALETTE.SECONDARY, theme.PALETTE.TERTIARY, theme.PALETTE.DEEP, theme.PALETTE.WHITE];
      var weights = [0.46, 0.22, 0.15, 0.13, 0.04];
      for (var i = 0; i < COUNT; i++) {
        texCoords[i * 2] = ((i % TEX) + 0.5) / TEX;
        texCoords[i * 2 + 1] = (Math.floor(i / TEX) + 0.5) / TEX;
        var pick = r2(), c = pal[0];
        for (var k = 0; k < pal.length; k++) {
          if (pick < weights[k]) { c = pal[k]; break; }
          pick -= weights[k];
        }
        colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2];
        hashes[i] = r2();
      }
    })();
    var partVao = gl.createVertexArray();
    gl.bindVertexArray(partVao);
    var bTc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bTc); gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var bCol = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bCol); gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    var bHash = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bHash); gl.bufferData(gl.ARRAY_BUFFER, hashes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

    /* ---- embers ---- */
    var eSpawnPos = new Float32Array(EMBER_N * 3);
    var eVel = new Float32Array(EMBER_N * 3);
    var eSpawn = new Float32Array(EMBER_N).fill(-1);
    var eLife = new Float32Array(EMBER_N);
    var ePhase = new Float32Array(EMBER_N);
    for (var ei = 0; ei < EMBER_N; ei++) { eLife[ei] = 1.2 + rand() * 1.8; ePhase[ei] = rand(); }
    var emberVao = gl.createVertexArray();
    gl.bindVertexArray(emberVao);
    var eBufSpawnTime = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eBufSpawnTime); gl.bufferData(gl.ARRAY_BUFFER, eSpawn, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0);
    var eBufLife = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eBufLife); gl.bufferData(gl.ARRAY_BUFFER, eLife, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
    var eBufVel = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eBufVel); gl.bufferData(gl.ARRAY_BUFFER, eVel, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    var eBufPos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eBufPos); gl.bufferData(gl.ARRAY_BUFFER, eSpawnPos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
    var eBufPhase = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eBufPhase); gl.bufferData(gl.ARRAY_BUFFER, ePhase, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);

    /* ---- stars ---- */
    function makeStarLayer(o) {
      var sp = new Float32Array(o.count * 3);
      var ss = new Float32Array(o.count);
      var sph = new Float32Array(o.count);
      var st = new Float32Array(o.count);
      var sr = mulberry32(o.seed);
      for (var i = 0; i < o.count; i++) {
        var y = 0.02 + Math.pow(sr(), 0.55) * 0.98;
        var a = sr() * Math.PI * 2;
        var r = Math.sqrt(1 - y * y);
        sp[i * 3] = Math.cos(a) * r * o.radius;
        sp[i * 3 + 1] = y * o.radius;
        sp[i * 3 + 2] = Math.sin(a) * r * o.radius;
        ss[i] = o.sizeMin + Math.pow(sr(), o.sizePow || 3) * (o.sizeMax - o.sizeMin);
        sph[i] = sr();
        st[i] = sr();
      }
      var inter = new Float32Array(o.count * 8);
      for (var k = 0; k < o.count; k++) {
        inter[k * 8] = sp[k * 3]; inter[k * 8 + 1] = sp[k * 3 + 1]; inter[k * 8 + 2] = sp[k * 3 + 2];
        inter[k * 8 + 3] = ss[k]; inter[k * 8 + 4] = sph[k]; inter[k * 8 + 5] = st[k];
        inter[k * 8 + 6] = 0; inter[k * 8 + 7] = 0;
      }
      var pr = program(gl, STAR_VERT, STAR_FRAG);
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, inter, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 16);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 20);
      return { prog: pr, vao: vao, count: o.count, alpha: o.alpha, twinkle: o.twinkle, spikes: o.spikes ? 1 : 0 };
    }
    var starLayers = [
      makeStarLayer({ count: 2600, radius: 3400, seed: 9091, sizeMin: 0.9, sizeMax: 3.1, alpha: 1, twinkle: 1 }),
      makeStarLayer({ count: 700, radius: 620, seed: 4177, sizeMin: 0.45, sizeMax: 1.25, alpha: 0.55, twinkle: 0.35 }),
      makeStarLayer({ count: 190, radius: 1500, seed: 6231, sizeMin: 4.0, sizeMax: 12, alpha: 1, twinkle: 0.55, spikes: true, sizePow: 1.6 })
    ];

    /* ---- planet cap mesh ---- */
    var planetVao, planetCount;
    (function () {
      var thetaSeg = 72, phiSeg = 192, cap = 0.42;
      var verts = new Float32Array((thetaSeg + 1) * (phiSeg + 1) * 3);
      var idx = [];
      for (var ti = 0; ti <= thetaSeg; ti++) {
        var theta = (ti / thetaSeg) * cap;
        var st = Math.sin(theta), ct = Math.cos(theta);
        for (var ph = 0; ph <= phiSeg; ph++) {
          var phi = (ph / phiSeg) * Math.PI * 2;
          var k = (ti * (phiSeg + 1) + ph) * 3;
          verts[k] = PLANET_CENTER[0] + PLANET_RADIUS * st * Math.cos(phi);
          verts[k + 1] = PLANET_CENTER[1] + PLANET_RADIUS * ct;
          verts[k + 2] = PLANET_CENTER[2] + PLANET_RADIUS * st * Math.sin(phi);
        }
      }
      for (var t2 = 0; t2 < thetaSeg; t2++) {
        for (var p2 = 0; p2 < phiSeg; p2++) {
          var a = t2 * (phiSeg + 1) + p2, b = a + 1, c = a + (phiSeg + 1), d2 = c + 1;
          idx.push(a, c, b, b, c, d2);
        }
      }
      planetVao = gl.createVertexArray();
      gl.bindVertexArray(planetVao);
      var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
      planetCount = idx.length;
    })();

    /* ---- dust ---- */
    var dustPos = new Float32Array(DUST_N * 3);
    for (var di = 0; di < DUST_N; di++) {
      dustPos[di * 3] = (rand() - 0.5) * 130;
      dustPos[di * 3 + 1] = GROUND_Y + 2 + rand() * (DUST_CEIL - GROUND_Y - 2);
      dustPos[di * 3 + 2] = (rand() - 0.5) * 130;
    }
    var dustVao = gl.createVertexArray();
    gl.bindVertexArray(dustVao);
    var dustBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf); gl.bufferData(gl.ARRAY_BUFFER, dustPos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    /* ---- camera / matrices ---- */
    var proj = new Float32Array(16), view = new Float32Array(16), model = new Float32Array(16), mvp = new Float32Array(16), pvm = new Float32Array(16);
    var camPos = [0, 3.4, 34], lookTgt = [0, 1.1, 0], camFwd = [0, 0, -1], camRight = [1, 0, 0], camUp = [0, 1, 0];
    var camRightModel = [1, 0, 0], camUpModel = [0, 1, 0];
    var markScale = WORLD_SCALE, markPointSize = PARTICLE_SIZE;

    function easeStation(values, p) {
      var v = values[0];
      for (var i = 0; i < 4; i++) {
        var b = [0.18, 0.4, 0.65, 0.76][i];
        var t = easeSmooth(clamp((p - (b - 0.035)) / 0.07, 0, 1));
        v += (values[i + 1] - v) * t;
      }
      return v;
    }

    function updateCamera(dt) {
      var p = progressCur;
      var angle = ORBIT_INITIAL_ANGLE + p * Math.PI * 2;
      var dip = Math.pow(Math.sin(p * Math.PI), 2);
      var radius = ORBIT_RADIUS - (ORBIT_RADIUS - ORBIT_RADIUS * ORBIT_CLOSE_FACTOR) * dip;
      var oy = ORBIT_Y - 5 * dip;
      radius = radius / opts.zoom;

      // pointer parallax (reference composeCamera)
      var parallaxW = 1 - clamp((p - 0.85) / 0.05, 0, 1);
      var rotK = 1 - Math.pow(0.92, Math.min(dt * 60, 3));
      var tYaw = pointerNDC[0] * 0.025 * parallaxW;
      var tPitch = -pointerNDC[1] * 0.025 * parallaxW;
      smoothedYaw += (tYaw - smoothedYaw) * rotK;
      smoothedPitch += (tPitch - smoothedPitch) * rotK;

      var ang = angle - smoothedYaw;
      var px = radius * Math.sin(ang);
      var pz = radius * Math.cos(ang);
      var py = oy + smoothedPitch * 0.1 * radius;

      var stageX = opts.compose ? opts.composeX : 0;
      var stageY = opts.compose ? opts.composeY : 1.6;

      var fwdX = -Math.sin(ang), fwdZ = -Math.cos(ang);
      var rightX = Math.cos(ang), rightZ = -Math.sin(ang);
      var t = easeSmooth(p) * (LOOKAT_OFFSETS.length - 1);
      var seg = Math.min(Math.floor(t), LOOKAT_OFFSETS.length - 2);
      var f = t - seg;
      var lz = LOOKAT_OFFSETS[seg][2] + (LOOKAT_OFFSETS[seg + 1][2] - LOOKAT_OFFSETS[seg][2]) * f;

      camPos[0] = px; camPos[1] = py; camPos[2] = pz;
      lookTgt[0] = -rightX * stageX + fwdX * lz;
      lookTgt[1] = MARK_Y - stageY;
      lookTgt[2] = -rightZ * stageX + fwdZ * lz;

      perspective(proj, FOV * Math.PI / 180, aspect, 0.1, 6000);
      lookAt(view, camPos, lookTgt, [0, 1, 0]);

      camFwd[0] = -view[2]; camFwd[1] = -view[6]; camFwd[2] = -view[10];
      camRight[0] = view[0]; camRight[1] = view[4]; camRight[2] = view[8];
      camUp[0] = view[1]; camUp[1] = view[5]; camUp[2] = view[9];

      // shape rotation (reference per-shape group rotation + torus frontal blend)
      var rotT = easeSmooth(p) * (SHAPE_ROTATIONS.length - 1);
      var rotSeg = Math.min(Math.floor(rotT), SHAPE_ROTATIONS.length - 2);
      var rotF = rotT - rotSeg;
      var ry = SHAPE_ROTATIONS[rotSeg] + (SHAPE_ROTATIONS[rotSeg + 1] - SHAPE_ROTATIONS[rotSeg]) * rotF;
      if (p > 0.76) {
        var blend = Math.min(1, (p - 0.76) / 0.06);
        var frontal = -(Math.PI * 2 - angle);
        ry = ry * (1 - blend) + frontal * blend;
      }

      var distComp = 1 - (1 - ORBIT_CLOSE_FACTOR) * dip;
      markScale = WORLD_SCALE * (aspect < 0.9 ? NARROW_SCALE : 1) * distComp;
      markPointSize = PARTICLE_SIZE * (aspect < 0.9 ? 0.38 : 1) * distComp;

      modelMatrix(model, 0, MARK_Y, 0, ry, markScale);
      mul(pvm, proj, view);
      mul(mvp, pvm, model);

      // camera right/up in model space (unit sim space), scale cancels via normalize
      var c = Math.cos(ry), sn = Math.sin(ry);
      camRightModel[0] = c * camRight[0] - sn * camRight[2];
      camRightModel[1] = camRight[1];
      camRightModel[2] = sn * camRight[0] + c * camRight[2];
      camUpModel[0] = c * camUp[0] - sn * camUp[2];
      camUpModel[1] = camUp[1];
      camUpModel[2] = sn * camUp[0] + c * camUp[2];
      return ry;
    }

    /* ---- embers spawn (shape transition burst only — no heartbeat) ---- */
    function spawnEmbers() {
      var src = SHAPES[shape];
      for (var k = 0; k < EMBER_N; k++) {
        if (Math.random() < 0.5) {
          eSpawn[k] = elapsed;
          var i = Math.floor(Math.random() * COUNT);
          var sx = src[i * 3], sy = src[i * 3 + 1], sz = src[i * 3 + 2];
          eSpawnPos[k * 3] = sx; eSpawnPos[k * 3 + 1] = sy; eSpawnPos[k * 3 + 2] = sz;
          var len = Math.max(0.001, Math.hypot(sx, sy, sz));
          var sp = 0.55 + Math.random() * 1.0;
          eVel[k * 3] = (sx / len) * sp + (Math.random() - 0.5) * 2;
          eVel[k * 3 + 1] = Math.abs(sy / len) * sp * 0.7 + 0.5 + Math.random() * 0.6;
          eVel[k * 3 + 2] = (sz / len) * sp * 0.5;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, eBufPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, eSpawnPos);
      gl.bindBuffer(gl.ARRAY_BUFFER, eBufVel); gl.bufferSubData(gl.ARRAY_BUFFER, 0, eVel);
      gl.bindBuffer(gl.ARRAY_BUFFER, eBufSpawnTime); gl.bufferSubData(gl.ARRAY_BUFFER, 0, eSpawn);
    }

    function setShape(idx, dir) {
      var next = ((idx | 0) % 5 + 5) % 5;
      if (next === shape) return;
      var forward = dir === undefined ? 1 : dir;
      shape = next;
      progressTarget = STATION_P[shape];
      burst = 1;
      springScale = 0.2;
      triggerWave();
      if (forward > 0) spawnEmbers();
      if (opts.onShape) opts.onShape(shape);
      if (reduced || paused) renderFrame(0);
    }

    /* ---- resize ---- */
    function resize() {
      var cw = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 0;
      var ch = canvas.clientHeight || (canvas.parentElement && canvas.parentElement.clientHeight) || 0;
      if (!cw || !ch) return;
      w = cw; h = ch; aspect = w / h;
      var pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw; canvas.height = ph;
      }
      if (reduced || paused) renderFrame(0);
    }

    /* ---- main frame ---- */
    function tick(now) {
      if (disposed) return;
      raf = global.requestAnimationFrame(tick);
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
      renderFrame(dt);
    }

    function renderFrame(dt) {
      if (!w || !h) return;
      elapsed += dt;
      time = elapsed;
      springScale += (1 - springScale) * Math.min(1, dt * 2.2);
      burst = Math.max(0, burst - dt * 2.4);
      var effBurst = burst;

      // smooth camera journey between stations
      progressCur += (progressTarget - progressCur) * Math.min(1, dt * 2.0);
      if (Math.abs(progressTarget - progressCur) < 0.0002) progressCur = progressTarget;

      // pointer smoothing (reference updatePointer)
      var fStep = Math.min(Math.max(dt * 60, 0), 2);
      if (!pointerSeeded) {
        smoothNDC[0] = pointerNDC[0]; smoothNDC[1] = pointerNDC[1];
        mouseVel[0] = 0; mouseVel[1] = 0;
        pointerSeeded = true;
      } else {
        var posK = 1 - Math.pow(0.8, fStep);
        smoothNDC[0] += (pointerNDC[0] - smoothNDC[0]) * posK;
        smoothNDC[1] += (pointerNDC[1] - smoothNDC[1]) * posK;
        mouseVel[0] += (pointerNDC[0] - smoothNDC[0]) * 0.5 * fStep;
        mouseVel[1] += (pointerNDC[1] - smoothNDC[1]) * 0.5 * fStep;
        var velDecay = Math.pow(0.6, fStep);
        mouseVel[0] *= velDecay; mouseVel[1] *= velDecay;
      }
      pointerIdle = (mouseVel[0] * mouseVel[0] + mouseVel[1] * mouseVel[1]) > 1e-8 ? 0 : pointerIdle + dt;
      interactRef = opts.interactive ? (pointerIdle < 3 ? 1 : Math.max(0, 1 - (pointerIdle - 3))) : 0;

      updateCamera(dt);

      /* ---- sim pass ---- */
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.depthMask(false);
      gl.viewport(0, 0, TEX, TEX);
      gl.useProgram(simVel.prog);
      gl.uniform1f(simVel.u.time, elapsed);
      gl.uniform1f(simVel.u.delta, dt);
      gl.uniform1f(simVel.u.springStiffness, SPRING_STIFFNESS * springScale);
      gl.uniform1f(simVel.u.damping, VELOCITY_DAMPING);
      gl.uniform1f(simVel.u.viscosity, VISCOSITY);
      gl.uniform1f(simVel.u.flowStrength, FLOW_STRENGTH);
      gl.uniform1f(simVel.u.flowScale, FLOW_SCALE);
      gl.uniform1f(simVel.u.flowSpeed, FLOW_SPEED);
      gl.uniform1f(simVel.u.returnSharpness, RETURN_SHARPNESS);
      gl.uniform1f(simVel.u.scatterDuration, SCATTER_DURATION);
      gl.uniform1f(simVel.u.pulseAmplitude, 0.3);
      gl.uniform1f(simVel.u.burstIntensity, effBurst);
      gl.uniform2f(simVel.u.uMouseUV, mouseUV[0], mouseUV[1]);
      gl.uniform2f(simVel.u.uMouseVel, mouseVel[0], mouseVel[1]);
      gl.uniform1f(simVel.u.uAspect, aspect);
      gl.uniform1f(simVel.u.uImpulseScale, 0.2);
      gl.uniformMatrix4fv(simVel.u.uMVP, false, mvp);
      gl.uniform3f(simVel.u.uCamRight, camRightModel[0], camRightModel[1], camRightModel[2]);
      gl.uniform3f(simVel.u.uCamUp, camUpModel[0], camUpModel[1], camUpModel[2]);
      gl.uniform1f(simVel.u.uInteractForce, interactRef);
      gl.uniform1f(simVel.u.repulsionStrength, REPULSION_STRENGTH);
      gl.uniform1f(simVel.u.repulsionRadius, REPULSION_RADIUS);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtPos[ping]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtVel[ping]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, targetTextures[shape]);
      gl.uniform1i(simVel.u.texturePosition, 0);
      gl.uniform1i(simVel.u.textureVelocity, 1);
      gl.uniform1i(simVel.u.textureTarget, 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboVel[1 - ping]);
      gl.bindVertexArray(fsVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // pass 2: position (reads NEW velocity)
      gl.useProgram(simPos.prog);
      gl.uniform1f(simPos.u.time, elapsed);
      gl.uniform1f(simPos.u.delta, dt);
      gl.uniform1f(simPos.u.springStiffness, SPRING_STIFFNESS * springScale);
      gl.uniform1f(simPos.u.damping, VELOCITY_DAMPING);
      gl.uniform1f(simPos.u.viscosity, VISCOSITY);
      gl.uniform1f(simPos.u.flowStrength, FLOW_STRENGTH);
      gl.uniform1f(simPos.u.flowScale, FLOW_SCALE);
      gl.uniform1f(simPos.u.flowSpeed, FLOW_SPEED);
      gl.uniform1f(simPos.u.returnSharpness, RETURN_SHARPNESS);
      gl.uniform1f(simPos.u.scatterDuration, SCATTER_DURATION);
      gl.uniform1f(simPos.u.pulseAmplitude, 0.3);
      gl.uniform1f(simPos.u.burstIntensity, effBurst);
      gl.uniform2f(simPos.u.uMouseUV, mouseUV[0], mouseUV[1]);
      gl.uniform2f(simPos.u.uMouseVel, mouseVel[0], mouseVel[1]);
      gl.uniform1f(simPos.u.uAspect, aspect);
      gl.uniform1f(simPos.u.uImpulseScale, 0.2);
      gl.uniformMatrix4fv(simPos.u.uMVP, false, mvp);
      gl.uniform3f(simPos.u.uCamRight, camRightModel[0], camRightModel[1], camRightModel[2]);
      gl.uniform3f(simPos.u.uCamUp, camUpModel[0], camUpModel[1], camUpModel[2]);
      gl.uniform1f(simPos.u.uInteractForce, interactRef);
      gl.uniform1f(simPos.u.repulsionStrength, REPULSION_STRENGTH);
      gl.uniform1f(simPos.u.repulsionRadius, REPULSION_RADIUS);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtPos[ping]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtVel[1 - ping]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, targetTextures[shape]);
      gl.uniform1i(simPos.u.texturePosition, 0);
      gl.uniform1i(simPos.u.textureVelocity, 1);
      gl.uniform1i(simPos.u.textureTarget, 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboPos[1 - ping]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      ping = 1 - ping;

      /* ---- present ---- */
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clearDepth(1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // dome
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.depthMask(false);
      gl.useProgram(domeProg.prog);
      gl.uniform3f(domeProg.u.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform3f(domeProg.u.uCamFwd, camFwd[0], camFwd[1], camFwd[2]);
      gl.uniform3f(domeProg.u.uCamRight, camRight[0], camRight[1], camRight[2]);
      gl.uniform3f(domeProg.u.uCamUp, camUp[0], camUp[1], camUp[2]);
      gl.uniform1f(domeProg.u.uTanHalfFov, Math.tan(FOV * Math.PI / 360));
      gl.uniform1f(domeProg.u.uAspect, aspect);
      gl.uniform1f(domeProg.u.uTime, elapsed);
      gl.uniform3f(domeProg.u.uPlanetCenter, PLANET_CENTER[0], PLANET_CENTER[1], PLANET_CENTER[2]);
      gl.uniform1f(domeProg.u.uPlanetRadius, PLANET_RADIUS);
      gl.uniform1f(domeProg.u.uReveal, 0);
      gl.uniform1f(domeProg.u.uPulse, effBurst);
      gl.uniform3f(domeProg.u.uMarkWorld, 0, MARK_Y, 0);
      gl.uniform3f(domeProg.u.uThemeAccent, theme.ACCENT[0], theme.ACCENT[1], theme.ACCENT[2]);
      gl.bindVertexArray(fsVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // stars (additive)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      for (var sl = 0; sl < starLayers.length; sl++) {
        var L = starLayers[sl];
        gl.useProgram(L.prog.prog);
        gl.uniformMatrix4fv(L.prog.u.uVP, false, pvm);
        gl.uniform1f(L.prog.u.uTime, elapsed);
        gl.uniform1f(L.prog.u.uPixelRatio, dpr);
        gl.uniform1f(L.prog.u.uAlpha, L.alpha);
        gl.uniform1f(L.prog.u.uTwinkle, L.twinkle);
        gl.uniform1f(L.prog.u.uSpikes, L.spikes);
        gl.uniform3f(L.prog.u.uThemeAccent, theme.ACCENT[0], theme.ACCENT[1], theme.ACCENT[2]);
        gl.bindVertexArray(L.vao);
        gl.drawArrays(gl.POINTS, 0, L.count);
      }

      // planet cap (depth on)
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.useProgram(planetProg.prog);
      gl.uniformMatrix4fv(planetProg.u.uVP, false, pvm);
      gl.uniform3f(planetProg.u.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform3f(planetProg.u.uCenter, PLANET_CENTER[0], PLANET_CENTER[1], PLANET_CENTER[2]);
      gl.uniform2f(planetProg.u.uCam, camPos[0], camPos[2]);
      gl.uniform2f(planetProg.u.uMark, 0, 0);
      gl.uniform1f(planetProg.u.uTime, elapsed);
      gl.uniform1f(planetProg.u.uPulse, effBurst);
      gl.uniform1fv(planetProg.u.uWaves, waveTimes);
      gl.uniform1f(planetProg.u.uReveal, 0);
      gl.uniform3f(planetProg.u.uThemeAccent, theme.ACCENT[0], theme.ACCENT[1], theme.ACCENT[2]);
      gl.bindVertexArray(planetVao);
      gl.drawElements(gl.TRIANGLES, planetCount, gl.UNSIGNED_INT, 0);

      // particles (normal blend, depth test + write)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.useProgram(partProg.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtPos[ping]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtVel[ping]);
      gl.uniform1i(partProg.u.positionTexture, 0);
      gl.uniform1i(partProg.u.velocityTexture, 1);
      gl.uniformMatrix4fv(partProg.u.uView, false, view);
      gl.uniformMatrix4fv(partProg.u.uModel, false, model);
      gl.uniformMatrix4fv(partProg.u.uProjection, false, proj);
      var rotY = Math.atan2(model[8], model[0]);
      var cR = Math.cos(rotY), sR = Math.sin(rotY);
      // normal matrix = rotation part of view * inverse rotation of model (uniform scale drops out after normalize)
      var n00 = cR * view[0] - sR * view[8], n01 = view[4], n02 = sR * view[0] + cR * view[8];
      var n10 = cR * view[1] - sR * view[9], n11 = view[5], n12 = sR * view[1] + cR * view[9];
      var n20 = cR * view[2] - sR * view[10], n21 = view[6], n22 = sR * view[2] + cR * view[10];
      gl.uniformMatrix3fv(partProg.u.uNormalMat, false, new Float32Array([n00, n10, n20, n01, n11, n21, n02, n12, n22]));
      gl.uniform1f(partProg.u.extrapolateTau, 0.5);
      gl.uniform1f(partProg.u.size, markPointSize);
      gl.uniform1f(partProg.u.pixelRatio, dpr);
      gl.uniform1f(partProg.u.centerGlowSize, 0.7);
      gl.uniform1f(partProg.u.centerGlowPulse, 1);
      gl.uniform1f(partProg.u.centerGlowBoost, 0);
      gl.uniform1f(partProg.u.burstIntensity, effBurst);
      gl.uniform1f(partProg.u.uTime, elapsed);
      gl.uniform1f(partProg.u.uOrganic, shape === 1 ? 0.0 : 1.0);
      gl.uniform1f(partProg.u.uIsDrop, shape === 0 ? 1.0 : 0.0);
      gl.uniform3f(partProg.u.GLOW_COLOR_U, theme.GLOW_COLOR[0], theme.GLOW_COLOR[1], theme.GLOW_COLOR[2]);
      gl.uniform3f(partProg.u.CENTER_GLOW_COLOR_U, theme.CENTER_GLOW_COLOR[0], theme.CENTER_GLOW_COLOR[1], theme.CENTER_GLOW_COLOR[2]);
      gl.uniform1f(partProg.u.CENTER_GLOW_OPACITY_U, 0.10);
      gl.uniform3f(partProg.u.TINT_COLOR_U, theme.TINT_COLOR[0], theme.TINT_COLOR[1], theme.TINT_COLOR[2]);
      gl.uniform3f(partProg.u.ENERGY_COLOR_U, theme.ENERGY_COLOR[0], theme.ENERGY_COLOR[1], theme.ENERGY_COLOR[2]);
      gl.uniform3f(partProg.u.lightDirView, LIGHT_DIR[0], LIGHT_DIR[1], LIGHT_DIR[2]);
      gl.uniform3f(partProg.u.halfDirView, HALF_DIR[0], HALF_DIR[1], HALF_DIR[2]);
      gl.uniform1f(partProg.u.uPresence, 1);
      gl.uniform3f(partProg.u.rimColorCool, theme.RIM_COLOR_COOL[0], theme.RIM_COLOR_COOL[1], theme.RIM_COLOR_COOL[2]);
      gl.uniform3f(partProg.u.rimColorWarm, theme.RIM_COLOR_WARM[0], theme.RIM_COLOR_WARM[1], theme.RIM_COLOR_WARM[2]);
      gl.uniform3f(partProg.u.specColor, theme.SPEC_COLOR[0], theme.SPEC_COLOR[1], theme.SPEC_COLOR[2]);
      gl.uniform3f(partProg.u.uAccent, theme.ACCENT[0], theme.ACCENT[1], theme.ACCENT[2]);
      gl.bindVertexArray(partVao);
      gl.drawArrays(gl.POINTS, 0, COUNT);

      // embers (additive, depth test on, no depth write)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.useProgram(emberProg.prog);
      gl.uniform1f(emberProg.u.time, elapsed);
      gl.uniform1f(emberProg.u.size, markPointSize * 0.5);
      gl.uniform1f(emberProg.u.pixelRatio, dpr);
      gl.uniformMatrix4fv(emberProg.u.uView, false, view);
      gl.uniformMatrix4fv(emberProg.u.uModel, false, model);
      gl.uniformMatrix4fv(emberProg.u.uProjection, false, proj);
      gl.uniform3f(emberProg.u.color, theme.PALETTE.TERTIARY[0], theme.PALETTE.TERTIARY[1], theme.PALETTE.TERTIARY[2]);
      gl.uniform3f(emberProg.u.glowColor, theme.CENTER_GLOW_COLOR[0], theme.CENTER_GLOW_COLOR[1], theme.CENTER_GLOW_COLOR[2]);
      gl.bindVertexArray(emberVao);
      gl.drawArrays(gl.POINTS, 0, EMBER_N);

      // dust drift
      for (var d3 = 0; d3 < DUST_N; d3++) {
        var y = dustPos[d3 * 3 + 1] + dt * (0.1 + (d3 % 7) * 0.02);
        if (y > DUST_CEIL) y = GROUND_Y + 2;
        dustPos[d3 * 3 + 1] = y;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dustPos);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(dustProg.prog);
      gl.uniformMatrix4fv(dustProg.u.uVP, false, pvm);
      gl.uniform1f(dustProg.u.uPixelRatio, dpr);
      gl.uniform1f(dustProg.u.uHeight, h);
      gl.uniform1f(dustProg.u.uOpacity, 0.5);
      gl.uniform3f(dustProg.u.uDustColor, theme.DUST_COLOR[0], theme.DUST_COLOR[1], theme.DUST_COLOR[2]);
      gl.bindVertexArray(dustVao);
      gl.drawArrays(gl.POINTS, 0, DUST_N);

      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
    }

    /* ---- pointer wiring ---- */
    function onPointerMove(e) {
      if (!opts.interactive) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      var ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerNDC[0] = nx; pointerNDC[1] = ny;
      mouseUV[0] = (nx + 1) / 2; mouseUV[1] = (ny + 1) / 2;
      pointerIdle = 0;
    }
    function onPointerDown() {
      if (!opts.interactive) return;
      burst = Math.max(burst, 1);
      triggerWave();
      spawnEmbers();
      if (opts.onPulse) opts.onPulse('click');
      if (reduced) renderFrame(0);
    }
    function onPointerLeave() {
      pointerIdle = 0;
    }
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);

    var io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (entries) {
        visible = !!(entries[0] && entries[0].isIntersecting);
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

    // boot
    resize();
    if (reduced) {
      for (var pre = 0; pre < 30; pre++) renderFrame(1 / 60);
    } else {
      renderFrame(1 / 60);
      raf = global.requestAnimationFrame(tick);
    }

    return {
      gl: true,
      setShape: function (idx) { setShape(idx, 1); },
      next: function () { setShape((shape + 1) % 5, 1); },
      prev: function () { setShape((shape + 4) % 5, 1); },
      pulse: function () { burst = Math.max(burst, 1); triggerWave(); spawnEmbers(); if (opts.onPulse) opts.onPulse('click'); },
      pause: function () { paused = true; },
      resume: function () { paused = false; last = 0; },
      togglePause: function () { paused = !paused; last = 0; if (!paused && !reduced && !raf) raf = global.requestAnimationFrame(tick); },
      setAuto: function (on) { auto = !!on; nextAuto = cycleMs / 1000; },
      isAuto: function () { return auto; },
      isPaused: function () { return paused; },
      getShape: function () { return shape; },
      getCount: function () { return COUNT; },
      shapeName: function () { return SHAPE_NAMES[shape]; },
      refreshTheme: function () { theme = readTheme(canvas); if (reduced || paused) renderFrame(0); },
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
        // Do not call WEBGL_lose_context here: the docs site reuses the same
        // canvas element on theme switches, and a lost context cannot be revived.
      }
    };
  }

  /* Probe WebGL2 + float render targets once; only override the 2D fallback if usable. */
  function supported() {
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2');
      if (!gl) return false;
      if (!gl.getExtension('EXT_color_buffer_float')) return false;
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 8, 8, 0, gl.RGBA, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      var f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return ok;
    } catch (e) { return false; }
  }

  var fallback = global.SerumParticles;
  global.SerumParticles2D = fallback;
  if (supported()) {
    global.SerumParticles = {
      create: function (canvas, options) {
        var inst = null;
        try { inst = create(canvas, options); } catch (e) {
          try { console.warn('[SerumParticlesGL] init error:', e && e.message); } catch (x) {}
          inst = null;
        }
        if (inst) return inst;
        return fallback ? fallback.create(canvas, options) : null;
      },
      SHAPE_NAMES: SHAPE_NAMES,
      gl: true
    };
  }
})(window);
