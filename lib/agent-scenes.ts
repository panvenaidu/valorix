/* A moving background for each agent, in the spirit of the level 10 mastery portraits: flat, painted
   shapes in the agent's own colours. One hidden WebGL canvas paints every background and copies it to
   the cards on screen. This file is only loaded when the first card is reached. */

/** Shared by every scene. A is the ground, B the agent's colour, C its bright version, D the accent. */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T, S; uniform vec3 A, B, C, D; out vec4 o;
const float PI = 3.14159265;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { float n = h1(p); return vec2(n, h1(p + n + 7.1)); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1)), f.x), f.y); }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * n2(p); p = rot(.6) * p * 2.03 + 3.1; a *= .5; } return v / .94; }
float tri(float x) { return abs(fract(x) - .5) * 2.; }
/* A hard edge, one pixel soft, so shapes stay crisp at any size. */
float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }
float ln(float d, float w) { return cut(w - abs(d)); }
float star(vec2 p, float s) { p = abs(p); float d = sqrt(p.x) + sqrt(p.y); return cut(sqrt(s) - d); }
float box(vec2 p, vec2 b) { p = abs(p) - b; return cut(-max(p.x, p.y)); }
float leaf(vec2 p, float s) { p.x = abs(p.x) + s * .75; return cut(s * 1.25 - length(p)); }
/* Nearest cell, its edge distance and its number, for crystals and cracks. */
vec3 cells(vec2 p, float wob) { vec2 i = floor(p), f = fract(p); vec2 mr = vec2(0), mg = vec2(0); float m = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 k = h2(i + g);
    vec2 r = g + .5 + .38 * sin(wob + 6.28 * k) - f; float d = dot(r, r); if (d < m) { m = d; mr = r; mg = g; } }
  float e = 9.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y); vec2 k = h2(i + g);
    vec2 r = g + .5 + .38 * sin(wob + 6.28 * k) - f; vec2 q = r - mr; if (dot(q, q) > 1e-4) e = min(e, dot(.5 * (mr + r), normalize(q))); }
  return vec3(e, h1(i + mg + .5), m); }
vec3 paint(float v, float a, float b, float c) { vec3 k = mix(A, B, cut(v - a)); k = mix(k, mix(B, C, .5), cut(v - b)); return mix(k, C, cut(v - c)); }
`;
/** The top is held back a little so the name on it is always easy to read. */
const FOOT = `
void main() { vec2 p = (gl_FragCoord.xy / R * 2. - 1.) * vec2(R.x / R.y, 1.);
  vec3 c = scene(p, T); c = mix(c, A * .7, S * smoothstep(.32, .64, p.y)); o = vec4(c, 1); }`;

const SCENES = {
  /* Stars, a turning nebula and two orbits. */
  cosmos: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(0, .2); float r = length(q);
    float n = fbm(rot(r * 1.7 - t * .13) * q * 2.1 + 4.); vec3 c = paint(n, .4, .56, .68);
    for (int i = 0; i < 2; i++) { vec2 g = p * (4.5 + 3. * float(i)) + vec2(t * .05, t * .09); vec2 d = floor(g); float h = h1(d + float(i) * 9.);
      c = mix(c, i == 0 ? D : vec3(1), star(fract(g) - .5 - (h2(d) - .5) * .4, .34 * step(.62, h) * (.55 + .45 * sin(t * 1.6 + h * 40.)))); }
    for (int i = 0; i < 2; i++) { float k = float(i); vec2 e = rot(.5 - k * 1.1) * q * vec2(1, 2.7); float d = length(e) - .66 - k * .12;
      c = mix(c, D, ln(d, .006)); float a = t * (.5 - k * .16) + k * 2.; c = mix(c, vec3(1), star((e - (.66 + k * .12) * vec2(cos(a), sin(a))) / vec2(1, 2.7), .12)); }
    return c; }`,
  /* Shock waves rolling up through broken ground. */
  quake: `vec3 scene(vec2 p, float t) { vec3 k = cells(p * 2.6, 1.); float jag = tri(p.x * 2.2) * .22 + k.y * .16;
    float v = p.y * .9 + abs(p.x) * .7 + jag - t * .32; float b = tri(v * .85);
    vec3 c = mix(A, B, cut(b - .2)); c = mix(c, mix(B, C, .6), cut(b - .56)); c = mix(c, C, cut(b - .78)); c = mix(c, D, cut(b - .93));
    return mix(c, A, ln(k.x, .02 * b)); }`,
  /* An orbital strike burning down, embers going up. */
  strike: `vec3 scene(vec2 p, float t) { float n = fbm(vec2(p.x * 2., p.y * 1.4 - t * .22)); vec3 c = mix(A, B, cut(n - .4)); c = mix(c, mix(B, C, .22), cut(n - .58));
    float w = .4 + .05 * sin(t * 2.1) + (fbm(vec2(p.x * 1.5 + 8., p.y * 2.2 + t * 1.5)) - .5) * .36; float s = w - abs(p.x + .06 * sin(t * .4));
    c = mix(c, mix(B, C, .75), cut(s)); c = mix(c, C, cut(s - .1)); c = mix(c, D, cut(s - .24));
    for (int i = 0; i < 3; i++) { float k = fract(t * .22 + float(i) / 3.); c = mix(c, D, ln(length((p - vec2(0, -.1)) * vec2(1, 2.4)) - .3 - k * .9, .012 * (1. - k))); }
    vec2 g = vec2(p.x * 6. + sin(p.y * 3. + t) * .3, p.y * 4. - t * .9); vec2 d = floor(g); vec2 f = fract(g) - .5 - (h2(d) - .5) * .5;
    return mix(c, D, cut(.1 * step(.6, h1(d + 3.)) - abs(f.x) - abs(f.y) * .7)); }`,
  /* Gold art deco diamonds opening one inside the other. */
  deco: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(0, .15); float d = abs(q.x) * 1.45 + abs(q.y); float v = d * 1.7 - t * .14;
    float a = atan(q.y, q.x); vec3 c = mix(A, B, cut(tri(a / PI * 8.) - .5) * .75); c = mix(c, B, cut(tri(v) - .5) * .8);
    float shine = .45 + .55 * smoothstep(.75, 1., tri((p.x + p.y) * .32 - t * .13));
    vec3 g = mix(C, D, shine); c = mix(c, g, ln(tri(v) - .5, .035)); c = mix(c, g, ln(tri(v) - .8, .014) * .9);
    vec2 e = rot(PI / 4.) * p * 2.6; return mix(c, g, max(ln(tri(e.x) - 1., .012), ln(tri(e.y) - 1., .012)) * .55 * cut(tri(v) - .5)); }`,
  /* Butterflies rising through mist. */
  wings: `float fly(vec2 f, float w) { f.x = abs(f.x) / w; vec2 u = rot(.7) * (f - vec2(.3, .2)); vec2 l = rot(-.6) * (f - vec2(.2, -.2));
      return max(cut(.3 - length(u * vec2(1, 1.7))), cut(.2 - length(l * vec2(1, 1.5)))); }
    vec3 scene(vec2 p, float t) { vec2 q = p + .35 * vec2(fbm(p * 1.4 + t * .08), fbm(p * 1.4 - t * .07 + 5.)); float n = fbm(vec2(q.x * 1.3 + q.y, q.y * 2.6 - q.x) + t * .06);
      vec3 c = paint(n, .38, .53, .66);
      for (int i = 0; i < 9; i++) { float k = float(i); vec2 h = h2(vec2(k, 3.7)); float y = fract(h.y + t * (.045 + .03 * h.x)) * 2.6 - 1.3;
        float side = mod(k, 2.) * 2. - 1.; vec2 s = vec2(side * (.2 + .46 * h.x) + .1 * sin(t * .7 + k * 2.), y); float z = .15 + .13 * h.y;
        vec2 f = rot(.5 * sin(t * .5 + k) - side * .3) * (p - s) / z; float w = .35 + .65 * abs(sin(t * 3.2 + k * 1.7));
        c = mix(c, A, fly(f, w * 1.16)); c = mix(c, mod(k, 3.) < 1. ? D : mix(C, vec3(1), .35), fly(f * 1.22, w)); }
      return c; }`,
  /* Tripwires with signals running along them, and a camera that never stops looking. */
  wires: `vec3 scene(vec2 p, float t) { vec2 g = p * 7.; float n = fbm(p * 1.5 + t * .05); vec3 c = mix(A, B, cut(n - .45) * .7 + .15);
      c = mix(c, B, cut(.09 - length(fract(g) - .5)));
      vec2 e = p - vec2(.2, .34); float r = length(e), a = atan(e.y, e.x);
      for (int i = 0; i < 4; i++) { float k = float(i); float u = tri((a + t * (.35 - .2 * k)) / PI * (1. + k)); c = mix(c, mix(B, C, .35 + .2 * k), ln(r - .2 - .17 * k, .012 + .02 * mod(k, 2.)) * cut(u - .35)); }
      float sweep = mod(a + t * .8, 2. * PI) / (2. * PI); c = mix(c, C, smoothstep(.82, 1., sweep) * cut(.71 - r) * .5);
      for (int i = 0; i < 6; i++) { float k = float(i); vec2 q = rot(-.5 + .42 * h1(vec2(k, 2.)) + mod(k, 2.) * .9) * p; float y = q.y - (-.85 + .34 * k);
        c = mix(c, C, ln(y, .006)); float s = tri(q.x * .42 - t * .2 + h1(vec2(k, 8.))); c = mix(c, D, ln(y, .014) * cut(s - .9)); }
      return c; }`,
  /* A barrier mesh with force running through it. */
  mesh: `vec3 scene(vec2 p, float t) { vec2 q = p * 3.6 + vec2(t * .06, 0); vec2 s = vec2(1, 1.7320508); vec2 a = mod(q, s) - s * .5, b = mod(q - s * .5, s) - s * .5;
      vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 id = q - g; g = abs(g); float e = .5 - max(g.x, dot(g, s * .5));
      float d = length(id / 3.6 - vec2(0, .2)); float v = .5 + .5 * sin(d * 5. - t * 1.5 + h1(floor(id * 2. + .5)) * 1.6);
      vec3 c = mix(A, B, cut(v - .3)); c = mix(c, mix(B, C, .5), cut(v - .66)); c = mix(c, C, cut(v - .92));
      c = mix(c, A, cut(.06 - e)); return mix(c, mix(C, D, v), cut(.032 - e) * (.35 + .65 * v)); }`,
  /* Nightmares reaching up, and something watching. */
  terror: `vec3 scene(vec2 p, float t) { float n = fbm(p * 1.7 + vec2(0, -t * .1)); vec3 c = mix(B, mix(B, C, .45), cut(n - .46)); c = mix(c, C, cut(n - .64) * .8);
      vec2 e = p - vec2(-.3, .3); float lid = .17 * (.12 + .88 * smoothstep(.02, .2, tri(t * .13))); float w = .3;
      float eye = cut(lid * (1. - e.x * e.x / (w * w)) - abs(e.y)); vec2 i = e - vec2(.05 * sin(t * .6), 0);
      vec3 k = mix(D, A, ln(length(i) - .1, .008)); k = mix(k, C, cut(.1 - length(i))); k = mix(k, A, leaf(i, .062)); c = mix(c, A, cut(lid * 1.5 * (1. - e.x * e.x / .15) - abs(e.y))); c = mix(c, k, eye);
      for (int j = 0; j < 2; j++) { float z = float(j); float x = p.x + (fbm(vec2(p.x * 1.6 + z * 5., p.y * 1.5 - t * .28)) - .5) * .75;
        float v = tri(x * (1.9 + z * .7) + z * .3) - (p.y + 1.2) * (.62 - .16 * z); c = mix(c, z < .5 ? mix(A, B, .4) : A, cut(v)); }
      return c; }`,
  /* Happy goo. */
  goo: `vec3 scene(vec2 p, float t) { float m = 0.; for (int i = 0; i < 9; i++) { float k = float(i); vec2 h = h2(vec2(k, 1.3));
        vec2 s = vec2(sin(t * (.3 + .25 * h.x) + k * 2.1) * .62, cos(t * (.24 + .22 * h.y) + k * 1.4) * .95); vec2 d = p - s; m += (.022 + .03 * h.x) / dot(d, d); }
      vec2 g = rot(.6) * p * 6.; vec3 c = mix(A, B, .55 + .45 * cut(.3 - length(fract(g) - .5))); c = mix(c, B, cut(m - .62)); c = mix(c, A, cut(m - .9)); c = mix(c, D, cut(m - 1.)); c = mix(c, mix(D, vec3(1), .45), cut(m - 2.1));
      return mix(c, C, cut(m - 3.4)); }`,
  /* Swell after swell. */
  tide: `vec3 scene(vec2 p, float t) { vec3 c = mix(A, B, .35);
      for (int i = 0; i < 7; i++) { float k = float(i); float y = .92 - k * .3 + .1 * sin(p.x * (2.4 + k * .35) + t * (.5 + .1 * k) * (mod(k, 2.) * 2. - 1.) + k * 1.9) + .05 * sin(p.x * 5.3 - t * .9 + k) + .05 * sin(t * .6 + k * 1.3);
        float d = y - p.y; vec3 w = mix(mix(A, B, .7), mix(B, C, .8), k / 6.); c = mix(c, w, cut(d)); c = mix(c, mix(C, D, k / 6.), cut(d) * cut(.016 + .012 * sin(p.x * 7. + k + t) - d));
        c = mix(c, mix(w, C, .4), ln(d - .09 - .02 * sin(p.x * 9. + t + k), .006)); }
      return c; }`,
  /* Things that hang in the air because she says so. */
  float: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(0, .2); float r = length(q); float v = tri(r * 1.9 - t * .16 + .06 * sin(atan(q.y, q.x) * 3. + t * .4));
      vec3 c = mix(A, B, cut(v - .3) * .8); c = mix(c, mix(B, C, .4), cut(v - .7)); c = mix(c, C, ln(v - .93, .03));
      for (int i = 0; i < 14; i++) { float k = float(i); vec2 h = h2(vec2(k, 6.1)); float a = k * 2.4 + t * .1; float d = .42 + .55 * h.x;
        vec2 s = vec2(cos(a) * d * .72, sin(a) * d + .15 + .06 * sin(t * .9 + k)); vec2 f = rot(k + t * (.25 + .3 * h.y) * (mod(k, 2.) * 2. - 1.)) * (p - s); float z = .035 + .055 * h.y;
        vec2 b = mod(k, 3.) < 1. ? vec2(z, z * 1.5) : vec2(z * .5, z * 1.7); c = mix(c, A, box(f, b + .014)); c = mix(c, mix(C, D, step(.5, h.x)), box(f, b)); c = mix(c, vec3(1), box(f + b * vec2(.5, 0), b * vec2(.5, 1)) * .28); }
      return c; }`,
  /* A shield of violet glass. */
  prism: `vec3 scene(vec2 p, float t) { vec3 k = cells(rot(.4) * p * 2.3 + vec2(0, t * .05), t * .22); vec3 j = cells(p * 5. - 3., 2. + t * .12); float v = .5 + .5 * sin(k.y * 6.28 + t * .7);
      v = v * .8 + j.y * .28; vec3 c = mix(A, B, .5 + .5 * smoothstep(.1, .4, v)); c = mix(c, mix(B, C, .5), cut(v - .55)); c = mix(c, C, cut(v - .82)); c = mix(c, D, cut(v - 1.));
      c = mix(c, D, ln(k.x, .012)); return mix(c, C, ln(j.x, .008) * .45); }`,
  /* Wind you can see. */
  wind: `vec3 scene(vec2 p, float t) { vec2 q = rot(.32) * p; float n = fbm(vec2(q.x * .7 - t * .25, q.y * 2.4)); vec3 c = paint(n, .36, .55, .69);
      for (int i = 0; i < 3; i++) { float k = float(i); float y = (q.y + .1 * sin(q.x * 2.2 + t * .5 + k * 2.)) * (3.2 + 1.7 * k) + k * .37; float id = floor(y), f = fract(y) - .5; float h = h1(vec2(id, k + 1.));
        float x = q.x * (.34 + .16 * h) - t * (.26 + .34 * h) + h * 9.; float s = fract(x); float w = s * s * (1. - s) * 6.75;
        c = mix(c, k < 1. ? C : (k < 2. ? D : vec3(1)), cut(w * (.3 - .06 * k) - abs(f) - .02) * step(.35, h)); }
      return c; }`,
  /* A machine shutting everyone else's machines down. */
  glitch: `vec3 scene(vec2 p, float t) { float row = floor(p.y * 9.); float beat = floor(t * 1.6 + h1(vec2(row, 1.)) * 4.); float on = step(.72, h1(vec2(row, beat))); float x = p.x + on * (h1(vec2(beat, row)) - .5) * .5 + t * .03 * (mod(row, 2.) * 2. - 1.);
      vec2 id = vec2(floor(x * 6.), row); float v = n2(id * .37 + vec2(t * .35, 0)) * .7 + h1(id) * .3; vec3 c = mix(A, B, cut(v - .34)); c = mix(c, mix(B, C, .5), cut(v - .58)); c = mix(c, C, step(.93, h1(id + beat)) * .9);
      vec2 q = p - vec2(0, .2); float r = length(q), a = atan(q.y, q.x);
      for (int i = 0; i < 3; i++) { float k = fract(t * .17 + float(i) / 3.); c = mix(c, D, ln(r - k * 1.3, .03 * (1. - k)) * cut(tri(a / PI * 6. + float(i) * .5 + t * .1) - .3)); }
      return mix(c, A, cut(tri(p.y * 24.) - .8) * .45); }`,
  /* Circuits, with something clever running through them. */
  circuit: `vec3 scene(vec2 p, float t) { float n = fbm(p * 1.3 + 2. + t * .04); vec3 c = mix(A, B, .35 + .5 * cut(n - .48));
      for (int i = 0; i < 13; i++) { float k = float(i); float h = h1(vec2(k, 4.)); float s = h > .5 ? 1. : -1.; float x0 = -.78 + k * .13; float y0 = h1(vec2(k, 9.)) * 1.6 - .8; float b = clamp(p.y - y0, 0., .13);
        float d = p.x - x0 - b * s; d *= (p.y > y0 && p.y < y0 + .13) ? .707 : 1.; float q = tri(p.y * .36 - t * (.09 + .08 * h) * s + h * 3.);
        c = mix(c, C, ln(d, .007)); c = mix(c, D, ln(d, .013) * cut(q - .84)); vec2 e = p - vec2(x0, y0); c = mix(c, A, cut(.036 - length(e))); c = mix(c, D, ln(length(e) - .027, .009)); }
      return c; }`,
  /* Sound, turned up. */
  beat: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(0, .15); float r = length(q); float v = tri(r * 1.5 - t * .24); vec3 c = mix(A, B, cut(v - .35)); c = mix(c, mix(B, C, .4), cut(v - .75));
      for (int i = 0; i < 4; i++) { float k = float(i); float y = .3 + sin(p.x * (3. + k * .8) + t * (1.1 + .3 * k) + k) * .26 * cos(p.x * 1.6 - t * .3); c = mix(c, mix(C, D, k / 3.), ln((p.y - y) * .7, .008)); }
      float id = floor(p.x * 9.); float f = fract(p.x * 9.); float h = .35 + .95 * n2(vec2(id * 1.7, t * 1.5)) + .16 * sin(t * 3. + id); float y = p.y + 1.; float bar = step(floor(y * 14.) / 14., h) * cut(.36 - abs(f - .5)) * cut(.36 - abs(fract(y * 14.) - .5));
      return mix(c, mix(C, D, clamp(y / 1.5, 0., 1.)), bar); }`,
  /* Current looking for a way out. */
  volt: `vec3 scene(vec2 p, float t) { float v = tri(p.y * .9 - abs(p.x) * .9 - t * .4); vec3 c = mix(A, B, cut(v - .45) * .8); c = mix(c, mix(B, C, .3), cut(v - .86));
      for (int i = 0; i < 5; i++) { float k = float(i); float y = p.y * 2.6 + k * 7.; float j = (tri(y + t * .3) - .5) * .2 + (n2(vec2(y * 2.7, t * 1.7 + k)) - .5) * .5 + (tri(y * 2.3 - t * .4) - .5) * .1;
        float d = p.x - (-.62 + k * .31) - j + p.y * .16; float w = .022 + .02 * n2(vec2(t * 1.3, k * 5.)); c = mix(c, C, ln(d * .6, w)); c = mix(c, D, ln(d * .6, w * .5)); }
      vec2 g = p * 5. + vec2(0, -t * .7); vec2 id = floor(g); return mix(c, D, star(fract(g) - .5 - (h2(id) - .5) * .5, .2 * step(.78, h1(id)))); }`,
  /* Shadow, folding in on itself. */
  shade: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(.05, .28); float r = length(q); vec2 s = rot(2.6 / (r + .45) + t * .16) * q; float n = fbm(s * 2.1 + 9.); float m = fbm(s * 3.4 + n * 2.2 - t * .05);
      float v = m * .75 + n * .35; vec3 c = mix(A * .6, A, cut(v - .36)); c = mix(c, B, cut(v - .48)); c = mix(c, mix(B, C, .55), cut(v - .61)); c = mix(c, D, cut(v - .72));
      vec2 g = rot(t * .1) * q * 5.; vec2 id = floor(g); return mix(c, C, leaf(rot(h1(id) * 6.) * (fract(g) - .5), .11 * step(.8, h1(id + 2.)))); }`,
  /* Fire. */
  fire: `vec3 scene(vec2 p, float t) { float x = p.x * 2.1; float w = fbm(vec2(x * 1.2, p.y * 1.1 - t * .55)); float n = fbm(vec2(x + (w - .5) * 1.6, p.y * 1.5 - t * .95)); float v = n * 1.25 + (w - .5) * .5 - (p.y + 1.) * .27;
      vec3 c = mix(A, B, cut(v + .02)); c = mix(c, mix(B, C, .55), cut(v - .14)); c = mix(c, C, cut(v - .27)); c = mix(c, D, cut(v - .43)); c = mix(c, vec3(1, .95, .74), cut(v - .6));
      vec2 g = vec2(p.x * 5. + sin(p.y * 4. + t) * .4, p.y * 3.4 - t * 1.1); vec2 id = floor(g); vec2 f = fract(g) - .5 - (h2(id) - .5) * .5; return mix(c, D, cut(.1 * step(.6, h1(id)) - abs(f.x) - abs(f.y) * .6)); }`,
  /* Paint shells going off. */
  splat: `vec3 scene(vec2 p, float t) { vec2 g = rot(.78) * p * 9.; float n = fbm(p * 1.4 + t * .06); vec3 c = mix(A, B, .5 + .4 * cut(n - .5)); c = mix(c, mix(B, C, .3), cut(.12 + .3 * n - length(fract(g) - .5)));
      for (int i = 0; i < 7; i++) { float k = float(i); float u = t * .2 + k / 7.; float id = floor(u), f = fract(u); vec2 h = h2(vec2(id + 3., k * 3.1)); vec2 s = vec2((h.x - .5) * 1.3, (h.y - .45) * 1.8); vec2 q = p - s; float a = atan(q.y, q.x), r = length(q);
        float z = (.2 + .16 * h.y) * (1. - pow(1. - min(f * 5., 1.), 3.)) * (1. - smoothstep(.72, 1., f)); float e = z * (1. + .22 * sin(a * 7. + k) + .16 * sin(a * 11. + k * 3. + id) + .1 * sin(a * 3.));
        vec3 w = mod(k, 3.) < 1. ? D : (mod(k, 3.) < 2. ? C : vec3(.98, .8, .22)); c = mix(c, A, cut(e + .02 * step(.01, z) - r)); c = mix(c, w, cut(e - r)); c = mix(c, mix(w, vec3(1), .5), cut(e * .3 - length(q - z * vec2(-.25, .3))));
        c = mix(c, w, cut(z * .16 - length(q - z * 1.65 * vec2(cos(k * 2. + id), sin(k * 2. + id))))); }
      return c; }`,
  /* Brushed violet and stolen souls: the one in the picture this started from. */
  soul: `vec3 scene(vec2 p, float t) { vec2 q = rot(-.35) * p; float w = fbm(q * 1.5 + vec2(t * .1, -t * .16)); float n = fbm(vec2(q.x * 2.6 + w * 1.7, q.y * 1.1 - t * .2 + w));
      vec3 c = mix(mix(A, B, .5), B, cut(n - .34)); c = mix(c, mix(B, C, .55), cut(n - .47)); c = mix(c, C, cut(n - .59)); c = mix(c, D, cut(n - .74));
      for (int i = 0; i < 6; i++) { float k = float(i); vec2 h = h2(vec2(k, 5.3)); float side = mod(k, 2.) * 2. - 1.; vec2 s = vec2(side * (.34 + .26 * h.x) + .06 * sin(t + k * 2.), fract(h.y + t * (.05 + .03 * h.x)) * 2.6 - 1.3); vec2 e = p - s; float z = .045 + .035 * h.y;
        float r = length(e); float tail = cut(z * .75 * (1. + e.y / (z * 5.)) - abs(e.x + .03 * sin(e.y * 16. + t * 3.))) * step(e.y, 0.) * step(-z * 5., e.y); c = mix(c, D, max(tail, cut(z - r))); c = mix(c, vec3(1), cut(z * .55 - r)); c = mix(c, D, ln(r - z * (1.6 + .2 * sin(t * 2. + k)), .006)); }
      return c; }`,
  /* Jade ice, growing. */
  jade: `vec3 scene(vec2 p, float t) { vec2 q = rot(.14) * p; vec3 k = cells(q * vec2(3.4, 1.35) + vec2(0, -t * .035), .6 + t * .16); float v = k.y * .75 + .25 * sin(t * .6 + k.y * 20.) + q.x * .12; vec3 c = mix(A, B, .45 + .55 * cut(v - .16)); c = mix(c, mix(B, C, .5), cut(v - .42)); c = mix(c, C, cut(v - .7));
      c = mix(c, D, cut(.022 - k.x)); c = mix(c, mix(c, D, .4), cut(k.x - .16) * cut(tri(q.x * 3. + q.y) - .5));
      for (int i = 0; i < 7; i++) { float j = float(i); vec2 h = h2(vec2(j, 2.9)); vec2 s = vec2((mod(j, 2.) * 2. - 1.) * (.3 + .3 * h.x), fract(h.y + t * (.03 + .03 * h.x)) * 2.6 - 1.3); vec2 e = rot(.3 * sin(t * .5 + j)) * (p - s); float z = .06 + .06 * h.x; float d = z - abs(e.x) * 2.1 - abs(e.y); c = mix(c, A, cut(d + .03)); c = mix(c, D, cut(d)); c = mix(c, C, cut(d) * step(0., e.x)); }
      return c; }`,
  /* Leaves on a slow wind. */
  leaves: `vec3 scene(vec2 p, float t) { float n = fbm(p * 1.8 + vec2(t * .07, 0)); vec3 c = paint(n, .38, .56, .7);
      for (int i = 0; i < 3; i++) { float k = float(i); float x = -.52 + k * .52 + .13 * sin(p.y * 2.6 + t * .45 + k * 2.); float d = p.x - x; c = mix(c, A, ln(d, .014)); float y = p.y * 4.5 + k * .4; float id = floor(y); float s = mod(id, 2.) * 2. - 1.; vec2 e = rot(-s * 1.05) * vec2(d - s * .085, (fract(y) - .5) / 4.5); c = mix(c, A, leaf(e, .075)); }
      for (int i = 0; i < 13; i++) { float k = float(i); vec2 h = h2(vec2(k, 7.7)); vec2 s = vec2((h.x - .5) * 1.5 + .14 * sin(t * .8 + k * 3.), 1.3 - fract(h.y + t * (.04 + .035 * h.x)) * 2.6); vec2 e = rot(k + sin(t * .9 + k) * .9) * (p - s); float z = .075 + .06 * h.y; c = mix(c, mod(k, 4.) < 1. ? D : mix(C, vec3(1), .12 * mod(k, 3.)), leaf(e, z)); c = mix(c, B, ln(e.x, .005) * cut(z * .7 - abs(e.y))); }
      return c; }`,
  /* A recon bolt, sweeping. */
  sonar: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(-.12, .3); float r = length(q); float n = fbm(p * 1.4 + 6.); vec3 c = mix(A, B, .3 + .5 * cut(n - .5)); float f = fract(t * .2) * 1.9; float trail = clamp(1. - (f - r) / .55, 0., 1.) * step(r, f);
      c = mix(c, mix(B, C, .6), step(.66, trail) * .9); c = mix(c, mix(B, C, .35), step(.3, trail) * step(trail, .66)); c = mix(c, C, ln(tri(r * 2.6) - 1., .02) * .5); c = mix(c, D, ln(r - f, .013));
      vec2 g = p * 3.2; vec2 id = floor(g); vec2 e = g - id - .5 - (h2(id) - .5) * .5; float hit = step(.6, h1(id + 1.)) * smoothstep(.0, .3, trail); c = mix(c, D, cut(.15 * hit - abs(e.x) - abs(e.y)));
      for (int i = 0; i < 3; i++) { float k = float(i); vec2 s = rot(-.62) * p; float x = s.x - (fract(t * .16 + k * .37) * 4.4 - 2.2); float y = s.y - (k - 1.) * .52; float d = max(ln(y, .008) * step(-.6, x) * step(x, 0.), cut(.05 - abs(y) * 1.7 - abs(x + .02))); c = mix(c, vec3(1), d); }
      return c; }`,
  /* Coordinates locked. */
  target: `vec3 scene(vec2 p, float t) { float n = fbm(p * 1.35 + vec2(t * .035, 0)); float v = tri(n * 5.); vec3 c = mix(A, B, .25 + .75 * cut(n - .5)); c = mix(c, mix(B, C, .4), cut(n - .66)); c = mix(c, C, ln(v - .5, .05) * .6);
      for (int i = 0; i < 4; i++) { float k = float(i); float u = t * .16 + k * .25; float id = floor(u), f = fract(u); vec2 h = h2(vec2(id + 2., k * 4.3)); vec2 s = vec2((mod(k + id, 2.) * 2. - 1.) * (.24 + .3 * h.x), .75 - 1.6 * h.y); vec2 e = p - s; float r = length(e), a = atan(e.y, e.x);
        float on = smoothstep(0., .1, f) * (1. - smoothstep(.85, 1., f)); float z = .15 + .3 * pow(1. - min(f * 2., 1.), 3.); c = mix(c, A, cut(z - r) * on * .6); c = mix(c, D, ln(r - z, .01) * on); c = mix(c, D, ln(r - z * .62, .012) * cut(tri(a / PI * 2. + t * .4) - .4) * on);
        c = mix(c, D, max(ln(e.x, .005) * cut(z * 1.35 - abs(e.y)), ln(e.y, .005) * cut(z * 1.35 - abs(e.x))) * cut(r - z * .3) * on); float b = max(0., f - .62) * 1.4; c = mix(c, vec3(1), cut(.028 - r) * on); c = mix(c, C, ln(r - z - b, .02 * (1. - b * 2.)) * step(.62, f) * on); }
      return c; }`,
  /* Rewriting his own DNA. */
  helix: `vec3 scene(vec2 p, float t) { float n = fbm(p * 1.6 + vec2(0, t * .08)); vec3 c = mix(A, B, cut(n - .4) * .8); c = mix(c, mix(B, C, .3), cut(n - .62));
      for (int j = 0; j < 2; j++) { float z = float(j); vec2 q = rot(.22 - z * .5) * p + vec2(.1 - z * .2, 0); float f = q.y * (2.7 + z) + t * (.7 - z * 1.2) + z * 2.; float x = sin(f) * (.5 - z * .06), d = cos(f); float y = q.y * 6.5; float g = floor(y); float yc = (g + .5) / 6.5; float fc = yc * (2.7 + z) + t * (.7 - z * 1.2) + z * 2.; float xc = abs(sin(fc) * (.5 - z * .06));
        vec3 a = z < .5 ? mix(B, C, .45) : C, b = z < .5 ? mix(B, C, .7) : D; c = mix(c, a, ln(fract(y) - .5, .09) * cut(xc - abs(q.x)));
        float w = .035 + .018 * d, u = .035 - .018 * d; float s = inversesqrt(1. + pow(.5 * (2.7 + z) * d, 2.)); float one = (q.x - x) * s, two = (q.x + x) * s; vec3 k1 = mix(a, b, .5 + .5 * d), k2 = mix(b, a, .5 + .5 * d);
        if (d > 0.) { c = mix(c, A, ln(two, u + .014)); c = mix(c, k2, ln(two, u)); c = mix(c, A, ln(one, w + .014)); c = mix(c, k1, ln(one, w)); } else { c = mix(c, A, ln(one, w + .014)); c = mix(c, k1, ln(one, w)); c = mix(c, A, ln(two, u + .014)); c = mix(c, k2, ln(two, u)); } }
      return c; }`,
  /* Don't breathe in. */
  toxin: `vec3 scene(vec2 p, float t) { vec2 q = p + .22 * vec2(fbm(p * 2. + t * .12), 0.); float n = fbm(vec2(q.x * 1.8, q.y * 1.5 - t * .17)); n += .12 * (fbm(q * 5. - vec2(0, t * .3)) - .5); vec3 c = paint(n, .36, .52, .65); c = mix(c, D, cut(n - .78));
      for (int i = 0; i < 14; i++) { float k = float(i); vec2 h = h2(vec2(k, 8.4)); vec2 s = vec2((h.x - .5) * 1.4 + .04 * sin(t * 1.3 + k), fract(h.y + t * (.05 + .06 * h.x)) * 2.6 - 1.3); float z = .02 + .06 * h.y * h.y + .004 * sin(t * 2. + k); vec2 e = p - s; float r = length(e); c = mix(c, mix(c, A, .55), cut(z - r)); c = mix(c, D, ln(r - z, .007)); c = mix(c, vec3(1), cut(z * .2 - length(e - z * vec2(-.35, .4)))); }
      return c; }`,
  /* A steel rose, and its thorns. */
  thorn: `vec3 scene(vec2 p, float t) { vec2 q = p - vec2(0, .24); float r = length(q), a = atan(q.y, q.x); float v = r * 2.1 + .3 * abs(sin(a * 2.5 + r * 3.2 - t * .15)) - t * .1; float b = tri(v); vec3 c = mix(A, B, cut(b - .16)); c = mix(c, mix(B, C, .5), cut(b - .5)); c = mix(c, C, cut(b - .8)); c = mix(c, D, ln(b - .97, .03));
      for (int i = 0; i < 4; i++) { float k = float(i); vec2 s = rot(-.5 + k * .38) * p; float x = s.x - (-.5 + k * .33) - .12 * sin(s.y * 3. + t * .4 + k * 2.); float h = tri(s.y * 3.2 + k * .3 - t * .05); float side = step(.5, fract(s.y * 1.6 + k * .15 - t * .025)) * 2. - 1.; float th = .085 * pow(h, 5.) * step(0., x * side); c = mix(c, A, cut(.03 + th - abs(x))); c = mix(c, D, cut(.014 + th * .72 - abs(x))); }
      return c; }`,
  /* Light, split. */
  light: `vec3 hue(float h) { return mix(vec3(1), clamp(abs(mod(h * 6. + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.), .52); }
    vec3 scene(vec2 p, float t) { vec2 q = p - vec2(-.72, .95); float a = atan(q.y, q.x) + 1.02; float n = fbm(p * 1.5 - t * .05); vec3 c = mix(A, B, cut(n - .42)); c = mix(c, mix(B, C, .4), cut(n - .62));
      for (int i = 0; i < 7; i++) { float k = float(i); float m = -.62 + k * .2 + .07 * sin(t * .45 + k * 1.3); float w = .055 + .03 * sin(t * .7 + k * 2.1); float d = w - abs(a - m); vec3 h = hue(.9 + k * .11 + t * .015); c = mix(c, mix(c, h, .62), cut(d)); c = mix(c, h, cut(d) * cut(.012 - d)); }
      for (int i = 0; i < 8; i++) { float k = float(i); vec2 h = h2(vec2(k, 1.9)); vec2 s = vec2((h.x - .5) * 1.4, fract(h.y - t * (.03 + .03 * h.x)) * 2.6 - 1.3); vec2 e = rot(k + t * .4) * (p - s); float z = .05 + .05 * h.y; float d = z - max(abs(e.x) * 1.5 + e.y * .6, -e.y * 1.4); c = mix(c, mix(D, hue(h.x + t * .05), .6), cut(d)); c = mix(c, vec3(1), cut(d) * step(0., e.x) * .55); }
      return c; }`,
  /* A tear into somewhere else. */
  rift: `vec3 scene(vec2 p, float t) { vec3 k = cells(p * 2.4 + 5., t * .12); vec3 c = mix(A, B, .2 + .7 * cut(k.y - .5)); c = mix(c, A, cut(.014 - k.x));
      vec2 q = rot(.55) * (p - vec2(0, .1)); float j = (tri(q.y * 1.7 + t * .06) - .5) * .2 + (tri(q.y * 4.1 - t * .1) - .5) * .11; float w = .52 * (1. - q.y * q.y * .55) + .05 * sin(t * .8) + j * sign(q.x) + j * .4; float d = (w - abs(q.x)) * .75;
      float n = fbm(rot(t * .08) * q * 2.4 + vec2(0, t * .25)); vec3 i = mix(B, mix(B, C, .55), cut(n - .4)); i = mix(i, C, cut(n - .54)); i = mix(i, D, cut(n - .7));
      c = mix(c, C, cut(d + .06)); c = mix(c, A, cut(d + .035)); c = mix(c, D, cut(d)); c = mix(c, i, cut(d - .02));
      for (int m = 0; m < 9; m++) { float u = float(m); vec2 h = h2(vec2(u, 4.6)); float a = u * 2.4 + t * .12; float r = .5 + .4 * fract(h.x + t * .05); vec2 e = rot(u + t * .5) * (p - vec2(cos(a) * r * .75, sin(a) * r + .1)); float z = .06 * (.5 + h.y); float s = z - max(abs(e.x) * 1.9 + e.y * .5, -e.y * 1.2); c = mix(c, A, cut(s + .015)); c = mix(c, mod(u, 2.) < 1. ? D : C, cut(s)); }
      return c; }`,
};
type SceneName = keyof typeof SCENES;

/** Which scene, its accent, and a brighter main colour where the game's own one is too grey to carry it. */
const AGENTS: Record<string, [scene: SceneName, accent: string, bright?: string]> = {
  Astra: ['cosmos', '#ffd27a', '#b04be8'],
  Breach: ['quake', '#ffc46b', '#f0682f'],
  Brimstone: ['strike', '#ffd9a0', '#ff7a2f'],
  Chamber: ['deco', '#ffe2a0', '#c99a4a'],
  Clove: ['wings', '#ffb3f2', '#d45be6'],
  Cypher: ['wires', '#e9f6ff'],
  Deadlock: ['mesh', '#d8ecff'],
  Fade: ['terror', '#f2e6d2'],
  Gekko: ['goo', '#b6f24a', '#ff7ad1'],
  Harbor: ['tide', '#d6fff2', '#2fc4b4'],
  Hush: ['float', '#ffd3ef', '#f47ac7'],
  Iso: ['prism', '#d9ccff', '#7a5cff'],
  Jett: ['wind', '#d4f4ff'],
  'KAY/O': ['glitch', '#a8e4ff', '#4a74ff'],
  Killjoy: ['circuit', '#ffe14a'],
  Miks: ['beat', '#6ff2e0'],
  Neon: ['volt', '#fff27a', '#4a8cff'],
  Omen: ['shade', '#9db4ff'],
  Phoenix: ['fire', '#ffc23d', '#ff6a1f'],
  Raze: ['splat', '#7ee06a', '#ff7a2f'],
  Reyna: ['soul', '#f0a6ff', '#c02cff'],
  Sage: ['jade', '#c9fff0'],
  Skye: ['leaves', '#ffb35c', '#7fd06a'],
  Sova: ['sonar', '#cfe6ff'],
  Tejo: ['target', '#ffe0b0', '#ff9a3d'],
  Veto: ['helix', '#c6fff6'],
  Viper: ['toxin', '#c8ff5c', '#3ddc7a'],
  Vyse: ['thorn', '#e6defa', '#9a6cf0'],
  Waylay: ['light', '#fff0f6', '#f08ac0'],
  Yoru: ['rift', '#bfe4ff', '#3f6bff'],
};
/** For an agent who joins the game before getting a scene of their own. */
const NEWCOMER: (typeof AGENTS)[string] = ['prism', '#ffffff'];

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb;

/** The same hue at another strength and lightness. */
function tune([r, g, b]: Rgb, least: number, light: number): Rgb {
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const span = high - low || 1e-6;
  const h = high === r ? ((g - b) / span + 6) % 6 : high === g ? (b - r) / span + 2 : (r - g) / span + 4;
  const s = Math.max(least, span / (1 - Math.abs(high + low - 1) || 1));
  const a = s * Math.min(light, 1 - light);
  return [0, 8, 4].map((n) => {
    const k = (n + h * 2) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  }) as Rgb;
}

export type AgentLook = { name: string; color: string; /** Darkens the top for a name on it, 0 to 1. */ shade?: number };
type Card = { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; scene: SceneName; colors: [Rgb, Rgb, Rgb, Rgb]; shade: number; from: number; drawn: boolean };
type Ready = { program: WebGLProgram; at: Record<'R' | 'T' | 'S' | 'A' | 'B' | 'C' | 'D', WebGLUniformLocation | null> };

const cards = new Map<HTMLCanvasElement, Card>();
const still = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');
let gl: WebGL2RenderingContext | null | undefined;
let parallel: { COMPLETION_STATUS_KHR: number } | null = null;
let programs = new Map<SceneName, { program: WebGLProgram; ready?: Ready | null }>();
let frame = 0;
let last = 0;
let slow = 0;
let turn = 0;
/** Pixels per CSS pixel and frames a second, lowered step by step on devices that can't keep up. The last one is a still picture. */
const LEVELS = [[2, 30], [1.5, 30], [1, 30], [1, 15], [1, 0]] as const;
/** The first few pictures are small and come one a frame, to learn what this device can do before asking for more. */
const TRIAL = 2;
let level = TRIAL;
let costs: number[] | null = [];

function start(): WebGL2RenderingContext | null {
  if (gl !== undefined) return gl;
  const canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  parallel = gl.getExtension('KHR_parallel_shader_compile');
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    programs = new Map();
  });
  canvas.addEventListener('webglcontextrestored', wake);
  return gl;
}

function shader(kind: number, source: string) {
  const made = gl!.createShader(kind)!;
  gl!.shaderSource(made, source);
  gl!.compileShader(made);
  return made;
}

/** The compiled scene, or nothing while the browser is still working on it or if it can't run here. */
function program(scene: SceneName): Ready | null {
  let entry = programs.get(scene);
  if (!entry) {
    const made = gl!.createProgram()!;
    gl!.attachShader(made, shader(gl!.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'));
    gl!.attachShader(made, shader(gl!.FRAGMENT_SHADER, HEAD + SCENES[scene] + FOOT));
    gl!.linkProgram(made);
    entry = { program: made };
    programs.set(scene, entry);
    if (parallel) return null;
  }
  if (entry.ready !== undefined) return entry.ready;
  if (parallel && !gl!.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR)) return null;
  if (!gl!.getProgramParameter(entry.program, gl!.LINK_STATUS)) {
    if (process.env.NODE_ENV !== 'production') console.error(scene, gl!.getAttachedShaders(entry.program)?.map((part) => gl!.getShaderInfoLog(part)));
    return (entry.ready = null);
  }
  const at = Object.fromEntries((['R', 'T', 'S', 'A', 'B', 'C', 'D'] as const).map((name) => [name, gl!.getUniformLocation(entry.program, name)])) as Ready['at'];
  return (entry.ready = { program: entry.program, at });
}

/** True when pictures stand still: people who asked for less motion, or a device that can't keep up. */
const resting = () => Boolean(still?.matches) || !LEVELS[level]![1];

function draw(card: Card, now: number): boolean {
  const ready = program(card.scene);
  if (!ready || !gl) {
    // One that can't run here keeps its plain colour.
    card.drawn = programs.get(card.scene)?.ready === null;
    return card.drawn;
  }
  const { canvas, pen, colors } = card;
  const scale = Math.min(window.devicePixelRatio || 1, LEVELS[level]![0]);
  const w = Math.round(canvas.clientWidth * scale);
  const h = Math.round(canvas.clientHeight * scale);
  if (!w || !h) return true;
  // A still picture that is already there needs no second coat.
  if (card.drawn && canvas.width === w && canvas.height === h && resting()) return true;
  const began = performance.now();
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const board = gl.canvas as HTMLCanvasElement;
  if (board.width < w) board.width = w;
  if (board.height < h) board.height = h;
  gl.viewport(0, 0, w, h);
  gl.useProgram(ready.program);
  gl.uniform2f(ready.at.R, w, h);
  gl.uniform1f(ready.at.T, card.from + (still?.matches ? 0 : now / 1000));
  gl.uniform1f(ready.at.S, card.shade);
  (['A', 'B', 'C', 'D'] as const).forEach((name, index) => gl!.uniform3fv(ready.at[name], colors[index]!));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // GL counts up from the bottom, the 2D canvas down from the top.
  pen.drawImage(board, 0, board.height - h, w, h, 0, 0, w, h);
  costs?.push(performance.now() - began);
  if (!card.drawn) {
    card.drawn = true;
    canvas.dataset.on = '';
  }
  return true;
}

/** Picks the quality from the trial: full where it is cheap, a still where painting would hold up taps and scrolling. */
function judge() {
  if (!costs || costs.length < 4) return;
  // The quickest one counts, since the first ones also pay for setting up.
  const round = Math.min(...costs) * cards.size;
  level = round > 60 ? LEVELS.length - 1 : round > 33 ? 3 : 0;
  costs = null;
}

function tick(now: number) {
  frame = 0;
  if (!cards.size || !gl || gl.isContextLost()) return;
  const all = [...cards.values()];
  const waiting = all.filter((card) => !card.drawn);
  if (costs && still?.matches) {
    costs = null;
    level = 0;
  }
  // During the trial, and wherever pictures stand still, one card a frame keeps every frame short.
  if (costs || (waiting.length && resting())) {
    const next = waiting.find((card) => draw(card, now) && card.drawn);
    if (!next && !waiting.length) draw(all[turn++ % all.length]!, now);
    judge();
    last = now;
    return wake();
  }
  const gap = now - last;
  const wanted = 1000 / (LEVELS[level]![1] || 60);
  const moving = !resting();
  if (moving && gap < wanted - 6) return wake();
  // A run of late frames means the device is struggling, so paint a little less.
  slow = Math.max(0, slow + (gap > wanted * 1.7 && gap < 400 ? 2 : -1));
  if (slow > 24 && level < LEVELS.length - 1) {
    level += 1;
    slow = 0;
  }
  last = now;
  let done = true;
  cards.forEach((card) => {
    done = draw(card, now) && done;
  });
  if (moving || !done) wake();
}
function wake() {
  if (!frame && cards.size) frame = requestAnimationFrame(tick);
}

/** Paints this agent's background on the canvas until the function it returns is called. */
export function playScene(canvas: HTMLCanvasElement, { name, color, shade = 0 }: AgentLook): () => void {
  const pen = canvas.getContext('2d', { alpha: false });
  if (!pen || !start()) return () => {};
  const [scene, accent, bright] = AGENTS[name] ?? NEWCOMER;
  const own = rgb(color);
  const main = bright ? rgb(bright) : tune(own, 0.72, 0.6);
  const colors: Card['colors'] = [tune(own, 0.5, 0.075), tune(bright ? main : own, 0.55, 0.27), main, rgb(accent)];
  // Each one starts at a moment of its own, so a row never moves in step.
  const from = 8 + ([...name].reduce((sum, letter) => sum + letter.charCodeAt(0) * 7, 0) % 60);
  cards.set(canvas, { canvas, pen, scene, colors, shade, from, drawn: false });
  const sizes = new ResizeObserver(wake);
  sizes.observe(canvas);
  still?.addEventListener('change', wake);
  wake();
  return () => {
    sizes.disconnect();
    still?.removeEventListener('change', wake);
    cards.delete(canvas);
    delete canvas.dataset.on;
    // Thirty of these stay on the page, so one that is out of sight gives its memory back.
    canvas.width = canvas.height = 1;
  };
}
