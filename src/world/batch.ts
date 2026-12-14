// Performance (ADR-010): merge every static, non-instanced mesh under a root into one mesh per
// (material, shadow flags). The city is built from hundreds of small primitives for clarity; the GPU should see a
// few dozen draws. Anything that moves or changes per object is marked `userData.dynamic = true` and left alone.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const KEEP = ['position', 'normal', 'uv'];

function normalise(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const name of Object.keys(out.attributes)) if (!KEEP.includes(name)) out.deleteAttribute(name);
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  if (!out.getAttribute('uv')) out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.getAttribute('position').count * 2), 2));
  out.morphAttributes = {};
  out.clearGroups();
  return out;
}

function isDynamic(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.dynamic) return true;
  return false;
}

/** Returns how many meshes were merged into how many. The root must sit at the world origin. */
export function batchStatic(root: THREE.Object3D): { before: number; after: number } {
  root.updateMatrixWorld(true);
  const groups = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || isDynamic(m)) return;
    const key = `${m.material.uuid}|${m.castShadow}|${m.receiveShadow}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { material: m.material, cast: m.castShadow, receive: m.receiveShadow, geos: [], meshes: [] }));
    g.geos.push(normalise(m.geometry).applyMatrix4(m.matrixWorld));
    g.meshes.push(m);
  });
  let before = 0;
  let after = 0;
  for (const g of groups.values()) {
    before += g.meshes.length;
    if (g.meshes.length < 2) {
      after += g.meshes.length;
      continue;
    }
    const merged = mergeGeometries(g.geos, false);
    if (!merged) {
      after += g.meshes.length;
      continue;
    }
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, g.material);
    mesh.castShadow = g.cast;
    mesh.receiveShadow = g.receive;
    mesh.name = 'batched';
    for (const m of g.meshes) m.removeFromParent();
    root.add(mesh);
    after += 1;
  }
  return { before, after };
}
