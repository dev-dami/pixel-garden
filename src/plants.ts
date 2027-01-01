/** Every plant is a set of pixels with depth, grown from a few rules. One unit is one pixel. */

/** From Apollo, a palette by AdamCYounis. */
export const C = {
  leaf: ['#25562e', '#468232', '#75a743', '#a8ca58'], pine: ['#19332d', '#25562e'], soil: ['#4d2b32', '#7a4841'],
  red: ['#752438', '#a53030', '#cf573c', '#da863e'], gold: ['#be772b', '#de9e41', '#e8c170'], cocoa: ['#341c27', '#602c2c', '#884b2b'],
  pink: ['#a23e8c', '#c65197', '#df84a5'], plum: ['#402751', '#7a367b', '#a23e8c'], blue: ['#253a5e', '#3c5e8b', '#4f8fba', '#73bed3'],
  bone: ['#c7cfcc', '#ebede9', '#fafbf7'], sand: ['#d7b594', '#e7d5b3'], ink: '#241527',
} as const;

export type Pixel = { x: number; y: number; z: number; c: string; glow?: number };
export type Kind = 'poppy' | 'sunflower' | 'tulip' | 'lupin' | 'allium' | 'daisy' | 'cornflower' | 'toadstool';

/** The same seed always grows the same plant. */
export function dice(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const pick = <T,>(list: readonly T[], t: number) => list[Math.max(0, Math.min(list.length - 1, Math.floor(t * list.length)))]!;

class Plant {
  at = new Map<string, Pixel>();
  put(x: number, y: number, z: number, c: string, glow?: number, over = true) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    const k = `${x},${y},${z}`;
    if (y >= 0 && (over || !this.at.has(k))) this.at.set(k, { x, y, z, c, glow });
  }
  /** A stem that leans a little and comes back. Returns where it ends. */
  stem(h: number, lean: number, r: () => number, thick = 1, c: readonly string[] = C.leaf) {
    const turn = r() * 6.28, top = { x: 0, y: h, z: 0 };
    for (let y = 0; y <= h; y++) {
      const b = Math.sin((y / h) * 1.9) * lean; top.x = Math.cos(turn) * b; top.z = Math.sin(turn) * b * 0.5;
      for (let i = 0; i < thick; i++) for (let j = 0; j < thick; j++) this.put(top.x + i, y, top.z + j, c[i || y % 7 < 2 ? 0 : 1]!);
    }
    return top;
  }
  /** A blade that rises, then falls under its own weight. */
  leaf(y: number, turn: number, len: number, wide: number, c: readonly string[] = C.leaf) {
    for (let i = 0; i <= len * 2; i++) {
      const t = i / (len * 2), d = t * len, w = Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.08)) * wide, rise = y + Math.sin(t * 2.4) * len * 0.5;
      for (let s = -w; s <= w; s += 0.5) this.put(Math.cos(turn) * d - Math.sin(turn) * s, rise - Math.abs(s) * -0.3, Math.sin(turn) * d + Math.cos(turn) * s, c[Math.abs(s) < 0.4 ? 1 : 2]!, 0, false);
    }
  }
  /** A flat flower head, turned to face `tilt` (0 looks up, 1.57 looks at you). `f` gives the pixel at a radius and angle. */
  face(o: { x: number; y: number; z: number }, radius: number, tilt: number, yaw: number, f: (r: number, a: number) => { c: string; h?: number } | null) {
    const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (let u = -radius; u <= radius; u += 0.5) for (let v = -radius; v <= radius; v += 0.5) {
      const hit = f(Math.hypot(u, v), Math.atan2(v, u));
      if (!hit) continue;
      const w = hit.h ?? 0, y = v * st + w * ct, z = -v * ct + w * st;
      this.put(o.x + u * cy + z * sy, o.y + y, o.z - u * sy + z * cy, hit.c);
    }
  }
}

const grow: Record<Kind, (p: Plant, r: () => number) => void> = {
  poppy(p, r) {
    const top = p.stem(20 + r() * 10, 3, r), tilt = 0.45 + r() * 0.35;
    p.leaf(2, r() * 6, 7, 1); p.leaf(4, r() * 6, 6, 1);
    p.face(top, 7.4, tilt, (r() - 0.5) * 1.2, (d, a) => {
      const edge = 6.2 + Math.sin(a * 4 + 1) * 0.9;
      if (d > edge) return null;
      if (d < 1.3) return { c: C.leaf[2], h: 2.2 }; if (d < 2.5) return { c: C.ink, h: 1 };
      return { c: Math.sin(a * 4 + 1) < -0.7 || d < 3.4 ? C.red[1] : C.red[2], h: (d / 6) ** 2 * 4.2 };
    });
  },
  sunflower(p, r) {
    const top = p.stem(40 + r() * 12, 2, r, 2), yaw = (r() - 0.5) * 0.9;
    p.leaf(10, 0.3 + r(), 10, 2.4); p.leaf(17, 2.6 + r(), 10, 2.4); p.leaf(25, 5.8 + r() * 0.5, 8, 2);
    p.face({ x: top.x, y: top.y + 3, z: top.z + 2 }, 12, 1.3, yaw, (d, a) => {
      if (d < 5.4) return { c: d < 2.2 ? C.cocoa[1] : (Math.round(d * 2) + Math.round(a * 5)) % 2 ? C.cocoa[2] : C.cocoa[0], h: 2 - d * 0.16 };
      const petal = Math.abs(Math.sin(a * 7)), edge = 7.4 + petal * 4;
      return d > edge ? null : { c: petal < 0.35 ? C.gold[0] : d > 9 ? C.gold[2] : C.gold[1], h: (d - 5) * 0.16 };
    });
  },
  tulip(p, r) {
    const top = p.stem(20 + r() * 9, 1.5, r), c = r() < 0.5 ? C.pink : ([C.gold[1], C.gold[2], C.sand[1]] as const);
    p.leaf(0, r() * 2, 11, 1.5); p.leaf(0, 3 + r() * 2, 10, 1.5);
    for (let y = 0; y <= 11; y++) for (let a = 0; a < 6.28; a += 0.12) {
      const t = y / 11, rad = 4.3 * Math.sin(Math.min(1, t * 1.7 + 0.16) * 1.57) * (1 - Math.max(0, t - 0.55) * 0.55), tip = 8.4 + Math.abs(Math.sin(a * 1.5)) * 3;
      if (y > tip) continue;
      p.put(top.x + Math.cos(a) * rad, top.y + y, top.z + Math.sin(a) * rad, Math.abs(Math.sin(a * 1.5)) < 0.22 ? c[0] : t > 0.68 ? c[2] : c[1]);
    }
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) p.put(top.x + x, top.y + 2, top.z + z, c[0], 0, false);
  },
  lupin(p, r) {
    const h = 38 + r() * 10, top = p.stem(h, 1.2, r), c = r() < 0.55 ? C.plum : C.blue;
    for (let i = 0; i < 5; i++) p.leaf(3 + i, i * 1.26 + r(), 7, 1);
    for (let y = 13; y < h + 3; y++) {
      const t = (y - 13) / (h - 10), rad = 3.9 * (1 - t) ** 0.75 + 0.5;
      for (let a = 0; a < 6.28; a += 0.2) if ((Math.floor(a * 1.3 + y * 0.9) + y) % 3) p.put(top.x * (y / h) + Math.cos(a) * rad, y, top.z * (y / h) + Math.sin(a) * rad, t > 0.86 ? C.leaf[3] : t > 0.6 ? C.pink[2] : pick(c, 0.25 + r() * 0.74));
    }
  },
  allium(p, r) {
    const top = p.stem(34 + r() * 10, 1.5, r);
    for (let i = 0; i < 4; i++) p.leaf(0, i * 1.6 + r(), 9, 1);
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, y, z) < 4.6) p.put(top.x + x, top.y + 6 + y, top.z + z, C.plum[0]);
    for (let i = 0; i < 260; i++) {
      const y = 1 - (2 * (i + 0.5)) / 260, a = i * 2.39996, q = Math.sqrt(1 - y * y), rad = i % 3 ? 6.6 : 7.6;
      p.put(top.x + Math.cos(a) * q * rad, top.y + 6 + y * rad, top.z + Math.sin(a) * q * rad, i % 3 ? pick(C.plum, 0.34 + r() * 0.6) : C.pink[2]);
    }
  },
  daisy(p, r) {
    for (let n = 0; n < 3; n++) {
      const h = 9 + r() * 9, ox = (r() - 0.5) * 11, oz = (r() - 0.5) * 7;
      for (let y = 0; y <= h; y++) p.put((ox * y) / h, y, (oz * y) / h, C.leaf[1]);
      p.face({ x: ox, y: h, z: oz }, 6, 0.7 + r() * 0.6, (r() - 0.5) * 1.2, (d, a) => (d < 1.9 ? { c: C.gold[d < 0.8 ? 2 : 1]!, h: 1 } : d > 5.6 || (d > 2.4 && Math.abs(Math.sin(a * 3 + 0.5)) < 0.42) ? null : { c: d < 2.7 ? C.bone[0] : C.bone[1] }));
    }
    p.leaf(0, r() * 6, 5, 1); p.leaf(0, r() * 6, 5, 1);
  },
  cornflower(p, r) {
    const top = p.stem(23 + r() * 9, 3, r);
    p.leaf(3, r() * 6, 8, 0.6); p.leaf(9, r() * 6, 7, 0.6);
    for (let y = -3; y < 0; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) p.put(top.x + x, top.y + y, top.z + z, C.leaf[1]);
    p.face(top, 7, 0.6, (r() - 0.5), (d, a) => {
      if (d < 2) return { c: d < 1 ? C.pink[1] : C.plum[1], h: 2.6 };
      const q = Math.abs(Math.sin(a * 5)); return d > 3.2 + q * 3.4 ? null : { c: d > 5 ? C.blue[3] : q < 0.5 ? C.blue[1] : C.blue[2], h: d * 0.5 };
    });
  },
  toadstool(p, r) {
    const h = 9 + Math.floor(r() * 5), R = 8;
    for (let y = 0; y <= h; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) < 2.4 + (y < 2 ? 0.7 : 0)) p.put(x, y, z, C.sand[y > h - 3 ? 0 : 1]!);
    const spots = [[0.2, 0.9], [1.3, 0.75], [2.3, 0.95], [3.5, 0.8], [4.4, 0.95], [5.4, 0.7], [1.7, 0.2], [0.8, 0.4]] as const;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) for (let y = 0; y <= 7; y++) {
      const d = Math.hypot(x / R, z / R, y / 7);
      if (d > 1.02 || d < 0.78 && y > 0) continue;
      const a = Math.atan2(z, x) + Math.PI, flat = Math.hypot(x, z) / R, spot = y > 0 && spots.some(([sa, sr]) => Math.hypot(flat * Math.cos(a) - sr * Math.cos(sa), flat * Math.sin(a) - sr * Math.sin(sa)) < 0.21);
      p.put(x, h + y, z, y === 0 ? C.sand[0] : spot ? C.bone[1] : y > 4 ? C.red[2] : C.red[1], spot ? 0.9 : 0);
    }
  },
};
export const kinds = Object.keys(grow) as Kind[];

/** Pixels nobody can see are left out. The rest know how hidden they are, and when their turn to grow comes. */
export type Grown = Pixel & { shade: number; order: number };
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
export function finish(pixels: Iterable<Pixel>): Grown[] {
  const list = [...pixels], has = new Set(list.map(p => `${p.x},${p.y},${p.z}`)), on = (x: number, y: number, z: number) => has.has(`${x},${y},${z}`), tall = Math.max(1, ...list.map(p => p.y));
  return list.filter(p => !SIDES.every(([x, y, z]) => on(p.x + x, p.y + y, p.z + z))).map(p => {
    let near = 0;
    for (let x = -1; x <= 1; x++) for (let y = 0; y <= 2; y++) for (let z = -1; z <= 1; z++) if (on(p.x + x, p.y + y, p.z + z)) near++;
    return { ...p, shade: 1 - 0.4 * (near / 27), order: p.y / tall };
  });
}
const made = new Map<string, Grown[]>();
/** Six of each kind are ever grown; the garden reuses them. */
export function plant(kind: Kind, seed: number): Grown[] {
  const n = ((seed % 6) + 6) % 6, key = kind + n;
  let out = made.get(key);
  if (!out) { const p = new Plant(); grow[kind](p, dice(n * 97 + kind.length * 31 + 7)); made.set(key, (out = finish(p.at.values()))); }
  return out;
}
export const tuft = (seed: number): Grown[] => {
  const key = `tuft${seed % 8}`; let out = made.get(key);
  if (!out) { const p = new Plant(), r = dice((seed % 8) + 400); for (let i = 0; i < 5; i++) { const a = r() * 6.28, h = 3 + r() * 6; for (let y = 0; y <= h; y++) p.put(Math.cos(a) * (1 + (y / h) ** 2 * 3), y, Math.sin(a) * (1 + (y / h) ** 2 * 3), C.leaf[y > h * 0.6 ? 2 : 1]!); } made.set(key, (out = finish(p.at.values()))); }
  return out;
};

const GLYPH: Record<string, string> = {
  P: '111110.|1111111|11...11|11...11|1111111|111110.|11.....|11.....|11.....|11.....', i: '11|11|..|11|11|11|11|11|11|11', l: '11|11|11|11|11|11|11|11|11|11',
  x: '......|......|......|11..11|11..11|.1111.|..11..|.1111.|11..11|11..11', e: '......|......|......|.1111.|11..11|11..11|111111|11....|11..11|.1111.',
  G: '.11111.|1111111|11...11|11.....|11.....|11.1111|11.1111|11...11|1111111|.11111.', a: '......|......|......|.1111.|11..11|....11|.11111|11..11|11..11|.11111',
  r: '.....|.....|.....|11.11|11111|111..|11...|11...|11...|11...', d: '....11|....11|....11|.11111|11..11|11..11|11..11|11..11|11..11|.11111', n: '......|......|......|11111.|11..11|11..11|11..11|11..11|11..11|11..11', ' ': '...|...|...|...|...|...|...|...|...|...',
};
/** A word as standing letters, two pixels thick. */
export function word(text: string): { pixels: Pixel[]; width: number } {
  const pixels: Pixel[] = []; let x0 = 0;
  for (const ch of text) { const rows = GLYPH[ch]!.split('|'); rows.forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') for (let z = 0; z < 3; z++) pixels.push({ x: x0 + i, y: 9 - j, z, c: z === 2 ? C.bone[2] : C.bone[1], glow: 0.55 }); })); x0 += rows[0]!.length + 1; }
  return { pixels, width: x0 - 1 };
}
