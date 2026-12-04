// Sky, light and time of day.
// - The version's HDRI (HDRLoader, the current name of RGBELoader) → EquirectangularReflectionMapping →
//   scene.background and scene.environment.
// - A sun (directional light with shadows that follow the visitor outdoors), a soft fill, and light fog outdoors.
// - Contemporary: Morning / Sunset / Night change the sun's direction, colour and strength, the sky's exposure,
//   and light the lamp globes at night (Night uses the futuristic version's night sky). Futuristic: always night.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const SUNSET_SKY = 'contemporary/sky/belfast_sunset_puresky_1k.hdr';
const NIGHT_SKY = 'futuristic/sky/qwantani_night_puresky_1k.hdr';

export const TIMES = {
  morning: { sky: SUNSET_SKY, skyI: 1.35, envI: 1.0, exposure: 1.0, sunDir: [0.45, 0.8, -0.4], sun: 0xfff1dc, sunI: 2.6, fill: 0.55, lamps: 0, fog: 0xc8d4e0 },
  sunset: { sky: SUNSET_SKY, skyI: 1.0, envI: 0.85, exposure: 0.95, sunDir: [-0.75, 0.18, -0.62], sun: 0xffb37a, sunI: 1.8, fill: 0.4, lamps: 0.6, fog: 0xd6a17e },
  night: { sky: NIGHT_SKY, skyI: 0.3, envI: 0.35, exposure: 0.9, sunDir: [0.3, 0.85, 0.2], sun: 0x9fb4ff, sunI: 0.25, fill: 0.18, lamps: 1, fog: 0x0d1626 },
};
export const TIME_ORDER = ['morning', 'sunset', 'night'];

export function createEnvironment({ scene, renderer, mobile, shadows = true }) {
  const hdr = new HDRLoader();
  const skies = new Map();
  const loadSky = url => {
    if (!skies.has(url)) skies.set(url, hdr.loadAsync(url).then(t => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }));
    return skies.get(url);
  };

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = shadows;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const fill = new THREE.HemisphereLight(0xdfe8f5, 0x3a3226, 0.4);
  const indoor = new THREE.HemisphereLight(0xfff1df, 0x40372c, 0);   // warm room light, faded in indoors
  scene.add(fill, indoor);
  scene.fog = new THREE.FogExp2(0xc8d4e0, 0.004);

  const lamps = [];   // lamp globe materials (entrance)
  let cur = null, key = null;

  async function setTime(k) {
    const T = TIMES[k] || TIMES.sunset;
    key = k; cur = T;
    const tex = await loadSky(T.sky);
    if (key !== k) return;   // a later choice won
    scene.background = tex; scene.environment = tex;
    scene.backgroundIntensity = T.skyI;
    renderer.toneMappingExposure = T.exposure;
    sun.color.set(T.sun); fill.intensity = T.fill;
    scene.fog.color.set(T.fog);
    lamps.forEach(m => { m.emissiveIntensity = m.userData.baseEmissive * (0.2 + T.lamps * 0.8); });
  }

  /** outdoors (0…1): the sun, the fog and the sky light fade as the visitor goes in */
  function update(pos, out) {
    if (!cur) return;
    const d = new THREE.Vector3(...cur.sunDir).normalize();
    sun.position.set(pos.x + d.x * 80, d.y * 80, pos.z + d.z * 80);
    sun.target.position.set(pos.x, 0, pos.z);
    sun.intensity = cur.sunI * out;
    sun.castShadow = shadows && out > 0.05;
    scene.environmentIntensity = cur.envI * (0.55 + 0.45 * out);
    indoor.intensity = (1 - out) * 0.9;
    scene.fog.density = 0.0045 * out;
  }

  function addLamp(material) {
    if (material.userData.baseEmissive === undefined) material.userData.baseEmissive = material.emissiveIntensity || 1;
    lamps.push(material);
    if (cur) material.emissiveIntensity = material.userData.baseEmissive * (0.2 + cur.lamps * 0.8);
  }

  return { setTime, update, addLamp, sun, get key() { return key; }, loadSky };
}
