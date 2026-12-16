// Sky, light and time of day.
// - The version's HDRI (HDRLoader, the current name of RGBELoader) → EquirectangularReflectionMapping →
//   scene.background and scene.environment.
// - Lighting (2026-12-04 pass: it was over-bright and the shadows washed out): the HDRI stays the background at full
//   strength but lights the scene at only 0.45; ACES at exposure 0.8; a weak sky fill (<= 0.15); one sun (~3, warm white)
//   with 4096 shadows (2048 on phones) over a fixed box covering the forecourt and the entrance (±45 m).
//   The sun comes from the front and the side: the pediment, the CSP plaque and the lettering are lit, and the columns
//   throw their shadows back across the portico floor and onto the wall behind them. (A sun from behind or low from the
//   side, which would throw column shadows forward onto the steps, leaves the whole stair in the shadow of the pediment
//   roof or of a wing — checked in the scene — so there would be no sunlit step for a column shadow to fall on.)
// - Contemporary: Morning / Sunset / Night change the sun's direction, colour and strength, the sky's exposure,
//   and light the lamp globes at night (Night uses the futuristic version's night sky). Futuristic: always night.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SUNSET_SKY = 'contemporary/sky/belfast_sunset_puresky_1k.hdr';
const NIGHT_SKY = 'futuristic/sky/qwantani_night_puresky_1k.hdr';

// sunDir points towards the sun: x east/west, y up, z towards the halls (−z is the forecourt side)
export const TIMES = {
  morning: { sky: SUNSET_SKY, skyI: 1, envI: 0.45, exposure: 0.8, sunDir: [0.62, 0.62, -0.48], sun: 0xfff3e2, sunI: 3.0, fill: 0.15, lamps: 0, fog: 0xc8d4e0 },
  sunset: { sky: SUNSET_SKY, skyI: 1, envI: 0.45, exposure: 0.8, sunDir: [-0.68, 0.5, -0.54], sun: 0xffe0c0, sunI: 3.0, fill: 0.12, lamps: 0.6, fog: 0xd6a17e },
  // night (and the futuristic version): a cool moon instead of the sun, still strong enough to cast shadows
  night: { sky: NIGHT_SKY, skyI: 0.35, envI: 0.45, rot: Math.PI, exposure: 0.8, sunDir: [0.55, 0.68, -0.48], sun: 0xc4d4ff, sunI: 1.4, fill: 0.08, lamps: 1, fog: 0x0d1626 },
};
export const TIME_ORDER = ['morning', 'sunset', 'night'];

export function createEnvironment({ scene, renderer, mobile, shadows = true }) {
  const hdr = new HDRLoader();
  const skies = new Map();
  // phones: a 512 × 256 copy of the same sky (scripts/hdr-resize.py; about 0.33 MB instead of 1.2–1.4 MB)
  const loadSky = url => {
    if (mobile) url = url.replace(/_1k\.hdr$/, '_512.hdr');
    if (!skies.has(url)) skies.set(url, hdr.loadAsync(url).then(t => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
    return skies.get(url);
  };

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = shadows;
  sun.shadow.mapSize.setScalar(mobile ? 2048 : 4096);
  // a fixed shadow box over the forecourt and the entrance (no shimmer as the visitor moves)
  const SHADOW_CENTER = new THREE.Vector3(0, 0, -18);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const fill = new THREE.HemisphereLight(0xdfe8f5, 0x3a3226, 0.15);   // a weak sky fill only: shadows stay shadows
  const indoor = new THREE.HemisphereLight(0xfff1df, 0x40372c, 0);   // warm room light indoors (<= 0.2)
  scene.add(fill, indoor);
  scene.fog = new THREE.FogExp2(0xc8d4e0, 0.004);

  const lamps = [];   // lamp globe materials (entrance): at most ~0.45 of their export strength, so they glow without flooding the bloom
  let cur = null, key = null;

  async function setTime(k) {
    const T = TIMES[k] || TIMES.sunset;
    key = k; cur = T;
    const tex = await loadSky(T.sky);
    if (key !== k) return;   // a later choice won
    scene.background = tex; scene.environment = tex;
    // the night sky's bright moon sits just left of the building when facing it: turn the sky (and its light) half round
    scene.backgroundRotation.set(0, T.rot || 0, 0); scene.environmentRotation.set(0, T.rot || 0, 0);
    scene.backgroundIntensity = T.skyI;
    renderer.toneMappingExposure = T.exposure;
    sun.color.set(T.sun); fill.intensity = T.fill;
    scene.fog.color.set(T.fog);
    lamps.forEach(m => { m.emissiveIntensity = m.userData.baseEmissive * (0.08 + T.lamps * 0.37); });
  }

  /** outdoors (0…1): the sun, the fog and the sky light fade as the visitor goes in */
  function update(pos, out) {
    if (!cur) return;
    const d = new THREE.Vector3(...cur.sunDir).normalize();
    sun.target.position.copy(SHADOW_CENTER);
    sun.position.copy(SHADOW_CENTER).addScaledVector(d, 120);
    sun.intensity = cur.sunI * out;
    // the sun always "casts" (switching castShadow changes every material's shader, a long stall in Safari at the doors);
    // indoors its shadow map is simply not redrawn
    sun.castShadow = shadows;
    sun.shadow.autoUpdate = out > 0.05;
    scene.environmentIntensity = cur.envI;
    indoor.intensity = (1 - out) * 0.2;
    scene.fog.density = 0.0045 * out;
  }

  function addLamp(material) {
    if (material.userData.baseEmissive === undefined) material.userData.baseEmissive = material.emissiveIntensity || 1;
    lamps.push(material);
    if (cur) material.emissiveIntensity = material.userData.baseEmissive * (0.08 + cur.lamps * 0.37);
  }

  /** a plain sky and simple image-based light until the HDRI arrives (so the museum can show without waiting for it) */
  function interim(night) {
    if (scene.background && scene.background.isTexture) return;   // the real sky is already in
    scene.background = new THREE.Color(night ? 0x141a28 : 0xcdb8a2);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.35).texture; pm.dispose();   // blurred: soft light, no bright reflections to bloom
    cur = cur || TIMES[night ? 'night' : 'sunset'];
  }

  return { setTime, update, addLamp, interim, sun, get key() { return key; }, loadSky };
}
