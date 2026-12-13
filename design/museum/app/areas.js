// Streaming the museum: one Draco/WebP .glb per section (museum-content.json → loadOrder).
// - entrance.glb first (the loading screen waits for it); then the rest of loadOrder in the background,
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

  function load(file, onBytes) {
    const key = id(file);
    const a = areas.get(key);
    if (a) return a.promise;
    const rec = { status: 'loading', root: null };
    // the page head may already be downloading this file (the entrance): parse those bytes rather than fetch it again
    const early = prefetched && prefetched[file];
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

  // the rest of loadOrder after the entrance (halls 2–7 are left to update())
  function startBackground() {
    const order = content.loadOrder.filter(f => f !== 'entrance.glb' && !/^hall-[2-7]\.glb$/.test(f)).concat(extraFiles);
    return order.reduce((p, f) => p.then(() => load(f)), Promise.resolve());
  }

  const tmp = new THREE.Vector3();
  function update(pos) {
    const cur = hallAt(pos.z);
    for (const h of halls) {
      const d = tmp.set(pos.x, h.entry.y, pos.z).distanceTo(h.entry);
      const want = d < 25 || Math.abs(h.k - cur) <= 1;   // (outside the halls cur = 0, so hall 1 stays wanted)
      const far = Math.abs(h.k - cur) > 2 && d > 25;
      if (want && !areas.has(h.id)) load(h.file);
      else if (far && areas.has(h.id)) dispose(h.id);
    }
  }

  /** load (never dispose) what a destination needs: its hall and the halls next to it */
  function prefetch(pos) {
    const cur = hallAt(pos.z);
    for (const h of halls) if (tmp.set(pos.x, h.entry.y, pos.z).distanceTo(h.entry) < 25 || (cur && Math.abs(h.k - cur) <= 1)) load(h.file);
  }

  return { load, dispose, update, prefetch, startBackground, hallAt, halls, areas,
    isReady: key => areas.get(key)?.status === 'ready', root: key => areas.get(key)?.root || null };
}
