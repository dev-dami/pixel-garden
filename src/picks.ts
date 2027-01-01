import { BEE, BLOOMS, canvas, draw, FACES_ME, GUNS, INK, PETAL_ME, SHOTS, SUN, type Gun, type Sprite } from './art';
import type { Game } from './game';

export type Pick = { id: string; name: string; say: string; gun?: Gun; paper: [string, string]; icon: (x: CanvasRenderingContext2D) => void; most: number; take: (g: Game) => void };
const big = (x: CanvasRenderingContext2D, s: Sprite, cx: number, cy: number, k = 2) => x.drawImage(s, Math.round(cx - (s.width * k) / 2), Math.round(cy - (s.height * k) / 2), s.width * k, s.height * k);
const gun = (g: Gun, name: string, say: string, paper: [string, string]): Pick => ({ id: g, name, say, gun: g, paper, icon: (x) => big(x, GUNS[g], 30, 22, 3), most: 1, take: (s) => { s.p.gun = g; } });
const head = (x: CanvasRenderingContext2D, cx: number, cy: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, px = Math.round(cx + Math.cos(a) * 15), py = Math.round(cy + Math.sin(a) * 14); x.fillStyle = INK; x.fillRect(px - 5, py - 5, 10, 10); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, px = Math.round(cx + Math.cos(a) * 15), py = Math.round(cy + Math.sin(a) * 14); x.fillStyle = PETAL_ME.c; x.fillRect(px - 4, py - 4, 8, 8); x.fillStyle = PETAL_ME.a; x.fillRect(px - 4, py - 4, 6, 4); } big(x, FACES_ME[0]!, cx, cy, 2); };
const seeds = (x: CanvasRenderingContext2D, at: [number, number, number][]) => { for (const [a, b, s] of at) { x.fillStyle = INK; x.fillRect(a - 1, b - 1, s + 2, s + 2); x.fillStyle = '#e8c170'; x.fillRect(a, b, s, s); x.fillStyle = '#f6f0c8'; x.fillRect(a, b, s >> 1, s >> 1); } };
const SEED = draw(['....kk....', '...kwwk...', '..kwwwwk..', '.kwkwkwwk.', '.kwkwkwwk.', 'kwwkwkwkwk', 'kwkkwkwkwk', 'kwkkwkwkwk', 'kwkwwkwkwk', 'kwkwkkwkwk', '.kwwkwwkk.', '.kkwkwkkk.', '..kkkkkk..'], { k: '#202e37', w: '#e7d5b3' });
export const PICKS: Pick[] = [
  gun('scatter', 'Blunderbush', 'Nine seeds a shot. Stand close.', ['#4f8fba', '#3c5e8b']), gun('corn', 'Corn cobber', 'Never stops popping.', ['#468232', '#25562e']),
  gun('trimmer', 'Hedge trimmer', 'Walk into them with it.', ['#73bed3', '#3c7ca0']), gun('hive', 'Hive launcher', 'Lobs a beehive. The bees are upset.', ['#7a67c7', '#50409a']),
  { id: 'petals', name: 'Plant food', say: 'Every petal back, and one more.', paper: ['#468232', '#25562e'], icon: (x) => head(x, 30, 22), most: 6, take: (s) => { s.mods.petals += 1; s.p.petals = Array.from({ length: s.mods.petals }, (_, i) => s.p.petals[i] || 0.05); } },
  { id: 'rate', name: 'Green fingers', say: 'Shoot a third faster.', paper: ['#da863e', '#be5f2b'], icon: (x) => { for (let i = 0; i < 4; i++) seeds(x, [[8 + i * 12, 30 - i * 6, 7]]); x.fillStyle = '#f6e08a'; for (let i = 0; i < 4; i++) x.fillRect(2 + i * 12, 35 - i * 6, 5, 2); }, most: 4, take: (s) => { s.mods.rate *= 1.33; } },
  { id: 'dmg', name: 'Fat seeds', say: 'Everything hits 40% harder.', paper: ['#c65197', '#7a367b'], icon: (x) => big(x, SEED, 30, 22, 2), most: 4, take: (s) => { s.mods.dmg *= 1.4; } },
  { id: 'pierce', name: 'Bramble', say: 'Seeds go through two more zombies.', paper: ['#7a67c7', '#50409a'], icon: (x) => { x.fillStyle = INK; x.fillRect(5, 20, 50, 5); x.fillStyle = '#a8ca58'; x.fillRect(6, 21, 48, 3); big(x, SHOTS.thorn, 18, 22, 2); big(x, SHOTS.thorn, 32, 22, 2); big(x, SHOTS.thorn, 46, 22, 2); }, most: 3, take: (s) => { s.mods.pierce += 2; } },
  { id: 'bees', name: 'Two bees', say: 'They follow you and sting for you.', paper: ['#e8c170', '#de9e41'], icon: (x) => { big(x, BEE[0]!, 21, 16, 5); big(x, BEE[1]!, 41, 31, 5); }, most: 4, take: (s) => { s.mods.bees++; } },
  { id: 'pods', name: 'Seed pods', say: 'Zombies pop into more seeds.', paper: ['#5fc2a0', '#3a7a68'], icon: (x) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; seeds(x, [[Math.round(28 + Math.cos(a) * 17), Math.round(20 + Math.sin(a) * 15), 4]]); } big(x, BLOOMS[1]!.sprites[1]!, 30, 23, 2); }, most: 3, take: (s) => { s.mods.pods++; } },
  { id: 'compost', name: 'Compost', say: 'Kills grow your petals back.', paper: ['#ad7757', '#7a4841'], icon: (x) => big(x, SUN, 30, 22, 3), most: 2, take: (s) => { s.mods.compost++; } },
  { id: 'speed', name: 'Good boots', say: 'Run faster, dash sooner.', paper: ['#4f8fba', '#253a5e'], icon: (x) => { for (const [a, b] of [[10, 8], [31, 15]] as const) { x.fillStyle = INK; x.fillRect(a - 1, b - 1, 12, 21); x.fillRect(a - 1, b + 10, 21, 11); x.fillStyle = '#884b2b'; x.fillRect(a, b, 10, 17); x.fillRect(a, b + 11, 19, 6); x.fillStyle = '#ad7757'; x.fillRect(a, b, 10, 4); x.fillRect(a + 11, b + 11, 7, 2); x.fillStyle = '#e7d5b3'; x.fillRect(a, b + 17, 19, 2); } }, most: 3, take: (s) => { s.mods.speed *= 1.15; } },
];
/** The front of a seed packet, torn along the top. */
export function packet(p: Pick): Sprite {
  const [c, x] = canvas(60, 46); x.fillStyle = p.paper[0]; x.fillRect(0, 3, 60, 43); for (let i = 0; i < 60; i += 4) { x.fillRect(i, 1, 2, 2); x.fillRect(i + 1, 0, 1, 1); }
  x.fillStyle = p.paper[1]; x.fillRect(0, 5, 60, 1); for (let j = 8; j < 46; j++) for (let i = 0; i < 60; i++) { const d = Math.hypot(i - 30, (j - 24) * 1.3); if (d > 25 + ((i + j) % 2) * 3) x.fillRect(i, j, 1, 1); } p.icon(x); return c;
}
export function offer(g: Game, had: Map<string, number>, rnd = Math.random): Pick[] {
  const pool = PICKS.filter((p) => (p.gun ? g.p.gun !== p.gun : (had.get(p.id) ?? 0) < p.most) && !(p.id === 'pierce' && (g.p.gun === 'trimmer' || g.p.gun === 'hive'))), out: Pick[] = [], guns = pool.filter((p) => p.gun), rest = pool.filter((p) => !p.gun), pull = (a: Pick[]) => { const i = (rnd() * a.length) | 0; out.push(a.splice(i, 1)[0]!); };
  if (g.p.gun === 'spitter') { pull(guns); pull(guns); pull(rest.length ? rest : guns); } else { if (rnd() < 0.5) pull(guns); while (out.length < 3 && (rest.length || guns.length)) pull(rest.length ? rest : guns); }
  if (g.life <= g.mods.petals / 2 && !out.some((p) => p.id === 'petals')) { const food = rest.find((p) => p.id === 'petals'); if (food) out[2] = food; }
  return out;
}
