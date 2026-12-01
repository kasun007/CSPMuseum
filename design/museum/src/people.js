// Other visitors for the museum walk: copies of the supplied rigged visitor (visitor.glb) in different clothes,
// skin tones and heights. In every hall some stand looking at the wall between portraits (never where the guided
// tour stops) and one strolls the length of the hall, waiting when the visitor is in the way. A few stand in the
// rotunda, the library and on the forecourt. Generic figures — nobody in particular. Light tier: fewer, and the
// animation updates at half rate. Reduced motion: they stand still (no strolling, no idle sway).
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const COATS = [0x3b4a5c, 0x7a6a52, 0x5a2f2f, 0x2f4a3a, 0xb8ad98, 0x4a4a4e, 0x6a5a7a, 0x8a5a3a, 0x22384f, 0xd8d2c4];
const TROUSERS = [0x1c1e24, 0x3a3630, 0x2a3040, 0x5a5248, 0x14263a];
const SKIN = [0x8a5a3c, 0x6b4128, 0xa8714f, 0x5a3622, 0xc08a66, 0x7a4a30];
const HAIR = [0x0e0c0b, 0x1a1410, 0x3a2a1e, 0x6a6a6a, 0x0a0a0a];

export function createPeople({ scene, gltf, museum, light, reduced, hallsCount = 7, hall0 = -37, hallLen = 44 }) {
  const list = [];
  if (!gltf) return { list, tick() {}, near: () => 0 };
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = a => a[Math.floor(rnd() * a.length)];

  function make(x, z, yaw, kind) {
    const root = SkeletonUtils.clone(gltf.scene);
    const ico = root.getObjectByName('Icosphere'); if (ico) ico.parent.remove(ico);
    const coat = pick(COATS), trousers = pick(TROUSERS), skin = pick(SKIN), hair = pick(HAIR), scarf = rnd() < 0.35;
    const mats = {};
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const m = o.material, n = m && m.name;
      if (!mats[n]) {
        const c = m.clone();
        if (n === 'V_Coat') c.color.setHex(coat); else if (n === 'V_Trousers') c.color.setHex(trousers);
        else if (n === 'V_Skin') c.color.setHex(skin); else if (n === 'V_Hair') c.color.setHex(hair);
        mats[n] = c;
      }
      o.material = mats[n];
      if (/VH_Scarf/.test(o.name)) o.visible = scarf;
    });
    root.rotation.y = Math.PI;
    const g = new THREE.Group(); g.add(root); g.scale.setScalar(0.9 + rnd() * 0.15);
    g.position.set(x, museum.floorHeight(x, z), z); g.rotation.y = yaw; scene.add(g);
    const mixer = new THREE.AnimationMixer(root), act = name => { const c = gltf.animations.find(a => a.name === name); if (!c) return null; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.time = rnd() * c.duration; return a; };
    const p = { g, mixer, walk: act('Walk'), idle: act('Idle'), look: act('Look'), kind, x, z, yaw, m: 0, dir: rnd() < 0.5 ? 1 : -1, wait: 0 };
    list.push(p); return p;
  }

  // in each hall: people looking at the wall halfway between two portraits on the same side
  const byHall = {};
  museum.portraits.forEach(p => { (byHall[p.hall] = byHall[p.hall] || []).push(p); });
  for (let h = 1; h <= hallsCount; h++) {
    const ps = (byHall[h] || []).slice().sort((a, b) => b.position.z - a.position.z);
    const spots = [];
    for (let i = 0; i + 2 < ps.length; i++) if (Math.sign(ps[i].position.x) === Math.sign(ps[i + 2].position.x)) spots.push([ps[i].position.x, (ps[i].position.z + ps[i + 2].position.z) / 2]);
    const n = light ? 1 : 2;
    for (let k = 0; k < Math.min(n, spots.length); k++) {
      const [wx, wz] = spots[(h + k * 2) % spots.length], s = Math.sign(wx), x = wx - s * (2.9 + rnd() * 0.4);
      if (museum.isWalkable(x, wz)) make(x, wz + (rnd() - 0.5) * 0.6, Math.atan2(-(wx - x), 0) + (rnd() - 0.5) * 0.3, 'look');
    }
    if (!light) { const lane = (h % 2 ? 1 : -1) * 2.1, z0 = hall0 - hallLen * (h - 1) - 4, z1 = hall0 - hallLen * h + 4; const p = make(lane, z0 + (z1 - z0) * rnd(), 0, 'stroll'); p.lane = lane; p.z0 = z0; p.z1 = z1; }
  }
  // the rotunda, the library and the forecourt
  [[-4.5, -21, 2.2], [5, -27, -1.9], [-20, -20.5, 3.1], [-25, -27, 0.4], [6, 16, 2.6], [-7, 20, -2.4]].slice(0, light ? 3 : 6)
    .forEach(([x, z, yaw]) => { if (museum.isWalkable(x, z)) make(x, z, yaw, 'stand'); });

  let frame = 0;
  function tick(dt, av) {
    frame++;
    for (const p of list) {
      let moving = false;
      if (p.kind === 'stroll' && !reduced) {
        const blocked = Math.hypot(av.x - p.g.position.x, av.z - (p.g.position.z - p.dir * 1.2)) < 1.4;
        if (p.wait > 0) p.wait -= dt;
        else if (!blocked) {
          const nz = p.g.position.z - p.dir * 1.05 * dt;
          if (nz > p.z0 || nz < p.z1 || !museum.isWalkable(p.lane, nz)) { p.dir *= -1; p.wait = 3 + rnd() * 4; }
          else { p.g.position.z = nz; moving = true; }
        }
        const want = p.dir > 0 ? 0 : Math.PI;
        let d = ((want - p.g.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        p.g.rotation.y += d * Math.min(1, dt * 4);
      }
      p.m += ((moving ? 1 : 0) - p.m) * Math.min(1, dt * 6);
      if (p.walk) p.walk.setEffectiveWeight(p.m);
      if (p.idle) { p.idle.setEffectiveWeight((1 - p.m) * (p.kind === 'look' ? 0.25 : 1)); p.idle.timeScale = reduced ? 0 : 1; }
      if (p.look) { p.look.setEffectiveWeight((1 - p.m) * (p.kind === 'look' ? 0.75 : 0)); p.look.timeScale = reduced ? 0 : 1; }
      if (!light || frame % 2 === 0) p.mixer.update(light ? dt * 2 : dt);
    }
  }
  // how many people are near a point (for the murmur in the sound)
  const near = (x, z) => list.reduce((n, p) => n + (Math.abs(p.g.position.x - x) < 10 && Math.abs(p.g.position.z - z) < 12 ? 1 : 0), 0);
  return { list, tick, near };
}
