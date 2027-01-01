import { canvas, draw, INK, seeded, type Sprite } from './art';

export const W = 960, H = 720, EDGE = 34;
export type Prop = { x: number; y: number; r: number; art: Sprite; ox: number; oy: number; tall: boolean; light?: number; sway?: boolean };
export type World = { ground: Sprite; paint: CanvasRenderingContext2D; clean: CanvasRenderingContext2D; props: Prop[] };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
function noise(seed: number) {
  const r = seeded(seed), g = Array.from({ length: 65 * 65 }, r), s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), at = (a: number, b: number) => g[((b % 64) + 64) % 64 * 65 + (((a % 64) + 64) % 64)]!; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}

/** A round leafy shape in four greens, lit from the upper left. */
function leaves(w: number, h: number, greens: string[], rnd: () => number, puffs: number): Sprite {
  const [c, x] = canvas(w, h), balls = Array.from({ length: puffs }, (_, i) => { const a = (i / puffs) * 6.283 + rnd() * 0.5, d = i % 3 === 0 ? 0.15 : 0.55; return [w / 2 + Math.cos(a) * d * (w / 2 - 6), h / 2 + Math.sin(a) * d * (h / 2 - 5), Math.min(w, h) * (0.2 + rnd() * 0.09)] as const; }).sort((a, b) => a[1] - b[1]);
  const shade = new Int8Array(w * h).fill(-1);
  for (const [bx, by, r] of balls) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (i - bx) / r, dy = (j - by) / r, d = dx * dx + dy * dy; if (d > 1) continue;
    const lit = 0.52 - dx * 0.3 - dy * 0.48 + (rnd() - 0.5) * 0.16 - (d > 0.78 ? 0.16 : 0);
    shade[j * w + i] = Math.max(0, Math.min(3, Math.floor(lit * 3.4 + BAYER[(j % 4) * 4 + (i % 4)]! * 0.9 - 0.3)));
  }
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && shade[j * w + i]! >= 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (on(i, j)) x.fillStyle = greens[shade[j * w + i]!]!; else if (on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1)) x.fillStyle = INK; else continue; x.fillRect(i, j, 1, 1); }
  return c;
}
const STONE = { a: '#a8b5b2', b: '#819796', c: '#577277', d: '#394a50', m: '#468232', k: '#202e37' };
const STONES = [
  ['...aaaaaa...', '..abbbbbbc..', '.abbbbbbbbc.', '.abddddddbc.', '.abbbbbbbbc.', '.abbddddbbc.', '.abbbbbbbbc.', '.abbbbbbbbc.', '.abbbbkbbbc.', '.mbbbkbbbcc.', 'mmbbbbkbbcmm', '.mmccccccmm.'],
  ['.aaaaaaaaaa.', '.abbbbbbbbc.', '.abbbaabbbc.', '.abbaddabbc.', '.abbaddabbc.', '.abbbaabbbc.', '.abbbbbbbbc.', '.abddddddbc.', '.abbbbbbbbc.', '.abbbbbbbmm.', 'mmccccccmmm.'],
  ['..aaaa......', '.abbbbk.....', '.abbbbbk....', '.abddbbbk...', '.abbbbbbbc..', '.abdddbbbc..', '.abbbbbbbc..', 'mabbbbbbcmm.', 'mmcccccccmm.'],
];
const lamp = draw(['....kkk....', '...kyyyk...', '..kywwwyk..', '..kywwwyk..', '..kyywyyk..', '..kkkkkkk..', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '....kSk....', '...kkSkk...', '...kSSSk...'], { k: '#202e37', S: '#577277', y: '#e8c170', w: '#f6f0c8' });
const gourd = draw(['....gG...', '..ooOgOd.', '.ooOOoOdd', 'ooOOOoOOd', 'ooOOOoOOd', 'oOOOOoOdd', '.dOdOOdd.'], { o: '#f2a65a', O: '#da863e', d: '#be5f2b', g: '#75a743', G: '#25562e' });
const cabbage = draw(['..lGlG..', '.lggGgl.', 'lgGllGgG', 'gGlhhlGg', 'lgGllGgG', '.GgggGG.'], { l: '#a8ca58', g: '#75a743', G: '#468232', h: '#d0da91' });
const barrow = draw(['....................', 'oooooooooooooo......', 'oeeeEeeeEeeEeoo.....', '.oOOOOOOOOOOOoo..bbb', '..oOOOOOOOOOOobbbb..', '...oOOOOOOOOobb.....', '.kkkdddddddd.b......', 'krrrk.b...b.........', 'krWrk..b..b.........', 'krrrk...b.b.........', '.kkk....kkk.........'], { o: '#73bed3', O: '#3c7ca0', d: '#253a5e', e: '#4d2b32', E: '#7a4841', b: '#ad7757', k: '#202e37', r: '#577277', W: '#c7cfcc' });
const can = draw(['.....kkk...', '....k...k..', '..ssssss.k.', '..sSSSSd.kw', 'ws.SSSSdkw.', '.wwSSSSd...', '..wSSSSd...', '...dddd....'], { s: '#a4dddb', S: '#4f8fba', d: '#253a5e', k: '#3c5e8b', w: '#c7cfcc' });

/** The pond in the middle: a ring of stones, lilies, one patient frog. */
function pond(): Sprite {
  const w = 104, h = 70, [c, x] = canvas(w, h), r = seeded(3), cx = w / 2, cy = h / 2;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.hypot((i - cx) / (w / 2 - 6), (j - cy) / (h / 2 - 6)); if (d < 1) { x.fillStyle = d > 0.9 ? '#172038' : d + BAYER[(j % 4) * 4 + (i % 4)]! * 0.16 > 0.72 ? '#253a5e' : '#2e4c75'; x.fillRect(i, j, 1, 1); } }
  x.fillStyle = '#4f8fba'; for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * 0.7; x.fillRect((cx + Math.cos(a) * d * 44) | 0, (cy + Math.sin(a) * d * 26) | 0, 3 + ((r() * 5) | 0), 1); }
  const stones = 26; for (let i = 0; i < stones; i++) { const a = (i / stones) * 6.283 - 1.57, px = (cx + Math.cos(a) * (w / 2 - 6)) | 0, py = (cy + Math.sin(a) * (h / 2 - 5)) | 0, s = 4 + ((r() * 3) | 0); x.fillStyle = INK; x.fillRect(px - s, py - 3, s * 2, 8); x.fillRect(px - s + 1, py - 4, s * 2 - 2, 10); x.fillStyle = STONE.b; x.fillRect(px - s + 1, py - 3, s * 2 - 2, 6); x.fillStyle = STONE.a; x.fillRect(px - s + 1, py - 3, s * 2 - 3, 2); x.fillStyle = STONE.c; x.fillRect(px - s + 1, py + 2, s * 2 - 2, 2); if (r() < 0.3) { x.fillStyle = '#468232'; x.fillRect(px - s + 1, py - 3, 3, 2); } }
  const pad = (px: number, py: number, f: boolean) => { x.fillStyle = '#25562e'; x.fillRect(px - 5, py - 2, 11, 5); x.fillRect(px - 4, py - 3, 9, 7); x.fillStyle = '#75a743'; x.fillRect(px - 4, py - 2, 9, 4); x.fillStyle = '#a8ca58'; x.fillRect(px - 3, py - 2, 5, 1); x.fillStyle = '#2e4c75'; x.fillRect(px + 1, py, 4, 1); if (f) { x.fillStyle = '#df84a5'; x.fillRect(px - 2, py - 5, 5, 3); x.fillStyle = '#f0b8d0'; x.fillRect(px - 1, py - 6, 3, 3); x.fillStyle = '#e8c170'; x.fillRect(px, py - 4, 1, 1); } };
  pad(36, 28, true); pad(64, 42, false); pad(70, 24, true); pad(44, 48, false);
  const frog = draw(['.w.w.', 'gpgpg', 'ggggg', 'GgggG'], { w: '#ebede9', p: INK, g: '#a8ca58', G: '#468232' }); x.drawImage(frog, 61, 35);
  return c;
}

export function makeWorld(): World {
  const [ground, paint] = canvas(W, H), rnd = seeded(11), a = noise(4), b = noise(9), p = noise(21), img = paint.createImageData(W, H);
  const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] as const;
  const grass = ['#1d3f35', '#24503a', '#2f6440', '#3f7a42'].map(rgb), soil = ['#3c2733', '#4d2b32', '#63403c', '#7a5548'].map(rgb);
  const px = W / 2, py = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = BAYER[(y % 4) * 4 + (x % 4)]!, wob = (p(x / 26, y / 26) - 0.5) * 26;
    /* paths: one loop round the pond and four arms out to the fence */
    const ring = Math.abs(Math.hypot((x - px) / 1.25, y - py) + wob * 0.5 - 92), arms = Math.min(Math.abs(y - py + wob) + (Math.abs(x - px) < 112 ? 99 : 0), Math.abs(x - px + wob) + (Math.abs(y - py) < 90 ? 99 : 0)), path = Math.min(ring, arms);
    const v = a(x / 46, y / 46) * 0.65 + b(x / 15, y / 15) * 0.35;
    let t: readonly number[];
    if (path < 13 + (d - 0.5) * 5) t = soil[Math.max(0, Math.min(3, Math.floor(b(x / 9, y / 9) * 2.6 + d * 1.2 - (path > 10 ? 0.9 : 0))))]!;
    else t = grass[Math.max(0, Math.min(3, Math.floor(v * 4.3 - 0.55 + (d - 0.5) * 0.95)))]!;
    const i = (y * W + x) * 4; img.data[i] = t[0]!; img.data[i + 1] = t[1]!; img.data[i + 2] = t[2]!; img.data[i + 3] = 255;
  }
  paint.putImageData(img, 0, 0);
  const dot = (c: string, x: number, y: number, w = 1, h = 1) => { paint.fillStyle = c; paint.fillRect(x | 0, y | 0, w, h); };
  for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H, c = rnd() < 0.5 ? '#468232' : '#4f8f48'; if (rnd() < 0.7) { dot(c, x, y, 1, 3); dot(c, x + 2, y + 1, 1, 2); dot('#1d3f35', x, y + 3, 3, 1); } else dot(rnd() < 0.5 ? '#75a743' : '#1d3f35', x, y); }
  for (let i = 0; i < 160; i++) { const x = rnd() * W, y = rnd() * H; dot(STONE.d, x, y + 1, 4, 2); dot(STONE.c, x, y, 3, 2); dot(STONE.b, x, y, 2, 1); }

  const props: Prop[] = [], add = (art: Sprite, x: number, y: number, r: number, more: Partial<Prop> = {}) => { props.push({ x, y, r, art, ox: art.width >> 1, oy: art.height - 2, tall: art.height > 26, ...more }); };
  /* vegetable beds */
  for (const [bx, by, kind] of [[150, 140, 0], [W - 250, H - 190, 1]] as const) {
    for (let j = 0; j < 4; j++) { const y = by + j * 17; dot('#2a1a24', bx - 2, y - 2, 104, 13); for (let i = 0; i < 100; i++) { dot(i % 3 ? '#4d2b32' : '#63403c', bx + i, y + ((i * 5) % 3), 1, 7); dot('#3c2733', bx + i, y + 7, 1, 2); } }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (rnd() < 0.72) add(kind ? gourd : cabbage, bx + 9 + i * 16, by + 8 + j * 17, 0);
  }
  paint.drawImage(pond(), px - 52, py - 35);
  /* graves, in rows that have seen better days */
  for (const [gx, gy] of [[W - 260, 120], [150, H - 200]] as const) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    if (rnd() < 0.14) continue; const x = gx + i * 34 + rnd() * 6, y = gy + j * 40 + rnd() * 5;
    dot('#3c2733', x - 7, y + 1, 14, 15); for (let n = 0; n < 50; n++) dot(rnd() < 0.5 ? '#4d2b32' : '#63403c', x - 7 + rnd() * 14, y + 1 + rnd() * 15);
    add(draw(STONES[(rnd() * 3) | 0]!, STONE), x, y, 5);
  }
  const greens = [['#19332d', '#25562e', '#3a7038', '#6a9c40'], ['#1b2f3a', '#245048', '#3a7a68', '#73b08a'], ['#3c2733', '#7a4841', '#be772b', '#e8c170']];
  const tree = (x: number, y: number, g: number, size: number) => {
    const crown = leaves(size, (size * 0.82) | 0, greens[g]!, rnd, 11), [c, k] = canvas(size, crown.height + 15), m = size >> 1;
    k.fillStyle = INK; k.fillRect(m - 5, crown.height - 8, 10, 22); k.fillRect(m - 7, crown.height + 10, 14, 4); k.fillStyle = '#7a4841'; k.fillRect(m - 4, crown.height - 8, 8, 21); k.fillRect(m - 6, crown.height + 11, 12, 2); k.fillStyle = '#4d2b32'; k.fillRect(m + 1, crown.height - 8, 3, 21); k.fillStyle = '#ad7757'; k.fillRect(m - 4, crown.height - 2, 1, 12); k.drawImage(crown, 0, 0);
    add(c, x, y, 6, { tall: true, sway: true });
  };
  tree(118, 300, 0, 62); tree(300, 250, 1, 54); tree(700, 250, 2, 58); tree(W - 110, 380, 0, 64); tree(330, H - 150, 2, 56); tree(620, H - 110, 1, 60); tree(500, 110, 0, 58); tree(80, H - 90, 1, 56); tree(W - 90, 90, 1, 54);
  for (const [x, y] of [[380, 210], [592, 210], [380, 520], [592, 520], [210, 372], [W - 210, 352], [470, 640], [490, 70]] as const) add(lamp, x, y, 3, { light: 62, tall: false });
  for (const [x, y] of [[250, 180], [430, 300], [690, 440], [560, 560], [210, 450], [780, 300], [400, 620], [820, 620], [100, 180]] as const) { const s = leaves(26, 20, greens[x % 2]!, rnd, 6); add(s, x, y, 7); }
  add(barrow, 300, 400, 7); add(can, 268, 180, 3); add(can, 640, 300, 3); add(barrow, 720, 560, 7);

  /* hedge wall, with pickets in front of it */
  const wall = (x: number, y: number, g: number) => { const s = leaves(40, 34, greens[g]!, rnd, 7); paint.drawImage(s, (x - 20) | 0, (y - 17) | 0); };
  for (let pass = 0; pass < 2; pass++) { for (let x = -6; x < W + 20; x += 17) { wall(x, pass ? 13 : 2, 0); wall(x, H - (pass ? 5 : -4), 0); } for (let y = 0; y < H; y += 15) { wall(pass ? 8 : -2, y, 0); wall(W - (pass ? 8 : -2), y, 0); } }
  const picket = draw(['.a.', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'bbb'], { a: '#e7d5b3', b: '#ad9a86' });
  const fence = (y: number, up: number) => { dot(INK, 24, y - 7 - up, W - 48, 4); dot('#c8b08c', 24, y - 6 - up, W - 48, 2); for (let x = 24; x < W - 24; x += 7) { if (rnd() < 0.06) continue; paint.drawImage(picket, x, y - 12 - up + (rnd() < 0.12 ? 1 : 0)); } };
  fence(EDGE, 0); fence(H - 18, 0);
  for (const x of [22, W - 26]) for (let y = EDGE; y < H - 24; y += 9) { dot(INK, x - 1, y - 1, 6, 10); dot('#e7d5b3', x, y, 4, 3); dot('#ad9a86', x, y + 3, 4, 5); }
  const [, clean] = canvas(W, H); clean.drawImage(ground, 0, 0);
  return { ground, paint, clean, props };
}
