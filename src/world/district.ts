// L2 — Harat al-Qanat rendered from the modular kit (Art Bible prompt 19). Each kit piece is a few parts; each part
// is ONE InstancedMesh over every piece of that kind, so the district costs ~25 draws however dense it gets.
// The crowd walks the street loops of the domain layout and stops at market stalls.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HARAT, type Piece, type PieceKind } from '../domain/district';
import type { Vec2 } from '../domain/layout';
import { MATERIALS } from './city';

const WALL_TINTS = ['#efe6d0', '#e8dcc0', '#f3ead6', '#e2cfa8', '#ead9b8', '#f5efe2', '#dcc6a0'];

type Part = { geo: THREE.BufferGeometry; mat: THREE.Material; cast?: boolean; colored?: boolean };

const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) => g.rotateY(ry).translate(x, y, z);
const merge = (...gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;

export class District {
  readonly group = new THREE.Group();
  private crowdBody: THREE.InstancedMesh;
  private crowdHead: THREE.InstancedMesh;
  private walkers: { path: number; s: number; speed: number; pause: number; dir: 1 | -1 }[] = [];
  private tmp = new THREE.Object3D();
  private lengths: number[];

  constructor(nightMaterials: THREE.MeshStandardMaterial[]) {
    const glow = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc061', emissiveIntensity: 0.1 });
    const lattice = new THREE.MeshStandardMaterial({ color: '#c9a34e', metalness: 0.6, roughness: 0.4, emissive: '#ffb347', emissiveIntensity: 0.05 });
    nightMaterials.push(glow, lattice);
    const fabric = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    const goods = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 });

    const KIT: Record<PieceKind, Part[]> = {
      // Unit cube stretched per lot and floor.
      wall: [{ geo: new THREE.BoxGeometry(1, 1, 1), mat: wallMat, cast: true, colored: true }],
      window: [{ geo: at(new THREE.BoxGeometry(0.1, 0.9, 1), 0, 0, 0), mat: glow }],
      arch: [
        { geo: merge(at(new THREE.BoxGeometry(0.35, 2.4, 0.5), 0, 1.2, -0.9), at(new THREE.BoxGeometry(0.35, 2.4, 0.5), 0, 1.2, 0.9), at(new THREE.TorusGeometry(0.9, 0.2, 6, 14, Math.PI).rotateY(Math.PI / 2), 0, 2.4, 0)), mat: MATERIALS.limestone },
        { geo: at(new THREE.BoxGeometry(0.08, 2.9, 1.5), -0.1, 1.45, 0), mat: MATERIALS.obsidian },
      ],
      mashrabiya: [{ geo: new THREE.BoxGeometry(0.12, 1.7, 1.5), mat: lattice }],
      awning: [{ geo: at(new THREE.BoxGeometry(1.9, 0.06, 3.2).rotateZ(-0.3), 0.9, 0, 0), mat: fabric, colored: true }],
      stall: [
        { geo: at(new THREE.BoxGeometry(1.0, 0.9, 2.2), 0, 0.45, 0), mat: MATERIALS.oak, cast: true },
        { geo: merge(at(new THREE.BoxGeometry(0.35, 0.3, 0.35), 0, 1.05, -0.6), at(new THREE.SphereGeometry(0.2, 8, 6), 0, 1.1, 0), at(new THREE.BoxGeometry(0.3, 0.25, 0.4), 0, 1.03, 0.6)), mat: goods, colored: true },
      ],
      windcatcher: [
        { geo: at(new THREE.BoxGeometry(1.4, 3.4, 1.4), 0, 1.7, 0), mat: MATERIALS.limestone, cast: true },
        { geo: at(new THREE.BoxGeometry(1.7, 0.35, 1.7), 0, 3.5, 0), mat: MATERIALS.gold },
      ],
      roofGarden: [{ geo: at(new THREE.BoxGeometry(1, 0.45, 1), 0, 0.22, 0), mat: MATERIALS.olive }],
      solarCanopy: [
        { geo: at(new THREE.BoxGeometry(1, 0.08, 1).rotateZ(-0.18), 0, 1.4, 0), mat: MATERIALS.solar },
        { geo: at(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), 0, 0.7, 0), mat: MATERIALS.oak },
      ],
      lantern: [
        { geo: at(new THREE.CylinderGeometry(0.06, 0.08, 3, 6), 0, 1.5, 0), mat: MATERIALS.obsidian },
        { geo: at(new THREE.OctahedronGeometry(0.28), 0, 3.15, 0), mat: glow },
      ],
      planter: [
        { geo: at(new THREE.CylinderGeometry(0.55, 0.45, 0.6, 10), 0, 0.3, 0), mat: MATERIALS.limestone },
        { geo: at(new THREE.IcosahedronGeometry(0.6, 0), 0, 1.0, 0), mat: MATERIALS.olive },
      ],
      fountain: [
        { geo: at(new THREE.CylinderGeometry(2.4, 2.7, 0.7, 12), 0, 0.35, 0), mat: MATERIALS.limestone },
        { geo: at(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 12), 0, 0.72, 0), mat: MATERIALS.water },
        { geo: at(new THREE.CylinderGeometry(0.25, 0.4, 1.6, 8), 0, 1.4, 0), mat: MATERIALS.limestone },
      ],
    };

    const byKind = new Map<PieceKind, Piece[]>();
    for (const p of HARAT.pieces) (byKind.get(p.kind) ?? byKind.set(p.kind, []).get(p.kind)!).push(p);
    const palette = ['#c75c3a', '#2f6f8f', '#d9a441', '#5f8f4e', '#8b5cf6', '#e8dfc8', '#b4432f'];
    for (const [kind, list] of byKind) {
      for (const part of KIT[kind]) {
        const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
        list.forEach((p, i) => {
          this.tmp.position.set(p.x, p.y, p.z);
          this.tmp.rotation.set(0, p.rot, 0);
          this.tmp.scale.set(p.sx, p.sy, p.sz);
          this.tmp.updateMatrix();
          im.setMatrixAt(i, this.tmp.matrix);
          if (part.colored) im.setColorAt(i, new THREE.Color((kind === 'wall' ? WALL_TINTS : palette)[(i * 5 + kind.length) % (kind === 'wall' ? WALL_TINTS.length : palette.length)]));
        });
        im.castShadow = Boolean(part.cast);
        im.receiveShadow = true;
        im.computeBoundingSphere();
        this.group.add(im);
      }
    }
    // Street paving under the district.
    const paving = new THREE.Mesh(new THREE.RingGeometry(176, 216, 48, 1, (204 * Math.PI) / 180, (42 * Math.PI) / 180).rotateX(-Math.PI / 2), MATERIALS.path);
    paving.position.y = 0.06;
    paving.receiveShadow = true;
    this.group.add(paving);

    // Crowd: 70 passers-by, clothes in the district palette.
    const N = 70;
    this.crowdBody = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.25, 0.85, 4, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    this.crowdHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.6 }), N);
    this.crowdBody.castShadow = true;
    const skins = ['#5b3a26', '#8d5a3b', '#c58c5c', '#3d2618', '#e0b48a'];
    this.lengths = HARAT.paths.map((p) => p.reduce((acc, q, i) => acc + Math.hypot(q.x - p[(i + 1) % p.length].x, q.z - p[(i + 1) % p.length].z), 0));
    for (let i = 0; i < N; i++) {
      const path = i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2;
      // Golden-ratio phases: no two walkers share a position and speed (that z-fought into stripes).
      this.walkers.push({ path, s: ((i * 0.6180339887) % 1) * this.lengths[path], speed: 0.9 + ((i * 0.7548776662) % 1) * 0.9, pause: 0, dir: i % 2 ? 1 : -1 });
      this.crowdBody.setColorAt(i, new THREE.Color(palette[(i * 3) % palette.length]));
      this.crowdHead.setColorAt(i, new THREE.Color(skins[i % skins.length]));
    }
    this.group.add(this.crowdBody, this.crowdHead);
  }

  private pointAt(path: Vec2[], s: number): { x: number; z: number; yaw: number } {
    let d = s;
    for (let i = 0; i < path.length; i++) {
      const a = path[i];
      const b = path[(i + 1) % path.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (d <= len) {
        const t = len ? d / len : 0;
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
      }
      d -= len;
    }
    return { x: path[0].x, z: path[0].z, yaw: 0 };
  }

  update(dt: number, time: number, night: number): void {
    // Fewer people out late: a third of the crowd stays visible at night.
    const visible = Math.round(this.walkers.length * (1 - night * 0.65));
    this.crowdBody.count = this.crowdHead.count = visible;
    for (let i = 0; i < visible; i++) {
      const w = this.walkers[i];
      const L = this.lengths[w.path];
      if (w.pause > 0) w.pause -= dt;
      else {
        w.s = (w.s + w.dir * w.speed * dt + L) % L;
        // Shoppers on the ring street stop now and then, as at a stall.
        if (w.path === 0 && Math.sin(time * 0.37 + i * 1.7) > 0.995) w.pause = 3 + (i % 4);
      }
      const p = this.pointAt(HARAT.paths[w.path], w.s);
      const moving = w.pause <= 0;
      const bob = moving ? Math.abs(Math.sin(time * 8 + i)) * 0.06 : 0;
      this.tmp.position.set(p.x, 0.72 + bob, p.z);
      this.tmp.rotation.set(0, p.yaw + (w.dir < 0 ? Math.PI : 0), 0);
      this.tmp.scale.setScalar(0.92 + (i % 5) * 0.03);
      this.tmp.updateMatrix();
      this.crowdBody.setMatrixAt(i, this.tmp.matrix);
      this.tmp.position.y = 1.47 + bob;
      this.tmp.updateMatrix();
      this.crowdHead.setMatrixAt(i, this.tmp.matrix);
    }
    this.crowdBody.instanceMatrix.needsUpdate = this.crowdHead.instanceMatrix.needsUpdate = true;
  }
}
