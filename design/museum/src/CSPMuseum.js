// CSPMuseum.js — the Colombo School of Philosophy virtual museum as a reusable three.js object.
//
//   import { CSPMuseum } from './CSPMuseum.js';
//   const museum = new CSPMuseum({ baseUrl: '/museum/', dracoPath: '/draco/' });
//   await museum.load(renderer, p => console.log(p));
//   scene.add(museum.group);
//
// Coordinates (metres, Y up): the forecourt is at +Z, the entrance doors at z ≈ -4,
// the rotunda centre at z = -24, Hall 1 starts at z = -37 and the halls run toward -Z
// (each 44 m long). The library is to the west of the rotunda (x ≈ -11 … -33).
// Outside ground is y = 0; every floor inside the building is y = 1.5.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const AREAS = ['entrance', 'rotunda', 'library', 'hall-1', 'hall-2', 'hall-3', 'hall-4', 'hall-5', 'hall-6', 'hall-7'];

// Must match the order the portraits were built in Blender. Dates come from data/seed/content.json;
// "Profile to be added" marks thinkers without a profile yet. All portraits are labelled stand-ins.
export const HALLS = [
  { title: 'Ancient philosophy', range: 'c. 600 BCE – 300 CE', ps: [['Thales', 'c. 624 – c. 546 BCE'], ['Socrates', 'c. 470 – 399 BCE'], ['Plato', '428/427 – 348/347 BCE'], ['Aristotle', '384 – 322 BCE'], ['Heraclitus', 'c. 535 – c. 475 BCE'], ['Parmenides', 'c. 515 – after 450 BCE'], ['Epicurus', '341 – 270 BCE']] },
  { title: 'Medieval philosophy', range: '300 – 1500', ps: [['Augustine of Hippo', '354 – 430'], ['Avicenna', 'c. 980 – 1037'], ['Al-Ghazali', 'c. 1058 – 1111'], ['Averroes', '1126 – 1198'], ['Thomas Aquinas', '1225 – 1274']] },
  { title: 'Renaissance and early modern', range: '1400 – 1800', ps: [['Niccolò Machiavelli', '1469 – 1527'], ['Francis Bacon', '1561 – 1626'], ['René Descartes', '1596 – 1650'], ['Baruch Spinoza', '1632 – 1677'], ['John Locke', '1632 – 1704'], ['David Hume', '1711 – 1776'], ['Immanuel Kant', '1724 – 1804']] },
  { title: 'German philosophy and the 19th century', range: '1800 – 1900', ps: [['G. W. F. Hegel', '1770 – 1831'], ['Arthur Schopenhauer', '1788 – 1860'], ['Søren Kierkegaard', '1813 – 1855'], ['Karl Marx', '1818 – 1883'], ['Friedrich Nietzsche', '1844 – 1900'], ['John Stuart Mill', '1806 – 1873']] },
  { title: 'Phenomenology and existentialism', range: '1900 – 1960', ps: [['Edmund Husserl', '1859 – 1938'], ['Martin Heidegger', '1889 – 1976'], ['Jean-Paul Sartre', '1905 – 1980'], ['Simone de Beauvoir', '1908 – 1986'], ['Albert Camus', '1913 – 1960']] },
  { title: 'Structuralism and post-structuralism', range: '1910 – 1990', ps: [['Ferdinand de Saussure', 'Profile to be added'], ['Claude Lévi-Strauss', 'Profile to be added'], ['Michel Foucault', '1926 – 1984'], ['Jacques Derrida', '1930 – 2004'], ['Gilles Deleuze', '1925 – 1995'], ['Jacques Lacan', '1901 – 1981']] },
  { title: 'Contemporary philosophy', range: '2000 – present', ps: [['Alain Badiou', 'Profile to be added'], ['Quentin Meillassoux', 'Profile to be added'], ['Graham Harman', 'Profile to be added'], ['Slavoj Žižek', 'b. 1949'], ['Judith Butler', 'b. 1956']] },
];

// Book cases: [hall index, portrait index it stands beside, title, author]
export const BOOKS = [
  [0, 2, 'Republic', 'Plato'], [0, 3, 'Metaphysics', 'Aristotle'], [1, 4, 'Summa Theologiae', 'Thomas Aquinas'],
  [2, 2, 'Meditations on First Philosophy', 'René Descartes'], [2, 6, 'Critique of Pure Reason', 'Immanuel Kant'],
  [3, 0, 'Phenomenology of Spirit', 'G. W. F. Hegel'], [3, 3, 'Capital, Volume I', 'Karl Marx'], [3, 4, 'Thus Spoke Zarathustra', 'Friedrich Nietzsche'],
  [4, 1, 'Being and Time', 'Martin Heidegger'], [4, 2, 'Being and Nothingness', 'Jean-Paul Sartre'],
  [5, 3, 'Of Grammatology', 'Jacques Derrida'], [6, 1, 'After Finitude', 'Quentin Meillassoux'],
];

const FLOOR = 1.5;              // interior floor height
const HALL0 = -37, HALL_LEN = 44;

export class CSPMuseum {
  /**
   * @param {object} o
   * @param {string} [o.baseUrl='museum/']  folder with the area files and textures/
   * @param {string} [o.ext='gltf']         'gltf' (with .bin) or 'json' (geometry embedded)
   * @param {string} [o.dracoPath]          folder with draco_decoder.js / .wasm
   * @param {string[]} [o.areas=AREAS]      load only some areas
   * @param {'full'|'basic'|'none'} [o.lights='full']
   */
  constructor(o = {}) {
    this.opts = { baseUrl: 'museum/', ext: 'gltf', dracoPath: null, areas: AREAS, lights: 'full', ...o };
    this.group = new THREE.Group();
    this.group.name = 'CSPMuseum';
    this.group.rotation.y = Math.PI; // Blender's -Y corridor becomes three.js -Z
    this.areas = {};
    this.animations = {};   // per area, the animation clips exported with it (e.g. the Futuristic hologram)
    this.portraits = [];
    this.cases = [];
    this.obstacles = [];
    this.doors = null;
    this.doorOpen = 0;
    this.spawn = {
      forecourt: new THREE.Vector3(0, 0, 30),
      rotunda: new THREE.Vector3(0, FLOOR, -17),
      hall1: new THREE.Vector3(0, FLOOR, -40),
      library: new THREE.Vector3(-20, FLOOR, -24),
    };
  }

  /** Load every area. renderer is used for the reflection map; onProgress gets 0…1. */
  async load(renderer, onProgress) {
    const loader = new GLTFLoader();
    if (this.opts.dracoPath) { const d = new DRACOLoader(); d.setDecoderPath(this.opts.dracoPath); loader.setDRACOLoader(d); }
    let env = null;
    if (renderer) { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
    this.envMap = env;
    let done = 0;
    const list = this.opts.areas;
    await Promise.all(list.map(async name => {
      const g = await loader.loadAsync(this.opts.baseUrl + name + '.' + this.opts.ext);
      g.scene.name = name;
      // Blender-only helpers that should not show on the web
      ['Rotunda_Haze', 'Moon_Disc'].forEach(n => { const o = g.scene.getObjectByName(n); if (o) o.parent.remove(o); });
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        for (const m of [].concat(o.material)) {
          if (!m) continue;
          if (env && 'envMap' in m) { m.envMap = env; m.envMapIntensity = m.metalness > 0.5 ? 1.0 : 0.3; }
          for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 4;
          if (m.transparent) m.depthWrite = false;
        }
      });
      this.areas[name] = g.scene;
      this.animations[name] = g.animations || [];
      this.group.add(g.scene);
      onProgress && onProgress(++done / list.length);
    }));
    this.group.updateMatrixWorld(true);
    this._index();
    if (this.opts.lights !== 'none') this._lights();
    return this.group;
  }

  _index() {
    const wp = o => o.getWorldPosition(new THREE.Vector3());
    HALLS.forEach((h, i) => h.ps.forEach(([name, dates], k) => {
      const mesh = this.group.getObjectByName(`H${i + 1}_Canvas_${k}`);
      if (!mesh) return;
      const position = wp(mesh);
      const facing = new THREE.Vector3(-Math.sign(position.x), 0, 0); // canvases face the hall centre
      const p = { hall: i + 1, index: k, name, dates, standIn: true, mesh, position, facing };
      mesh.userData.portrait = p;
      this.portraits.push(p);
    }));
    BOOKS.forEach(([h, k, title, author]) => {
      const m = this.group.getObjectByName(`H${h + 1}_Book_${k}`) || this.group.getObjectByName(`H${h + 1}_CasePlinth_${k}`);
      if (!m) return;
      const c = { hall: h + 1, title, author, mesh: m, position: wp(m) };
      for (const n of ['Book', 'CaseGlass', 'CasePlinth']) { const o = this.group.getObjectByName(`H${h + 1}_${n}_${k}`); if (o) o.userData.book = c; }
      this.cases.push(c);
    });
    const pl = this.group.getObjectByName('Door_L_Pivot'), pr = this.group.getObjectByName('Door_R_Pivot');
    if (pl && pr) this.doors = { L: pl, R: pr };
    // solid things inside rooms you should not walk through
    this.group.traverse(o => {
      if (o.isMesh && /_(CasePlinth|BustPlinth|BenchSeat)_|^Table_\d+_Top$|^CardCatalogue$|^Librarian_Desk$|^CSP_Display_Shelf$/.test(o.name))
        this.obstacles.push(new THREE.Box3().setFromObject(o).expandByScalar(0.3));
    });
  }

  _lights() {
    const L = this.lightGroup = new THREE.Group(); L.name = 'CSPMuseumLights';
    const add = (l, x, y, z, tx, ty, tz) => { l.position.set(x, y, z); if (l.target) { l.target.position.set(tx, ty, tz); L.add(l.target); } L.add(l); return l; };
    L.add(new THREE.HemisphereLight(0xfff4e6, 0x2e2a26, 0.9));
    add(new THREE.DirectionalLight(0xb9c9ff, 0.35), -30, 40, 30);                       // moonlight
    add(new THREE.SpotLight(0xfff0d8, 60, 90, 0.5, 0.7, 1.2), 0, 6, 33, 0, 8, 0);        // façade
    for (const [x, z] of [[-16, 14], [16, 14], [-16, 28], [16, 28]]) add(new THREE.PointLight(0xffd696, 25, 18, 1.8), x, 5.35, z);
    this.doorGlow = add(new THREE.PointLight(0xffc886, 4, 14, 1.8), 0, FLOOR + 3.5, -7);
    add(new THREE.PointLight(0xfff0dc, 60, 26, 1.6), 0, FLOOR + 9, -24);                 // rotunda
    if (this.opts.lights === 'full') {
      for (const x of [-16, -22, -28]) add(new THREE.PointLight(0xffdcae, 25, 14, 1.8), x, FLOOR + 4, -24);  // library
      for (let h = 0; h < 7; h++) for (const f of [0.3, 0.7]) add(new THREE.PointLight(0xfff1df, 35, 26, 1.6), 0, FLOOR + 6.5, HALL0 - HALL_LEN * (h + f));
    }
  }

  /** Call after scene.add(museum.group) if you want the museum's lights too. */
  addLightsTo(scene) { if (this.lightGroup) scene.add(this.lightGroup); }

  /** 0 = closed, 1 = fully open (inward). */
  setDoors(t) {
    this.doorOpen = THREE.MathUtils.clamp(t, 0, 1);
    if (!this.doors) return;
    const e = this.doorOpen < 0.5 ? 2 * this.doorOpen ** 2 : 1 - (-2 * this.doorOpen + 2) ** 2 / 2;
    this.doors.L.rotation.y = e * 1.745;
    this.doors.R.rotation.y = -e * 1.745;
    if (this.doorGlow) this.doorGlow.intensity = 4 + e * 30;
  }

  /** Height of the floor under (x, z): 0 outside, steps up to 1.5 at the portico. */
  floorHeight(x, z) {
    if (z > 6) return 0;
    if (z < 3) return FLOOR;
    return Math.min(FLOOR, 0.25 * (Math.floor((6 - z) / 0.6) + 1));
  }

  /** Is (x, z) a place a visitor can stand? (walls, closed doors and furniture excluded) */
  isWalkable(x, z, radius = 0.3) {
    const bx = -x, by = z, r = radius; // Blender plan coordinates
    let ok =
      (by >= 4 && by <= 60 && Math.abs(bx) <= 55) ||                                   // forecourt
      (by > -3.9 && by < 6 && Math.abs(bx) <= 14.5) ||                                  // steps and portico
      (by >= -5.2 && by <= -3.9 && Math.abs(bx) <= 2.0 - r && this.doorOpen > 0.7) ||   // through the doors
      (by > -13.9 + r && by < -5.0 && Math.abs(bx) <= 5.9 - r) ||                       // vestibule
      (by >= -15.6 && by <= -13.5 && Math.abs(bx) <= 2.0 - r) ||                        // door into the rotunda
      (Math.hypot(bx, by + 24) <= 9.6 - r) ||                                           // rotunda
      (by > -37.8 && by < -32 && Math.abs(bx) <= 1.9 - r) ||                            // corridor to Hall 1
      (Math.abs(by + 24) <= 2.0 - r && bx >= 9 && bx <= 11.8) ||                        // library doorway
      (bx >= 11.4 + r && bx <= 32.6 - r && by <= -15.4 - r && by >= -32.6 + r) ||       // library
      (by <= HALL0 - 0.3 && by >= HALL0 - HALL_LEN * 7 + 0.4 && Math.abs(bx) <= 5.3);   // halls (inside the ropes)
    if (!ok) return false;
    for (let h = 1; h < 7; h++) { const wy = HALL0 - HALL_LEN * h; if (Math.abs(by - wy) < 0.5 + r && Math.abs(bx) > 2.0 - r) return false; }
    const p = new THREE.Vector3(x, 1.5, z);
    for (const b of this.obstacles) if (p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z) return false;
    return true;
  }

  /** Hall number (1–7) at z, or 0 outside the halls. */
  hallAt(z) { return z > HALL0 ? 0 : Math.min(7, Math.floor((HALL0 - z) / HALL_LEN) + 1); }

  /** Meshes you can raycast against to pick portraits and book cases. */
  get pickables() {
    const out = [];
    for (const p of this.portraits) out.push(p.mesh);
    for (const c of this.cases) for (const n of ['Book', 'CaseGlass', 'CasePlinth']) { const o = this.group.getObjectByName(`H${c.hall}_${n}_${BOOKS.find(b => b[2] === c.title)[1]}`); if (o) out.push(o); }
    return out;
  }

  dispose() {
    this.group.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [].concat(o.material)) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }
    });
    this.envMap && this.envMap.dispose();
    this.group.removeFromParent(); this.lightGroup && this.lightGroup.removeFromParent();
  }
}
