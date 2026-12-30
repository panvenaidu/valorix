/* Living backgrounds: one canvas behind the page, a different scene for each section. Scenes answer to
   scrolling, the pointer and taps. This file is loaded after the page is ready, so it never delays it. */

type Ctx = CanvasRenderingContext2D;
type Rgb = string; // "255,70,85"
type Frame = {
  c: Ctx;
  w: number;
  h: number;
  /** Seconds since the scene started. */
  t: number;
  dt: number;
  /** Scroll position, eased, in px. */
  y: number;
  /** Scroll speed, eased, from -1 to 1. */
  v: number;
  /** Pointer position, eased, in px, and how present it is from 0 to 1. */
  px: number;
  py: number;
  near: number;
};
type Scene = { glow: [Rgb, Rgb]; word?: string; draw: (f: Frame) => void };

const RED = '255,70,85';
const CREAM = '236,232,225';
const TEAL = '86,214,196';
const AMBER = '246,181,69';
const VIOLET = '150,132,255';
const BLUE = '104,168,255';
const BASE = '#090d12';
const TAU = Math.PI * 2;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const mod = (n: number, m: number) => ((n % m) + m) % m;
const rnd = (low: number, high: number) => low + Math.random() * (high - low);
const list = <T>(count: number, make: (index: number) => T) => Array.from({ length: count }, (_, index) => make(index));
const wave = (x: number, z: number) => Math.sin(x * 0.55 + z * 0.31) + Math.sin(x * 0.23 - z * 0.47 + 1.7) * 0.8 + Math.sin(x * 0.91 + z * 0.13 + 4.2) * 0.35;

function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: Rgb, alpha: number, width = 1) {
  c.strokeStyle = `rgba(${color},${alpha})`;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function ring(c: Ctx, x: number, y: number, r: number, color: Rgb, alpha: number, width = 1) {
  if (alpha <= 0.003 || r <= 0) return;
  c.strokeStyle = `rgba(${color},${alpha})`;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}
function diamond(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
}

/** Home: flying through gates and shards. Scrolling hits the throttle, scrolling up reverses. */
function rush(): Scene {
  const shards = list(110, () => ({ a: rnd(0, TAU), d: rnd(0.12, 1.15), z: Math.random(), r: rnd(1.5, 5), color: Math.random() < 0.4 ? RED : CREAM }));
  let gate = 0;
  return {
    glow: [RED, '143,28,42'],
    draw({ c, w, h, dt, v, px, py, near }) {
      const x = w * 0.5 + (px - w * 0.5) * 0.16 * near;
      const y = h * 0.44 + (py - h * 0.5) * 0.16 * near;
      const span = Math.hypot(w, h) * 0.32;
      const speed = 0.045 + v * 1.1;
      gate = mod(gate + dt * speed * 0.9, 1);
      for (let i = 0; i < 6; i++) {
        const k = mod(i / 6 + gate, 1);
        const size = span * 0.12 * 26 ** k;
        c.strokeStyle = `rgba(${i % 3 ? CREAM : RED},${(i % 3 ? 0.13 : 0.34) * Math.sin(k * Math.PI)})`;
        c.lineWidth = 1 + k * 2.2;
        diamond(c, x, y, size);
        c.stroke();
      }
      for (const s of shards) {
        s.z = mod(s.z + dt * speed * (0.7 + s.d * 0.5), 1);
        const near2 = 0.06 + (1 - s.z) * 1.1;
        const far = near2 + 0.018 + Math.abs(v) * 0.34;
        const dx = Math.cos(s.a) * s.d * span;
        const dy = Math.sin(s.a) * s.d * span;
        const alpha = Math.min(1, s.z * 1.7) * 0.6;
        const sx = x + dx / near2;
        const sy = y + dy / near2;
        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;
        line(c, sx, sy, x + dx / far, y + dy / far, s.color, alpha * 0.6, Math.min(3, s.r * 0.28 / near2));
        c.fillStyle = `rgba(${s.color},${alpha})`;
        diamond(c, sx, sy, Math.min(7, (s.r * 0.42) / near2));
        c.fill();
      }
    },
  };
}

/** Agents: silk ribbons of energy in the role colours, or the agent's own colours on a profile. */
function ribbons(colors: Rgb[], word?: string): Scene {
  let swell = 0;
  return {
    glow: [colors[0]!, colors[1] ?? RED],
    word,
    draw({ c, w, h, t, y, v, px, py, near }) {
      swell += (Math.abs(v) - swell) * 0.08;
      const step = Math.max(26, w / 44);
      const threads = w < 700 ? 9 : 13;
      c.globalCompositeOperation = 'lighter';
      colors.forEach((color, k) => {
        const base = h * (0.2 + (k / Math.max(1, colors.length - 1)) * 0.66);
        const phase = k * 1.9 + y * 0.0022 * (k % 2 ? -1 : 1);
        for (let j = 0; j < threads; j++) {
          const q = j / (threads - 1) - 0.5;
          c.strokeStyle = `rgba(${color},${0.46 - Math.abs(q) * 0.62})`;
          c.lineWidth = 1.1;
          c.beginPath();
          for (let x = -step; x <= w + step; x += step) {
            const a = x * 0.0034 + phase + t * 0.22;
            const twist = Math.sin(a * 0.9 + t * 0.12) * (62 + swell * 170);
            let py2 = base + Math.sin(a) * h * 0.09 + Math.sin(a * 2.1 + k) * h * 0.035 + q * twist * 1.7;
            const gap = Math.hypot(x - px, py2 - py);
            if (near > 0.02 && gap < 230) py2 += Math.sign(py2 - py || 1) * (1 - gap / 230) ** 2 * 76 * near;
            c.lineTo(x, py2);
          }
          c.stroke();
        }
      });
      c.globalCompositeOperation = 'source-over';
    },
  };
}

/** Maps: a landscape that rolls forward as you scroll, with a recon pulse sweeping over it. */
function terrain(word?: string): Scene {
  return {
    glow: [TEAL, '40,86,110'],
    word,
    draw({ c, w, h, t, y, px, near }) {
      const rows = 24;
      const cols = w < 700 ? 22 : 38;
      const top = h * 0.2;
      const travel = t * 0.35 + y * 0.0065;
      const shift = mod(travel, 1);
      const seed = Math.floor(travel);
      const sweep = mod(t * 6.5, 40);
      const turn = ((px - w / 2) / w) * near * 2.4;
      c.lineJoin = 'round';
      let before: number[] = [];
      for (let j = rows; j >= 0; j--) {
        const depth = 1 + (j - shift) * 0.42;
        if (depth < 0.7) continue;
        const flat = top + (h * 0.86) / depth;
        const lift = (h * 0.13) / depth;
        const fade = clamp(1.25 - j / rows, 0, 1) * clamp((j - shift + 1) * 0.6, 0, 1);
        const hot = clamp(1 - Math.abs(j - shift - (sweep - 6)) / 2.4, 0, 1);
        const points: number[] = [];
        for (let i = 0; i <= cols; i++) {
          const u = i - cols / 2;
          points.push(w / 2 + ((u + turn * j * 0.12) * w * 0.16) / depth, flat - (wave(u * 0.9, j + seed) + 0.4) * lift);
        }
        c.beginPath();
        for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
        c.strokeStyle = hot > 0 ? `rgba(${RED},${(0.2 + hot * 0.5) * fade})` : `rgba(${TEAL},${0.46 * fade})`;
        c.lineWidth = 1 + hot;
        c.stroke();
        if (before.length) {
          c.beginPath();
          for (let i = 0; i < points.length; i += 2) {
            c.moveTo(before[i]!, before[i + 1]!);
            c.lineTo(points[i]!, points[i + 1]!);
          }
          c.strokeStyle = `rgba(${TEAL},${0.2 * fade})`;
          c.lineWidth = 1;
          c.stroke();
        }
        before = points;
      }
    },
  };
}

/** Weapons: tracer fire, and a crosshair that spreads while you scroll, like firing on the move. */
function tracers(word?: string): Scene {
  type Shot = { x: number; y: number; s: number; size: number; color: Rgb };
  let shots: Shot[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  let due = 0;
  let bloom = 0;
  let aimX = -1;
  let aimY = -1;
  return {
    glow: ['255,120,70', RED],
    word,
    draw({ c, w, h, t, dt, y, v, px, py, near }) {
      const slope = -0.16;
      due += dt * (3.2 + Math.abs(v) * 46);
      while (due > 1) {
        due -= 1;
        if (shots.length > 40) continue;
        const flip = v < -0.05 ? -1 : 1;
        shots.push({ x: flip > 0 ? -160 : w + 160, y: rnd(-0.05, 1.25) * h, s: flip * rnd(1100, 2300), size: rnd(1, 2.6), color: Math.random() < 0.55 ? '255,170,96' : RED });
        bloom = Math.min(1, bloom + 0.05);
      }
      shots = shots.filter((shot) => {
        shot.x += shot.s * dt;
        shot.y += Math.abs(shot.s) * slope * dt * Math.sign(shot.s);
        const tail = shot.s * 0.13;
        for (const [part, alpha] of [[1, 0.1], [0.55, 0.22], [0.2, 0.75]] as const) {
          line(c, shot.x, shot.y, shot.x - tail * part, shot.y - Math.abs(tail) * part * slope * Math.sign(shot.s), shot.color, alpha * 0.8, shot.size);
        }
        const gone = shot.x < -400 || shot.x > w + 400;
        if (gone && sparks.length < 60) {
          for (let i = 0; i < 4; i++) sparks.push({ x: shot.s > 0 ? w : 0, y: shot.y, vx: -Math.sign(shot.s) * rnd(40, 260), vy: rnd(-160, 160), life: 1 });
        }
        return !gone;
      });
      sparks = sparks.filter((spark) => {
        spark.life -= dt * 1.9;
        spark.vy += 420 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        c.fillStyle = `rgba(255,190,120,${clamp(spark.life, 0, 1) * 0.8})`;
        c.fillRect(spark.x, spark.y, 2.4, 2.4);
        return spark.life > 0;
      });

      const homeX = w * (w < 700 ? 0.7 : 0.66) + Math.sin(t * 0.5) * w * 0.05;
      const homeY = h * (w < 700 ? 0.42 : 0.3) + Math.cos(t * 0.37) * h * 0.06;
      const toX = homeX + (px - homeX) * near;
      const toY = homeY + (py - homeY) * near;
      if (aimX < 0) [aimX, aimY] = [toX, toY];
      aimX += (toX - aimX) * Math.min(1, dt * 7);
      aimY += (toY - aimY) * Math.min(1, dt * 7);
      bloom += (Math.abs(v) * 1.1 - bloom) * Math.min(1, dt * 5);
      const gap = 26 + bloom * 120;
      for (let i = 0; i < 4; i++) {
        const dx = [1, 0, -1, 0][i]!;
        const dy = [0, 1, 0, -1][i]!;
        line(c, aimX + dx * gap, aimY + dy * gap, aimX + dx * (gap + 24), aimY + dy * (gap + 24), CREAM, 0.42, 3);
      }
      ring(c, aimX, aimY, gap + 58, RED, 0.3, 1.2);
      ring(c, aimX, aimY, gap + 130, CREAM, 0.09);
      const spin = t * 0.18 + y * 0.004;
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU + spin;
        const inner = gap + (i % 9 ? 124 : 112);
        line(c, aimX + Math.cos(a) * inner, aimY + Math.sin(a) * inner, aimX + Math.cos(a) * (gap + 130), aimY + Math.sin(a) * (gap + 130), i % 9 ? CREAM : RED, i % 9 ? 0.16 : 0.5, 1.2);
      }
    },
  };
}

/** Lineups: throws arcing to their marks. Scrolling carries each throw along its path. */
function throws(word?: string): Scene {
  const plan = [
    { x0: 0.04, x1: 0.74, y1: 0.34, top: 0.02, color: RED },
    { x0: 0.96, x1: 0.2, y1: 0.55, top: 0.12, color: TEAL },
    { x0: 0.3, x1: 0.93, y1: 0.7, top: 0.24, color: AMBER },
    { x0: 0.62, x1: 0.07, y1: 0.82, top: 0.3, color: BLUE },
    { x0: 0.12, x1: 0.5, y1: 0.9, top: 0.44, color: RED },
  ];
  return {
    glow: [RED, TEAL],
    word,
    draw({ c, w, h, t, y, px, py, near }) {
      const sway = (px / w - 0.5) * near * 40;
      const rise = (py / h - 0.5) * near * 24;
      plan.forEach((shot, i) => {
        const ax = shot.x0 * w;
        const ay = h * 1.04;
        const bx = shot.x1 * w + sway;
        const by = shot.y1 * h + rise;
        // The control point that makes the curve peak at the chosen height.
        const mx = (ax + bx) / 2;
        const my = shot.top * h * 2 - (ay + by) / 2;
        const at = (u: number) => [(1 - u) ** 2 * ax + 2 * u * (1 - u) * mx + u * u * bx, (1 - u) ** 2 * ay + 2 * u * (1 - u) * my + u * u * by] as const;
        c.setLineDash([3, 11]);
        c.lineDashOffset = -t * 12;
        c.strokeStyle = `rgba(${shot.color},0.34)`;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo(mx, my, bx, by);
        c.stroke();
        c.setLineDash([]);

        const u = mod(t * 0.085 + y * 0.0011 + i * 0.23, 1.25);
        const go = Math.min(1, u);
        for (let k = 0; k < 14; k++) {
          const a = at(Math.max(0, go - k * 0.013));
          const b = at(Math.max(0, go - (k + 1) * 0.013));
          if (u < 1.12) line(c, a[0], a[1], b[0], b[1], shot.color, (1 - k / 14) * 0.75, 4 - k * 0.24);
        }
        if (u < 1) {
          const head = at(go);
          c.fillStyle = `rgba(${CREAM},0.95)`;
          diamond(c, head[0], head[1], 5.5);
          c.fill();
          ring(c, head[0], head[1], 13, shot.color, 0.5, 1.4);
        }
        const boom = clamp((u - 1) / 0.25, 0, 1);
        if (boom) {
          c.fillStyle = `rgba(${shot.color},${(1 - boom) * 0.16})`;
          c.beginPath();
          c.ellipse(bx, by, 150 * boom ** 0.5, 58 * boom ** 0.5, 0, 0, TAU);
          c.fill();
        }
        for (const size of [1, 1.75]) {
          c.strokeStyle = `rgba(${shot.color},${(size === 1 ? 0.55 : 0.25) + (1 - boom) * (boom ? 0.4 : 0)})`;
          c.lineWidth = 1.4;
          c.beginPath();
          c.ellipse(bx, by, 24 * size + boom * 46, 9 * size + boom * 18, 0, 0, TAU);
          c.stroke();
        }
      });
    },
  };
}

/** Team builder: five hubs in role colours, linked to each other and to whatever is near your pointer. */
function squad(word?: string): Scene {
  const colors = [RED, AMBER, VIOLET, TEAL, CREAM];
  const nodes = list(58, (i) => ({ x: Math.random(), y: Math.random(), z: rnd(0.25, 1), vx: rnd(-1, 1), vy: rnd(-1, 1), color: colors[i % 5]! }));
  return {
    glow: [VIOLET, TEAL],
    word,
    draw({ c, w, h, t, dt, y, v, px, py, near }) {
      const reach = clamp(w * 0.11, 92, 158);
      const used = nodes.slice(0, w < 700 ? 34 : 58);
      const spots = used.map((node) => {
        node.x = mod(node.x + (node.vx * dt * 9) / w, 1);
        node.y = mod(node.y + (node.vy * dt * 9) / h, 1);
        return { x: node.x * (w + 80) - 40, y: mod(node.y * (h + 160) - y * 0.32 * node.z, h + 160) - 80, z: node.z, color: node.color };
      });
      spots.forEach((a, i) => {
        for (let j = i + 1; j < spots.length; j++) {
          const b = spots[j]!;
          const gap = Math.hypot(a.x - b.x, a.y - b.y);
          if (gap < reach) line(c, a.x, a.y, b.x, b.y, a.color, (1 - gap / reach) * 0.42);
        }
        const pull = Math.hypot(a.x - px, a.y - py);
        if (near > 0.05 && pull < 220) line(c, a.x, a.y, px, py, a.color, (1 - pull / 220) * 0.6 * near, 1.3);
        c.fillStyle = `rgba(${a.color},${0.35 + a.z * 0.4})`;
        diamond(c, a.x, a.y, 1.5 + a.z * 2.6);
        c.fill();
      });
      const r = Math.min(w, h) * (0.3 + Math.abs(v) * 0.12);
      const turn = t * 0.06 + y * 0.0012;
      const hub = (i: number) => [w * 0.5 + Math.cos((i / 5) * TAU + turn - 1.57) * r * Math.min(1.7, w / h + 0.25), h * 0.55 + Math.sin((i / 5) * TAU + turn - 1.57) * r] as const;
      for (let i = 0; i < 5; i++) {
        const a = hub(i);
        for (const jump of [1, 2]) {
          const b = hub((i + jump) % 5);
          line(c, a[0], a[1], b[0], b[1], colors[i]!, jump === 1 ? 0.3 : 0.12, jump === 1 ? 1.5 : 1);
          const u = mod(t * 0.3 + i * 0.37 + jump * 0.5, 1);
          c.fillStyle = `rgba(${colors[i]},0.85)`;
          diamond(c, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3.4);
          c.fill();
        }
        c.fillStyle = `rgba(${colors[i]},0.16)`;
        diamond(c, a[0], a[1], 27 + Math.sin(t * 2 + i) * 3);
        c.fill();
        c.strokeStyle = `rgba(${colors[i]},0.75)`;
        c.lineWidth = 1.6;
        diamond(c, a[0], a[1], 17);
        c.stroke();
      }
    },
  };
}

/** Match log: a level meter along the bottom that jumps when you scroll, under two rolling score lines. */
function meter(word?: string): Scene {
  let push = 0;
  return {
    glow: [RED, BLUE],
    word,
    draw({ c, w, h, t, y, v, px, near }) {
      push += (Math.abs(v) - push) * 0.14;
      for (let i = 1; i < 7; i++) line(c, 0, (h * i) / 7, w, (h * i) / 7, CREAM, 0.045);
      const wide = w < 700 ? 15 : 22;
      const count = Math.ceil(w / wide);
      for (let i = 0; i < count; i++) {
        const x = i * wide;
        const beat = (Math.sin(i * 0.42 + t * 1.5) + Math.sin(i * 0.17 - t * 1.05 + y * 0.006) + Math.sin(i * 0.9 + t * 2.3) * 0.5 + 2.6) / 5.1;
        const lift = near * clamp(1 - Math.abs(x - px) / 170, 0, 1) ** 2;
        const tall = h * beat * (0.2 + push * 0.42 + lift * 0.22);
        const blocks = Math.ceil(tall / 11);
        c.fillStyle = `rgba(${RED},${0.15 + push * 0.1 + lift * 0.14})`;
        for (let b = 0; b < blocks; b++) c.fillRect(x, h - b * 11 - 7, wide - 5, 7);
        c.fillStyle = `rgba(${i % 6 ? RED : CREAM},0.7)`;
        c.fillRect(x, h - blocks * 11 - 7, wide - 5, 2.4);
      }
      [RED, BLUE].forEach((color, k) => {
        const move = t * (26 + k * 13) + y * (0.6 + k * 0.4);
        const gap = 74;
        const first = Math.floor(move / gap);
        const level = (n: number) => h * (0.3 + k * 0.16) + wave(n * 1.7, k * 9) * h * 0.05;
        c.strokeStyle = `rgba(${color},0.45)`;
        c.lineWidth = 1.8;
        c.beginPath();
        for (let n = first - 1; n <= first + w / gap + 2; n++) c.lineTo(n * gap - move, level(n));
        c.stroke();
        c.fillStyle = `rgba(${color},0.85)`;
        for (let n = first - 1; n <= first + w / gap + 2; n++) {
          diamond(c, n * gap - move, level(n), 3.6);
          c.fill();
        }
      });
    },
  };
}

/** Upcoming: a radar waiting for a signal. Scrolling turns the dish. */
function radar(word?: string): Scene {
  const blips = list(16, () => ({ a: rnd(0, TAU), d: rnd(0.12, 0.95) }));
  return {
    glow: [AMBER, RED],
    word,
    draw({ c, w, h, t, y, px, py, near }) {
      const x = w * (w < 700 ? 0.5 : 0.7) + (px - w / 2) * 0.05 * near;
      const cy = h * 0.58 + (py - h / 2) * 0.05 * near;
      const r = Math.max(w, h) * 0.62;
      const angle = t * 0.55 + y * 0.0042;
      for (let i = 1; i <= 7; i++) ring(c, x, cy, (r * i) / 7, i % 3 ? CREAM : AMBER, i % 3 ? 0.08 : 0.22);
      for (let i = 0; i < 3; i++) {
        const k = mod(t * 0.13 + i / 3, 1);
        ring(c, x, cy, r * k, AMBER, (1 - k) * 0.4, 1.6);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        line(c, x + Math.cos(a) * r * 0.05, cy + Math.sin(a) * r * 0.05, x + Math.cos(a) * r, cy + Math.sin(a) * r, CREAM, 0.05);
      }
      if (c.createConicGradient) {
        const beam = c.createConicGradient(angle - 1, x, cy);
        beam.addColorStop(0, `rgba(${AMBER},0)`);
        beam.addColorStop(1 / TAU, `rgba(${AMBER},0.2)`);
        beam.addColorStop(1 / TAU + 0.001, `rgba(${AMBER},0)`);
        c.fillStyle = beam;
        c.beginPath();
        c.moveTo(x, cy);
        c.arc(x, cy, r, angle - 1, angle);
        c.fill();
      }
      line(c, x, cy, x + Math.cos(angle) * r, cy + Math.sin(angle) * r, AMBER, 0.65, 1.6);
      for (const blip of blips) {
        const since = mod(angle - blip.a, TAU) / TAU;
        const bx = x + Math.cos(blip.a) * blip.d * r;
        const by = cy + Math.sin(blip.a) * blip.d * r;
        c.fillStyle = `rgba(${RED},${(1 - since) ** 2 * 0.95 + 0.06})`;
        diamond(c, bx, by, 5);
        c.fill();
        ring(c, bx, by, 6 + since * 60, RED, (1 - since) ** 4 * 0.6, 1.2);
      }
    },
  };
}

/** Catalog, bundles, ranks and cards: cut crystals drifting at different depths and turning as you scroll. */
function crystals(word?: string): Scene {
  const stones = list(17, (i) => ({ x: (i + rnd(0.1, 0.9)) / 17, y: Math.random(), z: rnd(0.25, 1), spin: rnd(-1, 1), tilt: rnd(-0.5, 0.5), color: [VIOLET, RED, TEAL, AMBER, CREAM][i % 5]! })).sort((a, b) => a.z - b.z);
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0]] as const;
  return {
    glow: [VIOLET, RED],
    word,
    draw({ c, w, h, t, y, v, px, py, near }) {
      for (const stone of w < 700 ? stones.filter((_, i) => i % 2 === 0) : stones) {
        const size = (24 + stone.z * 78) * (w < 700 ? 0.8 : 1);
        let x = stone.x * w + (px - w / 2) * near * stone.z * -0.07;
        let cy = mod(stone.y * (h + 320) + Math.sin(t * 0.4 + stone.spin * 9) * 14 - y * (0.1 + stone.z * 0.38), h + 320) - 160;
        const gap = Math.hypot(x - px, cy - py);
        if (near > 0.02 && gap < 240) {
          x += ((x - px) / (gap || 1)) * (1 - gap / 240) * 60 * near;
          cy += ((cy - py) / (gap || 1)) * (1 - gap / 240) * 60 * near;
        }
        const turn = t * 0.35 * stone.spin + y * 0.0045 * (stone.spin < 0 ? -1 : 1) + v * 0.8;
        const lean = stone.tilt + v * 0.5;
        const place = (dx: number, dy: number) => [x + dx * Math.cos(lean) - dy * Math.sin(lean), cy + dx * Math.sin(lean) + dy * Math.cos(lean)] as const;
        const belt = list(4, (i) => {
          const a = turn + (i / 4) * TAU;
          return { p: place(Math.cos(a) * size * 0.55, Math.sin(a) * size * 0.15), front: Math.sin(a) };
        });
        const tips = [place(0, -size), place(0, size * 0.8)];
        const strength = 0.14 + stone.z * 0.42;
        for (const [i, j] of edges) {
          const a = belt[i]!;
          const b = belt[j]!;
          const facing = (a.front + b.front) / 2;
          for (const tip of tips) {
            c.beginPath();
            c.moveTo(a.p[0], a.p[1]);
            c.lineTo(b.p[0], b.p[1]);
            c.lineTo(tip[0], tip[1]);
            c.closePath();
            c.fillStyle = `rgba(${stone.color},${facing > 0 ? 0.05 + (i % 2) * 0.07 : 0.02})`;
            c.fill();
            c.strokeStyle = `rgba(${stone.color},${facing > 0 ? strength : strength * 0.3})`;
            c.lineWidth = facing > 0 ? 1.2 : 0.8;
            c.stroke();
          }
        }
      }
    },
  };
}

/** Account, sign-in and legal pages: a shield of hexagons that lights up around you and as you scroll. */
function shield(word?: string): Scene {
  return {
    glow: [RED, BLUE],
    word,
    draw({ c, w, h, t, y, v, px, py, near }) {
      const r = w < 700 ? 27 : 38;
      const stepX = r * 1.732;
      const stepY = r * 1.5;
      const move = mod(y * 0.16, stepY * 2);
      for (let row = -1; row * stepY < h + stepY * 3; row++) {
        for (let col = -1; col * stepX < w + stepX; col++) {
          const x = col * stepX + (row % 2 ? stepX / 2 : 0);
          const cy = row * stepY - move;
          const band = Math.max(0, Math.sin(x * 0.0042 + cy * 0.0058 - t * 0.7 - y * 0.003)) ** 7;
          const lit = near * clamp(1 - Math.hypot(x - px, cy - py) / 210, 0, 1) ** 1.6;
          const glow = band * (0.34 + Math.abs(v) * 0.5) + lit * 0.9;
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + Math.PI / 6;
            c.lineTo(x + Math.cos(a) * (r - 2.5), cy + Math.sin(a) * (r - 2.5));
          }
          c.closePath();
          if (glow > 0.03) {
            c.fillStyle = `rgba(${RED},${glow * 0.2})`;
            c.fill();
          }
          c.strokeStyle = glow > 0.03 ? `rgba(${RED},${0.07 + glow * 0.6})` : `rgba(${CREAM},0.05)`;
          c.lineWidth = 1;
          c.stroke();
        }
      }
    },
  };
}

/** Reads the colours an agent page sets for itself. */
function agentColors(): Rgb[] {
  const from = document.querySelector('main article');
  if (!from) return [RED, VIOLET];
  const style = getComputedStyle(from);
  return ['--accent', '--g1', '--g2']
    .map((name) => style.getPropertyValue(name).trim())
    .filter((value) => /^#[0-9a-f]{6}$/i.test(value))
    .map((value) => {
      const parts = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
      // Very dark colours would vanish on the dark page.
      const lift = Math.max(1, 150 / Math.max(1, ...parts));
      return parts.map((part) => Math.min(255, Math.round(part * lift))).join(',');
    });
}

function sceneFor(path: string): Scene {
  const [first = '', second = '', third] = path.split('/').filter(Boolean);
  if (!first) return rush();
  if (first === 'lineups') return throws(second && second !== 'global' ? undefined : second ? 'Global' : 'Lineups');
  if (first === 'tools') return squad('Team five');
  if (first === 'performance') return meter('Stats');
  if (first === 'upcoming') return radar('Soon');
  if (first === 'catalog') {
    if (second === 'agents') return third ? ribbons([...agentColors(), RED].slice(0, 3)) : ribbons([RED, AMBER, VIOLET, TEAL], 'Agents');
    if (second === 'maps') return terrain(third ? undefined : 'Maps');
    if (second === 'weapons') return tracers(third ? undefined : 'Arsenal');
    return crystals(third ? undefined : 'Collect');
  }
  return shield();
}

/** Things that slide against the scroll: data-depth is how far, as a share of the scroll distance. */
function parallax() {
  const items = [...document.querySelectorAll<HTMLElement>('[data-depth]')].map((element) => ({ element, by: Number(element.dataset.depth) || 0, side: element.dataset.side === 'x' }));
  return (y: number, h: number) => {
    if (y > h * 1.6) return;
    for (const { element, by, side } of items) element.style.translate = side ? `${(y * by).toFixed(1)}px 0` : `0 ${(y * by).toFixed(1)}px`;
  };
}

export type Backdrop = { show: (path: string) => void; stop: () => void };

export function startBackdrop(canvas: HTMLCanvasElement, still: boolean): Backdrop {
  const c = canvas.getContext('2d')!;
  const f: Frame = { c, w: 1, h: 1, t: 0, dt: 0, y: window.scrollY, v: 0, px: 0, py: 0, near: 0 };
  let scene = shield();
  let move = parallax();
  let ratio = 1;
  let best = Math.min(window.devicePixelRatio || 1, 1.5);
  let bursts: { x: number; y: number; at: number; spin: number }[] = [];
  let wordArt: HTMLCanvasElement | null = null;
  let wordFor = '';
  let targetX = 0;
  let targetY = 0;
  let presence = 0;
  let lastInput = 0;
  let lastY = window.scrollY;
  let lastTime = 0;
  let raf = 0;
  let wait = 0;
  let lag = 0;
  let half = false;
  let shown = 0;

  const glows = new Map<Rgb, HTMLCanvasElement>();
  const glow = (color: Rgb, strength = 0.3) => {
    let art = glows.get(color);
    if (!art) {
      art = document.createElement('canvas');
      art.width = art.height = 128;
      const g = art.getContext('2d')!;
      const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      fill.addColorStop(0, `rgba(${color},${strength})`);
      fill.addColorStop(0.5, `rgba(${color},${strength * 0.3})`);
      fill.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = fill;
      g.fillRect(0, 0, 128, 128);
      glows.set(color, art);
    }
    return art;
  };

  const size = (force = false) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (!force && w === f.w && h === f.h && ratio === best)) return;
    f.w = w;
    f.h = h;
    ratio = best;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    wordFor = '';
  };

  /** The section's name, huge and in outline, sliding sideways as you scroll. */
  const drawWord = () => {
    if (!scene.word) return;
    const tall = Math.round(clamp(f.w * 0.3, 150, 440));
    const key = `${scene.word}${tall}`;
    if (wordFor !== key) {
      wordFor = key;
      wordArt = null;
      const word = scene.word.toUpperCase();
      void document.fonts.load('700 100px "Barlow Condensed"').then(() => {
        if (wordFor !== key) return;
        const art = document.createElement('canvas');
        const g = art.getContext('2d')!;
        const font = `700 ${tall}px "Barlow Condensed", sans-serif`;
        g.font = font;
        art.width = Math.ceil(g.measureText(word).width + tall * 0.55);
        art.height = Math.ceil(tall * 1.05);
        g.font = font;
        g.textBaseline = 'middle';
        g.lineWidth = 1.6;
        g.strokeStyle = `rgba(${CREAM},0.13)`;
        g.strokeText(word, 4, art.height / 2);
        wordArt = art;
        if (still) paint();
      });
    }
    if (!wordArt) return;
    const wide = wordArt.width;
    for (let x = -mod(f.y * 0.55 + f.t * 9, wide); x < f.w; x += wide) c.drawImage(wordArt, x, f.h * 0.66 - wordArt.height / 2);
  };

  const paint = () => {
    c.fillStyle = BASE;
    c.fillRect(0, 0, f.w, f.h);
    const spread = Math.max(f.w, f.h) * 1.15;
    const lean = Math.sin(f.y * 0.0011);
    const [one, two] = scene.glow;
    c.drawImage(glow(one), f.w * (0.12 + lean * 0.14) - spread / 2, f.h * 0.16 - spread / 2 + Math.cos(f.y * 0.0009) * f.h * 0.12, spread, spread);
    c.drawImage(glow(two), f.w * (0.92 - lean * 0.2) - spread / 2, f.h * 0.86 - spread / 2 - Math.sin(f.y * 0.0013) * f.h * 0.14, spread, spread);
    drawWord();
    scene.draw(f);
    // A soft shadow under the page title keeps the intro text easy to read.
    const calm = clamp(1 - f.y / (f.h * 0.5), 0, 1);
    if (calm && scene.word) {
      c.globalAlpha = calm;
      c.drawImage(glow('9,13,18', 0.95), f.w * -0.32, f.h * -0.3, f.w * (f.w < 700 ? 1.7 : 1.05), f.h * 1.02);
      c.globalAlpha = 1;
    }
    bursts = bursts.filter((burst) => {
      const k = (f.t - burst.at) / 0.8;
      if (k > 1 || k < 0) return false;
      const out = 1 - (1 - k) ** 3;
      ring(c, burst.x, burst.y, out * 150, one, (1 - k) * 0.7, 2.4 * (1 - k) + 0.4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + burst.spin;
        const far = out * (i % 2 ? 170 : 110);
        c.fillStyle = `rgba(${i % 3 ? one : CREAM},${1 - k})`;
        diamond(c, burst.x + Math.cos(a) * far, burst.y + Math.sin(a) * far, 6 * (1 - k));
        c.fill();
      }
      return true;
    });
  };

  const frame = (now: number) => {
    raf = 0;
    // The welcome page covers everything, so rest until it opens up.
    const welcome = document.getElementById('welcome') as HTMLDialogElement | null;
    if (welcome?.open && document.documentElement.dataset.welcome === undefined) {
      lastTime = 0;
      wait = window.setTimeout(run, 200);
      return;
    }
    const y = window.scrollY;
    const idle = now - lastInput > 900 && y === lastY && Math.abs(f.v) < 0.01 && !bursts.length;
    // Half speed while nothing is happening, to go easy on batteries, and slower still on a struggling device.
    const gap = idle && half ? 90 : idle || half ? 30 : 0;
    if (now - lastTime < gap) return run();
    const late = lastTime ? (now - lastTime - (gap ? gap + 4 : 17)) / 1000 : 0;
    const dt = lastTime ? Math.min(gap > 30 ? 0.11 : 0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    const speed = clamp((y - lastY) / dt / 2600, -1, 1);
    lastY = y;
    f.dt = dt;
    f.t += dt;
    f.v += (speed - f.v) * Math.min(1, dt * 11);
    if (Math.abs(f.v) < 0.001) f.v = 0;
    f.y += (y - f.y) * Math.min(1, dt * 14);
    f.near += (presence - f.near) * Math.min(1, dt * 5);
    f.px += (targetX - f.px) * Math.min(1, dt * 9);
    f.py += (targetY - f.py) * Math.min(1, dt * 9);
    paint();
    move(f.y, f.h);
    // Slow device: draw fewer pixels first, then fewer frames.
    lag += (clamp(late, 0, 0.1) - lag) * 0.08;
    if (++shown > 24 && lag > 0.008 && !half) {
      shown = 0;
      if (best > 0.75) best = Math.max(0.75, best - 0.35);
      else {
        half = true;
        document.documentElement.dataset.glass = 'lite';
      }
      size(true);
    }
    run();
  };
  const run = () => {
    if (!raf && !document.hidden && !still) raf = requestAnimationFrame(frame);
  };

  const point = (x: number, y: number) => {
    if (presence < 0.05 && f.near < 0.05) [f.px, f.py] = [x, y];
    targetX = x;
    targetY = y;
    presence = 1;
    lastInput = performance.now();
  };
  const onMove = (event: PointerEvent) => point(event.clientX, event.clientY);
  const onTouch = (event: TouchEvent) => event.touches[0] && point(event.touches[0].clientX, event.touches[0].clientY);
  const onLeave = () => (presence = 0);
  const onTap = (event: MouseEvent) => {
    if (bursts.length < 6) bursts.push({ x: event.clientX, y: event.clientY, at: f.t, spin: Math.random() });
    lastInput = performance.now();
  };
  const onResize = () => {
    size();
    if (still) paint();
  };
  const onHide = () => {
    lastTime = 0;
    lastY = window.scrollY;
    run();
  };
  window.addEventListener('resize', onResize);
  if (!still) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('click', onTap, { passive: true });
    document.addEventListener('visibilitychange', onHide);
  }
  size(true);

  return {
    show(path) {
      scene = sceneFor(path);
      move = parallax();
      f.t = 12;
      size();
      paint();
      canvas.dataset.on = '';
      run();
    },
    stop() {
      cancelAnimationFrame(raf);
      window.clearTimeout(wait);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('click', onTap);
      document.removeEventListener('visibilitychange', onHide);
    },
  };
}
