/** One flower on an empty table, for `scripts/bake.ts` to photograph. */
import * as THREE from 'three';
import { Garden } from './garden.ts';
import { finish, plant, type Kind } from './plants.ts';

const q = new URLSearchParams(location.search), kind = (q.get('kind') ?? 'poppy') as Kind, seed = Number(q.get('seed') ?? 1);
const g = new Garden(document.querySelector('canvas')!, true), list = plant(kind, seed);
g.add(list, 0, 0, 0, 1, -9, { turn: Number(q.get('turn') ?? 0) }); g.calm(); void finish;
const box = new THREE.Box3(); for (const p of list) box.expandByPoint(new THREE.Vector3(p.x, p.y, p.z));
const from = Number(q.get('from') ?? 0), top = box.max.y + 2, mid = (Math.max(box.min.y, top * from) + top) / 2, tall = top - Math.max(box.min.y, top * from), wide = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) + 3;
const tan = Math.tan((12 * Math.PI) / 180), a = innerWidth / innerHeight, d = Math.max(tall, wide / a) / (2 * tan) * 1.04 + 8;
g.resize(innerWidth, innerHeight, 2);
const sun = g.scene.children.find(c => c instanceof THREE.DirectionalLight)!; sun.position.set(-90, 130, 130);
g.camera.position.set((box.min.x + box.max.x) / 2 * 0.5, mid + d * 0.16, d); g.camera.lookAt((box.min.x + box.max.x) / 2 * 0.5, mid, 0); g.camera.updateProjectionMatrix();
g.gl.render(g.scene, g.camera); g.gl.render(g.scene, g.camera);
document.body.dataset.ready = '1';
