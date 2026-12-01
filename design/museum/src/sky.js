// Time of day and monsoon rain for the museum walk, first written for the earlier walkthrough.
// Light follows the time in Colombo (Asia/Colombo): morning, midday, golden afternoon, evening (lamps on) and night;
// the Time control picks one. Each preset sets the sky (gradient, sun or moon, stars), the outside light, the forecourt
// lamps, haze and exposure. Inside, the halls keep their own light: the sun and sky only reach the visitor outside.
// Changes ease over about 2.5 s; with reduced motion they cut. Rain greys and darkens everything outside and adds
// falling rain round the camera (not in the light tier).
import * as THREE from 'three';

export const TIMES = {
  morning: { label: 'Morning', top: 0x4a78b8, mid: 0xb0c8e0, bot: 0x8a8a80, glow: 0x9a7050, sunCol: 0xffe0b0, sunAmt: 0.9, stars: 0, moon: 0, dir: [0.8, 0.27, 0.45],
    hemiSky: 0xc8d8ec, hemiGround: 0x5a5040, hemiOut: 1.5, sunLCol: 0xffe2b8, sunI: 2.2, lamps: 0, fogCol: 0xb8b4a8, fogNear: 50, fogFar: 300, exp: 0.92 },
  midday: { label: 'Midday', top: 0x2a64b0, mid: 0x8cb4e0, bot: 0x9a9488, glow: 0x8a94a0, sunCol: 0xffffff, sunAmt: 1, stars: 0, moon: 0, dir: [0.25, 0.94, 0.22],
    hemiSky: 0xcfe0f5, hemiGround: 0x6a5a40, hemiOut: 1.8, sunLCol: 0xfff6e8, sunI: 3, lamps: 0, fogCol: 0xc0c6cc, fogNear: 70, fogFar: 360, exp: 0.82 },
  golden: { label: 'Golden afternoon', top: 0x3d64a0, mid: 0xd8c09a, bot: 0x8a7a68, glow: 0xe08848, sunCol: 0xffd090, sunAmt: 1, stars: 0, moon: 0, dir: [-0.75, 0.31, 0.55],
    hemiSky: 0xd8c8b0, hemiGround: 0x5a4a30, hemiOut: 1.35, sunLCol: 0xffbc70, sunI: 2.6, lamps: 0, fogCol: 0xc0a07a, fogNear: 70, fogFar: 340, exp: 0.9 },
  evening: { label: 'Evening', top: 0x1a2140, mid: 0x5a4a6a, bot: 0x2a2028, glow: 0xd9824a, sunCol: 0xff9a5a, sunAmt: 0.6, stars: 0.25, moon: 0.5, dir: [-0.92, 0.06, 0.38],
    hemiSky: 0x8a7aa0, hemiGround: 0x1a1410, hemiOut: 0.9, sunLCol: 0xffb07a, sunI: 0.8, lamps: 1, fogCol: 0x4a3a3a, fogNear: 40, fogFar: 230, exp: 1 },
  night: { label: 'Night', top: 0x050a14, mid: 0x132036, bot: 0x0a0d12, glow: 0x3b2e24, sunCol: 0xfff1d0, sunAmt: 0, stars: 0.9, moon: 1, dir: [-0.55, 0.73, 0.55],
    hemiSky: 0xfff4e6, hemiGround: 0x2e2a26, hemiOut: 0.9, sunLCol: 0xb9c9ff, sunI: 0.35, lamps: 1, fogCol: 0x0b1320, fogNear: 60, fogFar: 170, exp: 1 },
};
export const TIME_ORDER = ['morning', 'midday', 'golden', 'evening', 'night'];
const COLORS = ['top', 'mid', 'bot', 'glow', 'sunCol', 'hemiSky', 'hemiGround', 'sunLCol', 'fogCol'];

export function colomboTime() {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const t = +p.find(x => x.type === 'hour').value + (+p.find(x => x.type === 'minute').value) / 60;
    return t >= 5.5 && t < 9.5 ? 'morning' : t >= 9.5 && t < 14.5 ? 'midday' : t >= 14.5 && t < 17.75 ? 'golden' : t >= 17.75 && t < 19.5 ? 'evening' : 'night';
  } catch (e) { return 'night'; }
}

export function createSky({ scene, renderer, museum, light, reduced }) {
  // --- the sky dome: a gradient with a sun glow, stars and a moon ---------------------------------------
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glow: { value: new THREE.Color() },
    sunCol: { value: new THREE.Color() }, sunAmt: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, mid, bot, glow, sunCol; uniform float sunAmt; uniform vec3 sunDir; varying vec3 vD;
      void main(){ float h = vD.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(mid, bot, clamp(-h * 4.0, 0.0, 1.0));
        float s = max(dot(normalize(vD), normalize(sunDir)), 0.0);
        c += glow * pow(1.0 - abs(h), 6.0) * 0.6 + sunCol * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.35) * sunAmt;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const sp = new Float32Array(1400 * 3);
  for (let i = 0; i < 1400; i++) { const a = rnd() * Math.PI * 2, y = 0.08 + rnd() * 0.92, r = Math.sqrt(1 - y * y) * 400; sp.set([Math.cos(a) * r, y * 400, Math.sin(a) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(sg, starM); stars.frustumCulled = false; scene.add(stars);
  const mc = document.createElement('canvas'); mc.width = mc.height = 128; const g = mc.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.45, 'rgba(255,250,235,1)'); gr.addColorStop(0.5, 'rgba(255,245,220,.35)'); gr.addColorStop(1, 'rgba(255,245,220,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const moonM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mc), transparent: true, depthWrite: false, fog: false, opacity: 0 });
  const moon = new THREE.Sprite(moonM); moon.scale.setScalar(26); moon.position.set(-150, 260, -220); scene.add(moon);

  // --- the kit's lights: hemisphere and moonlight (directional), the façade spot and the forecourt lamps ----------
  const L = { lamps: [] };
  museum.lightGroup && museum.lightGroup.children.forEach(l => {
    if (l.isHemisphereLight) L.hemi = l;
    else if (l.isDirectionalLight) L.sun = l;
    else if (l.isSpotLight) L.key = l;
    else if (l.isPointLight && l.position.z > 6 && l.position.y < 6) L.lamps.push(l);
  });
  const base = { hemi: L.hemi ? L.hemi.intensity : 0.9, key: L.key ? L.key.intensity : 60, lamps: L.lamps.map(l => l.intensity) };
  const hemiIn = { sky: new THREE.Color(0xfff4e6), ground: new THREE.Color(0x2e2a26) };
  const fogIn = { col: new THREE.Color(0x0b1320), near: 60, far: light ? 120 : 170 };

  // --- rain: short streaks in a box that moves with the camera ---------------------------------------
  let rainM = null;
  if (!light) {
    const n = 1200, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 24, y = rnd() * 14, z = (rnd() - 0.5) * 24; pos.set([x, y, z, x + 0.02, y - 0.38, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rainM = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xdce4ec, transparent: true, opacity: 0.55, depthWrite: false }));
    rainM.frustumCulled = false; rainM.visible = false; scene.add(rainM);
  }

  const st = { mode: 'now', key: 'night', nowKey: colomboTime(), rain: false, V: null, outK: 1 };
  setInterval(() => { st.nowKey = colomboTime(); }, 30000);

  function target() {
    const key = st.mode === 'now' ? st.nowKey : st.mode; st.key = key;
    const p = { ...TIMES[key] }, c = new THREE.Color(), mix = (k, hex, f) => { p[k] = c.set(p[k]).lerp(new THREE.Color(hex), f).getHex(); };
    if (st.rain) {
      mix('top', 0x4a5058, 0.65); mix('mid', 0x5a6068, 0.65); mix('bot', 0x3a3c40, 0.5); mix('glow', 0x202020, 0.6); mix('fogCol', 0x5a5e62, 0.5);
      Object.assign(p, { sunAmt: p.sunAmt * 0.15, stars: 0, moon: 0, hemiOut: p.hemiOut * 0.75, sunI: p.sunI * 0.3, fogNear: p.fogNear * 0.6, fogFar: p.fogFar * 0.55, exp: p.exp + 0.06 });
    }
    return p;
  }
  function values(p) { const V = {}; for (const k in p) { if (COLORS.includes(k)) V[k] = new THREE.Color(p[k]); else if (k === 'dir') V.dir = new THREE.Vector3(...p.dir).normalize(); else if (typeof p[k] === 'number') V[k] = p[k]; } return V; }

  const tmp = new THREE.Color();
  function apply(V, outK) {
    u.top.value.copy(V.top); u.mid.value.copy(V.mid); u.bot.value.copy(V.bot); u.glow.value.copy(V.glow); u.sunCol.value.copy(V.sunCol); u.sunAmt.value = V.sunAmt; u.sunDir.value.copy(V.dir);
    starM.opacity = V.stars; stars.visible = V.stars > 0.02; moonM.opacity = V.moon; moon.visible = V.moon > 0.02;
    if (L.sun) { L.sun.color.copy(V.sunLCol); L.sun.intensity = V.sunI * (0.12 + 0.88 * outK); L.sun.position.copy(V.dir).multiplyScalar(50); }
    if (L.hemi) {
      L.hemi.intensity = base.hemi + (V.hemiOut - base.hemi) * outK;
      L.hemi.color.copy(hemiIn.sky).lerp(V.hemiSky, outK); L.hemi.groundColor.copy(hemiIn.ground).lerp(V.hemiGround, outK);
    }
    if (L.key) L.key.intensity = base.key * (0.15 + 0.85 * V.lamps);
    L.lamps.forEach((l, i) => { l.intensity = base.lamps[i] * V.lamps; });
    if (scene.fog) { scene.fog.color.copy(fogIn.col).lerp(V.fogCol, outK); scene.fog.near = fogIn.near + (V.fogNear - fogIn.near) * outK; scene.fog.far = fogIn.far + (V.fogFar - fogIn.far) * outK; }
    renderer.toneMappingExposure = 1 + (V.exp - 1) * outK;
    tmp.copy(V.mid); scene.background = tmp;
  }

  function tick(dt, outside, cam, snap) {
    const p = target();
    const kOut = snap || reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    st.outK += ((outside ? 1 : 0) - st.outK) * kOut;
    if (!st.V) st.V = values(p);
    else {
      const k = snap || reduced ? 1 : 1 - Math.exp(-dt / 0.85), V = st.V;
      for (const key in V) { const t = p[key]; if (V[key].isColor) V[key].lerp(tmp.set(t), k); else if (V[key].isVector3) V[key].lerp(new THREE.Vector3(...t).normalize(), k).normalize(); else V[key] += (t - V[key]) * k; }
    }
    apply(st.V, st.outK);
    dome.position.copy(cam); stars.position.copy(cam); moon.position.set(cam.x - 150, cam.y + 260, cam.z - 220);
    if (rainM) {
      rainM.visible = st.rain && outside;
      if (rainM.visible) {
        const a = rainM.geometry.attributes.position.array, c = cam, fall = reduced ? 0 : 9.5 * dt;
        for (let i = 0; i < a.length; i += 6) {
          let y = a[i + 1] - fall; if (y < c.y - 3) y += 14; else if (y > c.y + 11) y -= 14;
          let x = a[i], z = a[i + 2]; if (x - c.x > 12) x -= 24; else if (x - c.x < -12) x += 24; if (z - c.z > 12) z -= 24; else if (z - c.z < -12) z += 24;
          a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x + 0.02; a[i + 4] = y - 0.38; a[i + 5] = z;
        }
        rainM.geometry.attributes.position.needsUpdate = true;
      }
    }
  }
  return {
    tick,
    setMode(m) { st.mode = m === 'now' || TIMES[m] ? m : 'now'; },
    setRain(r) { st.rain = !!r; },
    get mode() { return st.mode; }, get key() { return st.mode === 'now' ? st.nowKey : st.mode; }, get nowKey() { return st.nowKey; }, get rain() { return st.rain; },
    get rainVisible() { return !!(rainM && rainM.visible); }, get rainParticles() { return !!rainM; },
    get isNight() { return st.key === 'night' || st.key === 'evening'; },
  };
}
