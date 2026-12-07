// Collisions and ground. Each loaded area registers its meshes as floors (walkable surfaces) or solids (walls,
// columns, cases, trunks, bushes…). The visitor is a short capsule: two horizontal rays (knee and chest height) in
// the direction of travel, and a downward ray for the ground. Only meshes near the visitor are tested.
import * as THREE from 'three';

const FLOOR = /Floor|Forecourt|Landscape_Field|Lawn_|Forecourt_Path|^Step_\d|Stylobate|Lib_Rug|^Mosaic_|Rotunda_Compass|Passage/;
// not obstacles: high, flat or see-through details, and the floors themselves
const NOT_SOLID = /Leaves|Grass|Flowers|Ceiling|Beam|Skylight|Lamp_Globe|LampArm|LampBar|LampShade|LampGlow|Pendant|Sign|Label|Text|Inscription|Frieze|Cornice|Architrave|Pediment|Raking|Roof|Haze|Oculus|Dome|Moon|Canvas|Frame|Plate|Intro|Notice|_Book_|BookPages|Medallion|Halo|Holo|Glow|Window_View|Mezz_[NES]$|^Rail_|_Bal\d|Field|Kerb|Mosaic_Label|Crown|Skirting|FloorLine|Dado|GoldBand|Wing_Window|Cord|Globe$|OpenBook|NextSign|CSP_Corner_Title|Door_Lintel/;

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
    for (const h of [0.45, 1.15]) {
      ray.set(o.set(p.x, p.y + h, p.z), dir);
      if (ray.intersectObjects(cands, false).length) return true;
    }
    return false;
  }

  /** anything solid between two feet positions (for travel) */
  function lineClear(a, b) {
    const d = new THREE.Vector3(b.x - a.x, 0, b.z - a.z), len = d.length();
    if (len < 0.01) return true;
    return !blocked(a, d.divideScalar(len), len, 0.2);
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

  return { register, unregister, groundAt, blocked, lineClear, clearance, floors, solids, near };
}
