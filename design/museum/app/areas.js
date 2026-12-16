// Streaming the museum: one Draco/WebP .glb per section (museum-content.json → loadOrder).
// - entrance.glb first (the loading screen waits for it), then rotunda.glb on its own (want: the rest waits for it);
//   then the rest of loadOrder in the background,
//   except halls 2–7, which load on approach: within ~25 m of a hall's entry point, or when the visitor is in the
//   hall before it.
// - Halls more than 2 halls away from the visitor are disposed (geometry, materials, textures) to save memory.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { disposeTree } from './optimize.js';

/**
 * A GLTFLoader plugin for textures that have no image (no `source` and no image in an extension). The optimized
 * entrance.glb files have two (M_Bark_Real's colour and normal maps); without this three.js stops loading the file.
 * They load as "no texture"; the page gives the bark its own texture (see main.js).
 */
export const missingTextures = parser => ({
  name: 'CSP_missing_texture',
  loadTexture(i) {
    const t = parser.json.textures[i];
    const hasImage = t.source !== undefined || Object.values(t.extensions || {}).some(e => e && e.source !== undefined);
    return hasImage ? null : Promise.resolve(null);
  },
});

export function createAreas({ scene, base, content, extraFiles = [], onReady, onDispose, onProgress, prefetched = null }) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (url, loaded, total) => onProgress && onProgress(url, loaded, total);
  const draco = new DRACOLoader(manager).setDecoderPath('vendor/three/addons/libs/draco/');
  draco.preload();   // fetch the decoder now, while entrance.glb downloads
  const loader = new GLTFLoader(manager).setDRACOLoader(draco);
  loader.register(missingTextures);
  const halls = content.halls.map((h, i) => ({ id: h.id, file: h.file, k: i + 1, entry: new THREE.Vector3(...h.entry),
    z0: Math.min(h.bounds.min[2], h.bounds.max[2]), z1: Math.max(h.bounds.min[2], h.bounds.max[2]) }));
  const areas = new Map();   // id → { status, root, promise, bytes }
  const id = file => file.replace(/\.glb$/, '').replace(/-mobile$/, '');   // entrance-mobile.glb is still the entrance
  // the rooms' textures that several rooms use are separate files (../shared/textures, scripts/glb-tools.py share), so
  // each downloads once per visit; textures.json lists each room's, to fetch them alongside its .glb (into the
  // browser's cache) rather than only once the .glb has arrived and been read
  const sharedTex = fetch(base + 'textures.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const warmed = new Set();
  const warm = file => sharedTex.then(m => (m[file] || []).forEach(u => {
    if (warmed.has(u)) return;
    warmed.add(u); fetch(base + u).catch(() => warmed.delete(u));
  }));

  function load(file, onBytes) {
    const key = id(file);
    const a = areas.get(key);
    if (a) return a.promise;
    const rec = { status: 'loading', root: null };
    // the page head may already be downloading this file (the entrance): parse those bytes rather than fetch it again
    const early = prefetched && prefetched[file];
    warm(file);
    const got = early ? early.then(buf => loader.parseAsync(buf, base)).catch(() => loader.loadAsync(base + file))
      : loader.loadAsync(base + file, e => onBytes && e.total && onBytes(e.loaded / e.total));
    rec.promise = got.then(g => {
      if (rec.status === 'cancelled') { disposeTree(g.scene); return null; }
      rec.status = 'ready'; rec.root = g.scene; rec.gltf = g; g.scene.name = 'area:' + key;
      scene.add(g.scene);
      onReady && onReady(key, g);
      return g;
    }).catch(err => { console.error(`Could not load ${file}`, err); areas.delete(key); return null; });
    areas.set(key, rec);
    return rec.promise;
  }

  function dispose(key) {
    const a = areas.get(key);
    if (!a) return;
    if (a.status === 'loading') { a.status = 'cancelled'; areas.delete(key); return; }
    onDispose && onDispose(key, a.root);
    a.root.removeFromParent(); disposeTree(a.root);
    areas.delete(key);
  }

  /** the hall the visitor is in (1–7), or 0 outside the halls */
  const hallAt = z => (halls.find(h => z >= h.z0 && z < h.z1) || { k: 0 }).k;

  // parts asked for before the rotunda is in wait for it (want): on a slow connection the rotunda, which the visitor walks
  // into first, then gets the whole line instead of sharing it with the library, the halls and the props
  const waiting = new Map();   // id → the promise of a part that waits for another
  const has = key => areas.has(key) || waiting.has(key);
  function want(file, after = 'rotunda') {
    const key = id(file);
    if (areas.has(key)) return areas.get(key).promise;
    if (waiting.has(key)) return waiting.get(key);
    const dep = areas.get(after);
    if (key === 'entrance' || key === 'rotunda' || key === after || (dep && dep.status === 'ready')) return load(file);
    // (if the part it waits for fails, this one still loads)
    const p = want(after + '.glb').then(() => { if (!waiting.delete(key)) return null; return load(file); });
    waiting.set(key, p);
    return p;
  }

  // after the entrance: the rotunda first, then only the small parts seen from the forecourt (the ruins and props, the
  // futuristic effects); everything else loads when the visitor heads towards it (update)
  function startBackground() {
    const order = content.loadOrder.filter(f => /^ancient-props\.glb$/.test(f)).concat(extraFiles);
    return order.reduce((p, f) => p.then(() => load(f)), load('rotunda.glb'));
  }
  // the rotunda as the visitor nears the steps; the library once inside the building; hall 1 (the way on from the
  // rotunda) once the library is in — while the visitor is in the rotunda or the library, not from a far hall, where
  // hall 1 is disposed — so it is ready before the visitor reaches it (in the background: no "Loading…" note)
  const ROOMS = [['rotunda.glb', p => p.z > -16], ['library.glb', p => p.z > 1], ['hall-1.glb', p => p.z > 4 && !hallAt(p.z), 'library']];
  const near = new Set();   // areas asked for because the visitor is heading there (for the "Loading…" note)

  const tmp = new THREE.Vector3();
  function update(pos) {
    const cur = hallAt(pos.z);
    for (const [file, when, after] of ROOMS) if (when(pos) && !has(id(file))) { if (!after) near.add(id(file)); want(file, after); }
    for (const h of halls) {
      const d = tmp.set(pos.x, h.entry.y, pos.z).distanceTo(h.entry);
      const wantIt = d < 25 || (cur > 0 && Math.abs(h.k - cur) <= 1);   // within ~25 m of its entry, or next to the hall the visitor is in
      const far = Math.abs(h.k - cur) > 2 && d > 25;
      if (wantIt && !has(h.id)) { near.add(h.id); want(h.file); }
      else if (far && areas.has(h.id)) dispose(h.id);
      else if (far) waiting.delete(h.id);
    }
  }
  /** is a part the visitor is heading for still downloading (or waiting for the rotunda)? */
  const loadingNear = () => [...near].some(k => waiting.has(k) || areas.get(k)?.status === 'loading');

  /** load (never dispose) what a destination needs: its hall and the halls next to it */
  function prefetch(pos) {
    const cur = hallAt(pos.z);
    for (const [file, when, after] of ROOMS) if (when(pos) || cur) { if (!after || cur) near.add(id(file)); want(file, after); }   // a hall is reached through the rotunda
    for (const h of halls) if (tmp.set(pos.x, h.entry.y, pos.z).distanceTo(h.entry) < 25 || (cur && Math.abs(h.k - cur) <= 1)) { near.add(h.id); want(h.file); }
  }

  return { load, dispose, update, prefetch, startBackground, loadingNear, hallAt, halls, areas,
    isReady: key => areas.get(key)?.status === 'ready', root: key => areas.get(key)?.root || null };
}
