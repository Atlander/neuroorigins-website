/**
 * Morphologies — every form the organism can take.
 * Each generator returns a position buffer and a "flow" buffer: a short
 * vector along which a particle streams, so filaments appear to carry signal.
 * All generators are seeded, so the organism looks the same on every visit.
 */

export interface Shape {
  pos: Float32Array;
  vel: Float32Array;
}

export type ShapeName =
  | "dust"
  | "thomas"
  | "dendrite"
  | "manifold"
  | "circuit"
  | "construct"
  | "bloom"
  | "halvorsen"
  | "aizawa"
  | "horizon"
  | "iris";

type Rnd = () => number;
type V3 = [number, number, number];

const TAU = Math.PI * 2;

export function rng(seed: number): Rnd {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** cheap gaussian-ish, sd ≈ 0.5 */
const g = (r: Rnd) => r() + r() + r() - 1.5;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const alloc = (n: number): Shape => ({
  pos: new Float32Array(n * 3),
  vel: new Float32Array(n * 3),
});

function put(s: Shape, i: number, p: V3, v: V3) {
  const k = i * 3;
  s.pos[k] = p[0];
  s.pos[k + 1] = p[1];
  s.pos[k + 2] = p[2];
  s.vel[k] = v[0];
  s.vel[k + 1] = v[1];
  s.vel[k + 2] = v[2];
}

/** Normalise a cloud so its RMS radius equals `rms`. */
function fit(s: Shape, rms: number, recenter = true): Shape {
  const { pos, vel } = s;
  const n = pos.length / 3;
  let cx = 0,
    cy = 0,
    cz = 0;
  if (recenter) {
    for (let i = 0; i < n; i++) {
      cx += pos[i * 3];
      cy += pos[i * 3 + 1];
      cz += pos[i * 3 + 2];
    }
    cx /= n;
    cy /= n;
    cz /= n;
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3] - cx,
      y = pos[i * 3 + 1] - cy,
      z = pos[i * 3 + 2] - cz;
    sum += x * x + y * y + z * z;
  }
  const k = rms / Math.sqrt(sum / n || 1);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (pos[i * 3] - cx) * k;
    pos[i * 3 + 1] = (pos[i * 3 + 1] - cy) * k;
    pos[i * 3 + 2] = (pos[i * 3 + 2] - cz) * k;
    vel[i * 3] *= k;
    vel[i * 3 + 1] *= k;
    vel[i * 3 + 2] *= k;
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Strange attractors — order emerging from three coupled equations    */
/* ------------------------------------------------------------------ */

type Deriv = (x: number, y: number, z: number, o: Float64Array) => void;

interface AttractorOpts {
  h: number;
  sub: number;
  burn: number;
  /** extra random burn-in per trajectory, so each one lands somewhere new */
  burnVar: number;
  per: number;
  init: (r: Rnd) => V3;
  flow: number;
  jitter: number;
  limit: number;
  rms: number;
  seed: number;
}

function attractor(n: number, f: Deriv, o: AttractorOpts): Shape {
  const r = rng(o.seed);
  const s = alloc(n);
  const k1 = new Float64Array(3),
    k2 = new Float64Array(3),
    k3 = new Float64Array(3),
    k4 = new Float64Array(3);
  let x = 0,
    y = 0,
    z = 0;
  const h = o.h;
  const step = () => {
    f(x, y, z, k1);
    f(x + (k1[0] * h) / 2, y + (k1[1] * h) / 2, z + (k1[2] * h) / 2, k2);
    f(x + (k2[0] * h) / 2, y + (k2[1] * h) / 2, z + (k2[2] * h) / 2, k3);
    f(x + k3[0] * h, y + k3[1] * h, z + k3[2] * h, k4);
    x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    z += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
  };
  const bad = () =>
    !(Math.abs(x) < o.limit && Math.abs(y) < o.limit && Math.abs(z) < o.limit);
  const seedTrajectory = () => {
    for (let tries = 0; tries < 8; tries++) {
      [x, y, z] = o.init(r);
      let ok = true;
      const burn = o.burn + Math.floor(r() * o.burnVar);
      for (let b = 0; b < burn; b++) {
        step();
        if (bad()) {
          ok = false;
          break;
        }
      }
      if (ok) return;
    }
    [x, y, z] = o.init(r);
  };

  let i = 0;
  const L = h * o.sub * o.flow;
  while (i < n) {
    seedTrajectory();
    for (let j = 0; j < o.per && i < n; j++, i++) {
      for (let q = 0; q < o.sub; q++) step();
      if (bad()) seedTrajectory();
      f(x, y, z, k1);
      put(
        s,
        i,
        [x + g(r) * o.jitter, y + g(r) * o.jitter, z + g(r) * o.jitter],
        [k1[0] * L, k1[1] * L, k1[2] * L]
      );
    }
  }
  return fit(s, o.rms);
}

const thomas = (n: number) => {
  const B = 0.18;
  return attractor(
    n,
    (x, y, z, o) => {
      o[0] = Math.sin(y) - B * x;
      o[1] = Math.sin(z) - B * y;
      o[2] = Math.sin(x) - B * z;
    },
    {
      h: 0.05,
      sub: 1,
      burn: 600,
      burnVar: 3000,
      per: 520,
      init: (r) => [(r() - 0.5) * 6, (r() - 0.5) * 6, (r() - 0.5) * 6],
      flow: 9,
      jitter: 0.014,
      limit: 60,
      rms: 0.86,
      seed: 11,
    }
  );
};

const halvorsen = (n: number) => {
  const A = 1.4;
  return attractor(
    n,
    (x, y, z, o) => {
      o[0] = -A * x - 4 * y - 4 * z - y * y;
      o[1] = -A * y - 4 * z - 4 * x - z * z;
      o[2] = -A * z - 4 * x - 4 * y - x * x;
    },
    {
      h: 0.004,
      sub: 2,
      burn: 1500,
      burnVar: 30000,
      per: 520,
      init: (r) => [-1.48 + g(r) * 0.3, -1.51 + g(r) * 0.3, 2.04 + g(r) * 0.3],
      flow: 9,
      jitter: 0.035,
      limit: 40,
      rms: 0.84,
      seed: 17,
    }
  );
};

const aizawa = (n: number) => {
  const a = 0.95,
    b = 0.7,
    c = 0.6,
    d = 3.5,
    e = 0.25,
    f = 0.1;
  return attractor(
    n,
    (x, y, z, o) => {
      o[0] = (z - b) * x - d * y;
      o[1] = d * x + (z - b) * y;
      o[2] = c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x;
    },
    {
      h: 0.01,
      sub: 1,
      burn: 800,
      burnVar: 9000,
      per: 520,
      init: (r) => [0.1 + g(r) * 0.05, g(r) * 0.05, g(r) * 0.05],
      flow: 9,
      jitter: 0.006,
      limit: 20,
      rms: 0.8,
      seed: 19,
    }
  );
};

/* ------------------------------------------------------------------ */
/* Dendrite — a neuron grown one decision at a time                    */
/* ------------------------------------------------------------------ */

function dendrite(n: number): Shape {
  const r = rng(29);
  const s = alloc(n);
  const nodes: number[] = [];
  const ds = 0.034;
  const MAX = 26000 * 7;

  const grow = (
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    len: number,
    thick: number,
    depth: number
  ) => {
    const steps = Math.floor(len / ds);
    for (let i = 0; i < steps && nodes.length < MAX; i++) {
      dx += (r() - 0.5) * 0.36;
      dy += (r() - 0.5) * 0.36;
      dz += (r() - 0.5) * 0.36;
      const rad = Math.hypot(x, y, z) + 1e-4;
      dx += (x / rad) * 0.05;
      dy += (y / rad) * 0.05;
      dz += (z / rad) * 0.05;
      const l = Math.hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      x += dx * ds;
      y += dy * ds;
      z += dz * ds;
      nodes.push(x, y, z, dx, dy, dz, thick);
      thick *= 0.992;
      if (depth < 5 && i > 3 && r() < 0.058 - depth * 0.005) {
        let bx = dx + (r() - 0.5) * 1.7,
          by = dy + (r() - 0.5) * 1.7,
          bz = dz + (r() - 0.5) * 1.7;
        const bl = Math.hypot(bx, by, bz) || 1;
        bx /= bl;
        by /= bl;
        bz /= bl;
        grow(x, y, z, bx, by, bz, (len - i * ds) * (0.55 + r() * 0.45), thick * 0.74, depth + 1);
      }
    }
  };

  for (let p = 0; p < 8; p++) {
    const u = r() * 2 - 1;
    const a = r() * TAU;
    const q = Math.sqrt(1 - u * u);
    grow(0, 0, 0, q * Math.cos(a), u * 0.8, q * Math.sin(a), 1.4 + r() * 0.9, 1, 0);
  }
  // one long axon
  grow(0, 0, 0, 0.25, -0.95, 0.12, 2.5, 0.85, 3);

  const count = nodes.length / 7;
  for (let i = 0; i < n; i++) {
    if (r() < 0.06) {
      const x = g(r) * 0.075,
        y = g(r) * 0.075,
        z = g(r) * 0.075;
      put(s, i, [x, y, z], [x * 0.6, y * 0.6, z * 0.6]);
      continue;
    }
    const j = Math.floor(r() * count) * 7;
    const t = r();
    const th = nodes[j + 6];
    const jit = 0.0035 + 0.02 * th * th;
    put(
      s,
      i,
      [
        nodes[j] + nodes[j + 3] * ds * t + g(r) * jit,
        nodes[j + 1] + nodes[j + 4] * ds * t + g(r) * jit,
        nodes[j + 2] + nodes[j + 5] * ds * t + g(r) * jit,
      ],
      [nodes[j + 3] * 0.13, nodes[j + 4] * 0.13, nodes[j + 5] * 0.13]
    );
  }
  return fit(s, 0.84, true);
}

/* ------------------------------------------------------------------ */
/* Manifold — a woven, folded surface                                  */
/* ------------------------------------------------------------------ */

function manifold(n: number): Shape {
  const r = rng(37);
  const s = alloc(n);
  const L = 74;
  const a: V3 = [0, 0, 0],
    b: V3 = [0, 0, 0];
  const P = (u: number, v: number, o: V3) => {
    const x = u * 1.55;
    const z0 = v * 1.2;
    const y0 =
      0.4 * Math.sin(1.9 * u + 0.6) * Math.cos(1.5 * v - 0.3) +
      0.2 * Math.sin(3.3 * v + 1.7 * u) +
      0.1 * Math.cos(4.3 * u - 2.4 * v);
    const ang = u * 0.95;
    const c = Math.cos(ang),
      sn = Math.sin(ang);
    o[0] = x;
    o[1] = y0 * c - z0 * sn;
    o[2] = y0 * sn + z0 * c;
  };
  for (let i = 0; i < n; i++) {
    let u: number, v: number, du = 0, dv = 0, dir = 1;
    if (r() < 0.2) {
      const line = Math.floor(r() * 15);
      v = (line / 14) * 2 - 1;
      u = r() * 2 - 1;
      du = 0.01;
      dir = line % 2 ? 1 : -1;
    } else {
      const line = Math.floor(r() * L);
      u = (line / (L - 1)) * 2 - 1;
      v = r() * 2 - 1;
      dv = 0.01;
      dir = line % 2 ? 1 : -1;
    }
    P(u, v, a);
    P(u + du, v + dv, b);
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = (Math.hypot(dx, dy, dz) || 1) / (0.17 * dir);
    put(s, i, [a[0] + g(r) * 0.004, a[1] + g(r) * 0.004, a[2] + g(r) * 0.004], [dx / l, dy / l, dz / l]);
  }
  return fit(s, 0.88);
}

/* ------------------------------------------------------------------ */
/* Circuit — a (2,5) torus knot cable that never stops running          */
/* ------------------------------------------------------------------ */

function circuit(n: number): Shape {
  const r = rng(43);
  const s = alloc(n);
  const P = 2,
    Q = 5,
    R = 1,
    rr = 0.44,
    STR = 11;
  const K = (t: number): V3 => {
    const w = R + rr * Math.cos(Q * t);
    return [w * Math.cos(P * t), w * Math.sin(P * t), rr * Math.sin(Q * t)];
  };
  for (let i = 0; i < n; i++) {
    if (r() < 0.1) {
      // counter-rotating outer orbit
      const a = r() * TAU;
      const w = 1.78 + g(r) * 0.01;
      const tilt = 0;
      const x = Math.cos(a) * w,
        y0 = Math.sin(a) * w;
      put(
        s,
        i,
        [x, y0 * Math.cos(tilt), y0 * Math.sin(tilt) + g(r) * 0.01],
        [Math.sin(a) * 0.3, -Math.cos(a) * 0.3 * Math.cos(tilt), -Math.cos(a) * 0.3 * Math.sin(tilt)]
      );
      continue;
    }
    const t = r() * TAU;
    const p = K(t);
    const p2 = K(t + 0.002);
    let tx = p2[0] - p[0],
      ty = p2[1] - p[1],
      tz = p2[2] - p[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    // tube normal: away from the torus centre-circle
    let nx = p[0] - R * Math.cos(P * t),
      ny = p[1] - R * Math.sin(P * t),
      nz = p[2];
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    const bx = ty * nz - tz * ny,
      by = tz * nx - tx * nz,
      bz = tx * ny - ty * nx;
    const strand = Math.floor(r() * STR);
    const phi = (strand / STR) * TAU + t * 3;
    const off = 0.075;
    const c = Math.cos(phi) * off,
      sn = Math.sin(phi) * off;
    put(
      s,
      i,
      [
        p[0] + nx * c + bx * sn + g(r) * 0.004,
        p[1] + ny * c + by * sn + g(r) * 0.004,
        p[2] + nz * c + bz * sn + g(r) * 0.004,
      ],
      [tx * 0.24, ty * 0.24, tz * 0.24]
    );
  }
  return fit(s, 0.9, false);
}

/* ------------------------------------------------------------------ */
/* Construct — nested polyhedra, a lattice for building new things     */
/* ------------------------------------------------------------------ */

function construct(n: number): Shape {
  const r = rng(47);
  const s = alloc(n);
  const PHI = (1 + Math.sqrt(5)) / 2;
  const norm = (v: V3): V3 => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const sc = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
  const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

  const ico: V3[] = [];
  for (const a of [-1, 1])
    for (const b of [-PHI, PHI]) {
      ico.push(norm([0, a, b]), norm([a, b, 0]), norm([b, 0, a]));
    }
  const adj = (i: number, j: number) => dist(ico[i], ico[j]) < 1.1;
  const E: [number, number][] = [];
  const F: [number, number, number][] = [];
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++) {
      if (!adj(i, j)) continue;
      E.push([i, j]);
      for (let k = j + 1; k < 12; k++) if (adj(i, k) && adj(j, k)) F.push([i, j, k]);
    }

  const segs: number[] = [];
  const seg = (a: V3, b: V3) => segs.push(a[0], a[1], a[2], b[0], b[1], b[2]);

  const outer = ico.map((v) => sc(v, 1.3));
  E.forEach(([i, j]) => seg(outer[i], outer[j]));
  F.forEach(([i, j, k]) => {
    const a = mid(outer[i], outer[j]),
      b = mid(outer[j], outer[k]),
      c = mid(outer[k], outer[i]);
    seg(a, b);
    seg(b, c);
    seg(c, a);
  });
  const rot = (v: V3): V3 => {
    const cy = Math.cos(0.6283),
      sy = Math.sin(0.6283);
    const x = v[0] * cy + v[2] * sy,
      z = -v[0] * sy + v[2] * cy,
      y = v[1];
    const cx = Math.cos(0.5536),
      sx = Math.sin(0.5536);
    return [x, y * cx - z * sx, y * sx + z * cx];
  };
  const middle = ico.map((v) => sc(rot(v), 0.72));
  E.forEach(([i, j]) => seg(middle[i], middle[j]));
  const octa: V3[] = (
    [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ] as V3[]
  ).map((v) => sc(v, 0.3));
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++) if (dist(octa[i], octa[j]) < 0.5) seg(octa[i], octa[j]);
  const nearest = (p: V3, list: V3[]) =>
    list.reduce((best, q) => (dist(p, q) < dist(p, best) ? q : best), list[0]);
  outer.forEach((p) => seg(p, nearest(p, middle)));
  octa.forEach((p) => seg(p, nearest(p, middle)));
  const nodes: V3[] = [...outer, ...middle, ...octa];

  const m = segs.length / 6;
  const cum = new Float32Array(m);
  let total = 0;
  for (let k = 0; k < m; k++) {
    total += Math.hypot(
      segs[k * 6 + 3] - segs[k * 6],
      segs[k * 6 + 4] - segs[k * 6 + 1],
      segs[k * 6 + 5] - segs[k * 6 + 2]
    );
    cum[k] = total;
  }
  for (let i = 0; i < n; i++) {
    if (r() < 0.07) {
      const p = nodes[Math.floor(r() * nodes.length)];
      put(s, i, [p[0] + g(r) * 0.018, p[1] + g(r) * 0.018, p[2] + g(r) * 0.018], [g(r) * 0.03, g(r) * 0.03, g(r) * 0.03]);
      continue;
    }
    const t = r() * total;
    let lo = 0,
      hi = m - 1;
    while (lo < hi) {
      const md = (lo + hi) >> 1;
      if (cum[md] < t) lo = md + 1;
      else hi = md;
    }
    const k = lo * 6;
    const u = r();
    const dx = segs[k + 3] - segs[k],
      dy = segs[k + 4] - segs[k + 1],
      dz = segs[k + 5] - segs[k + 2];
    const l = (Math.hypot(dx, dy, dz) || 1) / (lo % 2 ? 0.15 : -0.15);
    put(
      s,
      i,
      [segs[k] + dx * u + g(r) * 0.003, segs[k + 1] + dy * u + g(r) * 0.003, segs[k + 2] + dz * u + g(r) * 0.003],
      [dx / l, dy / l, dz / l]
    );
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Bloom — golden-angle growth, the oldest compounding pattern         */
/* ------------------------------------------------------------------ */

function bloom(n: number): Shape {
  const r = rng(53);
  const s = alloc(n);
  const M = 420;
  const GA = 2.399963229728653;
  const B: V3 = [0, -0.78, 0];
  for (let i = 0; i < n; i++) {
    const q = r();
    if (q < 0.06) {
      // the stem everything grows from
      const t = r();
      const bend = t * t * 0.3;
      put(s, i, [bend + g(r) * 0.01, -0.78 - t, g(r) * 0.01 - bend * 0.25], [-0.04 * t, 0.17, 0]);
      continue;
    }
    const k = Math.floor(r() * M);
    const fr = (k + 0.5) / M;
    const ang = k * GA;
    const rad = Math.sqrt(fr) * 1.2;
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    const T: V3 = [ca * rad, -0.25 + 0.5 * rad * rad, sa * rad];
    if (q < 0.4) {
      // seed head: each seed sits 137.5° from the last
      put(s, i, [T[0] + g(r) * 0.016, T[1] + g(r) * 0.016, T[2] + g(r) * 0.016], [g(r) * 0.03, g(r) * 0.03, g(r) * 0.03]);
      continue;
    }
    // fibre: a quadratic curve from the stem to its seed
    const t = Math.pow(r(), 0.8);
    const C: V3 = [ca * rad * 0.2, -0.2, sa * rad * 0.2];
    const u = 1 - t;
    const px = u * u * B[0] + 2 * u * t * C[0] + t * t * T[0],
      py = u * u * B[1] + 2 * u * t * C[1] + t * t * T[1],
      pz = u * u * B[2] + 2 * u * t * C[2] + t * t * T[2];
    let dx = 2 * u * (C[0] - B[0]) + 2 * t * (T[0] - C[0]),
      dy = 2 * u * (C[1] - B[1]) + 2 * t * (T[1] - C[1]),
      dz = 2 * u * (C[2] - B[2]) + 2 * t * (T[2] - C[2]);
    const dl = (Math.hypot(dx, dy, dz) || 1) / 0.15;
    dx /= dl;
    dy /= dl;
    dz /= dl;
    put(s, i, [px + g(r) * 0.003, py + g(r) * 0.003, pz + g(r) * 0.003], [dx, dy, dz]);
  }
  return fit(s, 0.88);
}

/* ------------------------------------------------------------------ */
/* Horizon — a landscape running toward the viewer, and a rising disc  */
/* ------------------------------------------------------------------ */

function horizon(n: number): Shape {
  const r = rng(67);
  const s = alloc(n);
  const L = 84;
  const H = (x: number, z: number) => {
    const far = smooth(2, -8, z);
    const side = smooth(0.4, 4.5, Math.abs(x));
    const amp = 0.05 + 1.25 * side * (0.35 + 0.65 * far);
    return (
      -0.8 +
      amp *
        (0.55 + 0.45 * Math.sin(x * 1.35 + z * 0.45 + 1.2)) *
        (0.5 + 0.5 * Math.sin(z * 0.85 + Math.sin(x * 0.7) * 1.6)) +
      0.03 * Math.sin(x * 5 + z * 3.1)
    );
  };
  for (let i = 0; i < n; i++) {
    const q = r();
    if (q < 0.1) {
      put(s, i, [(r() - 0.5) * 14, 0.5 + Math.pow(r(), 1.5) * 4.2, -9 + r() * 8], [g(r) * 0.03, g(r) * 0.03, 0]);
    } else if (q < 0.24) {
      const a = r() * TAU;
      const w = q < 0.18 ? 1 + g(r) * 0.01 : Math.sqrt(r());
      put(s, i, [Math.cos(a) * w, -0.12 + Math.sin(a) * w, -9.2], [-Math.sin(a) * 0.22, Math.cos(a) * 0.22, 0]);
    } else {
      const line = Math.floor(r() * L);
      const x = ((line / (L - 1)) * 2 - 1) * 5.2;
      const z = -9 + Math.pow(r(), 0.8) * 12.5;
      const y = H(x, z);
      const dy = H(x, z + 0.05) - y;
      put(s, i, [x, y, z], [0, (dy / 0.05) * 0.5, 0.5]);
    }
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Iris — a ring and its corona. The brand mark, resolved.             */
/* ------------------------------------------------------------------ */

function iris(n: number): Shape {
  const r = rng(79);
  const s = alloc(n);
  const K = 640;
  const lens = new Float32Array(K),
    offs = new Float32Array(K),
    curl = new Float32Array(K);
  for (let k = 0; k < K; k++) {
    lens[k] = 0.1 + 1.5 * Math.pow(r(), 3.2);
    offs[k] = r() * TAU;
    curl[k] = (r() - 0.5) * 0.5;
  }
  for (let i = 0; i < n; i++) {
    const q = r();
    if (q < 0.34) {
      const a = r() * TAU;
      const w = 1 + g(r) * 0.014;
      put(s, i, [Math.cos(a) * w, Math.sin(a) * w, g(r) * 0.012], [-Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0]);
    } else if (q < 0.86) {
      const k = Math.floor(r() * K);
      const t = Math.pow(r(), 1.7);
      const w = 1.015 + lens[k] * t;
      const a = offs[k] + curl[k] * t * lens[k];
      put(s, i, [Math.cos(a) * w, Math.sin(a) * w, g(r) * 0.03 * t], [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0]);
    } else {
      const k = Math.floor(r() * K);
      const t = r();
      const w = 0.985 - 0.2 * t * t;
      const a = offs[k];
      put(s, i, [Math.cos(a) * w, Math.sin(a) * w, g(r) * 0.01], [-Math.cos(a) * 0.06, -Math.sin(a) * 0.06, 0]);
    }
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Dust — the state before anything has been decided                   */
/* ------------------------------------------------------------------ */

function dust(n: number): Shape {
  const r = rng(5);
  const s = alloc(n);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1;
    const a = r() * TAU;
    const q = Math.sqrt(1 - u * u);
    const w = 2.4 + 5.2 * Math.sqrt(r());
    put(s, i, [q * Math.cos(a) * w, u * w * 0.8, q * Math.sin(a) * w - 1.5], [g(r) * 0.3, g(r) * 0.3, g(r) * 0.3]);
  }
  return s;
}

export const GENERATORS: Record<ShapeName, (n: number) => Shape> = {
  dust,
  thomas,
  dendrite,
  manifold,
  circuit,
  construct,
  bloom,
  halvorsen,
  aizawa,
  horizon,
  iris,
};

/** Rasterise a word and let the particles settle into its letterforms. */
export function textShape(n: number, text: string): Shape | null {
  const W = 1200,
    H = 320;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  let size = 220;
  const font = (px: number) => `italic 400 ${px}px Fraunces, Georgia, serif`;
  ctx.font = font(size);
  const w = ctx.measureText(text).width;
  if (w > W - 100) {
    size *= (W - 100) / w;
    ctx.font = font(size);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(text, W / 2, H / 2);
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) pts.push(x, y);
  if (pts.length < 40) return null;
  const r = rng(text.length * 97 + text.charCodeAt(0));
  const s = alloc(n);
  const m = pts.length / 2;
  // fill the stage: as wide as 3.2 units, never taller than ~1.2
  const k = Math.min(3.2 / Math.min(w, W - 100), 1.2 / size);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(r() * m) * 2;
    put(
      s,
      i,
      [(pts[j] + r() * 2 - W / 2) * k, -(pts[j + 1] + r() * 2 - H / 2) * k, g(r) * 0.05],
      [g(r) * 0.05, g(r) * 0.05, g(r) * 0.16]
    );
  }
  return s;
}
