// Character chain, last step (L4 runtime): Noor, the B3 technician, loaded from the exported GLB file
// (public/models/b3-technician.glb), animated with her own clips. Her day: walk from the Royal South Gate along the
// periphery and up Harat al-Qanat's main street to the fountain, check her wrist terminal there, rest, walk back.
// She waves at the player who comes close.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DISTRICT } from '../domain/district';
import { polar, type Vec2 } from '../domain/layout';

type Clip = 'Idle' | 'Walk' | 'Work' | 'Wave';

const ROUTE: Vec2[] = [
  { x: -5, z: 175 }, // across the avenue from the parked supercar
  ...[262, 254, 246, 238, 231].map((a) => polar(a, 176.5)),
  polar(DISTRICT.mainAngle, 176.5),
  polar(DISTRICT.mainAngle - 0.4, 185),
  polar(DISTRICT.mainAngle - 0.4, DISTRICT.ringR - 6.5),
];

export class Noor {
  readonly group = new THREE.Group();
  loaded = false;
  error: string | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<Clip, THREE.AnimationAction>();
  private current: Clip | null = null;
  private leg = 0;
  private dir: 1 | -1 = 1;
  private t = 0;
  private hold = 0;
  private holdClip: Clip = 'Idle';
  readonly pos = new THREE.Vector3(ROUTE[0].x, 0, ROUTE[0].z);

  constructor(url = 'models/b3-technician.glb', fallback = 'models/b3-technician.gltf.json') {
    this.load(url, fallback);
    this.group.position.copy(this.pos);
  }

  private load(url: string, fallback: string | null): void {
    new GLTFLoader().load(
      url,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.castShadow = true;
            o.frustumCulled = false; // skinned bounds do not follow the animation
          }
        });
        this.group.add(root);
        this.mixer = new THREE.AnimationMixer(root);
        for (const clip of gltf.animations) this.actions.set(clip.name as Clip, this.mixer.clipAction(clip));
        this.play('Walk');
        this.loaded = true;
      },
      undefined,
      (e) => {
        // Some hosts do not serve .glb: the same asset also ships as glTF JSON.
        if (fallback) this.load(fallback, null);
        else this.error = String((e as Error)?.message ?? e);
      },
    );
  }

  get clip(): Clip | null {
    return this.current;
  }

  private play(name: Clip): void {
    if (this.current === name) return;
    const next = this.actions.get(name);
    if (!next) return;
    next.reset().play();
    const prev = this.current ? this.actions.get(this.current) : null;
    if (prev) next.crossFadeFrom(prev, 0.35, false);
    this.current = name;
  }

  update(dt: number, player: THREE.Vector3): void {
    if (!this.mixer) return;
    this.mixer.update(dt);
    const near = player.distanceTo(this.pos) < 6;
    if (near) {
      // Turn to the player and wave.
      this.group.rotation.y = Math.atan2(player.x - this.pos.x, player.z - this.pos.z);
      this.play('Wave');
      return;
    }
    if (this.hold > 0) {
      this.hold -= dt;
      this.play(this.holdClip);
      if (this.hold <= 0 && this.holdClip === 'Work') {
        this.holdClip = 'Idle';
        this.hold = 3;
      }
      return;
    }
    const a = ROUTE[this.leg];
    const b = ROUTE[this.leg + this.dir];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    this.t += (1.25 * dt) / Math.max(0.01, len);
    if (this.t >= 1) {
      this.t = 0;
      this.leg += this.dir;
      const end = this.leg + this.dir;
      if (end < 0 || end >= ROUTE.length) {
        this.dir = this.dir > 0 ? -1 : 1;
        // At the fountain she works on her terminal; at the gate she rests.
        this.holdClip = this.dir < 0 ? 'Work' : 'Idle';
        this.hold = this.dir < 0 ? 8 : 4;
      }
      return;
    }
    this.pos.set(a.x + (b.x - a.x) * this.t, 0, a.z + (b.z - a.z) * this.t);
    this.group.position.copy(this.pos);
    this.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    this.play('Walk');
  }
}
