// Post-processing and atmosphere: screen-space ambient occlusion (GTAO, modest, can be switched off), bloom for the
// futuristic version (high threshold: only emissive parts glow), a subtle vignette, and dust drifting in the light
// indoors.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';

export function createEffects({ renderer, scene, camera, bloom, ao, mobile }) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.6;
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1 });
  gtao.enabled = ao;
  composer.addPass(gtao);
  let bloomPass = null;
  if (bloom) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.45, 0.25, 1.0);   // strength, radius, threshold: only the brightest emissive parts
    composer.addPass(bloomPass);
  }
  composer.addPass(new OutputPass());
  const vignette = new ShaderPass(VignetteShader);
  vignette.uniforms.offset.value = 1.05; vignette.uniforms.darkness.value = 0.85;
  composer.addPass(vignette);

  // dust motes: a box of points around the visitor, drifting slowly, only indoors
  const N = mobile ? 180 : 420, R = 9;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 2 * R; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * 2 * R; seed[i] = Math.random() * 100; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const cx = dot.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,244,220,1)'); gr.addColorStop(1, 'rgba(255,244,220,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.045, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, color: 0xfff0d6 }));
  dust.name = 'Dust'; dust.frustumCulled = false; scene.add(dust);

  function update(dt, t, feet, inside) {
    dust.material.opacity += ((inside ? 0.55 : 0) - dust.material.opacity) * Math.min(1, dt * 2);
    dust.visible = dust.material.opacity > 0.02;
    if (!dust.visible) return;
    dust.position.set(feet.x, feet.y, feet.z);
    const a = g.attributes.position.array;
    for (let i = 0; i < N; i++) {
      a[i * 3] += Math.sin(t * 0.2 + seed[i]) * 0.0025;
      a[i * 3 + 1] += 0.0015 + Math.sin(t * 0.3 + seed[i] * 2) * 0.0015;
      a[i * 3 + 2] += Math.cos(t * 0.17 + seed[i]) * 0.0025;
      if (a[i * 3 + 1] > 6) a[i * 3 + 1] = 0;
    }
    g.attributes.position.needsUpdate = true;
  }

  function resize(w, h) {
    composer.setSize(w, h);
  }
  return {
    composer, render: () => composer.render(), resize, update,
    get ao() { return gtao.enabled; }, set ao(v) { gtao.enabled = v; },
    bloom: bloomPass,
  };
}
