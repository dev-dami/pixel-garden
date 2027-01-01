/** Every sprite in the game, drawn from rows of letters or from a few pixels of code. */
export type Sprite = HTMLCanvasElement;
export const INK = '#10141f';

export const canvas = (w: number, h: number): [Sprite, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
  const x = c.getContext('2d', { willReadFrequently: false })!; x.imageSmoothingEnabled = false;
  return [c, x];
};

export function seeded(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Rows of letters to pixels. A dark line goes round the shape unless `line` is false. */
export function draw(rows: string[], ink: Record<string, string>, line: string | false = INK): Sprite {
  const pad = line ? 1 : 0, w = Math.max(...rows.map((r) => r.length)) + pad * 2, h = rows.length + pad * 2;
  const [c, x] = canvas(w, h);
  const on = (i: number, j: number) => { const ch = rows[j]?.[i]; return !!ch && ch !== '.' && ch !== ' '; };
  if (line) { x.fillStyle = line; for (let j = -1; j <= rows.length; j++) for (let i = -1; i < w - 1; i++) if (!on(i, j) && (on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1))) x.fillRect(i + 1, j + 1, 1, 1); }
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.' || ch === ' ') return; x.fillStyle = ink[ch] ?? '#f0f'; x.fillRect(i + pad, j + pad, 1, 1); }));
  return c;
}
export function flip(s: Sprite): Sprite { const [c, x] = canvas(s.width, s.height); x.translate(s.width, 0); x.scale(-1, 1); x.drawImage(s, 0, 0); return c; }
export function tint(s: Sprite, colour: string): Sprite { const [c, x] = canvas(s.width, s.height); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height); return c; }
const whites = new WeakMap<Sprite, Sprite>();
export const white = (s: Sprite) => { let w = whites.get(s); if (!w) whites.set(s, (w = tint(s, '#ebede9'))); return w; };

/* ---------- flowers ---------- */
export type Bloom = { name: string; petals: [string, string, string]; heart: string; sprites: Sprite[]; petal: string[] };
const STEM = { g: '#468232', G: '#25562e', l: '#75a743' };
const FLOWERS: [string, [string, string, string], string, string[][]][] = [
  ['tulip', ['#e884c8', '#c4509c', '#8c3480'], '#c4509c', [['p.p.p', 'pPpPp', 'PPPPP', 'PdPdP', '.PdP.', '..g..', 'l.g..', 'lgg.l', '.Ggl.', '..G..'], ['.p.p.', 'pPpPp', 'PPPPP', '.PdP.', '..g..', '..gl.', '.lg..', '..G..']]],
  ['daisy', ['#ebede9', '#c7cfcc', '#a8b5b2'], '#e8c170', [['..p.p..', '.ppPpp.', 'pphhhpp', '.PhhhP.', 'pPhhhPp', '..PpP..', '..P.P..', '...g...', '.l.g...', '..gg.l.', '...Gl..', '...G...'], ['.p.p.', 'pphpp', '.hhh.', 'PPhPP', '.P.P.', '..g..', '.lg..', '..G..']]],
  ['cornflower', ['#73bed3', '#4f8fba', '#3c5e8b'], '#253a5e', [['.p.p.p.', 'p.pPp.p', '.pPhPp.', 'pPhhhPp', '.pPhPp.', 'P.PPP.P', '..dgd..', '...g...', '.l.g.l.', '..gGg..', '...G...'], ['p.p.p', '.pPp.', 'pPhPp', '.PPP.', '..g..', '..gl.', '..G..']]],
  ['lilac', ['#a4a0e8', '#7a67c7', '#50409a'], '#e8c170', [['...p...', '..pPp..', '..PpP..', '.pPpPp.', '.PpPdP.', 'pPdPpPp', '.PpPdP.', '..dPd..', '...g...', '.l.gl..', '..gg...', '...G...'], ['..p..', '.pPp.', '.PpP.', 'pPdPp', '.dPd.', '..g..', '.lg..', '..G..']]],
  ['peony', ['#fbe3ea', '#f2b4cc', '#d884a8'], '#e8c170', [['..ppp..', '.pPPPp.', 'pPpppPp', 'PpPhPpP', 'PPpPpPP', '.dPPPd.', '..ddd..', '...g...', '.l.g.l.', '..gGg..', '...G...'], ['.ppp.', 'pPpPp', 'PphpP', 'dPPPd', '.dgd.', '..gl.', '..G..']]],
  ['marigold', ['#e6f0a4', '#c2da6c', '#8fae48'], '#e8c170', [['.pp.pp.', 'pPpPpPp', 'pPhPhPp', '.PhhhP.', 'pPhPhPp', 'PdPPPdP', '.dd.dd.', '...g...', '...gl..', '.l.g...', '..gG...', '...G...'], ['.p.p.', 'pPpPp', '.PhP.', 'pPdPp', '.d.d.', '..g..', '.lG..']]],
  ['mint', ['#a8e0c0', '#5fc2a0', '#3a8f80'], '#ebede9', [['..pPp..', '.pPPPp.', 'pPP.PPp', 'pP.h.Pp', 'PPh.hPP', 'dP.h.Pd', '.dPPPd.', '..dgd..', '...g...', '.lgg...', '...Gl..', '...G...'], ['.pPp.', 'pPhPp', 'PhhhP', 'dPhPd', '.dgd.', '..g..', '..G..']]],
];
export const BLOOMS: Bloom[] = FLOWERS.map(([name, petals, heart, art]) => {
  const ink = { ...STEM, p: petals[0], P: petals[1], d: petals[2], h: heart };
  const sprites = art.map((rows) => draw(rows, ink, '#19332d'));
  return { name, petals, heart, sprites: [...sprites, ...sprites.map(flip)], petal: [petals[0], petals[1], petals[1], petals[2], heart] };
});
export const SPROUT = draw(['l.l', '.g.', '.G.'], STEM, '#19332d');

/* ---------- zombies ---------- */
export type Skin = { s: string; S: string; h: string };
const SKINS: Skin[] = [
  { h: '#d0da91', s: '#a8ca58', S: '#75a743' }, { h: '#a4dddb', s: '#73b8b0', S: '#4a8486' },
  { h: '#c7cfcc', s: '#a8b5b2', S: '#7b8a98' }, { h: '#d8c8e0', s: '#ac98c4', S: '#7c6a9c' }, { h: '#e7d5b3', s: '#c9b886', S: '#948a5c' },
];
const CLOTHES: { l: string; c: string; C: string }[] = [
  { l: '#4f8fba', c: '#3c5e8b', C: '#253a5e' }, { l: '#da863e', c: '#be772b', C: '#884b2b' }, { l: '#819796', c: '#577277', C: '#394a50' },
  { l: '#c65197', c: '#943a84', C: '#5c2a66' }, { l: '#e7d5b3', c: '#c8b08c', C: '#96775e' }, { l: '#5fa080', c: '#3a7a68', C: '#245048' }, { l: '#e8c170', c: '#d09a48', C: '#9a6434' },
];
const HAIR = ['#341c27', '#4d2b32', '#884b2b', '#c7cfcc', '#577277', '#d7b594'];
const FACES = [
  ['...hhhss...', '.hhhssssss.', '.hhsssssssS', 'hhsseeessee', 'hsssepesspe', 'sssseeessSS', 'ssSsssssssS', '.SsmtmtmtS.', '.SSsmmmmS..', '...SSSSS...'],
  ['...hhhss...', '.hhhssssss.', '.hhsssssssS', 'hhssseesxsx', 'hsssepessxS', 'sssseeesxsx', 'ssSsssssssS', '.SsmmmmmmS.', '.SSmtSmtS..', '...SSSSS...'],
  ['..hhhsss...', '.hhhssssss.', 'hhhsssssssS', 'hhssseessee', 'hssssepssep', 'sssssssssSS', 'ssSsmmmmmSS', '.SSmtmtmtm.', '..SmmmmmmS.', '...SgggS...'],
];
const BACK = ['...hhhss...', '.hhhssssss.', '.hhsssssssS', 'hhssssssssS', 'hssssssssSS', 'sssssssssSS', 'ssSssssssSS', '.SssssssSS.', '.SSssssSS..', '...SSSSS...'];
const HAIRS = [
  ['..k..k.k...', '.kkkkkkkk..', 'kkkkkkkkkk.', 'kkk.....kk.', 'kk.........'],
  ['...kkkkk...', '.kkkkkkkkk.', 'kkkkkkkkkkk', 'kkkk....kkk', 'kkk........', 'kkk........', 'kk.........'],
  ['....kk.....', '...kkk.....', '....kkk....', '....kk.....'],
  ['...........'],
];
const HATS: [string[], Record<string, string>, number][] = [
  /* straw hat */ [['....yyyy....', '...yYyYyy...', '...bbbbbb...', 'yyyYyYyYyyyy', '.YYYYYYYYYY.'], { y: '#e8c170', Y: '#de9e41', b: '#3c5e8b' }, -3],
  /* flower pot */ [['..oooooo..', '..oOoOoO..', '..oOOOOO..', '.ooooooooo', '.oOOOOOOO.'], { o: '#da863e', O: '#be772b' }, -4],
  /* party hat */ [['.....w....', '....pP....', '....pw....', '...pwpP...', '...wppP...', '..pppwPP..'], { p: '#73bed3', P: '#3c5e8b', w: '#ebede9' }, -5],
  /* bowler */ [['...kkkkk..', '..kKkkkkk.', '..kkkkkkk.', '..bbbbbbb.', 'kkkkkkkkkkk'], { k: '#394a50', K: '#577277', b: '#c65197' }, -4],
];
const TORSOS = [
  ['.lccwccC.', 'lccwtwccC', 'lcccttccC', 'lccctcccC', 'lccctcCcC', '.cccccCC.', '.cCc.cC..'],
  ['.lcccccC.', 'wwwwwwwww', 'lccccccCC', 'wwwwwwwww', 'lccccccCC', 'wwwwwwww.', '.cC.ccC..'],
  ['.wlwwwlw.', 'wwlwwwlww', 'wlcccccCw', 'wlcccccCw', '.lccccCC.', '.cccccCC.', '.cccccCC.'],
  ['.lcccccC.', 'lccccccCC', 'lcgccccCC', 'lggcccCcC', '.cgccccC.', '.cccccCC.', '.c.cC.C..'],
];
export type Look = { bloom: Bloom; skin: Skin; cloth: { l: string; c: string; C: string }; trousers: string; head: Sprite; back: Sprite; skull: Sprite; torso: Sprite; top: Sprite; bottom: Sprite; hat: Sprite | null; hatY: number; arm: Sprite; leg: Sprite };
const ROOT = { w: '#ebede9', r: '#c7cfcc', R: '#a8b5b2' };
function makeLook(i: number, rnd: () => number, hatless = false): Look {
  const pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0]!;
  const bloom = BLOOMS[i % BLOOMS.length]!, skin = SKINS[i % SKINS.length]!, cloth = CLOTHES[(i * 3 + 1) % CLOTHES.length]!, hair = pick(HAIR);
  const ink = { ...skin, ...cloth, e: '#ebede9', p: INK, m: '#241527', t: '#e7d5b3', x: '#341c27', g: '#468232', k: hair, w: '#d7cfc0', T: '#341c27' };
  const face = pick(FACES), top = pick(HAIRS);
  const over = (base: string[]) => base.map((row, j) => [...row].map((ch, k) => { const u = top[j - 0]?.[k]; return u === 'k' ? 'k' : ch; }).join(''));
  const torso = pick(TORSOS).map((r) => r.replaceAll('t', 'T'));
  const hat = !hatless && rnd() < 0.42 ? pick(HATS) : null;
  const torsoS = draw(torso, ink);
  return {
    bloom, skin, cloth, trousers: pick(['#253a5e', '#394a50', '#4d2b32', '#577277']),
    head: draw(over(face), ink), back: draw(over(BACK).map((r, j) => (j > 1 && j < 6 && top.length > 3 ? r.replace(/[hs]/g, 'k') : r)), ink),
    skull: draw(['...hhhss...', '.hhs.s.sss.', '.h.......S.', ...face.slice(3)], ink),
    torso: torsoS, top: draw(torso.slice(0, 4), ink), bottom: draw(torso.slice(3), ink),
    hat: hat ? draw(hat[0], hat[1]) : null, hatY: hat ? hat[2] : 0,
    arm: draw(['ccCssss.', 'lccsssSs', '..CSSS.S'], { ...ink }), leg: draw(['CCCCww', 'CCCCrkk', '....kkk'], { ...ink, C: '#394a50', k: '#341c27', r: ROOT.r, w: ROOT.w }),
  };
}
const lr = seeded(20);
export const LOOKS: Look[] = Array.from({ length: 21 }, (_, i) => makeLook(i, lr));
const GN = { r: '#3c8fa8', R: '#25607c', h: '#d0da91', s: '#a8ca58', S: '#75a743', e: '#ebede9', p: INK, w: '#ebede9', W: '#a8b5b2', m: '#241527', l: '#7a67c7', c: '#50409a', C: '#3a2c70' };
/** The gnome: quick, short, pointed hat. */
export const GNOMES: Look[] = [0, 1, 2].map((i) => {
  const base = LOOKS[i + 4]!, ink = { ...GN, ...[{}, { r: '#de9e41', R: '#9a6434', l: '#5fa080', c: '#3a7a68', C: '#245048' }, { r: '#c65197', R: '#7a367b', l: '#e8c170', c: '#be772b', C: '#884b2b' }][i] } as Record<string, string>;
  const face = ['.hsssss.', 'hseessee', 'sseppsep', 'wwssswww', 'wwwmmmww', '.wWwwwW.', '..wWWw..'];
  return { ...base, skin: { h: ink.h!, s: ink.s!, S: ink.S! }, cloth: { l: ink.l!, c: ink.c!, C: ink.C! }, head: draw(face, ink), back: draw(['.hsssss.', 'hssssssS', 'sssssssS', 'sssssssS', '.SssssS.', '..SSSS..'], ink), skull: draw(['.h.s.ss.', ...face.slice(1)], ink),
    torso: draw(['.lccC.', 'lcccCC', 'bbybbb', 'lcccCC'], { ...ink, b: '#341c27', y: '#e8c170' }), top: draw(['.lccC.', 'lcccCC'], ink), bottom: draw(['bbybbb', 'lcccCC'], { ...ink, b: '#341c27', y: '#e8c170' }),
    hat: draw(['......rr.', '.....rrR.', '....rrR..', '...rrrR..', '..rrrrRR.', '.rrrrrRRR', '.RRRRRRRR'], ink), hatY: -7 };
});
/** The bruiser: a zombie that grew in the compost. Pumpkin for a head. */
const PK = { o: '#f6ecd4', O: '#dccfb0', d: '#ad9a80', D: '#7a6a5c', y: '#1d2b30', g: '#468232', G: '#25562e' };
const PUMPKIN = ['........gG.......', '.......gG........', '...ooOOggGOOOd...', '..ooOooOOoOOdOd..', '.ooOooOOOoOOOdOd.', 'ooOoyyOOOooyyOdOd', 'ooOyyyyOOOyyyydOd', 'oOOoOyyOOOyyOOdOd', 'oOOoOOOOyOOOOOdOd', 'oOOyOyOOOOOyOydOd', 'oOOyyyyyyyyyyydOd', '.oOOyyOyyyOyydOd.', '..oOOoOOOoOOdOd..', '...ddOdOOdOddd...'];
export const BRUISERS: Look[] = [0, 1].map((i) => {
  const base = LOOKS[i * 3 + 5]!, cloth = i ? CLOTHES[0]! : CLOTHES[5]!, ink = { ...base.skin, ...cloth, w: '#d7cfc0', b: '#341c27', y: '#e8c170' };
  const t = ['...lcccccccC...', '.llccccccccCCC.', 'lllcccccccccCCC', 'lwwwwwwwwwwwwwC', 'llccccccccccCCC', 'lwwwwwwwwwwwwwC', 'llccccccccccCCC', '.bbbbbyybbbbbb.', '.lccccccccccCC.', '..lcccc.ccccC..'];
  return { ...base, cloth, head: draw(PUMPKIN, PK), back: draw(PUMPKIN.map((r) => r.replace(/y/g, 'O')), PK), skull: draw(PUMPKIN.slice(5), PK), torso: draw(t, ink), top: draw(t.slice(0, 5), ink), bottom: draw(t.slice(5), ink), hat: null, hatY: 0,
    arm: draw(['lccCssssss.', 'lcccsssssSs', 'lccCssssSSs', '.CCCSSSSS..'], ink), leg: draw(['CCCCCww', 'CCCCCrkkk', 'CCCCCrkkk', '.....kkkk'], { ...ink, k: '#341c27', r: ROOT.r, w: ROOT.w }) };
});
/** The scarecrow keeps its distance and throws thorns. */
export const SCARECROWS: Look[] = [0].map(() => {
  const base = LOOKS[9]!, ink = { h: '#e7d5b3', s: '#d7b594', S: '#ad7757', e: INK, k: '#4d2b32', y: '#e8c170', Y: '#de9e41', l: '#819796', c: '#4f6a72', C: '#394a50', w: '#e8c170', b: '#7a67c7' };
  const face = ['.hhssss.', 'hsssssss', 'hskessek', 'hsskesks', 'sskesske', 'ssssssSS', 'skskskSS', '.SkSkSS.', 'yYyYyYyY'];
  return { ...base, bloom: BLOOMS[1]!, skin: { h: ink.h, s: ink.y, S: ink.Y }, cloth: { l: ink.l, c: ink.c, C: ink.C }, head: draw(face, ink), back: draw(face.map((r, j) => (j > 1 && j < 7 ? r.replace(/[ek]/g, 's') : r)), ink), skull: draw(face.slice(3), ink),
    torso: draw(['.lcclcC.', 'lcbbccCC', 'lcbbclCC', 'lcccccCC', 'wlccwcCw', 'w.ww.w.w'], ink), top: draw(['.lcclcC.', 'lcbbccCC'], ink), bottom: draw(['lcccccCC', 'wlccwcCw', 'w.ww.w.w'], ink),
    hat: draw(['.....kkk....', '....kkkkk...', '...kkkkkk...', '...bbbbbbb..', 'kkkkkkkkkkkk'], { k: '#4d2b32', b: '#de9e41' }), hatY: -4 };
});

/* ---------- what is inside them: vegetables ---------- */
export const INSIDES = {
  brain: draw(['.wwrww.', 'wwrwwwr', 'wrwwrww', 'rwwrwwR', '.gGgGg.', '..ggG..'], { ...ROOT, g: '#a8ca58', G: '#75a743' }),
  root: draw(['w......', 'ww...w.', '.wwwww.', '..rrrww', '.r...rw', 'r......'], ROOT),
  rib: draw(['.www.', 'w...w', 'r....', 'r...R', '.RR..'], ROOT),
  bean: draw(['.pP.', 'pPPd', 'pPd.', '.dd.'], { p: '#ac98c4', P: '#7a67c7', d: '#50409a' }),
  radish: draw(['g.g..', '.gG..', '.pPP.', 'pPPPd', 'pPPPd', '.Pdd.', '..w..', '..w..'], { p: '#f0b8d0', P: '#df84a5', d: '#a8578c', g: '#75a743', G: '#468232', w: '#ebede9' }),
  bulb: draw(['..g..', '..g..', '.yYy.', 'yYyYd', 'yYyYd', '.ddd.', '.w.w.'], { y: '#e7d5b3', Y: '#d7b594', d: '#ad7757', g: '#75a743', w: '#ebede9' }),
  cabbage: draw(['..lGGl...', '.lGwwGGl.', 'lGwGGwwGl', 'GwGwwGwwG', 'GwwGwwGwG', '.lwwwwwl.'], { l: '#a8ca58', G: '#75a743', w: '#e4f0c0' }),
  onion: draw(['..ppp..', '.pwwwp.', 'pwPPPwp', 'pwPwPwp', 'pwPPPwp', '.pwwwp.', '..rrr..'], { p: '#a86cb8', P: '#c8a0d8', w: '#f4ecf4', r: '#a8b5b2' }),
  eye: draw(['ww', 'wp'], { w: '#ebede9', p: INK }),
  pod: draw(['.llll.', 'lgygyl', '.gggg.'], { l: '#a8ca58', g: '#75a743', y: '#d0da91' }),
};
export const VEG = [INSIDES.cabbage, INSIDES.onion, INSIDES.cabbage, INSIDES.root, INSIDES.rib, INSIDES.bean, INSIDES.radish, INSIDES.bulb, INSIDES.pod, INSIDES.root, INSIDES.bean];
export const CHUNKS = (ink: string[]): Sprite[] => [draw(['ab', 'bb'], { a: ink[0]!, b: ink[1]! }), draw(['ab.', 'bbb'], { a: ink[0]!, b: ink[1]! }), draw(['a', 'b'], { a: ink[0]!, b: ink[1]! })];

/* ---------- the mower ---------- */
export const MOWER = (() => {
  const [c, x] = canvas(50, 30), box = (col: string, a: number, b: number, w: number, h: number) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const wheel = (cx: number, cy: number, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.3) continue; box(d > r - 1.6 ? ((Math.round(Math.atan2(j, i) * 4) & 1) ? '#202e37' : '#394a50') : d > r - 2.6 ? '#151d28' : d > 1.3 ? '#a8b5b2' : '#577277', cx + i, cy + j, 1, 1); } };
  for (let i = 0; i < 20; i++) box('#151d28', 27 - Math.round(i * 0.35), 4 + Math.round(i * 0.5), 2, 1);
  box('#394a50', 22, 3, 8, 2); box('#577277', 22, 3, 8, 1);
  box('#202e37', 4, 3, 4, 13); box('#394a50', 4, 3, 2, 12); box('#202e37', 5, 13, 13, 4); box('#394a50', 5, 13, 12, 1);
  box('#577277', 36, 2, 3, 8); box('#819796', 36, 2, 1, 8); box('#202e37', 35, 1, 5, 2);
  box('#3c7ca0', 2, 16, 44, 8); box('#3c7ca0', 29, 9, 17, 9); box('#3c7ca0', 46, 11, 2, 12); box('#73bed3', 29, 9, 17, 2); box('#a4dddb', 31, 9, 10, 1); box('#73bed3', 2, 16, 27, 2); box('#253a5e', 2, 22, 46, 2); box('#25607c', 19, 18, 12, 4);
  for (let i = 0; i < 4; i++) box('#253a5e', 32 + i * 3, 13, 1, 5); box('#f6e08a', 45, 12, 3, 4); box('#f6f0c8', 46, 12, 2, 2); box('#e8c170', 20, 19, 7, 1);
  box('#819796', 17, 24, 18, 3); for (let i = 0; i < 9; i++) box(i % 2 ? '#ebede9' : '#c7cfcc', 17 + i * 2, 25, 2, 3); wheel(10, 21, 7); wheel(40, 24, 5);
  const [o, y] = canvas(52, 32); y.fillStyle = INK; const ink = tint(c, INK); for (const [a, b] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const) y.drawImage(ink, a, b); y.drawImage(c, 1, 1); return o;
})();

/* ---------- the gardener ---------- */
export const FACE = { calm: 0, mad: 1, hurt: 2 };
const FI = { b: '#884b2b', B: '#602c2c', d: '#4d2b32', w: '#ebede9', p: INK, m: '#241527', t: '#ebede9', l: '#ad7757' };
export const FACES_ME = [
  ['..lbbbb..', '.lbbbbbb.', 'lbbwwbwwb', 'bbbwpbwpb', 'bbbwpbwpb', 'bbbbbbbbB', 'bbbmmmmbB', '.BbbbbbB.', '..BBBBB..'],
  ['..lbbbb..', '.lbbbbbb.', 'lbddbbbdd', 'bbbddbddb', 'bbbwpbwpb', 'bbbbbbbbB', 'bbbtmtmbB', '.BbmmmbB.', '..BBBBB..'],
  ['..lbbbb..', '.lbbbbbb.', 'lbwwwbwww', 'bbwpwbwpw', 'bbwwwbwww', 'bbbbbbbbB', 'bbbbmmbbB', '.BbbmmbB.', '..BBBBB..'],
].map((r) => draw(r, FI));
export const FACE_BACK = draw(['..lbbbb..', '.lbbbbbb.', 'lbbBbbBbb', 'bbBbbBbbB', 'bbbBbbBbB', 'bBbbBbbBB', 'bbbBbbBbB', '.BbbBbbB.', '..BBBBB..'], FI);
export const BODY = draw(['.gwwwwg.', 'glwccwlG', 'glccccCG', '.lccccC.', '.lccycC.', '.ccccCC.'], { g: '#a8ca58', G: '#468232', w: '#e7d5b3', l: '#4f8fba', c: '#3c5e8b', C: '#253a5e', y: '#e8c170' });
export const PETAL_ME = { a: '#f6e08a', b: '#e8c170', c: '#de9e41', d: '#9a6434' };

const GUN_INK = { k: '#202e37', K: '#394a50', s: '#819796', S: '#577277', w: '#c7cfcc', b: '#884b2b', B: '#602c2c', g: '#75a743', G: '#468232', y: '#f6e08a', Y: '#de9e41', o: '#da863e', O: '#be772b', c: '#73bed3', C: '#3c5e8b' };
/** Each gun points right, held near its left end. */
export const GUNS = {
  spitter: draw(['....gg.....', 'gggGggggggk', 'GGGGGGGGGGk', '.bB..G.....', '.bB........'], GUN_INK),
  scatter: draw(['bbb.sssssssww', 'bBBBSSSSSSSkw', '.BBBSSSSSSSww', '..bB..gG.....'], GUN_INK),
  corn: draw(['...yYyYyYyYyk.', 'ggyYyYyYyYyYkk', 'GgYyYyYyYyYykk', '.GGyYyYyYyYyk.', '..bB...gG.....', '..bB..........'], GUN_INK),
  hive: draw(['....yyyyy...', 'bbbyYYYYYyo.', 'bBBYyyyyyYkk', 'bBBYYYYYYYkk', '..bYyyyyyYo.', '..bBYYYYY...'], GUN_INK),
  trimmer: draw(['.ooo..w..w..w..w.', 'oOOOosssssssssssw', 'oOkOOSSSSSSSSSSSS', '.OOOOsssssssssssw', '.bB..w..w..w..w..'], GUN_INK),
};
export type Gun = keyof typeof GUNS;
export const SHOTS = {
  spitter: draw(['ww', 'wb'], { w: '#f6e08a', b: '#de9e41' }, false), seed: draw(['.ww', 'wbb'], { w: '#ebede9', b: '#a8b5b2' }, false),
  thorn: draw(['s..s.', '.sss.', 'sswss', '.sss.', '.s..s'], { s: '#7a67c7', w: '#d8c8e0' }), hive: draw(['.yyy.', 'yYkYy', 'YyyyY', 'yYYYy', '.YYY.'], { y: '#f6e08a', Y: '#de9e41', k: '#341c27' }),
};
export const SUN = draw(['..y...y..', '...yyy...', 'y.ywwwy.y', '..ywwwy..', '..ywwwy..', 'y.yyyyy.y', '...yyy...', '..y...y..'].map((r) => r), { y: '#e8c170', w: '#f6f0c8' });
export const BEE = [draw(['.ww.', 'kyky', '.yk.'], { w: '#c7cfcc', k: INK, y: '#f6e08a' }, false), draw(['kyky', 'wykw'], { w: '#819796', k: INK, y: '#f6e08a' }, false)];
export const HUSK = draw(['bB'], { b: '#d7b594', B: '#ad7757' }, false);

/* ---------- letters ---------- */
const GLYPH: Record<string, string> = {
  P: '111110.|1111111|11...11|11...11|1111111|111110.|11.....|11.....|11.....|11.....', i: '11|11|..|11|11|11|11|11|11|11', l: '11|11|11|11|11|11|11|11|11|11',
  x: '......|......|......|11..11|11..11|.1111.|..11..|.1111.|11..11|11..11', e: '......|......|......|.1111.|11..11|11..11|111111|11....|11..11|.1111.',
  G: '.11111.|1111111|11...11|11.....|11.....|11.1111|11.1111|11...11|1111111|.11111.', a: '......|......|......|.1111.|11..11|....11|.11111|11..11|11..11|.11111',
  r: '.....|.....|.....|11.11|11111|111..|11...|11...|11...|11...', d: '....11|....11|....11|.11111|11..11|11..11|11..11|11..11|11..11|.11111', n: '......|......|......|11111.|11..11|11..11|11..11|11..11|11..11|11..11',
};
/** The name as earth-and-grass letters with flowers on top. Each letter pixel is `k` pixels wide. */
export function wordmark(lines: string[], k: number): Sprite {
  const gap = 1, widths = lines.map((t) => [...t].reduce((n, ch) => n + GLYPH[ch]!.split('|')[0]!.length + gap, -gap));
  const wide = Math.max(...widths), W = wide * k + 8, lineH = 11 * k + 7, top = 12, H = top + lines.length * lineH + 8;
  const solid = new Uint8Array(W * H), at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && solid[y * W + x]!;
  lines.forEach((t, n) => { let x0 = 4; for (const ch of t) { const rows = GLYPH[ch]!.split('|'); rows.forEach((r, j) => [...r].forEach((on, i) => { if (on !== '1') return; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) solid[(top + n * lineH + j * k + b) * W + x0 + i * k + a] = 1; })); x0 += (rows[0]!.length + gap) * k; } });
  const [c, x] = canvas(W, H), rnd = seeded(7), put = (i: number, j: number, col: string, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(i, j, w, h); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j)) { put(i - 1, j - 1, INK, 3, 3); put(i, j + 1, INK, 1, 4); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j) && !at(i, j + 1)) { put(i, j + 1, '#4d2b32'); put(i, j + 2, '#341c27'); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!at(i, j)) continue;
    let depth = 0; while (depth < 30 && at(i, j - depth - 1)) depth++;
    let open = 0; while (open < 60 && !at(i, j - depth - 1 - open)) open++;
    const edge = open < k * 5 ? 1 : 2 + ((i * 7 + ((i / 3) | 0) * 5) % 3), r = rnd();
    put(i, j, depth < 1 ? '#d0da91' : depth < edge ? (r < 0.25 ? '#a8ca58' : '#75a743') : depth < edge + 1 ? '#468232' : r < 0.06 ? '#e7d5b3' : r < 0.16 ? '#96664e' : (i + j) % 2 && depth < edge + 4 ? '#96664e' : '#ad7757');
  }
  const spots: [number, number][] = [];
  for (let j = 3; j < H; j++) for (let i = 3; i < W - 3; i++) { let sky = at(i, j); for (let n = 1; sky && n < k * 5; n++) if (at(i, j - n)) sky = 0; if (sky) spots.push([i, j]); }
  let lastX = -99, lastY = -99;
  for (const [i, j] of spots) { if (rnd() > 0.16 || (Math.abs(i - lastX) < 7 && j === lastY)) continue; lastX = i; lastY = j; const b = BLOOMS[(rnd() * BLOOMS.length) | 0]!, s = b.sprites[1 + ((rnd() * 2) | 0) * 2]!; x.drawImage(s, i - (s.width >> 1), j - s.height + 2); }
  return c;
}

/** Small words that float up. The font is drawn on a pixel grid, so its edges are snapped hard. */
const words = new Map<string, Sprite>();
export function label(text: string, colour: string): Sprite {
  const key = text + colour; let s = words.get(key); if (s) return s;
  const [m, mx] = canvas(1, 1); mx.font = '8px Silkscreen'; const w = Math.ceil(mx.measureText(text).width) + 4; void m;
  const h = 12, [a, ax] = canvas(w, h); ax.font = '8px Silkscreen'; ax.textBaseline = 'alphabetic'; ax.fillStyle = '#fff'; ax.fillText(text, 2, 9);
  const d = ax.getImageData(0, 0, w, h), on = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && d.data[(j * w + i) * 4 + 3]! > 120;
  const [c, x] = canvas(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (on(i, j)) { x.fillStyle = colour; x.fillRect(i, j, 1, 1); } else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1) || on(i, j - 2)) { x.fillStyle = INK; x.fillRect(i, j, 1, 1); } }
  void a; words.set(key, (s = c)); return s;
}
