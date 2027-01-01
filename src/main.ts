import '@fontsource-variable/bitcount-prop-double';
import '@fontsource-variable/figtree';
import './style.css';
import { Garden } from './garden.ts';
import type { Kind } from './plants.ts';

const packets: { kind: Kind; name: string; say: string }[] = [
  { kind: 'poppy', name: 'Poppy', say: 'Falls over in the rain. Gets back up.' },
  { kind: 'sunflower', name: 'Sunflower', say: 'Looks right at you.' },
  { kind: 'lupin', name: 'Lupin', say: 'Knows it’s tall.' },
  { kind: 'toadstool', name: 'Toadstool', say: 'Not a flower. Came anyway.' },
  { kind: 'tulip', name: 'Tulip', say: 'Closes early.' },
  { kind: 'allium', name: 'Allium', say: 'An onion, dressed up.' },
];
const canvas = document.querySelector<HTMLCanvasElement>('#garden')!, still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)').matches;
document.querySelector('.packets')!.innerHTML = packets.map(p => `<button class="packet" data-kind="${p.kind}"><span class="paper"><b>${p.name}</b><img src="./seeds/${p.kind}.webp" alt="" loading="lazy" /></span><span class="say">${p.say}</span></button>`).join('');
if (touch) document.querySelector('.tip')!.textContent = 'Tap anywhere. Something grows.';

const garden = new Garden(canvas), q = new URLSearchParams(location.search);
let t0 = performance.now(), seen = true;
const now = () => (q.has('t') ? Number(q.get('t')) : still.matches ? 20 : (performance.now() - t0) / 1000 + 0.01);
function fit() {
  const w = innerWidth, h = canvas.clientHeight, narrow = w / h < 0.8;
  if (narrow !== garden.narrow || !fitted) { garden.build(narrow, 0.15); fitted = true; }
  garden.resize(w, h, Math.min(devicePixelRatio, narrow ? 2 : 1.75)); dirty = true;
}
let fitted = false, dirty = true;

/** The page drives the camera and the light, so scrolling back undoes both. */
const near = document.querySelector('.near')!, shed = document.querySelector('.shed')!, night = document.querySelector('.night')!;
const part = (v: number) => Math.min(1, Math.max(0, v));
function read() {
  const h = innerHeight, n = near.getBoundingClientRect(), s = shed.getBoundingClientRect(), e = night.getBoundingClientRect();
  const dark = s.bottom < h * 1.05 || e.top < h; garden.look.night = dark ? 1 : 0; garden.look.dive = dark ? 0 : part(1 - n.top / h);
  seen = s.top > 0 || s.bottom < h; dirty = true;
}
const hand = { x: 0, z: 9999, on: 0, to: 0 };
function loop() {
  requestAnimationFrame(loop);
  if (!seen || document.hidden || ((still.matches || q.has('t')) && !dirty)) return;
  dirty = false; hand.on += (hand.to - hand.on) * 0.08; hand.to *= 0.985; garden.hand(hand.x, hand.z, hand.on); garden.frame(now());
}
const place = (e: PointerEvent | MouseEvent) => garden.under(e.clientX, e.clientY - canvas.getBoundingClientRect().top);
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { const p = place(e); Object.assign(hand, p); hand.to = 1; } }, { passive: true });
addEventListener('click', e => { if ((e.target as Element).closest('a, button, .shed')) return; const p = place(e); garden.sow(p.x, p.z); if (still.matches) t0 -= 1; dirty = true; document.body.dataset.sown = '1'; });
for (const b of document.querySelectorAll<HTMLButtonElement>('.packet')) b.addEventListener('click', () => {
  const half = garden.narrow ? 46 : 120; for (let i = 0; i < 4; i++) { const x = (Math.random() * 2 - 1) * half; garden.sow(x, Math.random() < 0.5 ? 20 + Math.random() * 40 : -14 - Math.random() * 20, b.dataset.kind as Kind); }
  b.dataset.sown = String(Number(b.dataset.sown ?? 0) + 4); b.querySelector('.say')!.textContent = `${b.dataset.sown} planted. Go and see.`;
});
addEventListener('resize', fit); addEventListener('scroll', read, { passive: true });
if (still.matches) garden.calm();
if (q.has('night')) document.body.dataset.night = '1';
fit(); read(); loop(); Object.assign(window, { garden });
