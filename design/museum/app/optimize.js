// Draw-call reduction for the entrance (and the props): tree LODs, then repeated meshes → InstancedMesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Realistic trees (RealTree_<n>_WoodMesh + _LeavesMesh) become THREE.LOD objects: the realistic tree up close,
 * the lightweight stylized tree (the StylTree_Wood / StylTree_Leaves meshes, used by the far tree line) beyond `distance`.
 */
export function treeLODs(root, distance = 35) {
  const trees = {}; let styWood = null, styLeaves = null;
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = /^RealTree_(\d+)_(Wood|Leaves)Mesh$/.exec(o.name);
    if (m) (trees[m[1]] = trees[m[1]] || {})[m[2]] = o;
    if (!styWood && /^FarTree_\d+_Wood$/.test(o.name)) styWood = o;
    if (!styLeaves && /^FarTree_\d+_Leaves$/.test(o.name)) styLeaves = o;
  });
  if (!styWood || !styLeaves) return [];
  styWood.geometry.computeBoundingBox(); styLeaves.geometry.computeBoundingBox();
  const styBox = styWood.geometry.boundingBox.clone().union(styLeaves.geometry.boundingBox);
  const out = [];
  for (const [n, t] of Object.entries(trees)) {
    if (!t.Wood || !t.Leaves) continue;
    t.Wood.geometry.computeBoundingBox(); t.Leaves.geometry.computeBoundingBox();
    const realBox = t.Wood.geometry.boundingBox.clone().union(t.Leaves.geometry.boundingBox);
    const k = (realBox.max.y - realBox.min.y) / Math.max(0.01, styBox.max.y - styBox.min.y);
    const lod = new THREE.LOD(); lod.name = `RealTree_${n}_LOD`;
    lod.position.copy(t.Wood.position); lod.quaternion.copy(t.Wood.quaternion); lod.scale.copy(t.Wood.scale);
    const near = new THREE.Group(), far = new THREE.Group();
    for (const m of [t.Wood, t.Leaves]) { const c = new THREE.Mesh(m.geometry, m.material); c.name = m.name; c.castShadow = true; near.add(c); }
    for (const m of [styWood, styLeaves]) { const c = new THREE.Mesh(m.geometry, m.material); c.name = m.name; c.scale.setScalar(k); c.castShadow = true; far.add(c); }
    lod.addLevel(near, 0); lod.addLevel(far, distance);
    t.Wood.parent.add(lod); t.Wood.removeFromParent(); t.Leaves.removeFromParent();
    out.push(lod);
  }
  return out;
}

/**
 * Meshes that repeat (same geometry and material) become one InstancedMesh each. Instances keep their world
 * transform (relative to `root`). `skip(mesh)` leaves a mesh alone (e.g. the door leaves, which move).
 */
export function instanceRepeats(root, { minCount = 3, skip = () => false } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || skip(o)) return;
    let p = o.parent; while (p && p !== root) { if (p.isLOD) return; p = p.parent; }
    const k = o.geometry.uuid + '|' + o.material.uuid;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  const made = [];
  const m4 = new THREE.Matrix4();
  for (const list of groups.values()) {
    if (list.length < minCount) continue;
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m4.multiplyMatrices(inv, m.matrixWorld)));
    im.instanceMatrix.needsUpdate = true;
    im.name = list[0].name.replace(/[_.]?-?\d+(\.\d+)?/g, '') + '_x' + list.length;
    im.userData.sourceNames = list.map(m => m.name);
    im.castShadow = list.some(m => m.castShadow); im.receiveShadow = list.some(m => m.receiveShadow);
    im.computeBoundingSphere(); im.computeBoundingBox();
    root.add(im);
    list.forEach(m => m.removeFromParent());
    made.push(im);
  }
  return made;
}

/** Free a loaded area's GPU memory: geometry, materials and their textures. */
export function disposeTree(root) {
  const done = new Set();
  root.traverse(o => {
    if (o.geometry && !done.has(o.geometry)) { done.add(o.geometry); o.geometry.dispose(); }
    for (const m of [].concat(o.material || [])) {
      if (done.has(m)) continue; done.add(m);
      for (const v of Object.values(m)) if (v && v.isTexture && !done.has(v)) { done.add(v); v.dispose(); }
      m.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
}

/**
 * Static meshes drawn as one mesh per material (and per vertex layout): far fewer draw calls. The original meshes stay
 * in place, hidden and frozen, for collisions, clicks and names; `skip(mesh)` keeps a mesh as it is (doors, LOD
 * trees, things that are replaced or hidden later). Instanced meshes and anything under a LOD are left alone.
 */
export function mergeStatic(root, { skip = () => false } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible || skip(o)) return;
    let p = o.parent; while (p && p !== root) { if (p.isLOD || !p.visible) return; p = p.parent; }
    const g = o.geometry, sig = Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize + (g.attributes[k].normalized ? 'n' : '')).join(',') + (g.index ? 'i' : '') + Object.keys(g.morphAttributes).length;
    const k = o.material.uuid + '|' + sig + '|' + (o.castShadow ? 1 : 0);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  const made = [], m4 = new THREE.Matrix4();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map(m => { const c = m.geometry.clone(); c.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld)); return c; });
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.name = 'Merged:' + (list[0].material.name || 'material') + ':' + list.length;
    mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list.some(m => m.receiveShadow);
    mesh.matrixAutoUpdate = false;
    root.add(mesh); made.push(mesh);
    for (const m of list) { m.visible = false; m.matrixAutoUpdate = false; m.userData.merged = mesh; }
  }
  return made;
}

/**
 * Rigid parts that hang from the same parent (e.g. a character's hair strands on the head bone) merged per material,
 * in the parent's space, so they still move with it. Skinned meshes and parts with children are left alone.
 */
export function mergeSiblings(root) {
  const parents = new Set();
  root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.children.length && !Array.isArray(o.material) && o.parent) parents.add(o.parent); });
  let saved = 0;
  for (const parent of parents) {
    const groups = new Map();
    for (const o of parent.children) {
      if (!o.isMesh || o.isSkinnedMesh || o.children.length || Array.isArray(o.material)) continue;
      const g = o.geometry, sig = Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize).join(',') + (g.index ? 'i' : '') + Object.keys(g.morphAttributes).length;
      const k = o.material.uuid + '|' + sig;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(o);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map(m => { m.updateMatrix(); const c = m.geometry.clone(); c.applyMatrix4(m.matrix); return c; });
      const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, list[0].material); mesh.name = list[0].name + '_merged';
      mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
      parent.add(mesh); list.forEach(m => m.removeFromParent()); saved += list.length - 1;
    }
  }
  return saved;
}
