import { BEE, BLOOMS, BODY, BRUISERS, CHUNKS, FACE_BACK, FACES_ME, flip, GNOMES, GUNS, HUSK, INK, INSIDES, LOOKS, MOWER, PETAL_ME, SCARECROWS, seeded, SHOTS, SPROUT, SUN, VEG, canvas, label, white, type Bloom, type Gun, type Look, type Sprite } from './art';
import { EDGE, H, W, makeWorld, type World } from './world';
import { sound } from './sound';

export type Kind = 'shambler' | 'gnome' | 'bruiser' | 'scarecrow' | 'mower';
type Zed = { kind: Kind; look: Look; x: number; y: number; kx: number; ky: number; hp: number; max: number; headHp: number; armHp: number; legHp: number; arms: number; crawl: boolean; rise: number; t: number; flash: number; bite: number; face: 1 | -1; up: boolean; speed: number; r: number; aim: number; mode: number; dx: number; dy: number; dead: boolean; id: number };
type Rest = { look: Look; kind: Kind; legs: boolean; x: number; y: number; vx: number; vy: number; t: number; face: 1 | -1; flowers: number };
type Gib = { s: Sprite; x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; va: number; bloom: Bloom | null; rest: number; keep: boolean };
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; c: string; size: number; t: number; flutter: number };
type Vine = { p: { x: number; y: number; z: number; ox: number; oy: number; oz: number }[]; t: number; c: string; d: string };
type Bolt = { kind: Gun | 'seed' | 'thorn'; x: number; y: number; z: number; vx: number; vy: number; vz: number; dmg: number; pierce: number; life: number; hit: Set<number>; foe: boolean; big: number };
type Flower = { x: number; y: number; s: Sprite; t: number; lean: number; bloom: Bloom };
type Float = { s: Sprite; x: number; y: number; t: number };
type Bee = { x: number; y: number; vx: number; vy: number; t: number; life: number; sting: number; slot: number };
export type Input = { x: number; y: number; aimX: number; aimY: number; fire: boolean; dash: boolean; auto: boolean };
export type Mods = { dmg: number; rate: number; pierce: number; speed: number; compost: number; bees: number; pods: number; petals: number };
export type Happening = 'hurt' | 'wave' | 'clear' | 'over' | 'boss';

const TAU = Math.PI * 2, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const STATS: Record<Gun, { every: number; dmg: number; n: number; spread: number; speed: number; life: number; kick: number }> = {
  spitter: { every: 0.17, dmg: 12, n: 1, spread: 0.06, speed: 310, life: 0.8, kick: 1.1 }, scatter: { every: 0.6, dmg: 11, n: 9, spread: 0.3, speed: 300, life: 0.34, kick: 4.5 },
  corn: { every: 0.062, dmg: 8, n: 1, spread: 0.15, speed: 340, life: 0.75, kick: 0.9 }, hive: { every: 0.95, dmg: 50, n: 1, spread: 0.03, speed: 165, life: 1.1, kick: 3 }, trimmer: { every: 0.05, dmg: 8, n: 0, spread: 0, speed: 0, life: 0, kick: 0.35 },
};
const BORN: Record<Kind, { hp: number; speed: number; r: number; flowers: number }> = { shambler: { hp: 36, speed: 34, r: 6, flowers: 5 }, gnome: { hp: 18, speed: 70, r: 5, flowers: 3 }, bruiser: { hp: 210, speed: 25, r: 10, flowers: 12 }, scarecrow: { hp: 44, speed: 28, r: 6, flowers: 6 }, mower: { hp: 520, speed: 0, r: 19, flowers: 28 } };
const WORDS = { head: 'Deadheaded', arms: 'Pruned', half: 'Halved', legs: 'Uprooted', burst: 'Mulched', mower: 'Mowed' };

/* soft light made of hard rings, mixed by a dot pattern */
const lights = new Map<string, Sprite>();
function light(r: number, rgb: string): Sprite {
  const k = r + rgb; let s = lights.get(k); if (s) return s;
  const [c, x] = canvas(r * 2, Math.round(r * 1.7)), h = c.height, steps = 5;
  for (let j = 0; j < h; j++) for (let i = 0; i < r * 2; i++) { const d = Math.hypot((i - r) / r, (j - h / 2) / (h / 2)); if (d >= 1) continue; const q = Math.min(1, Math.ceil(((1 - d) * 1.5) * steps - ((i + j) % 2 ? 0.5 : 0)) / steps); if (q > 0) { x.fillStyle = `rgba(${rgb},${q})`; x.fillRect(i, j, 1, 1); } }
  lights.set(k, (s = c)); return s;
}
const turned = new Map<Sprite, Sprite>();
const onSide = (s: Sprite) => { let t = turned.get(s); if (!t) { const [c, x] = canvas(s.height, s.width); x.translate(s.height, 0); x.rotate(Math.PI / 2); x.drawImage(s, 0, 0); turned.set(s, (t = c)); } return t; };
const mirrored = new Map<Sprite, Sprite>();
const faceOf = (s: Sprite, f: number) => { if (f > 0) return s; let t = mirrored.get(s); if (!t) mirrored.set(s, (t = flip(s))); return t; };

export class Game {
  world: World = makeWorld();
  vw = 480; vh = 300; cam = { x: W / 2, y: H / 2 };
  rnd = Math.random;
  p = this.newPlayer();
  zeds: Zed[] = []; rests: Rest[] = []; gibs: Gib[] = []; bits: Bit[] = []; vines: Vine[] = []; bolts: Bolt[] = []; flowers: Flower[] = []; old: Flower[] = []; beds = canvas(W, H); floats: Float[] = []; bees: Bee[] = []; suns: { x: number; y: number; t: number }[] = [];
  mods: Mods = this.newMods();
  wave = 0; queue: Kind[] = []; nextSpawn = 0; grown = 0; kills = 0; time = 0; streak = 0; streakT = 0;
  shake = 0; freeze = 0; slow = 0; flash = 0; kickX = 0; kickY = 0; calm = false; quiet = false;
  glows: { x: number; y: number; r: number; t: number; rgb: string }[] = [];
  state: 'attract' | 'play' | 'cleared' | 'over' = 'attract';
  overT = 0; clearT = 0; best = 0; ids = 0; bot = false; circle = 1;
  input: Input = { x: 0, y: 0, aimX: 0, aimY: 0, fire: false, dash: false, auto: true };
  on: (what: Happening) => void = () => {};
  private dark = canvas(1, 1);

  newMods(): Mods { return { dmg: 1, rate: 1, pierce: 0, speed: 1, compost: 0, bees: 0, pods: 0, petals: 8 }; }
  newPlayer() { return { x: W / 2, y: H / 2 + 92, vx: 0, vy: 0, petals: Array.from({ length: 8 }, () => 1), gun: 'spitter' as Gun, aim: 0, cool: 0, walk: 0, safe: 0, dashT: 0, dashCool: 0, hurt: 0, recoil: 0, face: 1 as 1 | -1, dead: false, buzz: 0 }; }
  get life() { return this.p.petals.reduce((n, v) => n + (v > 0 ? 1 : 0), 0); }

  reset(seed?: number) {
    this.rnd = seed === undefined ? Math.random : seeded(seed);
    this.world = makeWorld(); this.p = this.newPlayer(); this.mods = this.newMods();
    this.zeds = []; this.rests = []; this.gibs = []; this.bits = []; this.vines = []; this.bolts = []; this.flowers = []; this.old = []; this.beds[1].clearRect(0, 0, W, H); this.floats = []; this.bees = []; this.suns = []; this.glows = [];
    this.circle = 1; this.ids = 0; this.rotT = 0; this.wave = 0; this.time = 0; this.grown = 0; this.kills = 0; this.queue = []; this.streak = 0; this.overT = 0; this.clearT = 0; this.slow = 0; this.freeze = 0; this.shake = 0; this.cam.x = this.p.x; this.cam.y = this.p.y;
  }
  startWave(n = this.wave + 1) {
    this.wave = n; const r = this.rnd, list: Kind[] = [], count = Math.round(7 + n * 7 + n * n * 0.35);
    for (let i = 0; i < count; i++) { const q = r(); list.push(n > 1 && q < 0.2 ? 'gnome' : n > 2 && q < 0.2 + Math.min(0.13, n * 0.018) ? 'bruiser' : n > 3 && q > 0.88 ? 'scarecrow' : 'shambler'); }
    if (n === 2) list.splice(4, 0, 'gnome', 'gnome', 'gnome'); if (n === 3) list.splice(6, 0, 'bruiser');
    if (n % 5 === 0) list.splice(5, 0, ...Array.from({ length: n / 5 }, () => 'mower' as const));
    this.queue = list; this.nextSpawn = 0.5; if (this.state !== 'attract') this.state = 'play'; this.on(n % 5 === 0 ? 'boss' : 'wave');
  }
  blocked(x: number, y: number, r: number) { const ex = (x - W / 2) / (48 + r), ey = (y - H / 2) / (31 + r); return ex * ex + ey * ey < 1; }
  spawn(kind: Kind, x?: number, y?: number): Zed {
    const r = this.rnd, b = BORN[kind], hp = b.hp * 1.15 ** Math.max(0, this.wave - 1);
    if (x === undefined || y === undefined) { for (let n = 0; n < 30; n++) { const run = Math.hypot(this.p.vx, this.p.vy) > 30 && r() < 0.5, a = run ? Math.atan2(this.p.vy, this.p.vx) + (r() - 0.5) * 1.5 : r() * TAU, d = 92 + r() * 80; x = this.p.x + Math.cos(a) * d * 1.15; y = this.p.y + Math.sin(a) * d * 0.85; if (x > 40 && x < W - 40 && y > EDGE + 20 && y < H - 34 && !this.blocked(x, y, 8)) break; } x = clamp(x!, 40, W - 40); y = clamp(y!, EDGE + 18, H - 34); }
    const look = kind === 'gnome' ? GNOMES[(r() * 3) | 0]! : kind === 'bruiser' || kind === 'mower' ? BRUISERS[(r() * 2) | 0]! : kind === 'scarecrow' ? SCARECROWS[0]! : LOOKS[(r() * LOOKS.length) | 0]!;
    const bloom = kind === 'scarecrow' ? look.bloom : BLOOMS[(r() * BLOOMS.length) | 0]!;
    const z: Zed = { kind, look: { ...look, bloom }, x, y, kx: 0, ky: 0, hp, max: hp, headHp: hp * 0.55, armHp: hp * 0.24, legHp: hp * 0.42, arms: 2, crawl: false, rise: kind === 'mower' ? 0 : 0.9, t: r() * 9, flash: 0, bite: 0, face: 1, up: false, speed: b.speed * (0.8 + r() * 0.45) * Math.min(1.9, 1 + this.wave * 0.05), r: b.r, aim: 1.4 + r(), mode: 0, dx: 1, dy: 0, dead: false, id: ++this.ids };
    this.zeds.push(z); if (z.rise) this.soil(x, y); return z;
  }

  /* ---------- mess ---------- */
  soil(x: number, y: number) { const k = this.world.paint; for (let i = 0; i < 34; i++) { const a = this.rnd() * TAU, d = Math.sqrt(this.rnd()) * 9; k.fillStyle = ['#3a3527', '#4b4431', '#5d5440', '#2b2a20'][(this.rnd() * 4) | 0]!; k.fillRect((x + Math.cos(a) * d) | 0, (y + Math.sin(a) * d * 0.5) | 0, 2, 1); } }
  bit(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: string, size = 1, flutter = 1) { if (this.bits.length < 1500) this.bits.push({ x, y, z, vx, vy, vz, c, size, t: this.rnd() * 9, flutter }); }
  spray(x: number, y: number, z: number, n: number, bloom: Bloom, ax = 0, ay = 0, power = 60, up = 70) {
    const r = this.rnd;
    n = Math.ceil(n * 0.45); for (let i = 0; i < n; i++) { const a = r() * TAU, s = r() * power; this.bit(x, y, z, Math.cos(a) * s + ax * (0.4 + r()), Math.sin(a) * s * 0.7 + ay * (0.4 + r()), r() * up + 12, r() < 0.14 ? ['#a8ca58', '#75a743', '#ebede9'][(r() * 3) | 0]! : bloom.petal[(r() * 5) | 0]!, r() < 0.62 ? 3 : 2); }
  }
  /** Petals and sap trodden into the lawn for good. */
  stain(x: number, y: number, size: number, bloom: Bloom, ax = 0, ay = 0) {
    const k = this.world.paint, r = this.rnd, n = size * 0.9;
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * size, go = r() * r(); k.fillStyle = r() < 0.5 ? bloom.petals[2] : bloom.petal[(r() * 5) | 0]!; const px = x + Math.cos(a) * d + ax * go, py = y + Math.sin(a) * d * 0.6 + ay * go, s = d < size * 0.6 ? 3 : 2; k.fillRect(px | 0, py | 0, s + (r() < 0.5 ? 1 : 0), s - (r() < 0.4 ? 1 : 0)); }
  }
  gib(s: Sprite, x: number, y: number, z: number, ax: number, ay: number, bloom: Bloom | null, power = 70, keep = true) { const r = this.rnd, a = r() * TAU, v = (0.35 + r() * 0.65) * power; if (this.gibs.length < 220) this.gibs.push({ s, x, y, z, vx: Math.cos(a) * v + ax, vy: Math.sin(a) * v * 0.7 + ay, vz: 70 + r() * 90, a: r() * 8, va: (r() - 0.5) * 34, bloom, rest: 0, keep }); }
  vine(x: number, y: number, z: number, ax: number, ay: number, len = 9) {
    if (this.vines.length > 50) return; const r = this.rnd, a = r() * TAU, pink = r() < 0.35, p = [];
    const curl = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.7); len = Math.round(len * 1.6);
    for (let i = 0; i < len; i++) { const s = (1 - i / len) * 2 + 0.5, w = a + i * curl, vx = (Math.cos(a) * 46 + ax + Math.cos(w) * 95) * s / 60, vy = (Math.sin(a) * 32 + ay + Math.sin(w) * 75) * s / 60, vz = (40 + r() * 70) * s / 60; p.push({ x, y, z, ox: x - vx, oy: y - vy, oz: z - vz }); }
    this.vines.push({ p, t: 0, c: pink ? '#f0b8d0' : '#a8ca58', d: pink ? '#c65197' : '#468232' });
  }
  say(text: string, x: number, y: number, colour = '#ebede9') { if (this.state !== 'attract' && this.floats.length < 4 && Math.abs(x - this.p.x) + Math.abs(y + 6 - this.p.y) > 44) this.floats.push({ s: label(text, colour), x, y, t: 0 }); }
  glow(x: number, y: number, r: number, t: number, rgb = '255,236,190') { if (this.glows.length < 40) this.glows.push({ x, y, r, t, rgb }); }
  thump(amount: number, hold = 0) { if (this.calm) { this.shake = 0; return; } if (this.state === 'attract') amount *= 0.25; this.shake = Math.min(1, this.shake + amount); this.freeze = Math.max(this.freeze, hold); }

  plant(x: number, y: number, n: number, bloom: Bloom, wide = 12) {
    const r = this.rnd;
    for (let i = 0; i < n; i++) {
      let fx = 0, fy = 0; for (let k = 0; k < 6; k++) { const a = r() * TAU, d = Math.sqrt(r()) * wide + 2; fx = clamp(x + Math.cos(a) * d, 32, W - 32); fy = clamp(y + Math.sin(a) * d * 0.7, EDGE + 6, H - 24); if (!this.blocked(fx, fy, 2)) break; }
      if (this.blocked(fx, fy, 0)) continue;
      const b = r() < 0.8 ? bloom : BLOOMS[(r() * BLOOMS.length) | 0]!; this.flowers.push({ x: fx | 0, y: fy | 0, s: b.sprites[(r() * b.sprites.length) | 0]!, t: -i * 0.07 - 0.12, lean: r() * TAU, bloom: b }); this.grown++;
    }
    while (this.flowers.length > 1500) { const f = this.flowers.shift()!; this.old.push(f); this.bed(f); }
  }

  /** Past 1,500, the oldest flowers stop swaying and are drawn once on a layer of their own. The mower can still cut them. */
  bed(f: Flower) { this.beds[1].drawImage(f.s, f.x - (f.s.width >> 1), f.y - f.s.height + 1); }
  /** Cuts the old flowers under the mower, then redraws the neighbours it clipped. */
  mow(x: number, y: number) {
    const gone = this.old.filter((f) => Math.abs(f.x - x) < 21 && Math.abs(f.y - y) < 11); if (!gone.length) return gone; const cut = new Set(gone); this.old = this.old.filter((f) => !cut.has(f));
    const g = this.beds[1], l = Math.round(x) - 32, t = Math.round(y) - 32, w = 64, h = 46; g.save(); g.beginPath(); g.rect(l, t, w, h); g.clip(); g.clearRect(l, t, w, h); for (const f of this.old) if (Math.abs(f.x - x) < 48 && Math.abs(f.y - y) < 56) this.bed(f); g.restore(); return gone;
  }

  /* ---------- taking them apart ---------- */
  hit(z: Zed, dmg: number, ax: number, ay: number, how: 'seed' | 'blade' | 'blast' = 'seed') {
    if (z.dead || z.rise > 0.55) return; const r = this.rnd, b = z.look.bloom, l = Math.hypot(ax, ay) || 1, ux = ax / l, uy = ay / l, big = z.kind === 'bruiser', tall = big ? 20 : z.kind === 'gnome' ? 9 : 13;
    z.hp -= dmg; z.flash = 0.07; const push = (how === 'blast' ? 150 : how === 'blade' ? 16 : 12 + dmg * 2.4) / (z.kind === 'mower' ? 30 : big ? 4 : 1); z.kx += ux * push; z.ky += uy * push;
    this.spray(z.x, z.y, z.crawl ? 5 : tall * (0.4 + r() * 0.5), how === 'blade' ? 7 : 4 + Math.min(8, dmg / 4), b, ux * 62, uy * 62, 42, 60); this.stain(z.x + ux * 9, z.y + uy * 7, 3 + dmg / 9, b, ux * 20, uy * 16);
    sound.hit(how === 'blade');
    if (z.kind === 'mower') { if (r() < 0.3) this.gib(CHUNKS(['#a4dddb', '#3c7ca0'])[(r() * 3) | 0]!, z.x, z.y, 12, ux * 50, uy * 50, null); if (z.hp <= 0) this.wreck(z); return; }
    if (how === 'blast' ? z.hp <= 0 : z.hp < -dmg * 1.1 && dmg > 14) return this.burst(z, ux, uy);
    const q = r();
    if (q < 0.36) { z.headHp -= dmg; if (z.headHp <= 0 && !big) { z.hp = 0; return this.behead(z, ux, uy); } if (z.headHp < z.max * 0.28 && r() < 0.5) this.gib(CHUNKS([z.look.skin.h, z.look.skin.s])[(r() * 3) | 0]!, z.x, z.y, tall + 5, ux * 40, uy * 40, b); }
    else if (q < 0.66 && z.arms) { z.armHp -= dmg; if (z.armHp <= 0) this.sever(z, ux, uy); }
    else if (q < 0.84 && !z.crawl) { z.legHp -= dmg; if (z.legHp <= 0 && !big && z.hp > 0) this.uproot(z, ux, uy); }
    if (z.hp <= 0) { const k = r(); if (z.crawl || big) return this.burst(z, ux, uy); return k < 0.4 ? this.behead(z, ux, uy) : k < 0.72 ? this.halve(z, ux, uy) : this.burst(z, ux, uy); }
  }
  sever(z: Zed, ux: number, uy: number) { z.arms--; z.armHp = z.max * 0.24; const b = z.look.bloom; this.gib(z.look.arm, z.x, z.y, 12, ux * 60, uy * 60, b, 60); this.spray(z.x, z.y, 10, 16, b, ux * 40, uy * 40, 55, 90); this.vine(z.x, z.y, 10, ux * 40, uy * 40, 6); if (z.arms === 0) this.say(WORDS.arms, z.x, z.y - 26); this.thump(0.06, 0.012); }
  uproot(z: Zed, ux: number, uy: number) { z.crawl = true; z.speed *= 0.62; const b = z.look.bloom; for (let i = 0; i < 2; i++) this.gib(z.look.leg, z.x, z.y, 4, ux * 50, uy * 50, b, 70); this.spray(z.x, z.y, 5, 22, b, ux * 30, uy * 30, 70, 80); this.vine(z.x, z.y, 5, ux * 20, uy * 20); this.gib(INSIDES.root, z.x, z.y, 5, 0, 0, b); this.say(WORDS.legs, z.x, z.y - 22); this.thump(0.08, 0.02); }
  scored(z: Zed, text: string) {
    z.dead = true; this.kills++; this.streak++; this.streakT = 2; const b = z.look.bloom;
    if (this.rnd() < 0.3 || z.kind === 'bruiser') this.say(text, z.x, z.y - 28, b.petals[0]); sound.kill(this.streak);
    if (this.rnd() < (this.life < 4 ? 0.06 : 0.02) || (z.kind === 'bruiser' && this.rnd() < 0.4)) this.suns.push({ x: z.x, y: z.y, t: 0 });
    if (this.mods.compost && this.kills % (30 - this.mods.compost * 7) === 0) this.regrow(1);
    if (this.mods.pods) for (let i = 0; i < 4 + this.mods.pods * 2; i++) { const a = (i / (4 + this.mods.pods * 2)) * TAU + this.rnd(); this.bolts.push({ kind: 'seed', x: z.x, y: z.y, z: 7, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, vz: 0, dmg: 12 * this.mods.dmg, pierce: 0, life: 0.3, hit: new Set([z.id]), foe: false, big: 0 }); }
  }
  worth(z: Zed) { return BORN[z.kind].flowers + (this.streak >= 20 ? 2 : this.streak >= 8 ? 1 : 0); }
  behead(z: Zed, ux: number, uy: number) {
    const b = z.look.bloom, l = z.look; this.scored(z, WORDS.head); const tall = z.kind === 'gnome' ? 13 : 18;
    if (this.rnd() < 0.55) this.gib(l.head, z.x, z.y, tall, ux * 95, uy * 95, b, 30); else { this.gib(l.skull, z.x, z.y, tall, ux * 70, uy * 70, b, 30); this.gib(INSIDES.brain, z.x, z.y, tall + 4, ux * 50, uy * 50, b, 70); this.gib(INSIDES.eye, z.x, z.y, tall, ux * 60, uy * 60, null); for (const c of CHUNKS([l.skin.h, l.skin.s])) this.gib(c, z.x, z.y, tall, ux * 60, uy * 60, b); }
    if (l.hat) this.gib(l.hat, z.x, z.y, tall + 9, ux * 30, uy * 30, null, 40);
    this.spray(z.x, z.y, tall, 34, b, ux * 50, uy * 50, 75, 130); this.stain(z.x + ux * 12, z.y + uy * 10, 9, b, ux * 34, uy * 26);
    this.rests.push({ look: l, kind: z.kind, legs: false, x: z.x, y: z.y, vx: z.kx * 0.2 + ux * 20, vy: z.ky * 0.2 + uy * 16, t: 0.5 + this.rnd() * 1.1, face: z.face, flowers: this.worth(z) }); this.thump(0.13, 0.035);
  }
  halve(z: Zed, ux: number, uy: number) {
    const b = z.look.bloom, l = z.look; this.scored(z, WORDS.half); this.gib(l.head, z.x, z.y, 18, ux * 80, uy * 80, b, 40); this.gib(l.top, z.x, z.y, 12, ux * 90, uy * 90, b, 40); for (let i = 0; i < z.arms; i++) this.gib(l.arm, z.x, z.y, 12, ux * 70, uy * 70, b, 70); if (l.hat) this.gib(l.hat, z.x, z.y, 24, ux * 30, uy * 30, null, 50);
    for (let i = 0; i < 3; i++) this.vine(z.x, z.y, 9, ux * 50, uy * 50, 10); this.gib(INSIDES.rib, z.x, z.y, 10, ux * 50, uy * 50, b); this.gib(VEG[(this.rnd() * VEG.length) | 0]!, z.x, z.y, 10, ux * 50, uy * 50, b);
    this.spray(z.x, z.y, 9, 46, b, ux * 60, uy * 60, 85, 110); this.stain(z.x + ux * 10, z.y + uy * 8, 11, b, ux * 38, uy * 28);
    this.rests.push({ look: l, kind: z.kind, legs: true, x: z.x, y: z.y, vx: (this.rnd() - 0.5) * 70, vy: (this.rnd() - 0.5) * 50, t: 0.5 + this.rnd() * 0.9, face: z.face, flowers: this.worth(z) }); this.thump(0.18, 0.045);
  }
  burst(z: Zed, ux: number, uy: number) {
    const b = z.look.bloom, l = z.look, big = z.kind === 'bruiser', r = this.rnd; this.scored(z, WORDS.burst); const go = big ? 130 : 105;
    if (r() < 0.5 && !big) this.gib(l.head, z.x, z.y, 18, ux * 60, uy * 60, b, go); else { this.gib(l.skull, z.x, z.y, 18, ux * 50, uy * 50, b, go); this.gib(INSIDES.brain, z.x, z.y, 20, ux * 40, uy * 40, b, go); this.gib(INSIDES.eye, z.x, z.y, 18, 0, 0, null, go); this.gib(INSIDES.eye, z.x, z.y, 18, 0, 0, null, go); }
    if (!z.crawl) for (let i = 0; i < 2; i++) this.gib(l.leg, z.x, z.y, 4, ux * 40, uy * 40, b, go); for (let i = 0; i < z.arms; i++) this.gib(l.arm, z.x, z.y, 11, ux * 50, uy * 50, b, go); if (l.hat) this.gib(l.hat, z.x, z.y, 24, 0, 0, null, go);
    this.gib(l.top, z.x, z.y, 11, ux * 50, uy * 50, b, go); this.gib(l.bottom, z.x, z.y, 7, ux * 50, uy * 50, b, go);
    for (let i = 0; i < (big ? 9 : 4); i++) this.gib(VEG[(r() * VEG.length) | 0]!, z.x, z.y, 10, ux * 30, uy * 30, b, go); for (let i = 0; i < (big ? 7 : 3); i++) this.vine(z.x, z.y, 9, ux * 30, uy * 30, 11); if (big) for (const c of [...CHUNKS(['#c4dcb8', '#8fb49a']), ...CHUNKS(['#8fb49a', '#5f8678'])]) this.gib(c, z.x, z.y, 20, 0, 0, b, go);
    this.spray(z.x, z.y, 10, big ? 170 : 78, b, ux * 30, uy * 30, big ? 150 : 110, big ? 190 : 140); this.stain(z.x, z.y, big ? 24 : 15, b, ux * 24, uy * 18); this.glow(z.x, z.y - 8, big ? 70 : 44, 0.14, '255,240,225'); this.plant(z.x, z.y, this.worth(z), b, big ? 22 : 13); this.thump(big ? 0.45 : 0.2, big ? 0.09 : 0.04);
  }
  wreck(z: Zed) {
    const r = this.rnd; this.scored(z, WORDS.mower); this.boom(z.x, z.y, 62, 120); for (let i = 0; i < 26; i++) this.gib(CHUNKS([['#a4dddb', '#3c7ca0'], ['#577277', '#202e37'], ['#c7cfcc', '#819796']][i % 3]!)[i % 3]!, z.x, z.y, 12, 0, 0, null, 190);
    this.gib(z.look.head, z.x, z.y, 26, 0, 0, z.look.bloom, 120); this.gib(z.look.torso, z.x, z.y, 18, 0, 0, z.look.bloom, 120); for (let i = 0; i < 4; i++) this.gib(i % 2 ? z.look.arm : z.look.leg, z.x, z.y, 16, 0, 0, z.look.bloom, 130); for (let i = 0; i < 9; i++) { this.vine(z.x, z.y, 14, 0, 0, 12); this.gib(VEG[(r() * VEG.length) | 0]!, z.x, z.y, 14, 0, 0, z.look.bloom, 140); }
    for (const b of BLOOMS) { this.spray(z.x, z.y, 14, 50, b, 0, 0, 190, 210); this.stain(z.x, z.y, 26, b); this.plant(z.x, z.y, 5, b, 52); } this.suns.push({ x: z.x - 12, y: z.y, t: 0 }, { x: z.x + 12, y: z.y + 6, t: 0 }); this.slow = Math.max(this.slow, 0.9); this.thump(1, 0.12);
  }
  boom(x: number, y: number, radius: number, dmg: number, mine = true) {
    sound.boom(); this.glow(x, y - 4, radius * 1.9, 0.22, '255,226,160'); this.thump(0.34, 0.03);
    for (let i = 0; i < 46; i++) { const a = this.rnd() * TAU, s = radius * (2 + this.rnd() * 2.4); this.bit(x, y, 5, Math.cos(a) * s, Math.sin(a) * s * 0.7, this.rnd() * 90, ['#f6e08a', '#e8c170', '#ebede9', '#de9e41'][(this.rnd() * 4) | 0]!, 1 + ((this.rnd() * 3) | 0), 0.2); }
    if (mine) for (const z of [...this.zeds]) { const d = Math.hypot(z.x - x, (z.y - y) * 1.25); if (d < radius + z.r) this.hit(z, dmg * (1 - (d / (radius + z.r)) * 0.55), z.x - x, z.y - y, 'blast'); }
  }
  regrow(n: number) { for (let i = 0; i < n; i++) { const gone = this.p.petals.map((v, k) => (v > 0 ? -1 : k)).filter((k) => k >= 0); if (!gone.length) return; this.p.petals[gone[(this.rnd() * gone.length) | 0]!] = 0.05; } sound.grow(); }
  hurt(n: number, ax: number, ay: number) {
    const p = this.p; if (p.safe > 0 || p.dead || this.state === 'cleared') return; if (this.state === 'attract' && this.life < 4) this.regrow(4);
    for (let i = 0; i < n; i++) { const has = p.petals.map((v, k) => (v > 0 ? k : -1)).filter((k) => k >= 0); if (!has.length) break; p.petals[has[(this.rnd() * has.length) | 0]!] = 0; for (let k = 0; k < 7; k++) this.bit(p.x, p.y, 17, ax * 50 + (this.rnd() - 0.5) * 70, ay * 50 + (this.rnd() - 0.5) * 60, 40 + this.rnd() * 60, k < 5 ? PETAL_ME.b : PETAL_ME.c, 2 + (k % 2)); }
    p.safe = 0.9; p.hurt = 0.35; p.vx += ax * 150; p.vy += ay * 150; sound.hurt(); this.thump(0.4, 0.07); this.flash = this.calm ? 0 : 0.12; this.on('hurt');
    if (!this.life) this.die(ax, ay);
  }
  die(ax: number, ay: number) {
    const p = this.p, me: Bloom = { ...BLOOMS[1]!, petals: ['#f6e08a', '#e8c170', '#de9e41'], petal: ['#f6e08a', '#e8c170', '#e8c170', '#de9e41', '#884b2b'] }; p.dead = true; this.state = 'over'; this.overT = 0; this.slow = 1.5; this.thump(1, 0.16); sound.saw(false); sound.over();
    this.gib(FACES_ME[2]!, p.x, p.y, 18, ax * 60, ay * 60, me, 40); this.gib(BODY, p.x, p.y, 8, ax * 20, ay * 20, me, 40); this.gib(GUNS[p.gun], p.x, p.y, 10, 0, 0, null, 70); for (let i = 0; i < 6; i++) this.vine(p.x, p.y, 10, 0, 0, 10); for (let i = 0; i < 40; i++) this.gib(HUSK, p.x, p.y, 16, 0, 0, null, 130); this.spray(p.x, p.y, 16, 160, me, 0, 0, 130, 190); this.stain(p.x, p.y, 20, me);
    this.plant(p.x, p.y, 9, me, 16);
  }

  /* ---------- one sixtieth of a second ---------- */
  step(dt: number) {
    if (this.freeze > 0) { this.freeze -= dt; return; }
    if (this.slow > 0) { this.slow -= dt; if (!this.calm) dt *= 0.32; }
    this.time += dt; this.shake = this.calm ? 0 : Math.max(0, this.shake - dt * 2.1); this.flash = Math.max(0, this.flash - dt); this.kickX *= 0.82; this.kickY *= 0.82;
    if ((this.streakT -= dt) < 0) this.streak = 0;
    if (this.bot) this.think();
    this.stepPlayer(dt); this.stepBolts(dt); this.stepZeds(dt); this.stepMess(dt); this.stepWave(dt);
    const p = this.p, lookX = this.input.auto ? Math.cos(p.aim) * 16 : clamp((this.input.aimX - p.x) * 0.22, -46, 46), lookY = this.input.auto ? Math.sin(p.aim) * 12 : clamp((this.input.aimY - p.y) * 0.22, -36, 36), e = 1 - Math.exp(-dt * 7);
    this.cam.x += (p.x + lookX - this.cam.x) * e; this.cam.y += (p.y - 8 + lookY - this.cam.y) * e;
  }
  stepWave(dt: number) {
    if (this.state === 'over') { this.overT += dt; return; }
    if (this.queue.length) { this.nextSpawn -= dt; const room = this.zeds.length < Math.min(85, 16 + this.wave * 7); if (this.nextSpawn <= 0 && room) { const k = this.queue.shift()!; this.spawn(k); if (k === 'gnome') for (let i = 0; i < 2 && this.queue[0] === 'gnome'; i++) this.spawn(this.queue.shift()!); this.nextSpawn = Math.max(0.1, 0.8 - this.wave * 0.085) * (0.5 + this.rnd()); } }
    else if (!this.zeds.length && !this.rests.length) { if (this.state === 'attract') this.startWave(4 + ((this.rnd() * 4) | 0)); else if (this.state === 'play') { this.state = 'cleared'; this.clearT = 0; this.rot(0.3); this.slow = 0.35; sound.clear(); } }
    if (this.state === 'cleared') { const was = this.clearT; this.clearT += dt; if (was < 0.9 && this.clearT >= 0.9) this.on('clear'); }
  }
  nearest(x: number, y: number, max = 1e9) { let best: Zed | null = null, d2 = max * max; for (const z of this.zeds) { if (z.rise > 0.5) continue; const d = (z.x - x) ** 2 + (z.y - y) ** 2; if (d < d2) { d2 = d; best = z; } } return best; }
  think() {
    const p = this.p, i = this.input; let x = (W / 2 - p.x) * 0.0016, y = (H / 2 + 20 - p.y) * 0.0022, close = 0;
    for (const z of this.zeds) { const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1, big = z.kind === 'mower' ? 3 : z.kind === 'bruiser' ? 1.6 : 1; if (d < 95) { const w = (big * 34) / (d * d) * 8; x += (dx / d) * w + (-dy / d) * w * 0.55 * this.circle; y += (dy / d) * w + (dx / d) * w * 0.55 * this.circle; } if (d < 24 * big) close++; }
    for (const b of this.bolts) if (b.foe) { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy); if (d < 50) { x += -b.vy * 0.02; y += b.vx * 0.02; } }
    if (p.gun === 'trimmer' || this.zeds.length < 3) { const t = this.nearest(p.x, p.y); if (t && t.kind !== 'mower' && this.life > 2 && close < 3) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1, w = d > 24 ? 1.6 : -0.4; x += (dx / d) * w; y += (dy / d) * w; } }
    if (this.blocked(p.x, p.y, 16)) { x += (p.x - W / 2) * 0.05; y += (p.y - H / 2) * 0.05; }
    if (this.rnd() < 0.004) this.circle *= -1; for (const s of this.suns) { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if (d < 90 && this.life < this.mods.petals) { x += (dx / d) * 0.7; y += (dy / d) * 0.7; } }
    const l = Math.hypot(x, y); i.x = l > 0.12 ? x / Math.max(l, 0.6) : 0; i.y = l > 0.12 ? y / Math.max(l, 0.6) : 0; i.auto = true; i.dash = close >= 3;
  }
  stepPlayer(dt: number) {
    const p = this.p, i = this.input; if (p.dead) return; for (let k = 0; k < p.petals.length; k++) if (p.petals[k]! > 0 && p.petals[k]! < 1) p.petals[k] = Math.min(1, p.petals[k]! + dt * 3);
    p.safe -= dt; p.hurt -= dt; p.cool -= dt; p.dashCool -= dt; p.recoil *= 0.8; const l = Math.hypot(i.x, i.y), mx = l > 1 ? i.x / l : i.x, my = l > 1 ? i.y / l : i.y, top = 88 * this.mods.speed;
    if (i.dash && p.dashCool <= 0 && l > 0.1) { p.dashT = 0.17; p.dashCool = 0.85 / this.mods.speed; p.safe = Math.max(p.safe, 0.28); p.vx = (mx / l) * 330 * Math.max(l, 1); p.vy = (my / l) * 330 * Math.max(l, 1); const v = Math.hypot(p.vx, p.vy); p.vx *= 330 / v; p.vy *= 330 / v; sound.dash(); }
    i.dash = false;
    if (p.dashT > 0) { p.dashT -= dt; if (this.rnd() < 0.7) this.bit(p.x, p.y, 4 + this.rnd() * 12, 0, 0, 10, '#f6e08a', 1); } else { const e = 1 - Math.exp(-dt * 13); p.vx += (mx * top - p.vx) * e; p.vy += (my * top * 0.9 - p.vy) * e; }
    p.x += p.vx * dt; p.y += p.vy * dt; this.keepIn(p, 5); p.walk += Math.hypot(p.vx, p.vy) * dt * 0.16;
    let fire = i.fire; if (i.auto) { const t = this.nearest(p.x, p.y, p.gun === 'trimmer' ? 60 : 170); if (t) { const to = Math.atan2(t.y - p.y, t.x - p.x); p.aim += Math.atan2(Math.sin(to - p.aim), Math.cos(to - p.aim)) * (1 - Math.exp(-dt * 20)); } else if (l > 0.2) p.aim = Math.atan2(my, mx); fire = !!t; } else p.aim = Math.atan2(i.aimY - (p.y - 8), i.aimX - p.x);
    p.face = Math.cos(p.aim) >= 0 ? 1 : -1; p.buzz = Math.max(0, p.buzz - dt);
    if (fire && this.state !== 'cleared') this.shoot(); sound.saw(p.buzz > 0);
    for (let k = this.suns.length - 1; k >= 0; k--) { const s = this.suns[k]!; s.t += dt; const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy); if (d < 46) { s.x += (dx / d) * 130 * dt; s.y += (dy / d) * 130 * dt; } if (d < 9) { this.suns.splice(k, 1); this.regrow(1); this.glow(p.x, p.y - 12, 50, 0.3); } else if (s.t > 16) this.suns.splice(k, 1); }
  }
  shoot() {
    const p = this.p, s = STATS[p.gun], m = this.mods, r = this.rnd; if (p.cool > 0) return; p.cool = s.every / m.rate; const c = Math.cos(p.aim), n = Math.sin(p.aim); p.recoil = Math.min(4, p.recoil + s.kick); if (!this.calm) { this.kickX -= c * s.kick * 0.7; this.kickY -= n * s.kick * 0.7; }
    if (p.gun === 'trimmer') {
      p.buzz = 0.1; for (const z of [...this.zeds]) { const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy); if (d < 29 + z.r && Math.cos(Math.atan2(dy, dx) - p.aim) > (d < 14 ? 0 : 0.72)) { this.hit(z, s.dmg * m.dmg, c * 40 + (r() - 0.5) * 60, n * 40 + (r() - 0.5) * 60, 'blade'); this.shake = Math.max(this.shake, this.calm ? 0 : 0.16); } } return;
    }
    const gx = p.x + c * 13, gy = p.y + n * 13; this.glow(gx, gy - 8, p.gun === 'scatter' ? 62 : 40, 0.05); sound.shoot(p.gun);
    for (let k = 0; k < s.n; k++) { const a = p.aim + (r() - 0.5) * s.spread * 2, v = s.speed * (s.n > 1 ? 0.75 + r() * 0.4 : 1); this.bolts.push({ kind: p.gun, x: gx, y: gy, z: 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: p.gun === 'hive' ? 62 : 0, dmg: s.dmg * m.dmg, pierce: m.pierce, life: s.life * (s.n > 1 ? 0.8 + r() * 0.4 : 1), hit: new Set(), foe: false, big: m.dmg > 1.3 ? 1 : 0 }); }
    this.gib(HUSK, p.x + c * 4, p.y + n * 4, 9, -n * 28 - c * 14, c * 28 - n * 14, null, 14, r() < 0.5);
  }
  stepBolts(dt: number) {
    const p = this.p;
    for (let k = this.bolts.length - 1; k >= 0; k--) {
      const b = this.bolts[k]!; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let gone = b.life <= 0 || b.x < 26 || b.x > W - 26 || b.y < EDGE - 4 || b.y > H - 14;
      if (b.kind === 'hive') { b.vz -= 150 * dt; b.z += b.vz * dt; if (b.z < 2) gone = true; }
      if (b.foe) { if (Math.hypot(p.x - b.x, p.y - b.y) < 7) { const l = Math.hypot(b.vx, b.vy); this.hurt(1, b.vx / l, b.vy / l); gone = true; } }
      else for (const z of this.zeds) { if (z.dead || z.rise > 0.55 || b.hit.has(z.id)) continue; const dx = z.x - b.x, dy = z.y - b.y, rr = z.r + 2 + b.big; if (dx * dx + dy * dy * 1.1 > rr * rr) continue; if (b.kind === 'hive') { gone = true; break; } b.hit.add(z.id); this.hit(z, b.dmg, b.vx, b.vy); if (b.pierce-- <= 0) { gone = true; break; } }
      if (gone) { if (b.kind === 'hive') { this.boom(b.x, b.y, 36, b.dmg); for (let n = 0; n < 5; n++) this.bees.push({ x: b.x, y: b.y - 6, vx: (this.rnd() - 0.5) * 160, vy: (this.rnd() - 0.5) * 160, t: this.rnd() * 9, life: 3.4, sting: 0, slot: 0 }); } else if (b.life <= 0) this.bit(b.x, b.y, b.z, 0, 0, 20, '#e8c170', 1); this.bolts.splice(k, 1); }
    }
    const mine = this.bees.filter((b) => b.life === Infinity).length; if (mine < this.mods.bees * 2 && this.bees.length < 60) this.bees.push({ x: p.x, y: p.y, vx: 0, vy: 0, t: this.rnd() * 9, life: Infinity, sting: 0, slot: mine });
    for (let k = this.bees.length - 1; k >= 0; k--) {
      const b = this.bees[k]!; b.t += dt; b.life -= dt; b.sting -= dt; if (b.life <= 0) { this.bees.splice(k, 1); continue; } const z = this.nearest(b.life === Infinity ? p.x : b.x, b.life === Infinity ? p.y : b.y, 95), tx = z ? z.x : p.x + Math.cos(b.t * 2 + b.slot * 2) * 20, ty = z ? z.y - 10 : p.y - 12 + Math.sin(b.t * 2 + b.slot * 2) * 13, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
      b.vx += ((dx / d) * 175 - b.vx) * dt * 5 + Math.sin(b.t * 23) * 9; b.vy += ((dy / d) * 175 - b.vy) * dt * 5 + Math.cos(b.t * 19) * 9; b.x += b.vx * dt; b.y += b.vy * dt; if (z && d < 9 && b.sting <= 0) { b.sting = 0.28; this.hit(z, 6 * this.mods.dmg, b.vx, b.vy); }
    }
  }
  keepIn(o: { x: number; y: number }, r: number, solid = true) {
    o.x = clamp(o.x, 30 + r, W - 30 - r); o.y = clamp(o.y, EDGE + 4 + r, H - 22 - r); if (!solid) return;
    for (const q of this.world.props) { if (!q.r) continue; const dx = o.x - q.x, dy = (o.y - q.y) * 1.3, d = Math.hypot(dx, dy), m = q.r + r; if (d < m && d > 0.01) { o.x = q.x + (dx / d) * m; o.y = q.y + ((dy / d) * m) / 1.3; } }
    const ex = (o.x - W / 2) / (48 + r), ey = (o.y - H / 2) / (31 + r), e = Math.hypot(ex, ey); if (e < 1 && e > 0.001) { o.x = W / 2 + (ex / e) * (48 + r); o.y = H / 2 + (ey / e) * (31 + r); }
  }
  stepZeds(dt: number) {
    const p = this.p, zs = this.zeds;
    for (const z of zs) {
      if (z.dead) continue; z.t += dt; z.flash -= dt; if (z.rise > 0) { z.rise -= dt; if (this.rnd() < 0.3) this.bit(z.x + (this.rnd() - 0.5) * 12, z.y, 1, (this.rnd() - 0.5) * 30, (this.rnd() - 0.5) * 20, 50, this.rnd() < 0.5 ? '#5d5440' : '#3a3527', 2, 0); continue; }
      if (z.kind === 'mower') { this.drive(z, dt); continue; }
      const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1; let vx = dx / d, vy = dy / d, go = z.speed; if (p.dead) { vx = Math.cos(z.id + z.t * 0.3); vy = Math.sin(z.id * 2 + z.t * 0.3); go *= 0.5; }
      if (z.kind === 'scarecrow' && !p.dead) { if (d < 90) { vx = -vx; vy = -vy; } else if (d < 130) { const q = vx; vx = -vy; vy = q; } z.aim -= dt; if (z.aim < 0 && d < 190) { z.aim = 2.1 + this.rnd(); z.bite = 0.25; const fan = this.wave >= 7 ? 1 : 0, go2 = 92 + this.wave * 3, to = Math.atan2(dy, dx); for (let n = -fan; n <= fan; n++) this.bolts.push({ kind: 'thorn', x: z.x, y: z.y, z: 11, vx: Math.cos(to + n * 0.3) * go2, vy: Math.sin(to + n * 0.3) * go2, vz: 0, dmg: 1, pierce: 0, life: 3, hit: new Set(), foe: true, big: 0 }); } }
      const stumble = z.kind === 'gnome' ? 1 : 0.55 + 0.45 * Math.max(0, Math.sin(z.t * (z.crawl ? 5 : 6.4))), wob = Math.sin(z.t * 1.3 + z.id) * 0.35, cx = vx * Math.cos(wob) - vy * Math.sin(wob), cy = vx * Math.sin(wob) + vy * Math.cos(wob);
      z.x += (cx * go * stumble + z.kx) * dt; z.y += (cy * go * stumble * 0.9 + z.ky) * dt; const f = Math.exp(-dt * 8); z.kx *= f; z.ky *= f; if (Math.abs(dx) > 2) z.face = (z.kind === 'scarecrow' || p.dead ? dx : vx) >= 0 ? 1 : -1; z.up = vy < -0.82;
      if (z.crawl && this.rnd() < 0.2) this.stain(z.x - z.face * 7, z.y, 2, z.look.bloom);
      const reach = z.r + 8; if (z.kind !== 'scarecrow') { if (d < reach && !p.dead) { z.bite += dt; if (z.bite > (z.kind === 'gnome' ? 0.1 : 0.2)) { z.bite = -0.5; this.hurt(z.kind === 'bruiser' ? 2 : 1, dx / d, dy / d); } } else z.bite = Math.max(0, z.bite - dt); } else z.bite -= dt;
    }
    for (let i = 0; i < zs.length; i++) { const a = zs[i]!; if (a.kind === 'mower') continue; for (let j = i + 1; j < zs.length; j++) { const b = zs[j]!; if (b.kind === 'mower') continue; const dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r - 1; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 0.1; if (d < m) { const q = ((m - d) / d) * 0.25, wa = b.r / (a.r + b.r), wb = 1 - wa; a.x -= dx * q * wa * 2; a.y -= dy * q * wa * 2; b.x += dx * q * wb * 2; b.y += dy * q * wb * 2; } } this.keepIn(a, a.r * 0.6); }
    if (zs.some((z) => z.dead)) this.zeds = zs.filter((z) => !z.dead);
    for (let k = this.rests.length - 1; k >= 0; k--) {
      const r = this.rests[k]!; r.t -= dt; r.vx += (this.rnd() - 0.5) * 26; r.vy += (this.rnd() - 0.5) * 20; r.x += r.vx * dt; r.y += r.vy * dt; this.keepIn(r, 4); const top = r.legs ? 8 : r.kind === 'gnome' ? 9 : 14; if (this.rnd() < 0.85) this.spray(r.x, r.y, top, 3, r.look.bloom, 0, 0, 20, 125); if (this.rnd() < 0.3) this.stain(r.x, r.y, 3, r.look.bloom); if (r.legs && this.rnd() < 0.05) this.vine(r.x, r.y, top, 0, 0, 7); if (this.rnd() < 0.05) this.gib(VEG[(this.rnd() * VEG.length) | 0]!, r.x, r.y, top, 0, 0, r.look.bloom, 50);
      if (r.t <= 0) { this.rests.splice(k, 1); const g = this.world.paint, s = onSide(faceOf(r.legs ? r.look.bottom : r.look.torso, r.face)); this.stain(r.x, r.y, 10, r.look.bloom); g.drawImage(s, (r.x - s.width / 2) | 0, (r.y - s.height / 2) | 0); if (!r.legs) { const cut = INSIDES.onion; g.drawImage(cut, (r.x - s.width / 2 - 6) | 0, (r.y - 4) | 0); g.drawImage(INSIDES.rib, (r.x - s.width / 2 - 11) | 0, (r.y - 1) | 0); } else g.drawImage(INSIDES.cabbage, (r.x - s.width / 2 - 7) | 0, (r.y - 4) | 0); g.drawImage(r.look.leg, (r.x + 3) | 0, (r.y - 1) | 0); g.drawImage(r.look.leg, (r.x + 2) | 0, (r.y + 3) | 0); this.spray(r.x, r.y, 4, 14, r.look.bloom, 0, 0, 50, 60); this.plant(r.x, r.y, r.flowers, r.look.bloom); sound.grow(); }
    }
  }
  drive(z: Zed, dt: number) {
    const p = this.p, dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1; z.aim -= dt; if (z.hp < z.max * 0.5 && this.rnd() < 0.4) this.bit(z.x - z.face * 14, z.y, 16, (this.rnd() - 0.5) * 10, 0, 50, this.rnd() < 0.5 ? '#577277' : '#394a50', 3, 0.3);
    if (z.mode === 0) { if (Math.abs(dx) > 6) z.face = dx > 0 ? 1 : -1; if (z.aim < 0) { z.mode = 1; z.aim = 2.2; z.dx = dx / d; z.dy = dy / d; sound.rev(); } }
    else {
      const v = 195 + this.wave * 5; z.x += z.dx * v * dt; z.y += z.dy * v * dt * 0.9; if (this.rnd() < 0.8) this.bit(z.x - z.dx * 16, z.y, 2, -z.dx * 50 + (this.rnd() - 0.5) * 50, (this.rnd() - 0.5) * 50, 50, ['#75a743', '#468232', '#a8ca58'][(this.rnd() * 3) | 0]!, 2);
      let cut = 0; for (let i = this.flowers.length - 1; i >= 0; i--) { const f = this.flowers[i]!; if (Math.abs(f.x - z.x) < 21 && Math.abs(f.y - z.y) < 11) { this.flowers.splice(i, 1); cut++; if (cut < 8) this.spray(f.x, f.y, 5, 4, f.bloom, 0, 0, 70, 80); } } for (const f of this.mow(z.x, z.y)) { cut++; if (cut < 8) this.spray(f.x, f.y, 5, 4, f.bloom, 0, 0, 70, 80); } this.grown = Math.max(0, this.grown - cut); const mx = (z.x - 20) | 0, my = (z.y - 9) | 0; if (mx > 0 && my > 0) this.world.paint.drawImage(this.world.clean.canvas, mx, my, 40, 15, mx, my, 40, 15);
      for (const o of [...this.zeds]) if (o !== z && !o.dead && o.kind !== 'mower' && Math.hypot(o.x - z.x, o.y - z.y) < 23 + o.r * 0.5) { o.rise = 0; this.burst(o, z.dx, z.dy); }
      const ox = z.x, oy = z.y; this.keepIn(z, 20, false); if (ox !== z.x || oy !== z.y || z.aim < 0) { z.mode = 0; z.aim = 1.25; this.thump(ox !== z.x || oy !== z.y ? 0.4 : 0.05); }
    }
    if (Math.abs(dx) < 26 && Math.abs(dy) < 13 && !p.dead) this.hurt(2, dx / d, dy / d);
  }
  /** Litter sinks back into the lawn, so new mess and old flowers both stay easy to see. */
  rot(share: number) { const k = this.world.paint; k.globalAlpha = share; k.drawImage(this.world.clean.canvas, 0, 0); k.globalAlpha = 1; }
  stepMess(dt: number) {
    const k = this.world.paint; if ((this.rotT -= dt) < 0) { this.rotT = 1.2; this.rot(0.05); }
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i]!; if (g.rest > 0) { g.rest -= dt; if (g.rest <= 0) { if (g.keep) { k.save(); k.translate(Math.round(g.x), Math.round(g.y)); k.rotate((Math.round(g.a) * Math.PI) / 4); k.drawImage(g.s, -g.s.width >> 1, -g.s.height >> 1); k.restore(); } this.gibs.splice(i, 1); } continue; }
      g.vz -= 330 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.a += g.va * dt; if (g.bloom && this.rnd() < 0.3) this.bit(g.x, g.y, g.z, g.vx * 0.2, g.vy * 0.2, 10, g.bloom.petal[(this.rnd() * 5) | 0]!, 2);
      if (g.x < 30 || g.x > W - 30) { g.vx *= -0.5; g.x = clamp(g.x, 30, W - 30); } if (g.y < EDGE || g.y > H - 22) { g.vy *= -0.5; g.y = clamp(g.y, EDGE, H - 22); }
      if (g.z <= 0) { g.z = 0; if (g.bloom && g.vz < -60) this.stain(g.x, g.y, 4, g.bloom, g.vx * 0.06, g.vy * 0.06); if (g.vz < -75) { g.vz *= -0.36; g.vx *= 0.55; g.vy *= 0.55; g.va *= 0.5; } else { g.rest = 0.35; g.a = Math.round(g.a); } }
    }
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i]!; b.t += dt; b.vz -= 210 * dt; if (b.vz < -46 * (b.flutter || 9)) b.vz = -46 * (b.flutter || 9); const f = 1 - dt * 1.7; b.vx *= f; b.vy *= f; b.x += (b.vx + Math.sin(b.t * 7) * 11 * b.flutter) * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z <= 0) { if (this.rnd() < 0.5) { k.fillStyle = b.c; k.fillRect(b.x | 0, b.y | 0, b.size, Math.max(1, b.size - 1)); } const last = this.bits.pop()!; if (i < this.bits.length) this.bits[i] = last; }
    }
    for (let i = this.vines.length - 1; i >= 0; i--) {
      const v = this.vines[i]!; v.t += dt; for (const q of v.p) { const vx = (q.x - q.ox) * 0.985, vy = (q.y - q.oy) * 0.985, vz = (q.z - q.oz) * 0.985; q.ox = q.x; q.oy = q.y; q.oz = q.z; const drag = q.z <= 0 ? 0.55 : 1; q.x += vx * drag; q.y += vy * drag; q.z = Math.max(0, q.z + vz - 300 * dt * dt); }
      for (let n = 0; n < 3; n++) for (let j = 1; j < v.p.length; j++) { const a = v.p[j - 1]!, b = v.p[j]!, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 0.01; if (d < 2.4) continue; const q = ((d - 2.4) / d) * 0.5; a.x += dx * q; a.y += dy * q; a.z = Math.max(0, a.z + dz * q); b.x -= dx * q; b.y -= dy * q; b.z = Math.max(0, b.z - dz * q); }
      for (let j = 2; j < v.p.length; j++) { const a = v.p[j - 2]!, b = v.p[j]!, m = v.p[j - 1]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01; if (d > 4) { const side = v.d === '#468232' ? 0.16 : -0.16; m.x += (-dy / d) * side; m.y += (dx / d) * side; a.x += (dx / d) * 0.1; a.y += (dy / d) * 0.1; b.x -= (dx / d) * 0.1; b.y -= (dy / d) * 0.1; } }
      if (v.t > 1.7) { this.drawVine(k, v, 0, 0); this.vines.splice(i, 1); }
    }
    for (const f of this.flowers) if (f.t < 2) f.t += dt; for (let i = this.floats.length - 1; i >= 0; i--) if ((this.floats[i]!.t += dt) > 0.95) this.floats.splice(i, 1); for (let i = this.glows.length - 1; i >= 0; i--) if ((this.glows[i]!.t -= dt) <= 0) this.glows.splice(i, 1);
  }

  /* ---------- drawing ---------- */
  drawVine(x: CanvasRenderingContext2D, v: Vine, cx: number, cy: number) {
    const dots: [number, number][] = []; for (let j = 1; j < v.p.length; j++) { const a = v.p[j - 1]!, b = v.p[j]!, ax = a.x - cx, ay = a.y - a.z - cy, dx = b.x - a.x, dy = b.y - b.z - (a.y - a.z), n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))); for (let i = 0; i < n; i++) dots.push([Math.round(ax + (dx * i) / n), Math.round(ay + (dy * i) / n)]); }
    x.fillStyle = INK; for (const [a, b] of dots) x.fillRect(a - 1, b - 1, 4, 4); x.fillStyle = v.d; for (const [a, b] of dots) x.fillRect(a, b, 2, 2); x.fillStyle = v.c; for (const [a, b] of dots) x.fillRect(a, b, 1, 1); if (v.d === '#468232') dots.forEach(([a, b], i) => { if (i % 7 === 4) x.fillRect(a + 2, b - 1, 2, 1); });
  }
  limb(x: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, sleeve: string, skin: string, size = 2) {
    const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1, at = (i: number) => [Math.round(ax + ((bx - ax) * i) / n), Math.round(ay + ((by - ay) * i) / n)] as const;
    x.fillStyle = INK; for (let i = 0; i <= n; i++) { const [a, b] = at(i); x.fillRect(a - 1, b - 1, size + 2, size + 2); } for (let i = 0; i <= n; i++) { const [a, b] = at(i); x.fillStyle = i < n * 0.45 ? sleeve : skin; x.fillRect(a, b, size, size); } const [a, b] = at(n); x.fillStyle = skin; x.fillRect(a, b - 1, size + 1, size + 1);
  }
  legs(x: CanvasRenderingContext2D, px: number, py: number, phase: number, colour: string, shoe: string, wide = 2, tall = 5) { for (const s of [-1, 1]) { const lift = Math.max(0, Math.sin(phase + (s > 0 ? Math.PI : 0))) * 2.4, lx = Math.round(px + s * (wide + 0.5) - wide / 2), ly = Math.round(py - lift); x.fillStyle = INK; x.fillRect(lx - 1, ly - tall - 1, wide + 3, tall + 2); x.fillStyle = colour; x.fillRect(lx, ly - tall, wide + 1, tall); x.fillStyle = shoe; x.fillRect(lx, ly - 2, wide + 1, 2); } }
  drawZed(x: CanvasRenderingContext2D, z: Zed, cx: number, cy: number) {
    const l = z.look, X = Math.round(z.x - cx), up = z.rise > 0 ? Math.round(Math.max(0, z.rise / 0.9) * 24) : 0, Y = Math.round(z.y - cy), hot = z.flash > 0, s = (q: Sprite) => (hot ? white(faceOf(q, z.face)) : faceOf(q, z.face)), f = z.face, big = z.kind === 'bruiser', gn = z.kind === 'gnome';
    if (z.kind === 'mower') { const j = z.mode ? (this.time * 40) & 1 : (this.time * 18) & 1, body = s(MOWER), left = X - (body.width >> 1), sx = X - f * 11; x.drawImage(s(l.torso), sx - (l.torso.width >> 1), Y - 29 + j); x.drawImage(s(z.hp < z.max * 0.4 ? l.skull : l.head), sx - (l.head.width >> 1) + f * 2, Y - (z.hp < z.max * 0.4 ? 35 : 41) + j); if (z.hp < z.max * 0.4) x.drawImage(s(INSIDES.brain), sx - 4 + f * 2, Y - 38 + j); x.drawImage(body, left, Y - body.height + 5 + j); this.limb(x, sx, Y - 24 + j, X + f * 1, Y - 23 + j, l.cloth.c, l.skin.s, 3); return; }
    if (up) { x.save(); x.beginPath(); x.rect(X - 24, Y - 60, 48, 61); x.clip(); }
    const y = Y + up, lean = Math.round(Math.sin(z.t * 3.2) * 1.2), skull = z.headHp < z.max * 0.28, dx = this.p.x - z.x, dy = this.p.y - z.y, d = Math.hypot(dx, dy) || 1, hx = dx / d, hy = dy / d, lunge = z.bite > 0 ? 4 : 0;
    if (z.crawl) {
      const t = s(onSide(l.torso)), claw = Math.sin(z.t * 5); for (let i = 0; i < 3; i++) { x.fillStyle = INK; x.fillRect(X - f * (8 + i * 3) - 1, Y - 4 + i * 2 - 1, 5, 3); x.fillStyle = i === 1 ? '#ebede9' : l.bloom.petals[1]; x.fillRect(X - f * (8 + i * 3), Y - 4 + i * 2, 3, 1); }
      if (z.arms > 1) this.limb(x, X + f * 4, Y - 6, X + f * (11 + claw * 3), Y - 5, l.cloth.C, l.skin.S); x.drawImage(t, X - (t.width >> 1), Y - t.height + 1); x.drawImage(s(skull ? l.skull : l.head), X + (f > 0 ? 1 : -l.head.width - 1), Y - 14 + lean); if (z.arms > 0) this.limb(x, X + f * 3, Y - 2, X + f * (11 - claw * 3), Y - 1, l.cloth.c, l.skin.s); if (up) x.restore(); return;
    }
    const legT = big ? 6 : gn ? 3 : 5, tb = y - legT + 2, tt = tb - l.torso.height, sh = tt + (big ? 4 : 3), len = big ? 11 : gn ? 5 : 8, wave = Math.sin(z.t * 4) * 1.5;
    this.legs(x, X, y, z.t * (gn ? 15 : 6.4), l.trousers, '#341c27', big ? 4 : gn ? 1 : 2, legT);
    const back = () => { if (z.arms > 1) this.limb(x, X + (big ? 5 : 2) * f, sh, X + hx * len + f * 3 + hx * lunge, sh + hy * len * 0.7 + wave + lunge * 0.3, l.cloth.C, l.skin.S, big ? 3 : 2); }, front = () => { if (z.arms > 0) this.limb(x, X - (big ? 7 : 3) * f, sh + 1, X + hx * len - f + hx * lunge, sh + 2 + hy * len * 0.7 - wave + lunge * 0.3, l.cloth.c, l.skin.s, big ? 3 : 2); else { x.fillStyle = '#d0da91'; x.fillRect(X - (big ? 7 : 4) * f, sh + 1, 2, 2); } };
    if (z.up) front(); back(); x.drawImage(s(l.torso), X - (l.torso.width >> 1), tt); const hd = z.up ? l.back : skull ? l.skull : l.head, hyy = tt - hd.height + (big ? 5 : 3); x.drawImage(s(hd), X - (hd.width >> 1) + lean + f, hyy); if (skull && !z.up) x.drawImage(s(INSIDES.brain), X - 4 + lean, hyy - 2); if (l.hat && !skull) x.drawImage(s(l.hat), X - (l.hat.width >> 1) + lean + f, hyy + l.hatY + (gn ? 1 : 0)); if (!z.up) front(); if (up) x.restore();
  }
  drawRest(x: CanvasRenderingContext2D, r: Rest, cx: number, cy: number) {
    const X = Math.round(r.x - cx), Y = Math.round(r.y - cy), l = r.look, gn = r.kind === 'gnome'; this.legs(x, X, Y, this.time * 16 + r.x, l.trousers, '#341c27', gn ? 1 : 2, gn ? 3 : 5); const s = faceOf(r.legs ? l.bottom : l.torso, r.face), t = Y - (gn ? 1 : 3) - s.height;
    if (!r.legs) { const w = Math.sin(this.time * 19 + r.y) * 5; this.limb(x, X + 3, t + 3, X + 9, t + w, l.cloth.c, l.skin.s); this.limb(x, X - 4, t + 3, X - 10, t - w, l.cloth.c, l.skin.s); } x.drawImage(s, X - (s.width >> 1), t); x.fillStyle = INK; x.fillRect(X - 3, t - 1, 6, 4); x.fillStyle = '#a8ca58'; x.fillRect(X - 2, t, 4, 2); x.fillStyle = '#ebede9'; x.fillRect(X - 1, t, 2, 1);
  }
  drawMe(x: CanvasRenderingContext2D, cx: number, cy: number) {
    const p = this.p; if (p.dead) return; const X = Math.round(p.x - cx), Y = Math.round(p.y - cy), fast = Math.hypot(p.vx, p.vy) > 12, bob = fast ? Math.round(Math.abs(Math.sin(p.walk)) * 1.6) : Math.round(Math.sin(this.time * 3) * 0.6), back = Math.sin(p.aim) < -0.62;
    const gun = () => { const g = GUNS[p.gun], c = Math.cos(p.aim), n = Math.sin(p.aim); x.save(); x.translate(Math.round(X + c * (4 - p.recoil)), Math.round(Y - 8 - bob + n * (4 - p.recoil))); x.rotate(Math.round(p.aim / (Math.PI / 16)) * (Math.PI / 16)); if (p.face < 0) x.scale(1, -1); const j = p.buzz > 0 ? ((this.time * 60) & 1) * 2 - 1 : 0; x.drawImage(g, -3 + j, -(g.height >> 1)); x.restore(); x.fillStyle = INK; x.fillRect(Math.round(X + c * 5) - 2, Math.round(Y - 8 - bob + n * 5) - 1, 4, 4); x.fillStyle = '#a8ca58'; x.fillRect(Math.round(X + c * 5) - 1, Math.round(Y - 8 - bob + n * 5), 2, 2); };
    if (p.safe > 0 && !p.hurt && p.dashT <= 0 && (this.time * 20) & 1) return; if (back) gun(); this.legs(x, X, Y, fast ? p.walk : 0, '#253a5e', '#884b2b', 2, 5); x.drawImage(faceOf(BODY, p.face), X - 5, Y - 11 - bob);
    if (!back) gun();
    const hx = X + Math.round(Math.cos(p.aim) * 1.2), hy = Y - 18 - bob, n = p.petals.length, spin = Math.sin(this.time * 2) * 0.05; const at = p.petals.map((v, i) => { const a = (i / n) * TAU - 1.3 + spin, r = 5.5 + 3.5 * v; return [hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.95, v, Math.cos(a), Math.sin(a)] as const; });
    const blob = (X: number, Y: number, r: number) => { x.fillRect(X - r, Y - r + 1, r * 2 + 1, r * 2 - 1); x.fillRect(X - r + 1, Y - r, r * 2 - 1, r * 2 + 1); };
    x.fillStyle = INK; for (const [a, b, v] of at) if (v > 0) blob(Math.round(a), Math.round(b), 4); else x.fillRect(Math.round(a) - 1, Math.round(b) - 1, 3, 3);
    for (const [a, b, v, c, sn] of at) if (v > 0) { const ax = Math.round(a), ay = Math.round(b); x.fillStyle = sn > 0.5 ? '#be772b' : PETAL_ME.c; blob(ax, ay, 3); x.fillStyle = PETAL_ME.b; blob(ax + Math.round(c * 0.6), ay - 1, 2); x.fillStyle = PETAL_ME.a; x.fillRect(ax - 1 + Math.round(c), ay - 2 + Math.round(sn), 2, 2); } else { x.fillStyle = '#75a743'; x.fillRect(Math.round(a), Math.round(b), 1, 1); }
    const face = back ? FACE_BACK : FACES_ME[p.hurt > 0 ? 2 : p.cool > 0 || this.zeds.length > 4 ? 1 : 0]!; x.drawImage(p.hurt > 0.25 ? white(faceOf(face, p.face)) : faceOf(face, p.face), hx - 5, hy - 5);
  }
  render(x: CanvasRenderingContext2D) {
    const { vw, vh } = this, sh = this.shake * this.shake * 9, half = [vw / 2, vh / 2] as const; let cx = clamp(this.cam.x - half[0] + this.off.x, 0, W - vw), cy = clamp(this.cam.y - half[1] + this.off.y, 0, H - vh); if (vw > W) cx = (W - vw) / 2; if (vh > H) cy = (H - vh) / 2;
    cx = Math.round(cx + Math.sin(this.time * 71) * sh + this.kickX); cy = Math.round(cy + Math.cos(this.time * 83) * sh + this.kickY); this.seen = { x: cx, y: cy };
    x.fillStyle = '#10201f'; x.fillRect(0, 0, vw, vh); x.drawImage(this.world.ground, -cx, -cy); if (this.old.length) x.drawImage(this.beds[0], -cx, -cy); const inn = (a: number, b: number, m = 40) => a > cx - m && a < cx + vw + m && b > cy - m && b < cy + vh + m + 30;
    const shade = (a: number, b: number, w: number) => { const X = Math.round(a - cx), Y = Math.round(b - cy); x.fillRect(X - w, Y - 1, w * 2, 3); x.fillRect(X - w + 2, Y - 2, w * 2 - 4, 5); }; x.fillStyle = 'rgba(16,20,31,.42)';
    for (const q of this.world.props) if (q.r && inn(q.x, q.y)) shade(q.x, q.y, q.tall ? 20 : q.r + 4); for (const z of this.zeds) if (inn(z.x, z.y) && z.rise <= 0) shade(z.x, z.y, z.kind === 'mower' ? 24 : z.r + 1); for (const r of this.rests) shade(r.x, r.y, 6); for (const g of this.gibs) if (g.z > 1 && inn(g.x, g.y)) shade(g.x, g.y, 3); for (const b of this.bolts) if (b.kind === 'hive' || b.foe) shade(b.x, b.y, 3); if (!this.p.dead) shade(this.p.x, this.p.y, 7);
    const list: { y: number; go: () => void }[] = [];
    for (const f of this.flowers) if (f.t > 0 && inn(f.x, f.y, 12)) list.push({ y: f.y, go: () => { const X = f.x - cx, Y = f.y - cy; if (f.t < 0.16) { x.drawImage(SPROUT, X - 2, Y - 4); return; } const k = Math.min(1, (f.t - 0.16) * 4.5), h = f.s.height, show = Math.max(3, Math.round(h * k)), lean = Math.sin(this.time * 1.7 + f.lean) > 0.55 ? 1 : 0, cut = Math.round(show * 0.55); x.drawImage(f.s, 0, 0, f.s.width, cut, X - (f.s.width >> 1) + lean, Y - show, f.s.width, cut); x.drawImage(f.s, 0, h - (show - cut), f.s.width, show - cut, X - (f.s.width >> 1), Y - show + cut, f.s.width, show - cut); } });
    for (const q of this.world.props) if (inn(q.x, q.y, 50)) list.push({ y: q.y, go: () => { const near = q.tall && Math.abs(this.p.x - q.x) < q.ox - 2 && this.p.y < q.y && this.p.y > q.y - q.art.height; if (near) x.globalAlpha = 0.45; x.drawImage(q.art, Math.round(q.x - q.ox - cx), Math.round(q.y - q.oy - cy)); x.globalAlpha = 1; } });
    for (const z of this.zeds) if (inn(z.x, z.y)) list.push({ y: z.y, go: () => this.drawZed(x, z, cx, cy) }); for (const r of this.rests) if (inn(r.x, r.y)) list.push({ y: r.y, go: () => this.drawRest(x, r, cx, cy) });
    for (const g of this.gibs) if (inn(g.x, g.y)) list.push({ y: g.y, go: () => { x.save(); x.translate(Math.round(g.x - cx), Math.round(g.y - g.z - cy)); x.rotate((Math.round(g.a) * Math.PI) / 4); x.drawImage(g.s, -g.s.width >> 1, -g.s.height >> 1); x.restore(); } });
    for (const v of this.vines) if (inn(v.p[0]!.x, v.p[0]!.y)) list.push({ y: v.p[0]!.y, go: () => this.drawVine(x, v, cx, cy) }); for (const s of this.suns) if (s.t < 13 || (this.time * 8) & 1) list.push({ y: s.y, go: () => x.drawImage(SUN, Math.round(s.x - cx) - 5, Math.round(s.y - cy - 9 - Math.abs(Math.sin(s.t * 3)) * 3)) });
    list.push({ y: this.p.y, go: () => this.drawMe(x, cx, cy) }); list.sort((a, b) => a.y - b.y); for (const q of list) q.go();
    for (const b of this.bits) { const X = Math.round(b.x - cx), Y = Math.round(b.y - b.z - cy); if (X < -3 || Y < -3 || X > vw || Y > vh) continue; x.fillStyle = b.c; if (b.size === 1) x.fillRect(X, Y, 1, 1); else if (Math.sin(b.t * 9) > 0) x.fillRect(X, Y, b.size, b.size - 1); else x.fillRect(X, Y, b.size - 1, b.size); }
    for (const b of this.bees) x.drawImage(BEE[((b.t * 20) | 0) & 1]!, Math.round(b.x - cx) - 2, Math.round(b.y - cy) - 2);

    /* evening */
    const [dc, dx] = this.dark; if (dc.width !== vw || dc.height !== vh) { dc.width = vw; dc.height = vh; dx.imageSmoothingEnabled = false; }
    dx.globalCompositeOperation = 'source-over'; dx.fillStyle = '#bfc2dc'; dx.fillRect(0, 0, vw, vh); dx.globalCompositeOperation = 'lighter'; const lamp = (a: number, b: number, r: number, rgb: string) => { const s = light(Math.round(r), rgb), X = Math.round(a - cx - s.width / 2), Y = Math.round(b - cy - s.height / 2); if (X < vw && Y < vh && X + s.width > 0 && Y + s.height > 0) dx.drawImage(s, X, Y); };
    for (const q of this.world.props) if (q.light) lamp(q.x, q.y - 8, q.light + (((this.time * 7 + q.x) | 0) % 9 === 0 ? 1 : 0), '64,56,26'); lamp(this.p.x, this.p.y - 8, 84, '64,61,35'); for (const s of this.suns) lamp(s.x, s.y - 5, 26, '150,130,60'); for (const g of this.glows) lamp(g.x, g.y, g.r, g.rgb);
    x.globalCompositeOperation = 'multiply'; x.drawImage(dc, 0, 0); x.globalCompositeOperation = 'source-over';
    for (const q of this.world.props) if (q.light && inn(q.x, q.y)) { x.fillStyle = '#f6f0c8'; x.fillRect(Math.round(q.x - cx) - 2, Math.round(q.y - q.oy - cy) + 3, 5, 3); }
    for (const b of this.bolts) { const X = Math.round(b.x - cx), Y = Math.round(b.y - b.z - cy); if (b.kind === 'hive') { x.drawImage(SHOTS.hive, X - 3, Y - 3); continue; } if (b.foe) { x.drawImage(SHOTS.thorn, X - 3, Y - 3); continue; } const l = Math.hypot(b.vx, b.vy), tx = b.vx / l, ty = b.vy / l, s = b.big ? 3 : 2; x.fillStyle = INK; for (let i = 5; i >= 0; i--) x.fillRect(Math.round(X - tx * i) - 1, Math.round(Y - ty * i) - 1, s + 2, s + 2); x.fillStyle = '#e8c170'; for (let i = 5; i > 1; i--) x.fillRect(Math.round(X - tx * i), Math.round(Y - ty * i), s, s); x.fillStyle = '#fffbe6'; for (let i = 1; i >= 0; i--) x.fillRect(Math.round(X - tx * i), Math.round(Y - ty * i), s, s); }
    for (const f of this.floats) { const k = f.t < 0.1 ? f.t / 0.1 : 1; x.drawImage(f.s, Math.round(f.x - cx - f.s.width / 2), Math.round(f.y - cy - 6 - k * 6 - f.t * 10)); }
    const boss = this.zeds.find((z) => z.kind === 'mower'); if (boss && this.state === 'play') { const n = Math.min(17, Math.floor((vw - 70) / 9)), left = Math.ceil((n * boss.hp) / boss.max), X = (vw - n * 9) >> 1, Y = vw < 300 ? 42 : 24; x.fillStyle = INK; x.fillRect(X - 4, Y - 13, n * 9 + 8, 16); x.fillStyle = '#4b4431'; x.fillRect(X - 3, Y - 1, n * 9 + 6, 3); const who = label('The mower', '#f6f0c8'); x.drawImage(who, (vw - who.width) >> 1, Y + 1); for (let i = 0; i < n; i++) { const b = BLOOMS[i % BLOOMS.length]!, s = i < left ? b.sprites[1]! : SPROUT; x.drawImage(s, X + i * 9 + ((9 - s.width) >> 1), Y - s.height); } }
    if (this.flash > 0) { x.fillStyle = 'rgba(246,240,200,.3)'; x.fillRect(0, 0, vw, vh); }
    if (!this.input.auto && this.state === 'play' && !this.quiet) { const X = Math.round(this.input.aimX - cx), Y = Math.round(this.input.aimY - cy), o = 3 + Math.round(this.p.recoil); for (const [c, g] of [[INK, 1], ['#f6f0c8', 0]] as const) { x.fillStyle = c; for (const [a, b] of [[-o - 2, 0], [o, 0], [0, -o - 2], [0, o]] as const) x.fillRect(X + a - g, Y + b - g, (b ? 1 : 3) + g * 2, (b ? 3 : 1) + g * 2); } }
  }
  rotT = 0; seen = { x: 0, y: 0 }; off = { x: 0, y: 0 };
  /** The whole lawn from above, for the end screen and the saved picture. */
  portrait(): Sprite { const [c, x] = canvas(W, H), keep = { vw: this.vw, vh: this.vh, state: this.state, shake: this.shake, kx: this.kickX, ky: this.kickY, fl: this.flash }; this.vw = W; this.vh = H; this.shake = this.kickX = this.kickY = this.flash = 0; const z = this.zeds, d = this.p.dead, q = this.quiet, bl = this.bolts, fl = this.floats; this.zeds = []; this.bolts = []; this.floats = []; this.quiet = true; this.render(x); this.zeds = z; this.bolts = bl; this.floats = fl; this.quiet = q; this.p.dead = d; this.vw = keep.vw; this.vh = keep.vh; this.shake = keep.shake; this.kickX = keep.kx; this.kickY = keep.ky; this.flash = keep.fl; return c; }
}
