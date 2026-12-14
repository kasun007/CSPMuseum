// Collisions and ground. Each loaded area registers its meshes as floors (walkable surfaces) or solids (walls,
// columns, cases, trunks, bushes…). The visitor is a short capsule: two horizontal rays (knee and chest height) in
// the direction of travel, and a downward ray for the ground. Only meshes near the visitor are tested.
import * as THREE from 'three';

const FLOOR = /Floor|Forecourt|Landscape_Field|Lawn_|Forecourt_Path|^Step_\d|Stylobate|Lib_Rug|^Mosaic_|Rotunda_Compass|Passage/;
// not obstacles: high, flat or see-through details, and the floors themselves
const NOT_SOLID = /Leaves|Grass|Flowers|Ceiling|Beam|Skylight|Lamp_Globe|LampArm|LampBar|LampShade|LampGlow|Pendant|Sign|Label|Text|Inscription|Frieze|Cornice|Architrave|Pediment|Raking|Roof|Haze|Oculus|Dome|Moon|Canvas|Frame|Plate|Intro|Notice|_Book_|BookPages|Medallion|Halo|Holo|Glow|Window_View|Mezz_[NES]$|^Rail_|_Bal\d|Field|Kerb|Mosaic_Label|Crown|Skirting|FloorLine|Dado|GoldBand|Wing_Window|Cord|Globe$|OpenBook|NextSign|CSP_Corner_Title|Door_Lintel|^Door_[LR]\b|^Door_[LR]_/;   // the door leaves open as the visitor reaches them

export function createCollision() {
  const floors = [], solids = [];
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3(), box = new THREE.Box3();

  function register(area, root, extraSolid = () => false) {
    root.updateMatrixWorld(true);
    root.traverse(m => {
      if (!m.isMesh || !m.visible) return;
      const isFloor = FLOOR.test(m.name);
      const solid = !isFloor && (extraSolid(m) || !NOT_SOLID.test(m.name));
      if (!isFloor && !solid) return;
      const b = new THREE.Box3().setFromObject(m);
      if (b.isEmpty()) return;
      (isFloor ? floors : solids).push({ area, m, b });
    });
  }
  function unregister(area) {
    for (const list of [floors, solids]) for (let i = list.length - 1; i >= 0; i--) if (list[i].area === area) list.splice(i, 1);
  }
  const near = (list, p, r) => list.filter(e => e.b.distanceToPoint(p) <= r).map(e => e.m);

  /** the walkable height under (x, z), searching from a little above `feet`; null if there is none */
  function groundAt(x, z, feet, climb = 0.55) {
    o.set(x, feet + climb, z);
    const cands = floors.filter(e => x >= e.b.min.x - 0.01 && x <= e.b.max.x + 0.01 && z >= e.b.min.z - 0.01 && z <= e.b.max.z + 0.01 && e.b.min.y <= feet + climb).map(e => e.m);
    if (!cands.length) return null;
    ray.set(o, down); ray.far = climb + 4;
    const hit = ray.intersectObjects(cands, false)[0];
    return hit ? hit.point.y : null;
  }

  /** is the way from p (feet) along dir (unit, horizontal) blocked within dist + radius? */
  function blocked(p, dir, dist, radius = 0.32) {
    box.setFromCenterAndSize(o.set(p.x, p.y + 1, p.z), new THREE.Vector3(2 * (dist + radius + 0.5), 2.4, 2 * (dist + radius + 0.5)));
    const cands = solids.filter(e => e.b.intersectsBox(box)).map(e => e.m);
    if (!cands.length) return false;
    ray.far = dist + radius;
    for (const h of [0.35, 0.72, 1.2]) {   // knee, hip (table tops) and chest
      ray.set(o.set(p.x, p.y + h, p.z), dir);
      if (ray.intersectObjects(cands, false).length) return true;
    }
    // and anything low and flat at the leading edge (a table, a bench, a plinth): look down there from chest height
    const ex = p.x + dir.x * (dist + radius), ez = p.z + dir.z * (dist + radius);
    for (const side of [0, 1, -1]) {
      ray.set(o.set(ex - dir.z * radius * 0.8 * side, p.y + 1.3, ez + dir.x * radius * 0.8 * side), down);
      ray.far = 1.1;   // down to 0.2 m above the feet: low steps and rugs stay walkable
      if (ray.intersectObjects(cands, false).length) return true;
    }
    return false;
  }

  /** anything solid between two feet positions (for travel) */
  function lineClear(a, b, radius = 0.3) {
    const d = new THREE.Vector3(b.x - a.x, 0, b.z - a.z), len = d.length();
    if (len < 0.01) return true;
    d.divideScalar(len);
    if (blocked(a, d, len, 0.2)) return false;
    // low, flat things along the way (table tops, benches, plinths) that horizontal rays can pass just over or under
    box.setFromPoints([a, b]).expandByScalar(radius + 0.2); box.min.y = a.y + 0.15; box.max.y = a.y + 1.4;
    const cands = solids.filter(e => e.b.intersectsBox(box)).map(e => e.m);
    if (!cands.length) return true;
    ray.far = 1.1;
    for (let t = 0.35; t < len; t += 0.35) {
      for (const side of [0, 1, -1]) {
        ray.set(o.set(a.x + d.x * t - d.z * radius * side, a.y + 1.3, a.z + d.z * t + d.x * radius * side), down);
        if (ray.intersectObjects(cands, false).length) return false;
      }
    }
    return true;
  }

  /** distance from a (e.g. the visitor's head) towards b before something solid or a floor/ceiling is hit; null if clear */
  const seg = new THREE.Vector3();
  function clearance(a, b) {
    seg.subVectors(b, a); const len = seg.length(); if (len < 0.01) return null;
    box.setFromPoints([a, b]).expandByScalar(0.3);
    const cands = solids.filter(e => e.b.intersectsBox(box)).map(e => e.m).concat(floors.filter(e => e.b.intersectsBox(box)).map(e => e.m));
    if (!cands.length) return null;
    ray.set(a, seg.divideScalar(len)); ray.far = len;
    const hit = ray.intersectObjects(cands, false)[0];
    return hit ? hit.distance : null;
  }

  /**
   * A walkable path from a to b (feet positions on the same level) round furniture and walls: A* on a 0.5 m grid
   * around the two points. Small solids (tables, chairs, cases, benches, columns) block by their boxes; large ones
   * (walls, the rotunda's curved wall) by rays. The result is straightened (string-pulled). null if there is none.
   */
  function findPath(a, b, { cell = 0.5, margin = 5, radius = 0.34 } = {}) {
    const x0 = Math.min(a.x, b.x) - margin, x1 = Math.max(a.x, b.x) + margin, z0 = Math.min(a.z, b.z) - margin, z1 = Math.max(a.z, b.z) + margin;
    const nx = Math.ceil((x1 - x0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
    if (nx * nz > 60000) return null;
    const fy = a.y, region = new THREE.Box3(new THREE.Vector3(x0, fy + 0.1, z0), new THREE.Vector3(x1, fy + 1.9, z1));
    const small = [], big = [];
    for (const e of solids) {
      if (!e.b.intersectsBox(region)) continue;
      const w = e.b.max.x - e.b.min.x, d = e.b.max.z - e.b.min.z;
      (w * d < 30 && w < 8 && d < 8 ? small : big).push(e);
    }
    const bigM = big.map(e => e.m);
    const occ = new Int8Array(nx * nz).fill(-1);
    const X = i => x0 + i * cell, Z = j => z0 + j * cell;
    const free = (i, j) => {
      const k = j * nx + i; if (occ[k] >= 0) return occ[k] === 1;
      const x = X(i), z = Z(j);
      let ok = !small.some(e => x > e.b.min.x - radius && x < e.b.max.x + radius && z > e.b.min.z - radius && z < e.b.max.z + radius);
      if (ok) { const g = groundAt(x, z, fy); ok = g !== null && Math.abs(g - fy) < 0.6; }
      occ[k] = ok ? 1 : 0; return ok;
    };
    const p0 = new THREE.Vector3(), dd = new THREE.Vector3();
    const edge = (i, j, i2, j2) => {
      if (!bigM.length) return true;
      p0.set(X(i), fy + 0.9, Z(j)); dd.set(X(i2) - X(i), 0, Z(j2) - Z(j)); const l = dd.length(); dd.divideScalar(l);
      ray.set(p0, dd); ray.far = l + radius; return !ray.intersectObjects(bigM, false).length;
    };
    const cellOf = p => [THREE.MathUtils.clamp(Math.round((p.x - x0) / cell), 0, nx - 1), THREE.MathUtils.clamp(Math.round((p.z - z0) / cell), 0, nz - 1)];
    const [si, sj] = cellOf(a), [ti, tj] = cellOf(b);
    occ[sj * nx + si] = 1; occ[tj * nx + ti] = 1;   // the visitor's own spot and the destination count as free
    const g = new Float32Array(nx * nz).fill(Infinity), came = new Int32Array(nx * nz).fill(-1), closed = new Uint8Array(nx * nz);
    const h = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const open = [[h(si, sj), si, sj]]; g[sj * nx + si] = 0;
    const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let found = false, it = 0;
    while (open.length && it++ < 20000) {
      let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q;
      const [, i, j] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      const k = j * nx + i; if (closed[k]) continue; closed[k] = 1;
      if (i === ti && j === tj) { found = true; break; }
      for (const [di, dj, c] of N8) {
        const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= nz) continue;
        const k2 = j2 * nx + i2; if (closed[k2] || !free(i2, j2)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;   // no cutting corners
        const ng = g[k] + c; if (ng >= g[k2] || !edge(i, j, i2, j2)) continue;
        g[k2] = ng; came[k2] = k; open.push([ng + h(i2, j2), i2, j2]);
      }
    }
    if (!found) return null;
    const pts = []; for (let k = tj * nx + ti; k >= 0; k = came[k]) pts.push(new THREE.Vector3(X(k % nx), fy, Z(Math.floor(k / nx))));
    pts.reverse(); pts[0] = a.clone(); pts[pts.length - 1] = b.clone();
    const out = [pts[0]];   // string-pulling: keep only the corners needed
    for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !lineClear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }

  /** room for the visitor to stand at (x, z): a floor near `feet` height, and nothing solid within `radius` */
  function freeAt(x, z, feet, radius = 0.36) {
    const g = groundAt(x, z, feet); if (g === null || Math.abs(g - feet) > 0.6) return false;
    box.set(new THREE.Vector3(x - radius, g + 0.15, z - radius), new THREE.Vector3(x + radius, g + 1.8, z + radius));
    const cands = solids.filter(e => e.b.intersectsBox(box)).map(e => e.m);
    if (!cands.length) return true;
    for (const [dx, dz] of [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {   // anything at chest to knee height here?
      ray.set(o.set(x + dx, g + 1.6, z + dz), down); ray.far = 1.45;
      if (ray.intersectObjects(cands, false).length) return false;
    }
    const d4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dz] of d4) { ray.set(o.set(x, g + 0.6, z), new THREE.Vector3(dx, 0, dz)); ray.far = radius; if (ray.intersectObjects(cands, false).length) return false; }
    return true;
  }

  return { register, unregister, groundAt, blocked, lineClear, clearance, findPath, freeAt, floors, solids, near };
}
