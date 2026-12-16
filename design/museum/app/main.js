// The CSP virtual museum (optimized build): everything is wired together here.
// Content: <version>/museum-content.json (single source of truth). Versions: futuristic (default) | ?v=contemporary.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createI18n } from './i18n.js';
import { createAreas, missingTextures } from './areas.js';
import { createEnvironment, TIME_ORDER } from './environment.js';
import { createCollision } from './collision.js';
import { createControls } from './controls.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';
import { treeLODs, instanceRepeats, mergeStatic, mergeSiblings, disposeTree } from './optimize.js';
import { wind, windKind, addWind } from './wind.js';
import { helpSections } from './help.js';

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const VERSION = Q.get('v') === 'contemporary' ? 'contemporary' : 'futuristic';   // Futuristic is the default
const BASE = VERSION + '/';
const DEBUG = Q.get('debug') === '1';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('reduced') === '1';
if (REDUCED) document.documentElement.classList.add('reduced');
const TOUCH = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 1100);
const MOBILE = TOUCH || innerWidth < 760;
const V3 = (a, b, c) => Array.isArray(a) ? new THREE.Vector3(a[0], a[1], a[2]) : new THREE.Vector3(a, b, c);
const t0 = performance.now();
const mark = n => performance.mark('csp:' + n);   // loading stages, for measuring (see window.__museum.timings())
mark('start');

// ---- renderer, scene, camera --------------------------------------------------------------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;   // r187: PCFSoftShadowMap was removed; PCF is soft via shadow.radius
renderer.info.autoReset = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 900);

// the page head started the content file and the entrance already (window.__early); fall back to fetching them here
const EARLY = window.__early && window.__early.version === VERSION ? window.__early : null;
const content = await (EARLY ? EARLY.content.catch(() => fetch(BASE + 'museum-content.json').then(r => r.json())) : fetch(BASE + 'museum-content.json').then(r => r.json()));
mark('content');
const i18n = createI18n(content);
const VER = content.versions[VERSION];
const EYE = content.eyeHeight || 1.6;
// phones and tablets get a lighter entrance (textures at most 512 px). Without its plants (entrance-plants*.glb): about
// 1.5–2 MB on computers, 0.7–0.9 MB on phones
const ENTRANCE = MOBILE ? 'entrance-mobile.glb' : 'entrance.glb';
const PLANTS = MOBILE ? 'entrance-plants-mobile.glb' : 'entrance-plants.glb';

const env = createEnvironment({ scene, renderer, mobile: MOBILE });
const collision = createCollision();
const effects = createEffects({ renderer, scene, camera, bloom: !!VER.bloom, ao: !MOBILE && Q.get('ao') !== '0', mobile: MOBILE });
const audio = createAudio();
const mixers = new Map();   // name → AnimationMixer (future effects, birds, people)

// ---- loading screen --------------------------------------------------------------------------------
$('loadEn').textContent = content.ui.en.loading; $('loadSi').textContent = content.ui.si.loading;
let pEntrance = 0;
const bar = () => { $('bar').firstElementChild.style.width = `${Math.round(pEntrance * 100)}%`; };

// ---- areas --------------------------------------------------------------------------------------------
const doors = { L: null, R: null, open: 0 };
const hsTargets = [];   // { area, o }: frames, portraits and book cases that open their hotspot
const areas = createAreas({
  scene, base: BASE, content, extraFiles: VER.extraFiles || [], prefetched: EARLY && EARLY.entranceFile === ENTRANCE ? { [ENTRANCE]: EARLY.entrance } : null,
  onReady: processArea, onDispose: key => { collision.unregister(key); for (let i = hsTargets.length - 1; i >= 0; i--) if (hsTargets[i].area === key) hsTargets.splice(i, 1); updateMarkers(); },
});

const RECEIVE = /Floor|Forecourt|Landscape_Field|Lawn|Path|^Step_\d|Stylobate|Kerb|Rug|^Mosaic_|Rotunda_Compass|Passage/;
const later = [];   // loads that wait until the first view is up (so they do not compete with the entrance)
let laterDone = false;
const afterFirstView = f => (laterDone ? f() : later.push(f));   // (at once if the first view is already up)
function processArea(key, gltf) {
  mark(key + ':loaded');
  const root = gltf.scene;
  ['Rotunda_Haze', 'Moon_Disc'].forEach(n => { const o = root.getObjectByName(n); if (o) o.removeFromParent(); });
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m && m.transparent) m.depthWrite = false;
    // lettering (the inscription under the pediment, signs and labels): less mirror-like, with a faint glow of its own,
    // so it reads against sunlit and shaded stone alike
    // the realistic trees' wood carries data in COLOR_0 (like the leaves' wind data), not colour: do not tint the bark with it
    if (m && m.name === 'M_Bark_Real' && m.vertexColors) { m.vertexColors = false; m.needsUpdate = true; }
    // the futuristic inscription glows by itself: half strength, so the bloom does not smear the letters
    if (m && m.name === 'M_InscriptionGlow' && !m.userData.readable) { m.userData.readable = true; m.emissiveIntensity *= 0.5; }
    if (m && m.name === 'M_TextGold' && !m.userData.readable) {
      m.userData.readable = true; m.metalness = Math.min(m.metalness, 0.35); m.roughness = Math.max(m.roughness, 0.4);
      m.emissive.copy(m.color); m.emissiveIntensity = 0.35;
    }
  });
  // shadows: every mesh casts; only floors and the ground receive (steps, stylobate, forecourt, lawns, paths, floors)
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = !/Grass|Glass|Holo|Beam|Halo|Glow/.test(o.name); o.receiveShadow = RECEIVE.test(o.name); });
  if (key === 'entrance') {
    root.traverse(o => { if (o.isMesh && /^Lamp_Globe/.test(o.name) && o.material.emissive) env.addLamp(o.material); });
    doors.L = root.getObjectByName('Door_L_Pivot'); doors.R = root.getObjectByName('Door_R_Pivot');
  }
  // the trees, bushes, palms and grass are a file of their own (entrance-plants.glb, split from the entrance with
  // scripts/glb-tools.py), loaded just after the entrance: the first view waits only for the building and the ground
  if (key === 'entrance' || key === 'entrance-plants') {
    treeLODs(root, 35);
    root.traverse(o => { if (o.isMesh) { const k = windKind(o.name); if (k) addWind(o, k); } });
    // the realistic trees' bark lost its textures in the optimized export: give it the willow bark it was made with
    const bark = new Set(); root.traverse(o => { if (o.isMesh && o.material.name === 'M_Bark_Real' && !o.material.map) bark.add(o.material); });
    if (bark.size) {   // a plain bark brown first; the texture comes after the first view (it is not needed to start)
      bark.forEach(m => { m.color.set(0x5a4636); });
      afterFirstView(() => {
        const tl = new THREE.TextureLoader(), map = tl.load('assets/textures/bark_willow_02_diff_1k.jpg'), nor = tl.load('assets/textures/bark_willow_02_nor_gl_1k.jpg');
        map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; }
        bark.forEach(m => { m.map = map; m.normalMap = nor; m.color.set(0xffffff); m.needsUpdate = true; });
      });
    }
    instanceRepeats(root, { skip: o => /^Door_/.test(o.name) });
  }
  if (key === 'ancient-props') instanceRepeats(root);
  if (key === 'library') {
    for (let i = 0; i < 6; i++) { const o = root.getObjectByName(`CSP_Book_${i}`); if (o) o.visible = false; }   // the kit's placeholder blocks
    placeCspBooks(root);
  }
  if (/^hall-\d$/.test(key)) {
    people.filter(p => p.hall === key).forEach(loadPerson);
    const h = content.halls.find(x => x.id === key);
    for (const hs of h.hotspots) {
      const o = root.getObjectByName(hs.object);
      if (o) { o.userData.hotspot = hs; hsTargets.push({ area: key, o }); }
      const canvasName = hs.object.replace('_Frame_', '_Canvas_');   // the portrait inside the frame opens it too
      const c = canvasName !== hs.object && root.getObjectByName(canvasName); if (c) { c.userData.hotspot = hs; hsTargets.push({ area: key, o: c }); }
    }
  }
  // the futuristic pediment now carries its own emblem (csp_future_emblem.py), which replaces the glow ring
  if (key === 'future-effects') removeHologram(root, gltf);
  if (key === 'future-effects') { const r = root.getObjectByName('Pediment_GlowRing'); if (r && areas.root('entrance') && areas.root('entrance').getObjectByName('Pediment_Emblem')) r.visible = false; }
  if (gltf.animations.length && (key === 'future-effects')) {
    const mx = new THREE.AnimationMixer(root); gltf.animations.forEach(c => mx.clipAction(c).play()); mixers.set(key, mx);
  }
  collision.register(key, root, m => /^Bush_.*Leaves/.test(m.name));   // bushes are solid; tree crowns are not
  // then draw the static meshes one per material (the originals stay, hidden, for collisions and clicks)
  if (key !== 'future-effects') mergeStatic(root, { skip: o => /^Door_|^Medallion_|^Rotunda_Compass|^CSP_Book_\d|^Lamp_Globe/.test(o.name) });
  if (key === 'rotunda') placePlaques();
  updateMarkers();
  prewarm(root);
  mark(key + ':processed');
}

// compile an area's (or a model's) shaders as soon as it loads, in parallel where the browser can (Safari and Chrome both
// can), instead of all at once the first time it comes into view — that was a freeze of seconds in Safari at the doors
function prewarm(obj) {
  // compile for the render target the museum is really drawn into (the effect composer's buffer): drawing into a target
  // uses other shader settings than drawing to the screen
  const vis = obj.visible, rt = renderer.getRenderTarget();
  obj.visible = true;
  renderer.setRenderTarget(effects.composer.readBuffer);
  renderer.compileAsync(obj, camera, scene).catch(() => {});
  renderer.setRenderTarget(rt);
  obj.visible = vis;
}

// ---- no hologram owl: future-effects.glb no longer has it (scripts/glb-tools.py strip); in case an older or
// re-exported copy still does, the hologram (owl, wings, eyes, portal, beam, halo, rings) is taken out as it loads
const HOLO = /^Holo(Owl|_)/;
function removeHologram(root, gltf) {
  const gone = [];
  root.traverse(o => { if (HOLO.test(o.name) && !HOLO.test(o.parent && o.parent.name || '')) gone.push(o); });
  gone.forEach(o => { o.removeFromParent(); disposeTree(o); });
  gltf.animations = gltf.animations.filter(c => { c.tracks = c.tracks.filter(t => !HOLO.test(t.name)); return c.tracks.length; });
}

// ---- the CSP logo plaque (extras/csp-logo-plaque.glb) in the rotunda floor; on the pediment only if the export still has
// the old medallion (the latest exports put their own plaque / emblem there) ------------------------------------------
const gltfLoader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('vendor/three/addons/libs/draco/'));
gltfLoader.register(missingTextures);
let plaqueSrc = null; const placed = new Set();
async function placePlaques() {
  plaqueSrc = plaqueSrc || gltfLoader.loadAsync(BASE + 'extras/csp-logo-plaque.glb').then(g => g.scene);
  const src = await plaqueSrc;
  src.traverse(o => { if (o.isMesh && o.material.name === 'Logo_Halo') o.material.emissiveIntensity = Math.min(o.material.emissiveIntensity, 1.5); });
  const box = new THREE.Box3().setFromObject(src), size = box.getSize(new THREE.Vector3()), c0 = box.getCenter(new THREE.Vector3());
  const make = (area, ringName, hide, place) => {
    if (placed.has(area) || !areas.isReady(area)) return;
    const root = areas.root(area), ring = root.getObjectByName(ringName); if (!ring) return;
    const rb = new THREE.Box3().setFromObject(ring), c = rb.getCenter(new THREE.Vector3()), r = (rb.max.x - rb.min.x) / 2;
    const inner = src.clone(); inner.position.sub(c0);
    const h = new THREE.Group(); h.add(inner); h.name = 'CSP_Logo_' + area; const k = r / (size.x / 2);
    place(h, rb, c, k); root.add(h);   // part of the area: freed with it
    hide.forEach(n => { const o = root.getObjectByName(n); if (o) o.visible = false; });
    placed.add(area);
  };
  // the pediment faces the forecourt (−z)
  make('entrance', 'Medallion_Ring', ['Medallion_Ring', 'Medallion_Field', 'Medallion_CSP'], (h, rb, c, k) => {
    h.scale.setScalar(k); h.rotation.y = Math.PI; h.position.set(c.x, c.y, rb.max.z - size.z * k / 2 - 0.01);
  });
  // the rotunda floor: flat, low relief, its top towards the halls (+z) for visitors coming in
  make('rotunda', 'Rotunda_Compass_Ring', ['Rotunda_Compass_Ring', 'Rotunda_Compass', 'Rotunda_Compass_Text'], (h, rb, c, k) => {
    h.scale.set(k, k, k * 0.35); h.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ');
    h.traverse(o => { if (o.isMesh && o.material.name === 'Logo_Halo') o.visible = false; });
    h.position.set(c.x, rb.min.y + size.z * k * 0.35 / 2 + 0.002, c.z);
  });
}

// ---- the six CSP books (library.cspBooks): standing on the reading tables, large (2.5× life size), leaning back a
// little and facing the library door (−x), clear of the lamps and open books; a glowing marker above each ---------------
async function placeCspBooks(root) {
  const tops = [], clutter = [];
  root.traverse(o => { if (/^Table_\d+_Top$/.test(o.name)) tops.push(new THREE.Box3().setFromObject(o)); if (/^Table_\d+_(OpenBook|LampStem|LampShade)/.test(o.name)) clutter.push(new THREE.Box3().setFromObject(o)); });
  const S = 2.5, LEAN = 0.2;
  await Promise.all(content.library.cspBooks.map(async b => {
    const g = await gltfLoader.loadAsync(BASE + b.model).catch(() => null);
    if (!g || !areas.isReady('library')) return;
    const m = g.scene;
    // in five of the six models the spine title was exported up to 1.5 m away from its book: put it back on the spine
    // first (otherwise the book is centred on book + stray title, and stands off its place on the table)
    const base = b.model.split('/').pop().replace(/\.glb$/, '');
    const shell = m.getObjectByName('BookShell_' + base), spine = m.getObjectByName('SpineTitle_' + base);
    if (shell && spine) { shell.geometry.computeBoundingBox(); spine.position.x = shell.geometry.boundingBox.min.x - 0.0008; }
    const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), c0 = box.getCenter(new THREE.Vector3());
    m.position.sub(c0);
    const h = new THREE.Group(); h.add(m); h.name = 'CSPBook_' + b.id;
    h.scale.setScalar(S); h.rotation.set(-LEAN, -Math.PI / 2, 0, 'YXZ');   // upright, the cover towards the door (−x), leaning back
    const p = V3(b.place), hw = sz.z * S / 2 + 0.12, hd = sz.x * S / 2 + 0.04;   // footprint: thickness along x, width along z
    const top = tops.find(t => p.x >= t.min.x - 0.5 && p.x <= t.max.x + 0.5 && p.z >= t.min.z - 0.5 && p.z <= t.max.z + 0.5);
    if (top) {
      p.x = THREE.MathUtils.clamp(p.x, top.min.x + hw, top.max.x - hw);
      p.z = THREE.MathUtils.clamp(p.z, top.min.z + hd, top.max.z - hd);
      const fp = () => new THREE.Box3(new THREE.Vector3(p.x - hw, top.max.y, p.z - hd), new THREE.Vector3(p.x + hw, top.max.y + 0.6, p.z + hd));
      for (let n = 0; n < 6 && clutter.some(c => c.intersectsBox(fp())); n++) p.z = THREE.MathUtils.clamp(p.z + (n % 2 ? -0.45 * n : 0.45 * n), top.min.z + hd, top.max.z - hd);
      p.y = top.max.y + sz.y * S / 2 * Math.cos(LEAN) + 0.004;
    }
    h.position.copy(p); b.at = p.clone(); b.facing = new THREE.Vector3(-1, 0, 0);   // the cover faces the library door
    b.top = new THREE.Vector3(p.x, p.y + sz.y * S / 2 + 0.08, p.z);   // where its "Open book" tag points
    h.traverse(o => { if (o.isMesh) o.userData.cspBook = b; });
    const mk = new THREE.Sprite(markerMat.clone()); mk.scale.setScalar(0.26); mk.name = 'BookMarker_' + b.id;
    mk.position.set(p.x, p.y + sz.y * S / 2 + 0.3, p.z); mk.userData.cspBook = b; mk.userData.pulse = true; mk.visible = false;   // the tag shows instead
    root.add(h, mk); prewarm(h);
    clickables.push(h); bookMarkers.push(mk); addBookTag(b, h);
  }));
}
const clickables = [], bookMarkers = [];

// ---- "Open book" tags: a pill above each CSP book with a gold arrow down to it, so visitors see what to click. Real
// buttons (keyboard and screen readers reach them), placed over the 3D view each frame; shown in the library when the
// book is in view and within reach, hidden while a card is open
const BOOK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5C3 4.7 3.7 4 4.5 4H10a2 2 0 0 1 2 2v14a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 1 3 17V5.5Z"/><path d="M21 5.5c0-.8-.7-1.5-1.5-1.5H14a2 2 0 0 0-2 2v14a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 0 21 17V5.5Z"/></svg>';
const bookTags = [];
function addBookTag(b, h) {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'bookTag far'; el.tabIndex = -1;
  el.innerHTML = BOOK_ICON + '<span></span>';
  el.addEventListener('click', e => { e.stopPropagation(); audio.firstGesture(); openCspBook(b); });
  $('bookTags').appendChild(el);
  const t = { b, h, el }; bookTags.push(t); labelBookTag(t);
}
function labelBookTag(t) {
  t.el.querySelector('span').textContent = i18n.t('openBook');
  t.el.setAttribute('aria-label', `${i18n.t('openBook')}: ${i18n.pick(t.b.title)}`);
}
const tagV = new THREE.Vector3();
const leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); leaders.id = 'bookLeaders'; leaders.setAttribute('aria-hidden', 'true'); $('bookTags').appendChild(leaders);
let hotBook = null;
function updateBookTags() {
  const openB = !$('panel').hidden && panelFor && panelFor.type === 'book' ? panelFor.b : null;
  const inLib = zone(controls.feet) === 'lib', placed = [], list = [];
  for (const t of bookTags) {
    t.show = false;
    if (!inLib || !t.b.top || !t.h.parent || t.b === openB) continue;
    t.d = tagV.copy(t.b.top).distanceTo(camera.position);
    tagV.project(camera);
    if (tagV.z >= 1 || Math.abs(tagV.x) > 1.05 || Math.abs(tagV.y) > 1.05) continue;
    t.x = (tagV.x + 1) / 2 * innerWidth; t.y = (1 - tagV.y) / 2 * innerHeight; list.push(t);
  }
  // every book keeps its "Open book" sign. Signs that would overlap (books one behind another) are set side by side in
  // a row above them, each with a thin gold line down to its own book
  const near = (a, b) => Math.abs(a.x - b.x) < 134 && Math.abs(a.y - b.y) < 40;
  const groups = [];
  for (const t of list) {
    const gs = groups.filter(g => g.some(o => near(o, t)));
    const g = gs.length ? gs.reduce((a, b) => { if (a !== b) { a.push(...b); groups.splice(groups.indexOf(b), 1); } return a; }) : (groups.push([]), groups[groups.length - 1]);
    g.push(t);
  }
  let svg = '';
  const TOP = 96, W = 132;
  for (const g of groups) {
    if (g.length === 1) { const t = g[0]; t.show = true; t.px = t.x; t.py = Math.max(TOP, t.y); t.lead = false; continue; }
    g.sort((a, b) => a.x - b.x || a.d - b.d);
    const mid = g.reduce((m, t) => m + t.x, 0) / g.length, width = g.length * W;
    const x0 = THREE.MathUtils.clamp(mid - width / 2, 8, Math.max(8, innerWidth - 8 - width)) + W / 2;
    const y = Math.max(TOP, Math.min(...g.map(t => t.y)) - 46);
    g.forEach((t, i) => {
      t.show = true; t.px = x0 + i * W; t.py = y; t.lead = true;
      const ln = `x1="${t.px.toFixed(1)}" y1="${(y - 2).toFixed(1)}" x2="${t.x.toFixed(1)}" y2="${t.y.toFixed(1)}"`;
      svg += `<line class="u" ${ln}/><line ${ln}/><circle cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="3"/>`;
    });
  }
  for (const t of list) { t.el.style.left = t.px.toFixed(1) + 'px'; t.el.style.top = t.py.toFixed(1) + 'px'; t.el.classList.toggle('lifted', t.lead); }
  if (leaders.dataset.s !== svg) { leaders.innerHTML = svg; leaders.dataset.s = svg; }
  for (const t of bookTags) {
    t.el.classList.toggle('far', !t.show); t.el.tabIndex = t.show ? 0 : -1;
    t.el.classList.toggle('hot', t.show && hotBook === t.b);
  }
}
// pointing at a book (or its tag): the hand cursor and the tag lights up
const hoverRay = new THREE.Raycaster(); let hoverT = 0;
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || e.buttons || !bookTags.length || performance.now() - hoverT < 60) return;
  hoverT = performance.now();
  hoverRay.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  hoverRay.far = 14;
  const hit = zone(controls.feet) === 'lib' ? hoverRay.intersectObjects(bookTags.map(t => t.h), true)[0] : null;
  hotBook = hit ? hit.object.userData.cspBook : null;
  canvas.style.cursor = hotBook ? 'pointer' : '';
});

// ---- hotspot markers --------------------------------------------------------------------------------------
const glow = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,248,232,1)'); g.addColorStop(0.28, 'rgba(232,196,128,.95)'); g.addColorStop(0.6, 'rgba(168,131,74,.35)'); g.addColorStop(1, 'rgba(168,131,74,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const markerMat = new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false });
const markers = [];
content.halls.forEach(h => h.hotspots.forEach(hs => {
  const s = new THREE.Sprite(markerMat); s.userData.hotspot = hs; s.userData.hall = h.id;
  const p = V3(hs.pos);
  if (hs.type === 'philosopher') p.add(new THREE.Vector3(-Math.sign(p.x) * 0.3, -1.55, 0));   // below the frame, by the name plate
  else p.y += 0.85;   // above the book case
  s.position.copy(p); s.scale.setScalar(0.26); s.visible = false; s.name = 'Marker_' + hs.id;
  scene.add(s); markers.push(s);
}));
// a marker or a person shows only when its hall is loaded and in view (see cullAreas)
const inView = key => { const r = areas.root(key); return !!r && areas.isReady(key) && r.visible; };
function updateMarkers() { markers.forEach(m => { m.visible = inView(m.userData.hall); }); }

// ---- people (kid.glb, teacher.glb) standing in halls 1 and 2; visitor.glb is the visitor you walk with (below) -------
const people = [
  { file: 'assets/people/kid.glb', hall: 'hall-1', at: [-1.6, 66], face: [-7.6, 64], clip: 'Kid_Idle' },
  { file: 'assets/people/teacher.glb', hall: 'hall-2', at: [-4.9, 97], face: [-7.6, 97], clip: 'Read' },
];
// each person loads with their hall (see processArea)
function loadPerson(p) { if (p.loading) return; p.loading = true; gltfLoader.loadAsync(p.file).then(g => {
  const fl = content.floorHeight.inside;
  p.obj = g.scene; mergeSiblings(p.obj); p.obj.position.set(p.at[0], fl, p.at[1]);
  p.obj.rotation.y = Math.atan2(p.face[0] - p.at[0], p.face[1] - p.at[1]);   // the models face +z
  p.obj.visible = false; scene.add(p.obj); prewarm(p.obj);
  const clip = g.animations.find(a => a.name === p.clip) || g.animations.find(a => a.name === 'Idle');
  if (clip) { p.mixer = new THREE.AnimationMixer(p.obj); const a = p.mixer.clipAction(clip); a.play(); a.time = Math.random() * clip.duration; }
}).catch(() => console.warn(`${p.file} could not be loaded`)); }

// ---- the visitor: the person you walk with (third person, the default); "Eye view" switches to first person ------------
const avatar = new THREE.Group(); avatar.name = 'Visitor'; avatar.visible = false; scene.add(avatar);
const AV = { mixer: null, walk: null, idle: null, m: 0, neck: null, bow: 0 };   // bow: how far he looks down (at a book)
const loadVisitor = () => gltfLoader.loadAsync('assets/people/visitor.glb').then(g => {
  const model = g.scene; mergeSiblings(model);
  model.rotation.y = Math.PI;   // modelled facing +z; the visitor walks towards −z at yaw 0
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  avatar.add(model); prewarm(avatar);
  AV.mixer = new THREE.AnimationMixer(model);
  const act = n => { const c = g.animations.find(a => a.name === n); if (!c) return null; const a = AV.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); return a; };
  AV.walk = act('Walk'); AV.idle = act('Idle'); AV.neck = model.getObjectByName('neck');
}).catch(() => console.warn('visitor.glb could not be loaded'));
let thirdPerson = true; try { thirdPerson = localStorage.getItem('csp-view') !== 'eye'; } catch (e) { /* ignore */ }

// ---- birds (birds.glb): play every clip, looping; only outdoors -------------------------------------------
let birds = null;
later.push(() => gltfLoader.loadAsync(BASE + (content.birds && content.birds.file || 'birds.glb')).then(g => {
  birds = g.scene; birds.name = 'Birds'; scene.add(birds); prewarm(birds);
  const mx = new THREE.AnimationMixer(birds); g.animations.forEach(c => mx.clipAction(c).setLoop(THREE.LoopRepeat).play()); mixers.set('birds', mx);
}).catch(() => console.warn('birds.glb could not be loaded')));

// ---- controls -------------------------------------------------------------------------------------------
const controls = createControls({ camera, canvas, collision, eyeHeight: EYE, touch: TOUCH, reduced: REDUCED,
  onTap: tap, onStep: s => audio.step(s),
  canEnter: (x, z) => { const k = areas.hallAt(z); return !k || areas.isReady(`hall-${k}`); } });
controls.third = thirdPerson;
const floorY = z => z > -2.5 ? content.floorHeight.inside : content.floorHeight.outside;
const feetOf = eye => new THREE.Vector3(eye.x, floorY(eye.z), eye.z);

// the way through the building: along the middle (x = 0), through the library door at z = 24
const zone = p => (p.x > 10.6 && p.z > 14 && p.z < 34) ? 'lib' : p.z < -1.4 ? 'out' : 'in';
const SPINE = [-8, -1.6, 8, 18, 30, 36.5, ...content.halls.flatMap(h => [h.entry[2], Math.max(h.bounds.min[2], h.bounds.max[2]) - 1.5])];
function route(a, b) { return detour(a, spine(a, b)); }
// each leg that runs into furniture or a wall is replaced by a path round it (collision.findPath)
function detour(a, pts) {
  const out = []; let from = a;
  for (const p of pts) {
    if (from.distanceTo(p) < 60 && Math.abs(from.y - p.y) < 0.5 && !collision.lineClear(from, p)) {
      const path = collision.findPath(from, p);
      if (path) out.push(...path.slice(1, -1));
    }
    out.push(p); from = p;
  }
  return out;
}
function spine(a, b) {
  const za = zone(a), zb = zone(b), pts = [];
  if (za === zb && (za !== 'in' || Math.abs(a.z - b.z) < 30)) return [b];
  if (za === 'lib') pts.push(new THREE.Vector3(13, 1.6, 24), new THREE.Vector3(5, 1.6, 24));
  else if (za === 'out' && (Math.abs(a.x) > 2.5)) pts.push(new THREE.Vector3(0, 0, Math.min(a.z, -8)));
  const from = za === 'lib' ? 24 : a.z, to = zb === 'lib' ? 24 : b.z;
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const mid = SPINE.filter(z => z > lo + 0.5 && z < hi - 0.5).sort((p, q) => from < to ? p - q : q - p);
  mid.forEach(z => pts.push(new THREE.Vector3(0, floorY(z), z)));
  if (zb === 'lib') pts.push(new THREE.Vector3(5, 1.6, 24), new THREE.Vector3(13, 1.6, 24));
  else if (zb === 'out' && Math.abs(b.x) > 2.5) pts.push(new THREE.Vector3(0, 0, Math.min(b.z, -8)));
  pts.push(b);
  return pts;
}
function goTo(eye, lookAt, opts = {}) {
  const target = feetOf(eye);
  areas.prefetch(target);   // start loading the destination now
  controls.travel(route(controls.feet, target), { lookAt, locked: true, speed: 6, ...opts });
}

// walk up to the doors and in (a click on the building from outside)
function enterMuseum({ run = false } = {}) {
  const doorZ = content.entrance.doors[2], inside = new THREE.Vector3(0, content.floorHeight.inside, doorZ + 3);
  // the rotunda only (a point just outside the doors): the library starts once the visitor is at the doors (areas.update),
  // so its setup — a few seconds' work on a slow phone — comes after the run, not in the middle of it
  areas.prefetch(new THREE.Vector3(0, 0, doorZ - 3));
  controls.travel(route(controls.feet, inside), { lookAt: new THREE.Vector3(0, inside.y + EYE, doorZ + 12), speed: run ? 6 : 2 });
}

// ---- the opening: the camera close on the CSP logo over the doors, then back to the visitor, who runs to the doors
// and in. Any key, click, tap or drag skips it; not with reduced motion (or ?intro=0) ---------------------------------
let intro = null, introPlayed = false;   // intro — null: not played yet; false: done or skipped
const INTRO = { hold: 2.6, back: 2.0 };
function startIntro() {
  if (intro !== null) return;
  const r = areas.root('entrance'), ring = r && ['Pediment_Emblem', 'Pediment_Plaque', 'Medallion_Ring'].map(n => r.getObjectByName(n)).find(Boolean);   // futuristic, contemporary, older exports
  if (REDUCED || Q.get('intro') === '0' || !ring) { intro = false; return; }
  const c = new THREE.Box3().setFromObject(ring).getCenter(new THREE.Vector3());
  intro = { t0: 0, t: 0, stage: 0 }; introPlayed = true;   // timed by the clock from the first frame drawn: the same on a slow device
  controls.setFocus(new THREE.Vector3(c.x, c.y - 0.8, c.z - 10), c, { raw: true, snap: true });   // the logo, from in front
  controls.setFocus(new THREE.Vector3(c.x, c.y - 0.6, c.z - 6.5), c.clone().setY(c.y - 0.15), { raw: true, rate: 0.9 });  // and closing in on it
}
const chaseP = new THREE.Vector3(), chaseL = new THREE.Vector3();
function stepIntro(dt) {
  if (!intro) return;
  if (!intro.t0) intro.t0 = performance.now();
  intro.t = (performance.now() - intro.t0) / 1000;
  if (intro.stage === 0 && intro.t > INTRO.hold) {   // back to the visitor
    intro.stage = 1; controls.chasePose(chaseP, chaseL); controls.setFocus(chaseP, chaseL, { raw: true, rate: 1.8 });
    areas.prefetch(new THREE.Vector3(0, 0, content.entrance.doors[2] - 3));   // the rotunda (shows "Loading…" if it is not in yet)
  } else if (intro.stage === 1 && intro.t > INTRO.hold + INTRO.back && (areas.isReady('rotunda') || intro.t > 20)) {
    // and he runs to the doors — once the rotunda is in (on a slow connection he waits for it, with the "Loading…" note,
    // rather than run into an empty room; at most 20 s)
    intro = false; controls.setFocus(null, { smooth: true }); enterMuseum({ run: true });
  }
}
function skipIntro() { if (intro) { intro = false; controls.setFocus(null, { smooth: true }); } }
for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, skipIntro, { capture: true });

// ---- clicks and taps ----------------------------------------------------------------------------------------
const ray = new THREE.Raycaster();
function tap(x, y) {
  audio.firstGesture();
  closeMenus();
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  ray.far = 60;
  const targets = [...markers.filter(m => m.visible), ...hsTargets.map(e => e.o), ...clickables, ...collision.floors.map(e => e.m), ...collision.solids.map(e => e.m)];
  const hit = ray.intersectObjects(targets, true)[0];
  if (!hit) {
    // from outside, the doors and the lettering are not click targets (the doors must let the visitor through and the
    // inside is not loaded yet): a click on the front of the building, where the ray crosses it, means "go in"
    const d = ray.ray.direction, o = ray.ray.origin, doorZ = content.entrance.doors[2];
    if (zone(controls.feet) === 'out' && d.z > 0.05) {
      const t = (doorZ - 4 - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t;
      if (t > 0 && t < 80 && Math.abs(x) < 16 && y > -1 && y < 22) enterMuseum();
    }
    return;
  }
  const o = hit.object, hs = o.userData.hotspot, book = o.userData.cspBook;
  if (hs) return openHotspot(hs);
  if (book) return openCspBook(book, hit.point);
  if (collision.floors.some(e => e.m === o)) {
    const p = hit.point.clone();
    if (p.distanceTo(controls.feet) < 0.6) return;
    controls.travel(route(controls.feet, p));
    return;
  }
  // the museum building itself (doors, columns, front, lettering) from outside: walk up to the doors and in
  const f = controls.feet;
  if (zone(f) === 'out' && hit.point.z > -12 && Math.abs(hit.point.x) < 30) return enterMuseum();
  // anything else (a wall, a case, a tree): walk up to it, stopping a little short, on the floor in front of it
  const back = new THREE.Vector3(f.x - hit.point.x, 0, f.z - hit.point.z);
  if (back.length() < 1.2) return;
  back.setLength(0.8);
  const sx = hit.point.x + back.x, sz = hit.point.z + back.z, g = collision.groundAt(sx, sz, f.y + 0.3, 1.2);
  if (g === null) return;
  controls.travel(route(f, new THREE.Vector3(sx, g, sz)), { lookAt: hit.point.clone() });
}
function openHotspot(hs) {
  if (tourOn) stopTour();
  goTo(V3(hs.standAt), V3(hs.pos), { done: () => showHotspot(hs) });
}
// a CSP book: walk right up to it (the nearest free spot in front of its cover, round the chairs), then a close-up of the
// book itself with its card
function openCspBook(b, at) {
  const p = b.at || V3(b.place), n = b.facing || new THREE.Vector3(-1, 0, 0), fl = content.floorHeight.inside;
  let stand = null;
  for (const d of [0.75, 0.95, 1.15, 1.4, 1.7, 2.0, 2.4]) {
    for (const side of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const x = p.x + n.x * d - n.z * side, z = p.z + n.z * d + n.x * side;
      if (collision.freeAt(x, z, fl)) { stand = new THREE.Vector3(x, fl + EYE, z); break; }
    }
    if (stand) break;
  }
  if (!stand) stand = new THREE.Vector3(p.x + n.x * 2.0, fl + EYE, p.z + n.z * 2.0);
  goTo(stand, at || p, { speed: 4, done: () => {
    // the close-up: in front of the cover, a little above, looking at the book
    controls.setFocus(new THREE.Vector3(p.x + n.x * 0.85, p.y + 0.18, p.z + n.z * 0.85), p, { size: b.top ? (b.top.y - 0.08 - p.y) * 2 : 0.6 });
    showBook(b);
  } });
}

// ---- panels -------------------------------------------------------------------------------------------------
let panelFor = null;
function showPanel({ kind, title, sub, text, img, note, actions = [] }) {
  $('panelKind').textContent = kind; $('panelTitle').textContent = title; $('panelSub').textContent = sub || '';
  $('panelText').textContent = text || ''; $('panelText').hidden = !text;
  $('panelImg').hidden = !img; if (img) { $('panelImg').src = img.src; $('panelImg').alt = img.alt; }
  $('panelNote').textContent = note || ''; $('panelNote').hidden = !note;
  $('panelActions').replaceChildren(...actions);
  $('panelX').textContent = '✕'; $('panelX').setAttribute('aria-label', i18n.t('close'));
  $('panel').hidden = false; $('panelX').focus({ preventScroll: true });
}
function hidePanel() { $('panel').hidden = true; panelFor = null; controls.setFocus(null); canvas.focus({ preventScroll: true }); }
// the visitor closes a card: they turn (smoothly, without moving) to what comes next, so they need not turn by hand —
// the next exhibit in the hall (or, after the last, on down the hall), or the next CSP book (after the last, the door)
function closePanel() {
  const was = panelFor; hidePanel();
  if (!was || tourOn) return;
  const y = controls.feet.y + EYE;
  if (was.type === 'hotspot') {
    const hall = content.halls.find(h => h.hotspots.includes(was.hs)), i = hall.hotspots.indexOf(was.hs), next = hall.hotspots[i + 1];
    controls.lookTowards(next ? V3(next.pos) : new THREE.Vector3(0, y, Math.max(hall.bounds.min[2], hall.bounds.max[2]) + 6));
  } else {
    const list = content.library.cspBooks, next = list[list.indexOf(was.b) + 1];
    controls.lookTowards(next && next.at ? next.at.clone() : new THREE.Vector3(10.6, y, 24));
  }
}
$('panelX').onclick = closePanel;
function showHotspot(hs) {
  panelFor = { type: 'hotspot', hs };
  const hall = content.halls.find(h => h.hotspots.includes(hs)), k = content.halls.indexOf(hall) + 1;
  const where = `${i18n.t('hall')} ${k} · ${i18n.pick(hall.name)}`;
  if (hs.type === 'philosopher') showPanel({ kind: `${i18n.t('philosopher')} · ${where}`, title: hs.name, sub: hs.dates,
    text: `${i18n.pick(hall.name)} (${hall.period}). ${i18n.pick(hall.intro)}`, note: i18n.t('standIn') });
  else showPanel({ kind: `${i18n.t('book')} · ${where}`, title: hs.title, sub: hs.author });
}
function showBook(b) {
  panelFor = { type: 'book', b };
  const a = document.createElement('a');
  a.className = 'pill light'; a.href = b.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = i18n.t('readMore');
  showPanel({ kind: i18n.t('cspBook'), title: b.title.en, sub: b.title.si, img: { src: BASE + b.cover, alt: b.title.en }, actions: [a] });
  $('panelSub').lang = 'si';
}
function refreshPanel() { if (!panelFor) return; if (panelFor.type === 'hotspot') showHotspot(panelFor.hs); else showBook(panelFor.b); }

// ---- the hall intro, shown on entering a hall ----------------------------------------------------------------
let introTimer = 0, lastHall = 0;
function showIntro(k) {
  const h = content.halls[k - 1];
  $('introPeriod').textContent = `${i18n.t('hall')} ${k} · ${h.period}`;
  $('introName').textContent = i18n.pick(h.name); $('introText').textContent = i18n.pick(h.intro);
  $('intro').classList.remove('hide'); clearTimeout(introTimer);
  introTimer = setTimeout(() => $('intro').classList.add('hide'), 7000);
}

// ---- Go to menu and the mini-map ---------------------------------------------------------------------------
const stopById = id => content.tour.find(s => s.id === id);
const PLACES = [
  { id: 'entrance', name: () => i18n.pick(content.entrance.name) },
  { id: 'rotunda', name: () => i18n.pick(content.rotunda.name) },
  ...content.halls.map((h, i) => ({ id: h.id, name: () => `${i18n.t('hall')} ${i + 1}`, note: () => i18n.pick(h.name) })),
  { id: 'library', name: () => i18n.pick(content.library.name) },
];
function goPlace(id) { const s = stopById(id); if (!s) return; if (tourOn) stopTour(); closeMenus(); goTo(V3(s.camera), V3(s.lookAt)); }
function buildMenu() {
  $('goMenu').replaceChildren(...PLACES.map(p => {
    const b = document.createElement('button'); b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = p.name(); b.lastChild.textContent = p.note ? p.note() : '';
    b.onclick = () => goPlace(p.id); return b;
  }));
}
function closeMenus() { $('goMenu').hidden = true; $('goBtn').setAttribute('aria-expanded', 'false'); }
$('goBtn').onclick = () => { const o = $('goMenu').hidden; closeMenus(); if (o) { $('goMenu').hidden = false; $('goBtn').setAttribute('aria-expanded', 'true'); $('goMenu').querySelector('button').focus(); } };

// map: the museum from above, upright — the entrance at the top, the halls running down — with each section's name
// beside it (the current one in gold). Click a section (or its name) to go there.
const mapCv = $('mapCv'), mx2d = mapCv.getContext('2d');
const MAP = { z0: -62, z1: 348, x0: -16, x1: 36, top: 8, left: 8 };
function mapScale() { return (mapCv.height - 2 * MAP.top) / (MAP.z1 - MAP.z0); }
const mapPt = (x, z) => { const k = mapScale(); return [MAP.left + (x - MAP.x0) * k, MAP.top + (z - MAP.z0) * k]; };
const SECTIONS = () => [
  { id: 'entrance', z: [-60, -2], x: [-14, 14], name: i18n.pick(content.entrance.name), fill: 'rgba(120,150,110,.45)' },
  { id: 'rotunda', z: [-2, 36], x: [-10, 10], name: i18n.pick(content.rotunda.name), circle: true },
  { id: 'library', z: [15, 33], x: [11, 33], name: i18n.pick(content.library.name), fill: 'rgba(168,131,74,.55)' },
  ...content.halls.map((h, i) => ({ id: h.id, k: i + 1, z: [Math.min(h.bounds.min[2], h.bounds.max[2]) + 0.6, Math.max(h.bounds.min[2], h.bounds.max[2]) - 0.6], x: [-7.6, 7.6], name: `${i + 1} · ${i18n.pick(h.name)}` })),
];
function sectionAt(f) {
  const hall = areas.hallAt(f.z); if (hall) return content.halls[hall - 1].id;
  const z = zone(f); return z === 'lib' ? 'library' : z === 'out' ? 'entrance' : 'rotunda';
}
let mapHits = [];
let mapHover = null;
function drawMap() {
  const c = mx2d, W = mapCv.width, H = mapCv.height, k = mapScale(), cur = sectionAt(controls.feet);
  const dest = controls.destination, destId = dest ? sectionAt(dest) : null;
  c.clearRect(0, 0, W, H); mapHits = [];
  const labelX = mapPt(MAP.x1, 0)[0] + 8;
  c.textBaseline = 'middle';
  for (const sct of SECTIONS()) {
    const [ax, ay] = mapPt(sct.x[0], sct.z[0]), [bx, by] = mapPt(sct.x[1], sct.z[1]), on = sct.id === cur, hov = sct.id === mapHover && !on;
    if (sct.circle) { const [cx, cy] = mapPt(0, 24); c.fillStyle = on ? 'rgba(168,131,74,.9)' : 'rgba(246,245,241,.5)'; c.beginPath(); c.arc(cx, cy, 10.5 * k, 0, 7); c.fill(); c.fillRect(mapPt(-6, 0)[0], mapPt(0, -2)[1], 12 * k, 12 * k); }
    else { c.fillStyle = on ? 'rgba(168,131,74,.9)' : hov ? 'rgba(246,245,241,.85)' : (sct.fill || 'rgba(246,245,241,.4)'); c.fillRect(ax, ay, bx - ax, by - ay); }
    // the name, beside the section (the library sits beside the rotunda: its name goes just below the rotunda's)
    const ly = sct.id === 'library' ? mapPt(0, 31)[1] : sct.id === 'rotunda' ? mapPt(0, 8)[1] : (ay + by) / 2;
    c.font = `${on || hov || sct.id === destId ? 600 : 400} 11px "Work Sans", "Noto Sans Sinhala", sans-serif`;
    c.fillStyle = on ? '#d9b779' : hov ? '#fff' : 'rgba(239,232,218,.9)';
    let txt = sct.name; const maxW = W - labelX - 6;
    while (c.measureText(txt).width > maxW && txt.length > 4) txt = txt.slice(0, -2) + '…';
    c.fillText(txt, labelX, ly);
    c.strokeStyle = 'rgba(239,232,218,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.max(bx, ax) + 1, ly); c.lineTo(labelX - 3, ly); c.stroke();
    mapHits.push({ id: sct.id, y0: Math.min(ay, ly - 7), y1: Math.max(by, ly + 7), x0: ax });
  }
  // on a trip: a dotted line to a gold pin where the visitor is going
  if (dest) {
    const [px0, py0] = mapPt(controls.feet.x, controls.feet.z), [dx, dy] = mapPt(dest.x, dest.z);
    c.save(); c.setLineDash([3, 3]); c.strokeStyle = 'rgba(217,183,121,.9)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(px0, py0); c.lineTo(dx, dy); c.stroke(); c.restore();
    c.fillStyle = '#a8834a'; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(dx, dy - 10, 6.5, Math.PI * 0.8, Math.PI * 0.2); c.lineTo(dx, dy); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(dx, dy - 10, 2.4, 0, 7); c.fill();
  }
  // the visitor: an arrow pointing the way they face (map x = world x, map y = world z)
  const [px, py] = mapPt(controls.feet.x, controls.feet.z), yaw = controls.yaw;
  c.save(); c.translate(px, py); c.rotate(Math.atan2(-Math.cos(yaw), -Math.sin(yaw)));
  c.fillStyle = '#fff'; c.strokeStyle = '#14263a'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(7, 0); c.lineTo(-4, 4.5); c.lineTo(-4, -4.5); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function mapSectionAt(e) {
  const r = mapCv.getBoundingClientRect(), my = (e.clientY - r.top) / r.height * mapCv.height, mx = (e.clientX - r.left) / r.width * mapCv.width;
  const labelX = mapPt(MAP.x1, 0)[0] + 8;
  let hit = null, bd = 1e9;
  for (const h of mapHits) { const cy = (h.y0 + h.y1) / 2, d = Math.abs(cy - my); if ((mx >= labelX || (my >= h.y0 && my <= h.y1)) && d < bd) { bd = d; hit = h.id; } }
  return hit;
}
// the line under "Map": what to do, where the pointer would take you, or where you are going
function mapHint() {
  const name = id => (SECTIONS().find(x => x.id === id) || {}).name || '';
  const dest = controls.destination;
  const txt = mapHover ? `${i18n.t('goHere')}: ${name(mapHover)}` : dest ? `${i18n.t('goingTo')}: ${name(sectionAt(dest))}` : i18n.t('mapHint');
  if ($('mapHint').textContent !== txt) $('mapHint').textContent = txt;
  $('mapHint').classList.toggle('on', !!(mapHover || dest));
}
mapCv.onpointermove = e => { mapHover = mapSectionAt(e); };
mapCv.onpointerleave = () => { mapHover = null; };
mapCv.onclick = e => {
  const r = mapCv.getBoundingClientRect(), my = (e.clientY - r.top) / r.height * mapCv.height, mx = (e.clientX - r.left) / r.width * mapCv.width;
  const labelX = mapPt(MAP.x1, 0)[0] + 8;
  // on the names: the nearest name by height; on the plan: the section under the pointer
  let hit = null, bd = 1e9;
  for (const h of mapHits) { const cy = (h.y0 + h.y1) / 2, d = Math.abs(cy - my); if ((mx >= labelX || (my >= h.y0 && my <= h.y1)) && d < bd) { bd = d; hit = h.id; } }
  if (hit) goPlace(hit);
};

// ---- guided tour (tour[]): glide, title, speech (si-LK voice if there is one, else English) ---------------------
let tourOn = false, tourI = 0, tourPaused = false, tourTimer = 0;
const synth = window.speechSynthesis;
function voiceFor(lang) { const vs = synth ? synth.getVoices() : []; return vs.find(v => v.lang && v.lang.toLowerCase().startsWith(lang)) || null; }
function speak(say, after) {
  const words = ((say[i18n.lang] || say.en || '').split(/\s+/).length), minMs = 6000 + words * 300, t0 = performance.now();
  const next = after; after = () => { tourTimer = setTimeout(next, Math.max(0, minMs - (performance.now() - t0))); };   // time to read, even if the speech ends at once
  if (!synth) { after(); return; }
  synth.cancel();
  let lang = i18n.lang, v = voiceFor(lang === 'si' ? 'si' : 'en');
  if (lang === 'si' && !v) { lang = 'en'; v = voiceFor('en'); }   // no Sinhala voice on this device: English
  const u = new SpeechSynthesisUtterance(say[lang] || say.en);
  if (v) u.voice = v; u.lang = lang === 'si' ? 'si-LK' : 'en-GB'; u.rate = 0.95;
  let ended = false; const end = () => { if (ended) return; ended = true; tourTimer = setTimeout(after, 1500); };
  u.onend = end; u.onerror = end;
  synth.speak(u);
  tourTimer = setTimeout(end, 4000 + (say.en || '').split(' ').length * 450);   // in case onend never comes
}
function tourStop(i) {
  clearTimeout(tourTimer); if (synth) synth.cancel();
  if (i >= content.tour.length) return stopTour();
  tourI = i; const s = content.tour[i];
  renderTour();
  goTo(V3(s.camera), V3(s.lookAt), { done: () => { if (tourOn && tourI === i && !tourPaused) speak(s.say, () => { if (tourOn && !tourPaused && tourI === i) tourStop(i + 1); }); } });
}
function renderTour() {
  const s = content.tour[tourI];
  $('tourStep').textContent = `${i18n.t('step')} ${tourI + 1} ${i18n.t('of')} ${content.tour.length}`;
  $('tourTitle').textContent = i18n.pick(s.title); $('tourSay').textContent = i18n.pick(s.say);
  $('tourNext').textContent = i18n.t('next'); $('tourPause').textContent = tourPaused ? i18n.t('resume') : i18n.t('pause'); $('tourExit').textContent = i18n.t('exit');
}
function startTour() { audio.firstGesture(); hidePanel(); closeMenus(); tourOn = true; tourPaused = false; $('tourBar').hidden = false; tourStop(0); }
function stopTour() { tourOn = false; clearTimeout(tourTimer); if (synth) synth.cancel(); $('tourBar').hidden = true; controls.stop(); }
$('tourNext').onclick = () => { tourPaused = false; tourStop(tourI + 1); };
$('tourExit').onclick = stopTour;
$('tourPause').onclick = () => {
  tourPaused = !tourPaused; renderTour();
  if (tourPaused) { clearTimeout(tourTimer); if (synth) synth.cancel(); controls.stop(); }
  else tourStop(tourI);
};

// ---- the top bar: version, time of day, language, sound, AO -----------------------------------------------------
function seg(el, items, cur, onPick) {
  el.replaceChildren(...items.map(([k, label]) => {
    const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === cur)); b.textContent = label;
    b.onclick = () => onPick(k); return b;
  }));
}
let timeKey = VERSION === 'contemporary' ? (Q.get('time') && TIME_ORDER.includes(Q.get('time')) ? Q.get('time') : VER.timeOfDay || 'sunset') : 'night';
function renderBar() {
  $('helpBtn').textContent = i18n.t('help');
  $('goBtn').textContent = i18n.t('goTo');
  $('langBtn').textContent = i18n.t('language'); $('langBtn').lang = i18n.lang === 'en' ? 'si' : 'en';
  $('soundBtn').textContent = audio.on ? i18n.t('soundOn') : i18n.t('soundOff'); $('soundBtn').setAttribute('aria-pressed', String(audio.on));
  $('aoBtn').textContent = aoOn ? i18n.t('aoOn') : i18n.t('aoOff'); $('aoBtn').setAttribute('aria-pressed', String(aoOn));
  $('viewBtn').textContent = controls.third ? i18n.t('eyeView') : i18n.t('visitorView');
  $('mapLbl').textContent = i18n.t('map'); mapHint(); $('netNote').textContent = i18n.t('loading'); $('moreBtn').setAttribute('aria-label', i18n.t('more'));
  $('keys').textContent = i18n.t('keys');
  seg($('verSeg'), [['contemporary', i18n.t('contemporary')], ['futuristic', i18n.t('futuristic')]], VERSION, k => {
    if (k === VERSION) return; const u = new URL(location.href); u.searchParams.set('v', k); location.href = u.href;
  });
  $('timeSeg').hidden = VERSION !== 'contemporary';
  seg($('timeSeg'), TIME_ORDER.map(k => [k, i18n.t(k)]), timeKey, k => { timeKey = k; env.setTime(k); renderBar(); });
  buildMenu(); if (tourOn) renderTour(); refreshPanel();
  const h = areas.hallAt(controls.feet.z); if (!$('intro').classList.contains('hide') && h) showIntro(h);
}
$('langBtn').onclick = () => { i18n.set(i18n.lang === 'en' ? 'si' : 'en'); };
i18n.onChange(renderBar); i18n.onChange(() => bookTags.forEach(labelBookTag));
$('soundBtn').onclick = () => { audio.setOn(!audio.on); renderBar(); };
$('viewBtn').onclick = () => { controls.third = !controls.third; try { localStorage.setItem('csp-view', controls.third ? 'visitor' : 'eye'); } catch (e) { /* ignore */ } renderBar(); };
// "How to visit": a plain-language guide (app/help.js); shown once on a first visit, and with the Help button
function renderHelp() {
  $('helpTitle').textContent = i18n.t('helpTitle'); $('helpLead').textContent = i18n.t('helpLead');
  $('helpOk').textContent = i18n.t('helpOk'); $('helpX').textContent = '✕'; $('helpX').setAttribute('aria-label', i18n.t('close'));
  $('helpBody').replaceChildren(...helpSections(TOUCH).flatMap(sec => {
    const h = document.createElement('h3'); h.textContent = sec.title;
    const ul = document.createElement('ul');
    for (const t of sec.items) { const li = document.createElement('li'); li.textContent = t; ul.append(li); }
    return [h, ul];
  }));
  $('help').lang = 'en';   // English until a Sinhala text is supplied
}
let helpReturn = null;
function openHelp() {
  closeMenus(); renderHelp(); helpReturn = document.activeElement;
  $('helpShade').hidden = false; $('help').hidden = false; $('helpOk').focus({ preventScroll: true });
}
function closeHelp() {
  $('help').hidden = true; $('helpShade').hidden = true;
  try { localStorage.setItem('csp-help-seen', '1'); } catch (e) { /* ignore */ }
  if (intro === null) setTimeout(startIntro, 300);
  (helpReturn && helpReturn.focus ? helpReturn : canvas).focus({ preventScroll: true });
}
$('helpBtn').onclick = openHelp; $('helpX').onclick = closeHelp; $('helpOk').onclick = closeHelp; $('helpShade').onclick = closeHelp;
$('moreBtn').onclick = () => { const o = !$('tools').classList.contains('open'); $('tools').classList.toggle('open', o); $('moreBtn').setAttribute('aria-expanded', String(o)); };
// ambient occlusion only indoors (outdoors the sun's shadows give the depth, and AO would draw the whole forecourt twice);
// the button switches it off everywhere
let aoOn = !MOBILE && Q.get('ao') !== '0';
$('aoBtn').onclick = () => { aoOn = !aoOn; renderBar(); };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (!$('help').hidden) closeHelp(); else if (!$('panel').hidden) closePanel(); else if (!$('goMenu').hidden) closeMenus(); else if (tourOn) stopTour(); }
  else if (e.target === canvas) audio.firstGesture();
});
addEventListener('pointerdown', () => audio.firstGesture(), { once: true });

// ---- start: the entrance and the sky first, then the loading screen fades ------------------------------------------
// the entrance first, on its own (it is what the visitor sees); then the sky and the visitor. The museum shows as soon as
// the entrance is in, with a plain sky of the right colour until the real one arrives.
env.interim(VERSION === 'futuristic' || timeKey === 'night');
const entranceOk = await areas.load(ENTRANCE, f => { pEntrance = f; bar(); });
// the rotunda next, on its own: it is the first room the visitor walks into (the opening runs there). Phones (often on a
// slow connection) load the 1.3 MB sky after it, keeping the plain interim sky until then; computers load both at once.
const rotundaIn = areas.load('rotunda.glb');
areas.load(PLANTS);   // the trees and the rest of the greenery, alongside the rotunda
const skyIn = (MOBILE ? rotundaIn : Promise.resolve()).then(() => env.setTime(timeKey)).then(() => mark('sky')).catch(e => console.error('The sky could not be loaded', e));
loadVisitor();
if (!entranceOk) {
  $('loadEn').textContent = 'The museum could not be loaded. Please check your connection and reload the page.';
  $('loadSi').textContent = '';
  throw new Error('entrance.glb did not load');
}
controls.place(V3(content.spawn.position), V3(content.spawn.lookAt));
renderBar();
$('hud').hidden = false;
// a first visit: the guide opens by itself once the museum is on screen (not during tests' reduced-motion runs with ?help=0)
let helpSeen = false; try { helpSeen = localStorage.getItem('csp-help-seen') === '1'; } catch (e) { /* ignore */ }
const helpFirst = !helpSeen && Q.get('help') !== '0';
$('map').hidden = MOBILE; $('keys').hidden = TOUCH;
if (helpFirst) setTimeout(openHelp, 1200); else startIntro();   // the opening plays now, or once the guide is closed
const firstViewMs = Math.round(performance.now() - t0);
mark('hud');
requestAnimationFrame(() => requestAnimationFrame(() => mark('first-frame')));
// fade the loading screen once a frame is on screen, then remove it (either step may come first on a very slow device)
requestAnimationFrame(() => requestAnimationFrame(() => { const l = $('loading'); if (l) l.classList.add('done'); setTimeout(() => { const l2 = $('loading'); if (l2) l2.remove(); }, 1000); }));
// then the rest: the sky first (it changes the whole view), then the other areas, then the extras
Promise.race([Promise.all([rotundaIn, skyIn]), new Promise(r => setTimeout(r, 6000))]).then(() => {
  // the hotspot markers and the indoor dust are hidden at the start: compile them now (with the real sky), not on the way in
  prewarm(markers[0]); { const d = scene.getObjectByName('Dust'); if (d) prewarm(d); }
  areas.startBackground();
  setTimeout(() => { laterDone = true; later.splice(0).forEach(f => f()); }, 300);
});

// ---- draw only the areas that can be seen from where the visitor is ----------------------------------------------------
function cullAreas(f, hall) {
  const z = zone(f), see = new Set();
  if (hall) { see.add(`hall-${hall}`); if (hall > 1) see.add(`hall-${hall - 1}`); else see.add('rotunda').add('ancient-props').add('future-effects'); if (hall < 7) see.add(`hall-${hall + 1}`); }
  else if (z === 'lib') see.add('library').add('rotunda').add('entrance').add('entrance-plants').add('ancient-props').add('future-effects');
  else if (z === 'out') see.add('entrance').add('entrance-plants').add('rotunda').add('ancient-props').add('future-effects');
  else see.add('entrance').add('entrance-plants').add('rotunda').add('library').add('hall-1').add('ancient-props').add('future-effects');
  for (const [k, a] of areas.areas) if (a.root) a.root.visible = see.has(k);
  updateMarkers();
}

// ---- the loop -------------------------------------------------------------------------------------------------------
const timer = new THREE.Timer(); timer.connect(document);
const stats = { calls: 0, tris: 0, fps: 0, frames: 0, last: performance.now(), firstViewMs };
let mapT = 0, logT = 0;
renderer.setAnimationLoop(() => {
  timer.update(); const dt = Math.min(timer.getDelta(), 0.1), t = timer.getElapsed();
  const moving = controls.update(dt);
  const f = controls.feet;
  avatar.visible = controls.third;
  if (avatar.visible) {
    avatar.position.set(f.x, controls.eyeY - EYE, f.z); avatar.rotation.y = controls.bodyYaw;   // he faces the way he walks
    // legs that match the ground: blend walk/idle by the speed actually walked, the stride rate from that speed
    const sp = controls.speed;
    AV.m += (THREE.MathUtils.smoothstep(sp, 0.05, 0.6) - AV.m) * Math.min(1, dt * 6);
    if (AV.walk) { AV.walk.setEffectiveWeight(AV.m); AV.walk.timeScale = THREE.MathUtils.clamp(sp / 1.35, 0.55, 3.2); }
    if (AV.idle) AV.idle.setEffectiveWeight(1 - AV.m);
    if (AV.mixer) AV.mixer.update(REDUCED ? 0 : dt);
    // reading a book: he bows his head towards it (on top of the animation)
    AV.bow += ((controls.focused ? 1 : 0) - AV.bow) * (REDUCED ? 1 : Math.min(1, dt * 4));
    if (AV.neck && AV.bow > 0.001) AV.neck.rotateX(0.45 * AV.bow);
  }
  // outdoors 0…1, from the doors (z ≈ 3.5) inwards
  const doorZ = content.entrance.doors[2];
  const out = THREE.MathUtils.clamp((doorZ + 1.5 - f.z) / 3, 0, 1);
  // doors: open when the visitor reaches them (within ~2.5 m), from either side
  const near = Math.abs(f.x) < 2.5 && Math.abs(f.z - 4.05) < 2.6;
  doors.open += ((near ? 1 : 0) - doors.open) * (REDUCED ? 1 : Math.min(1, dt * 3.5));
  if (doors.L && doors.R) { const e = doors.open < 0.5 ? 2 * doors.open ** 2 : 1 - (-2 * doors.open + 2) ** 2 / 2; doors.L.rotation.y = -e * 1.6; doors.R.rotation.y = e * 1.6; }
  env.update(f, out);
  effects.ao = aoOn && out < 0.5;
  $('netNote').hidden = !areas.loadingNear();
  wind.time.value = REDUCED ? 0 : t;
  effects.update(dt, t, f, out < 0.5 && !REDUCED);
  if (birds) birds.visible = out > 0.5;
  for (const [k, mx] of mixers) if (k !== 'birds' || (birds && birds.visible)) mx.update(REDUCED ? 0 : dt);
  for (const p of people) if (p.obj) {
    p.obj.visible = inView(p.hall);
    if (p.mixer && p.obj.visible && Math.abs(p.obj.position.z - f.z) < 40) p.mixer.update(REDUCED ? 0 : dt);
  }
  areas.update(f);
  const hall = areas.hallAt(f.z);
  cullAreas(f, hall);
  if (hall !== lastHall) { lastHall = hall; if (hall) showIntro(hall); }
  const z = zone(f), name = hall ? i18n.pick(content.halls[hall - 1].name) : z === 'lib' ? i18n.pick(content.library.name) : f.z > 12 ? i18n.pick(content.rotunda.name) : i18n.pick(content.entrance.name);
  if ($('whereName').textContent !== name) { $('whereName').textContent = name; $('whereSub').textContent = hall ? `${i18n.t('hall')} ${hall} · ${content.halls[hall - 1].period}` : ''; }
  audio.update(out, out > 0.5 && Math.abs(f.x) > 4.5 && f.z < -6);
  updateBookTags(); stepIntro(dt);
  for (const m of markers.concat(bookMarkers)) if (m.visible) m.scale.setScalar(0.26 * (1 + (REDUCED ? 0 : Math.sin(t * 2.4 + m.position.z) * 0.12)));
  renderer.info.reset();
  effects.render();
  stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles; stats.frames++;
  const now = performance.now();
  if (now - stats.last > 1000) { stats.fps = Math.round(stats.frames * 1000 / (now - stats.last)); stats.frames = 0; stats.last = now; }
  if ((mapT += dt) > 0.15 && !MOBILE) { mapT = 0; drawMap(); mapHint(); }
  if (DEBUG) {
    $('dbg').hidden = false;
    $('dbg').textContent = `${stats.fps} fps · ${stats.calls} draw calls · ${(stats.tris / 1000).toFixed(0)}k tris\nloaded: ${[...areas.areas.keys()].join(', ')}\nfirst view ${firstViewMs} ms`;
    if ((logT += dt) > 10) { logT = 0; console.info(`[museum] ${stats.fps} fps, ${stats.calls} draw calls, ${stats.tris} triangles, geometries ${renderer.info.memory.geometries}, textures ${renderer.info.memory.textures}`); }
  }
  void moving;
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); effects.resize(innerWidth, innerHeight);
});

// for tests and the debug overlay
window.__museum = {
  version: VERSION, content, scene, camera, renderer, controls, collision, areas, effects,
  get intro() { return intro ? ['logo', 'back'][intro.stage] : introPlayed ? 'done' : 'none'; },
  get lang() { return i18n.lang; }, setLang: l => i18n.set(l),
  get time() { return env.key; }, setTime: k => { timeKey = k; renderBar(); return env.setTime(k); },
  stats: () => ({ ...stats, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
  state: () => ({ x: controls.feet.x, y: controls.feet.y, z: controls.feet.z, gliding: controls.gliding, hall: areas.hallAt(controls.feet.z),
    loaded: [...areas.areas.entries()].filter(([, a]) => a.status === 'ready').map(([k]) => k), doors: doors.open, tour: tourOn ? tourI : -1,
    panel: $('panel').hidden ? null : $('panelTitle').textContent, ao: aoOn, aoActive: effects.ao, sound: audio.on, view: controls.third ? 'visitor' : 'eye', avatar: avatar.visible && avatar.children.length > 0 }),
  timings: () => performance.getEntriesByType('mark').filter(m => m.name.startsWith('csp:')).map(m => [m.name.slice(4), Math.round(m.startTime)]),
  goPlace, openHotspot, openCspBook, startTour, stopTour,
  travelTo: ([x, z]) => controls.travel(route(controls.feet, new THREE.Vector3(x, floorY(z), z))),   // as a floor click does
  routeTo: ([x, z]) => route(controls.feet, new THREE.Vector3(x, floorY(z), z)).map(v => [v.x, v.z]),
  place: (eye, look) => controls.place(V3(eye), look ? V3(look) : null),
};
