import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import './style.css';
import { BLOOMS, canvas, INK, wordmark } from './art';
import { Game } from './game';
import { offer, packet, type Pick } from './picks';
import { sound } from './sound';
import { H, W } from './world';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const view = $<HTMLCanvasElement>('#view'), ctx = view.getContext('2d', { alpha: false })!, game = new Game(), body = document.body, still = matchMedia('(prefers-reduced-motion: reduce)');
type Screen = 'title' | 'play' | 'pick' | 'pause' | 'over';
let screen: Screen = 'title', zoom = 3, had = new Map<string, number>(), best = Number(localStorage.getItem('garden-best') ?? 0), shown = -1, manual = false;
const show = (s: Screen) => { screen = s; body.dataset.screen = s; for (const el of document.querySelectorAll<HTMLElement>('[data-on]')) el.inert = !el.dataset.on!.split(' ').includes(s); };

/* ---------- size: one game pixel is always a whole number of screen pixels ---------- */
function fit() {
  const d = devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); zoom = Math.max(1, Math.round(Math.sqrt(w * h) / 360));
  game.vw = Math.min(W, Math.ceil(w / zoom)); game.vh = Math.min(H, Math.ceil(h / zoom)); view.width = game.vw; view.height = game.vh; ctx.imageSmoothingEnabled = false; view.style.width = `${(game.vw * zoom) / d}px`; view.style.height = `${(game.vh * zoom) / d}px`; document.documentElement.style.setProperty('--px', `${zoom / d}px`);
  const tall = innerHeight > innerWidth; game.off = screen === 'title' ? (tall ? { x: 0, y: -Math.round(game.vh * 0.2) } : { x: -Math.round(game.vw * 0.2), y: 0 }) : { x: 0, y: 0 };
  if (screen === 'over') framePicture(); render();
}
const logo = wordmark(['Pixel', 'Garden'], 4); logo.setAttribute('aria-hidden', 'true'); logo.className = 'logo'; $('h1').append(logo); logo.style.setProperty('--w', String(logo.width));
const mark = canvas(9, 12); mark[1].drawImage(BLOOMS[1]!.sprites[0]!, 0, 0); $('#count').prepend(mark[0]); mark[0].className = 'mark';

function render() {
  game.render(ctx);
  if (!stick) return; const disc = (cx: number, cy: number, r: number, c: string, hole = 0) => { ctx.fillStyle = c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < r + 0.3 && d >= hole) ctx.fillRect(Math.round(cx) + i, Math.round(cy) + j, 1, 1); } };
  disc(stick.x0, stick.y0, 23, INK, 17); disc(stick.x0, stick.y0, 22, '#c09473', 18); const x = stick.x0 + stick.dx * 16, y = stick.y0 + stick.dy * 16; disc(x, y, 11, INK); disc(x, y, 10, '#be772b'); disc(x, y - 1, 9, '#e8c170'); disc(x - 1, y - 2, 4, '#f6e08a');
}

/* ---------- input ---------- */
const keys = new Set<string>(), coarse = matchMedia('(pointer: coarse)'); let mouse = { x: 0, y: 0, down: false, used: false }, stick: { id: number; x0: number; y0: number; dx: number; dy: number } | null = null;
const toGame = (e: PointerEvent) => { const d = devicePixelRatio || 1; return [(e.clientX * d) / zoom, (e.clientY * d) / zoom] as const; };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'm') return toggleMute(); if (k === 'escape' || k === 'p') { if (screen === 'play') pause(); else if (screen === 'pause') resume(); return; }
  if (screen === 'pick' && '123'.includes(k)) { document.querySelectorAll<HTMLButtonElement>('.packet')[Number(k) - 1]?.click(); return; }
  if (screen === 'pick' && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { const all = [...document.querySelectorAll<HTMLButtonElement>('.packet')], i = all.indexOf(document.activeElement as HTMLButtonElement), step = ['arrowright', 'arrowdown', 'd', 's'].includes(k) ? 1 : -1; all[(i + step + all.length) % all.length]!.focus(); e.preventDefault(); return; }
  if (screen !== 'play') return; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); keys.add(k); if ((k === ' ' || k === 'shift') && !e.repeat) game.input.dash = true;
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); mouse.down = false; if (screen === 'play' && !manual) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !manual) pause(); });
view.addEventListener('contextmenu', (e) => e.preventDefault());
view.addEventListener('pointerdown', (e) => {
  if (screen !== 'play') return; const [x, y] = toGame(e); if (e.pointerType === 'touch') { mouse.used = false; if (!stick) { stick = { id: e.pointerId, x0: x, y0: y, dx: 0, dy: 0 }; view.setPointerCapture(e.pointerId); } else game.input.dash = true; return; }
  mouse = { x, y, down: e.button === 0 || mouse.down, used: true }; if (e.button === 2) game.input.dash = true;
});
addEventListener('pointermove', (e) => { const [x, y] = toGame(e); if (e.pointerType === 'touch') { if (stick?.id !== e.pointerId) return; let dx = (x - stick.x0) / 20, dy = (y - stick.y0) / 20; const l = Math.hypot(dx, dy); if (l > 1) { stick.x0 += (dx - dx / l) * 20; stick.y0 += (dy - dy / l) * 20; dx /= l; dy /= l; } stick.dx = dx; stick.dy = dy; return; } mouse.x = x; mouse.y = y; mouse.used = true; });
const lift = (e: PointerEvent) => { if (e.pointerType === 'touch') { if (stick?.id === e.pointerId) stick = null; } else mouse.down = false; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
$('#dash').addEventListener('pointerdown', (e) => { e.preventDefault(); game.input.dash = true; });
function read() {
  const i = game.input, on = (...k: string[]) => (k.some((q) => keys.has(q)) ? 1 : 0); i.x = on('d', 'arrowright') - on('a', 'arrowleft'); i.y = on('s', 'arrowdown') - on('w', 'arrowup'); if (stick) { i.x = Math.hypot(stick.dx, stick.dy) > 0.18 ? stick.dx : 0; i.y = Math.hypot(stick.dx, stick.dy) > 0.18 ? stick.dy : 0; }
  i.auto = !mouse.used; i.fire = mouse.down; i.aimX = mouse.x + game.seen.x; i.aimY = mouse.y + game.seen.y;
}

/* ---------- screens ---------- */
function play() {
  sound.start(); sound.music(true); had = new Map(); game.state = 'play'; game.bot = false; game.reset(); stick = null; keys.clear(); mouse.down = false; mouse.used = false; $('#picture').replaceChildren(); show('play'); fit(); game.startWave(1); view.focus();
}
let banner = 0;
function announce(text: string, small = '') { const b = $('#banner'); b.innerHTML = ''; const s = document.createElement('strong'); s.textContent = text; b.append(s); if (small) { const p = document.createElement('span'); p.textContent = small; b.append(p); } b.classList.add('on'); clearTimeout(banner); banner = window.setTimeout(() => b.classList.remove('on'), 1700); }
const NEWS: Record<number, [string, string]> = { 1: ['Wave 1', 'Your petals are your health.'], 2: ['Wave 2', 'Gnomes. They bite ankles.'], 3: ['Wave 3', 'Something big is in the compost.'], 4: ['Wave 4', 'The scarecrows throw thorns.'], 5: ['Wave 5', 'He is here to cut the grass.'] };
game.on = (what) => {
  if (game.state === 'attract') return;
  if (what === 'wave' || what === 'boss') { const n = NEWS[game.wave] ?? [`Wave ${game.wave}`, what === 'boss' ? 'More mowers.' : '']; announce(...n); sound.wave(); $('#wave').textContent = `Wave ${game.wave}`; }
  if (what === 'clear') choose();
};
function choose() {
  show('pick'); $('#banner').classList.remove('on'); sound.music(false); const three = offer(game, had), box = $('#packets');
  box.replaceChildren(...three.map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'packet'; b.style.setProperty('--paper', p.paper[1]); b.style.setProperty('--i', String(i)); const t = document.createElement('span'), n = document.createElement('strong'), s = document.createElement('small'); n.textContent = p.name; s.textContent = p.say; t.append(n, s); b.append(packet(p), t); b.onclick = () => take(p); return b; }));
  if (!coarse.matches) box.querySelector('button')!.focus({ preventScroll: true });
}
function take(p: Pick) { had.set(p.id, (had.get(p.id) ?? 0) + 1); p.take(game); sound.pick(); sound.music(true); show('play'); keys.clear(); mouse.down = false; game.startWave(); view.focus(); }
let paused: Screen = 'play';
function pause() { paused = screen === 'pick' ? 'pick' : 'play'; show('pause'); sound.stop(); $('#resume').focus(); } function resume() { sound.resume(); show(paused); if (paused === 'play') view.focus(); else if (!coarse.matches) $('#packets').querySelector('button')?.focus({ preventScroll: true }); last = performance.now(); }
function toggleMute() { const m = sound.mute(); for (const b of document.querySelectorAll<HTMLElement>('.mute')) { b.setAttribute('aria-pressed', String(m)); b.textContent = m ? 'Sound off' : 'Sound on'; } }
let pic: HTMLCanvasElement | null = null;
function framePicture() {
  if (!pic) return; const f = game.flowers, tall = innerHeight > innerWidth, room = tall ? innerHeight - $('.over').offsetHeight : innerHeight, s = Math.max(innerWidth / W, room / H), mid = (k: 'x' | 'y') => (f.length ? f.reduce((n, q) => n + q[k], 0) / f.length : game.p[k]);
  const x = Math.max(innerWidth - W * s, Math.min(0, innerWidth / 2 - mid('x') * s)), y = tall ? 0 : Math.max(innerHeight - $('.over').offsetHeight - H * s, Math.min(0, (innerHeight - $('.over').offsetHeight) / 2 - mid('y') * s)); pic.style.transform = `translate(${x}px,${y}px) scale(${s})`;
}
function end() {
  const n = game.grown, record = n > best; if (record) { best = n; localStorage.setItem('garden-best', String(n)); } sound.music(false); stick = null; show('over');
  $('#grew').textContent = `You grew ${n.toLocaleString('en')} ${n === 1 ? 'flower' : 'flowers'}.`; $('#how').textContent = `${game.kills === 1 ? 'One zombie' : `${game.kills.toLocaleString('en')} zombies`} went into the soil. You reached wave ${game.wave}. ${record ? 'Your best garden yet.' : best ? `Your best is ${best.toLocaleString('en')}.` : ''}`;
  pic = game.portrait(); const d = devicePixelRatio || 1, z = zoom / d; pic.style.transform = `translate(${-game.seen.x * z}px,${-game.seen.y * z}px) scale(${z})`; $('#picture').replaceChildren(pic); void pic.offsetWidth; requestAnimationFrame(framePicture); $('#again').focus({ preventScroll: true });
}
$('#play').onclick = play; $('#again').onclick = play; $('#resume').onclick = resume; $('#pause').onclick = pause; $('#quit').onclick = () => { sound.resume(); title(); };
$('#save').onclick = () => { if (!pic) return; const [c, x] = canvas(W * 2, H * 2 + 90); x.fillStyle = INK; x.fillRect(0, 0, c.width, c.height); x.drawImage(pic, 0, 0, W * 2, H * 2); x.fillStyle = '#f6f0c8'; x.font = '56px "Jersey 10"'; x.fillText(`Pixel Garden. ${game.grown.toLocaleString('en')} flowers, wave ${game.wave}.`, 28, H * 2 + 63); const a = document.createElement('a'); a.download = `pixel-garden-${game.grown}.png`; a.href = c.toDataURL('image/png'); a.click(); };
for (const b of document.querySelectorAll<HTMLElement>('.mute')) { b.onclick = toggleMute; b.textContent = sound.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', String(sound.muted)); }
/** Behind the title the game plays itself. */
function title(seed = 58) { sound.music(false); $('#picture').replaceChildren(); show('title'); game.state = 'attract'; game.reset(seed); game.bot = true; game.startWave(6); game.p.gun = 'corn'; game.mods.dmg = 1.7; game.calm = still.matches; for (let i = 0; i < 60 * 14; i++) game.step(1 / 60); fit(); }

/* ---------- the clock ---------- */
let last = performance.now(), owed = 0;
function frame(now: number) {
  requestAnimationFrame(frame); if (manual) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; game.calm = still.matches; if (screen === 'pause' || screen === 'over' || (screen === 'title' && still.matches)) return;
  owed += dt; if (screen === 'play') read(); while (owed >= 1 / 60) { game.step(1 / 60); owed -= 1 / 60; } after(); render();
}
function after() { if (shown !== game.grown) { shown = game.grown; $('#count b').textContent = shown.toLocaleString('en'); } if (screen === 'play' && game.state === 'over' && game.overT > 1.15) end(); }
addEventListener('resize', fit); still.addEventListener('change', () => { game.calm = still.matches; });
void document.fonts.load('8px Silkscreen').then(() => { title(); requestAnimationFrame(frame); });
/** For tests and for taking pictures: stop the clock and step it by hand. */
Object.assign(window, { garden: { game, step(n: number) { manual = true; for (let i = 0; i < n; i++) { if (screen === 'play' && !game.bot) read(); game.step(1 / 60); } after(); render(); }, hold(on: boolean) { manual = on; last = performance.now(); }, title, play, end, get screen() { return screen; } } });
