// Wind for leaf cards and grass (glTF alphaMode MASK). The export stores wind data in vertex colour COLOR_0:
// R = sway phase (0–1), G = height along the card/blade (0 base → 1 tip), B = tint seed.
// sway = sin(time·speed + phase·2π) × G² × amplitude — trees slower and larger, grass faster and smaller.
// Works on InstancedMesh too: each instance adds its own phase from its position.
export const wind = { time: { value: 0 } };
const KINDS = { tree: [0.9, 0.16], bush: [1.5, 0.06], grass: [2.6, 0.045] };

/** Patch one material (cloned per kind if it is shared by different kinds). Returns the material to use. */
export function windMaterial(material, kind) {
  if (material.userData.wind === kind) return material;
  const m = material.userData.wind ? material.clone() : material;
  const [speed, amp] = KINDS[kind];
  m.userData.wind = kind;
  m.vertexColors = false;   // COLOR_0 is data here, not a tint
  m.onBeforeCompile = sh => {
    sh.uniforms.uWindTime = wind.time;
    sh.vertexShader = 'attribute vec4 windData;\nuniform float uWindTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float wPhase = windData.r * 6.2831853;
      #ifdef USE_INSTANCING
        wPhase += dot(instanceMatrix[3].xz, vec2(0.37, 0.53));
      #endif
      float wG = windData.g * windData.g;
      transformed.x += sin(uWindTime * ${speed.toFixed(2)} + wPhase) * wG * ${amp.toFixed(3)};
      transformed.z += cos(uWindTime * ${(speed * 0.8).toFixed(2)} + wPhase * 1.3) * wG * ${(amp * 0.6).toFixed(3)};`);
  };
  m.customProgramCacheKey = () => 'csp-wind-' + kind;
  m.needsUpdate = true;
  return m;
}

/** The kind of wind for a mesh (by the names in museum-content.json → wind.meshesWithWindData), or null. */
export function windKind(name) {
  if (/^RealTree_\d+_LeavesMesh$|StylTree_Leaves|FarTree_\d+_Leaves/.test(name)) return 'tree';
  if (/^Bush_\d+_LeavesMesh$/.test(name)) return 'bush';
  if (/^Grass_Clumps/.test(name)) return 'grass';
  return null;
}

/** Give a mesh wind (its geometry gets the windData attribute from COLOR_0). */
export function addWind(mesh, kind) {
  const g = mesh.geometry;
  if (!g.getAttribute('windData')) {
    const c = g.getAttribute('color');
    if (!c) return false;
    g.setAttribute('windData', c);
  }
  mesh.material = windMaterial(mesh.material, kind);
  return true;
}

