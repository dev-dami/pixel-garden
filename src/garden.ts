/** The garden: one batch of rounded pixels for everything in it, a dithered sky, and the wind. */
import * as THREE from 'three';
import { C, dice, finish, kinds, plant, tuft, word, type Grown, type Kind } from './plants.ts';

/** A cube with cut edges. 24 points and 44 faces, so a hundred thousand of them stay cheap. */
function pebble(cut = 0.15) {
  const pos: number[] = [], nor: number[] = [], index: number[] = [], id = new Map<string, number>(), h = 0.5, s = h - cut;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (let f = 0; f < 3; f++) {
    id.set(`${x}${y}${z}${f}`, pos.length / 3);
    pos.push(x * (f === 0 ? h : s), y * (f === 1 ? h : s), z * (f === 2 ? h : s));
    const n = new THREE.Vector3(x * (f === 0 ? 1 : 0.13), y * (f === 1 ? 1 : 0.13), z * (f === 2 ? 1 : 0.13)).normalize(); nor.push(n.x, n.y, n.z);
  }
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a: number, b: number, c: number) => { const A = v(a), n = v(b).sub(A).cross(v(c).sub(A)); if (n.dot(A.add(v(b)).add(v(c))) < 0) index.push(a, c, b); else index.push(a, b, c); };
  const at = (p: readonly number[], f: number) => id.get(`${p[0]}${p[1]}${p[2]}${f}`)!;
  for (let f = 0; f < 3; f++) for (const side of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = [0, 0, 0]; p[f] = side; p[(f + 1) % 3] = a!; p[(f + 2) % 3] = b!; return at(p, f); }); tri(q[0]!, q[1]!, q[2]!); tri(q[0]!, q[2]!, q[3]!); }
  for (let f = 0; f < 3; f++) for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = (f + 1) % 3, k = (f + 2) % 3, p = (e: number) => { const o = [0, 0, 0]; o[f] = e; o[g] = a; o[k] = b; return o; }; const q = [at(p(-1), g), at(p(1), g), at(p(1), k), at(p(-1), k)]; tri(q[0]!, q[1]!, q[2]!); tri(q[0]!, q[2]!, q[3]!); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2));
  return { pos, nor, index };
}

const LIFE = /* glsl */ `
  uniform float uTime; uniform vec4 uHand; uniform float uBreeze;
  attribute vec3 iPos; attribute vec4 iRoot; attribute vec3 iLife; attribute float iSize;
  vec3 alive(vec3 p) {
    float g = clamp((uTime - iLife.x - iLife.y) * 3.2, 0.0, 1.0); g = g <= 0.0 ? 0.0 : 1.0 + 2.2 * pow(g - 1.0, 3.0) + 1.2 * pow(g - 1.0, 2.0);
    vec3 at = iPos; float h = max(0.0, at.y - iRoot.y) * iLife.z;
    float gust = sin(uTime * 0.9 - iRoot.x * 0.022 + iRoot.z * 0.03) * 0.6 + sin(uTime * 2.1 + iRoot.w) * 0.35;
    vec2 away = iRoot.xz - uHand.xz; float near = exp(-dot(away, away) / 900.0) * uHand.w;
    vec2 bend = vec2(gust * 0.05 + 0.02, sin(uTime * 1.3 + iRoot.w) * 0.02) * uBreeze + normalize(away + 0.01) * near * 0.3;
    at.xz += bend * h * (0.35 + h * 0.012); at.y -= dot(bend, bend) * h * 0.35;
    return p * iSize * g + at;
  }`;

const SKY = /* glsl */ `
  uniform float uNight; uniform vec2 uView; uniform float uGrain; uniform float uTime; varying vec2 vUv;
  float bayer(vec2 p) { p = mod(floor(p), 4.0); vec4 a = vec4(0.0, 8.0, 2.0, 10.0), b = vec4(12.0, 4.0, 14.0, 6.0), c = vec4(3.0, 11.0, 1.0, 9.0), d = vec4(15.0, 7.0, 13.0, 5.0); vec4 r = p.y < 1.0 ? a : p.y < 2.0 ? b : p.y < 3.0 ? c : d; return ((p.x < 1.0 ? r.x : p.x < 2.0 ? r.y : p.x < 3.0 ? r.z : r.w) + 0.5) / 16.0; }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  vec3 day(float i) { return i < 1.0 ? vec3(0.91, 0.84, 0.70) : i < 2.0 ? vec3(0.78, 0.87, 0.82) : i < 3.0 ? vec3(0.643, 0.867, 0.859) : i < 4.0 ? vec3(0.545, 0.81, 0.845) : i < 5.0 ? vec3(0.451, 0.745, 0.827) : vec3(0.38, 0.655, 0.78); }
  vec3 dark(float i) { return i < 1.0 ? vec3(0.478, 0.212, 0.482) : i < 2.0 ? vec3(0.35, 0.18, 0.40) : i < 3.0 ? vec3(0.251, 0.153, 0.318) : i < 4.0 ? vec3(0.118, 0.114, 0.224) : i < 5.0 ? vec3(0.082, 0.085, 0.165) : vec3(0.045, 0.05, 0.10); }
  void main() {
    vec2 cell = floor(vUv * uView / uGrain); float y = (cell.y + 0.5) * uGrain / uView.y;
    float band = clamp((y - 0.34) / 0.66, 0.0, 0.999) * 5.0, i = floor(band + bayer(cell));
    vec3 c = mix(day(i), dark(i), step(bayer(cell + 1.0), uNight * 1.02));
    float star = step(0.9972, hash(cell)) * step(0.5, y) * (0.55 + 0.45 * sin(uTime * 2.0 + hash(cell + 3.0) * 40.0)); c = mix(c, vec3(0.92, 0.93, 0.91), star * smoothstep(0.6, 1.0, uNight));
    gl_FragColor = vec4(c, 1.0);
  }`;

export type Look = { night: number; dive: number };
const MAX = 130_000, WIND = { uTime: { value: 0 }, uHand: { value: new THREE.Vector4(0, 0, 9999, 0) }, uBreeze: { value: 1 }, uNight: { value: 0 } };

export class Garden {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(24, 1, 20, 1600); gl: THREE.WebGLRenderer;
  look: Look = { night: 0, dive: 0 }; time = 0; narrow = false; size = { w: 1, h: 1 };
  private n = 0; private geo = new THREE.InstancedBufferGeometry(); private r = dice(11); private kind = 0;
  private sun = new THREE.DirectionalLight('#fff0d6', 3.1); private air = new THREE.HemisphereLight('#cfeaf0', '#5d7a3c', 1.5);
  private sky: THREE.ShaderMaterial | undefined; private flies: THREE.Points | undefined; private a: Record<string, THREE.InstancedBufferAttribute> = {};
  private disc: THREE.Mesh | undefined; private clouds: THREE.Mesh[] = []; private bed = { x: 330, z: 20 };

  constructor(canvas: HTMLCanvasElement, public bare = false) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: bare, powerPreference: 'high-performance', preserveDrawingBuffer: bare });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    const { pos, nor, index } = pebble();
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); this.geo.setIndex(index);
    for (const [name, size] of [['iPos', 3], ['iRoot', 4], ['iLife', 3], ['iSize', 1], ['iTint', 4]] as const) { const at = (this.a[name] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size)); at.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(name, at); }
    this.geo.instanceCount = 0;
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
    const live = (s: THREE.WebGLProgramParametersWithUniforms) => { Object.assign(s.uniforms, WIND); s.vertexShader = LIFE + '\nattribute vec4 iTint; varying vec4 vTint;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = alive(position); vTint = iTint;'); };
    mat.onBeforeCompile = s => { live(s); s.fragmentShader = 'varying vec4 vTint; uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vTint.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTint.rgb * vec3(1.0, 0.82, 0.55) * vTint.a * uNight;'); };
    const mesh = new THREE.Mesh(this.geo, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = live; mesh.customDepthMaterial = depth;
    this.scene.add(mesh, this.sun, this.sun.target, this.air);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.5; this.sun.shadow.radius = 3.2;
    const cam = this.sun.shadow.camera; cam.near = 50; cam.far = 900; cam.left = -210; cam.right = 210; cam.top = 130; cam.bottom = -110;
  }

  ground(x: number, z: number) { const back = Math.max(0, -z - 30); return Math.sin(x * 0.021 + 1) * 3 + Math.sin(z * 0.045 + x * 0.012) * 2.6 + back * 0.1 + Math.max(0, back - 60) * 0.16 * (1 + Math.sin(x * 0.017 + 2)); }

  add(list: readonly Grown[], x: number, y: number, z: number, size: number, born: number, o: { sway?: number; spread?: number; turn?: number; fade?: number } = {}) {
    const { sway = 1, spread = 0.9, turn = 0, fade = 0 } = o, tint = new THREE.Color(), cos = Math.cos(turn), sin = Math.sin(turn), from = this.n, phase = this.r() * 6.28;
    for (const p of list) {
      if (this.n >= MAX) break;
      const i = this.n++; tint.set(p.c).multiplyScalar(p.shade * (0.95 + this.r() * 0.1) * (1 - fade));
      (this.a.iPos!.array as Float32Array).set([x + (p.x * cos + p.z * sin) * size, y + (p.y + 0.5) * size, z + (p.z * cos - p.x * sin) * size], i * 3);
      (this.a.iRoot!.array as Float32Array).set([x, y, z, phase], i * 4); (this.a.iLife!.array as Float32Array).set([born, p.order * spread + this.r() * 0.12, sway], i * 3);
      this.a.iSize!.array[i] = size * 0.985; (this.a.iTint!.array as Float32Array).set([tint.r, tint.g, tint.b, p.glow ?? 0], i * 4);
    }
    for (const at of Object.values(this.a)) { at.addUpdateRange(from * at.itemSize, (this.n - from) * at.itemSize); at.needsUpdate = true; }
    this.geo.instanceCount = this.n;
  }

  /** Lay out the whole garden for this shape of screen. */
  build(narrow: boolean, born = 0) {
    this.narrow = narrow; this.n = 0; this.r = dice(11);
    const B = 4, left = narrow ? -124 : -236, right = narrow ? 440 : 560, front = narrow ? 350 : 236, r = this.r;
    const turf: Grown[] = [];
    for (let i = left / B; i <= right / B; i++) for (let k = Math.ceil(-230 / B); k <= front / B; k++) {
      const y = Math.round(this.ground(i * B, k * B) / 1.5) * 1.5, n = Math.sin(i * 0.5 + k * 0.23) + Math.sin(k * 0.61 - i * 0.17) + r() * 1.6;
      turf.push({ x: i, y: y / B - 1, z: k, c: n > 1.9 ? C.leaf[3] : n > 0 ? C.leaf[2] : C.leaf[1], shade: 1, order: 0 });
    }
    this.add(turf, 0, 0, 0, B, -9, { sway: 0, spread: 0 });
    // The name, standing in the grass. On a phone the first word stands on the second.
    const P = 3.55, rows = narrow ? ['Garden', 'Pixel'] : ['Pixel Garden'];
    rows.forEach((text, j) => { const w = word(text), list = finish(w.pixels).map(p => ({ ...p, shade: 0.5 + p.shade * 0.5, order: p.x / w.width })); this.add(list, (-w.width * P) / 2 + P / 2, this.ground(0, 0) - 0.5 + j * 11 * P, 0, P, born + 0.1 + j * 0.3, { sway: 0, spread: 0.8 }); });
    // Tall behind the name, short in front of it, and a few so close that they leave the frame.
    const put = (k: Kind, x: number, z: number, size = 1, yaw?: number) => this.add(plant(k, Math.floor(r() * 6)), x, this.ground(x, z) - 1, z, size, born + 0.5 + r() * 1.1 + Math.abs(x) * 0.002, { turn: yaw ?? (k === 'sunflower' || k === 'poppy' || k === 'daisy' ? (r() - 0.5) * 0.7 : r() * 6.28) });
    const tall: Kind[] = ['sunflower', 'lupin', 'allium', 'lupin', 'sunflower', 'allium'], low: Kind[] = ['daisy', 'tulip', 'toadstool', 'cornflower', 'daisy', 'poppy'];
    const half = narrow ? 66 : 172, back = narrow ? 8 : 19, fore = narrow ? 13 : 20;
    for (let i = 0; i < back; i++) put(tall[i % 6]!, -half + (i + r() * 0.8) * ((half * 2) / back), -14 - r() * 26, (narrow ? 1.5 : 1.08) + r() * 0.16);
    for (let i = 0; i < fore; i++) { const x = -half + (i + 0.2 + r() * 0.6) * ((half * 2) / fore); put(low[i % 6]!, x, (narrow ? 74 : 62) + ((i * 7) % 5) * 9 + r() * 6, 0.66 + r() * 0.12); }
    for (let i = 0; i < (narrow ? 5 : 12); i++) put('daisy', -half * 0.94 + i * ((half * 1.9) / (narrow ? 4 : 11)), 20 + r() * 12, 0.52);
    const close: [Kind, number, number, number][] = narrow ? [['poppy', -44, 262, 0.95], ['cornflower', 42, 250, 0.95], ['toadstool', 4, 236, 0.8]] : [['poppy', -99, 138, 0.94], ['cornflower', -80, 150, 0.8], ['tulip', 99, 146, 0.82], ['lupin', 112, 122, 0.8]];
    for (const [k, x, z, size] of close) put(k, x, z, size);
    // A bed of its own, off to the right, for the close-up.
    const bed: [Kind, number, number, number, number?][] = [['sunflower', 20, 0, 1.05, -0.35], ['allium', -2, -14, 1], ['lupin', 41, -12, 1.05], ['poppy', 4, 16, 1, 0.1], ['tulip', 33, 15, 0.95], ['daisy', 18, 30, 0.95, -0.1], ['toadstool', -9, 32, 0.8], ['cornflower', 47, 22, 0.95], ['lupin', 62, -4, 0.95], ['sunflower', 68, -26, 1.1, -0.4], ['daisy', 50, 36, 0.8, -0.3]];
    for (const [k, x, z, size, yaw] of bed) put(k, this.bed.x + x * (narrow ? 0.62 : 1) - (narrow ? 18 : 0), this.bed.z + z, size, yaw);
    for (let i = 0; i < (narrow ? 130 : 330); i++) { const x = left + 8 + r() * (right - left - 90), z = -60 + r() * (front + 40); if (Math.abs(z) > 7) this.add(tuft(i), x, this.ground(x, z) - 1, z, z > 110 ? 0.6 : 0.78, born + r() * 0.8); }
    if (!this.sky) this.above();
  }

  private above() {
    this.sky = new THREE.ShaderMaterial({ uniforms: { uNight: WIND.uNight, uTime: WIND.uTime, uView: { value: new THREE.Vector2(1, 1) }, uGrain: { value: 7 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }', fragmentShader: SKY, depthWrite: false, depthTest: false, toneMapped: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sky); back.renderOrder = -2; back.frustumCulled = false; this.scene.add(back);
    const { pos, nor, index } = pebble(0.13), cube = new THREE.BufferGeometry(); cube.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cube.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cube.setIndex(index);
    const blocks = (cells: [number, number, number][], s: number, mat: THREE.Material) => { const m = new THREE.InstancedMesh(cube, mat, cells.length), M = new THREE.Matrix4(); cells.forEach(([x, y, z], i) => m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x * s, y * s, z * s))); return m; };
    const puff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#c7dfe2', emissiveIntensity: 0.3 });
    const shapes = [[[0, 0, 7], [1, 1, 5], [3, 2, 2]], [[0, 0, 9], [2, 1, 4], [3, 2, 2], [5, 1, 3]], [[0, 0, 5], [1, 1, 3]]];
    const spots = this.narrow ? [[-118, 172, -230, 0], [-30, 236, -240, 1]] : [[-150, 96, -240, 1], [18, 118, -250, 0], [-226, 84, -235, 2]];
    for (const [x, y, z, k] of spots) { const cells: [number, number, number][] = []; for (const [cx, cy, w] of shapes[k!]!) for (let i = 0; i < w!; i++) for (let d = 0; d < 3 - (cy! > 1 ? 1 : 0); d++) cells.push([cx! + i, cy!, d]); const m = blocks(cells, 8, puff); m.position.set(x!, y!, z!); this.clouds.push(m); this.scene.add(m); }
    const disc: [number, number, number][] = []; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x, y) < 4.4) disc.push([x, y, 0]);
    this.disc = blocks(disc, 7, new THREE.MeshStandardMaterial({ color: '#e8c170', emissive: '#e8c170', emissiveIntensity: 0.45, roughness: 1 })); this.disc.position.set(this.narrow ? 62 : 136, this.narrow ? 196 : 118, -290); this.scene.add(this.disc);
    const fly = new Float32Array(150 * 3), r = dice(5); for (let i = 0; i < 150; i++) fly.set([(r() - 0.5) * (this.narrow ? 170 : 380), 8 + r() * 62, -40 + r() * 130], i * 3);
    this.flies = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(fly, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...WIND, uDot: { value: 1 } }, vertexShader: 'uniform float uTime, uDot; varying float vA; void main() { vec3 p = position; float k = position.x * 12.9 + position.z; p += vec3(sin(uTime * 0.5 + k), sin(uTime * 0.7 + k * 1.7), cos(uTime * 0.4 + k)) * 5.0; vA = pow(0.5 + 0.5 * sin(uTime * 1.6 + k * 3.0), 2.0); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uDot * 1700.0 / -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uNight; varying float vA; void main() { vec2 d = abs(gl_PointCoord - 0.5); float core = step(max(d.x, d.y), 0.13), halo = exp(-dot(d, d) * 22.0) * 0.4; gl_FragColor = vec4(vec3(0.97, 0.86, 0.45), (core + halo) * vA * smoothstep(0.35, 1.0, uNight)); }' }));
    this.flies.frustumCulled = false; this.scene.add(this.flies);
  }

  resize(w: number, h: number, ratio: number) {
    this.size = { w, h }; this.gl.setPixelRatio(ratio); this.gl.setSize(w, h, false); this.camera.aspect = w / h;
    this.sky?.uniforms.uView!.value.set(w, h); if (this.flies) (this.flies.material as THREE.ShaderMaterial).uniforms.uDot!.value = (h / 900) * ratio * 5;
  }

  /** Where the camera stands: back far enough for the name to fit, then over to the flower bed and down. */
  private stand() {
    const { dive, night } = this.look, c = this.camera, n = this.narrow; c.fov = n ? 42 : 24; const tan = Math.tan((c.fov * Math.PI) / 360), need = n ? 158 : 292, mix = THREE.MathUtils.lerp;
    const far = Math.max(need / (2 * tan * c.aspect), 340), e = dive * dive * (3 - 2 * dive), up = Math.sin(e * Math.PI) * 30, bx = this.bed.x, bz = this.bed.z;
    c.position.set(mix(0, bx + (n ? 0 : -6), e), mix(n ? 82 : 62, n ? 26 : 20, e) + up, mix(far, bz + (n ? 168 : 150), e));
    c.lookAt(mix(0, bx + (n ? 0 : -4), e), mix(n ? 50 : 27, n ? 52 : 31, e) + up * 0.6 + night * (n ? 46 : 33), mix(0, bz, e)); c.updateProjectionMatrix();
  }

  frame(time: number) {
    this.time = WIND.uTime.value = time; const { night } = this.look; WIND.uNight.value = night; this.stand();
    const mix = THREE.MathUtils.lerp;
    this.sun.position.set(mix(-170, 120, night), mix(230, 200, night), mix(210, 130, night)); const sx = this.camera.position.x; this.sun.position.x += sx; this.sun.target.position.set(sx, 10, 20); this.sun.target.updateMatrixWorld();
    this.sun.color.set('#fff0d6').lerp(new THREE.Color('#9db6f2'), night); this.sun.intensity = mix(3.3, 1.7, night);
    this.air.color.set('#cfeaf0').lerp(new THREE.Color('#4a4a92'), night); this.air.groundColor.set('#6f8f45').lerp(new THREE.Color('#2b2140'), night); this.air.intensity = mix(1.6, 1.7, night);
    this.clouds.forEach((c, i) => { c.position.x += 0.012 * (1 + i * 0.3); const edge = this.narrow ? 170 : 330; if (c.position.x > edge) c.position.x = -edge; });
    const puff = this.clouds[0]?.material as THREE.MeshStandardMaterial | undefined; puff?.color.set('#ffffff').lerp(new THREE.Color('#34305e'), night); puff?.emissive.set('#c7dfe2').lerp(new THREE.Color('#1e1d39'), night);
    if (this.disc) { const m = this.disc.material as THREE.MeshStandardMaterial; m.color.set('#e8c170').lerp(new THREE.Color('#ebede9'), night); m.emissive.copy(m.color); }
    this.gl.render(this.scene, this.camera);
  }

  /** The point on the ground under the pointer, or the nearest planting spot if it is over the sky. */
  under(px: number, py: number) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((px / this.size.w) * 2 - 1, 1 - (py / this.size.h) * 2), this.camera);
    const { origin: o, direction: d } = ray.ray; let z = 16, x = 0;
    if (d.y < -0.01) { const t = (o.y - 1) / -d.y; z = o.z + d.z * t; x = o.x + d.x * t; }
    if (d.y >= -0.01 || z < -70) { z = -16 - Math.random() * 20; x = o.x + d.x * ((z - o.z) / d.z); }
    if (z > -12 && z < 12) z = z < 0 ? -13 : 14;
    return { x, z: Math.min(z, this.narrow ? 200 : 150) };
  }
  hand(x: number, z: number, strength: number) { WIND.uHand.value.set(x, 0, z, strength); }
  sow(x: number, z: number, kind?: Kind) {
    const k = kind ?? kinds[this.kind++ % kinds.length]!, list = plant(k, Math.floor(Math.random() * 6));
    if (this.n + list.length > MAX) return;
    this.add(list, x, this.ground(x, z) - 1, z, z > 0 ? 0.86 : 1.08, this.time, { turn: (Math.random() - 0.5) * 0.9 }); return k;
  }
  calm() { WIND.uBreeze.value = 0; }
}
