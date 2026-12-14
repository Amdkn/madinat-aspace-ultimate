// L0 — Harat al-Qanat, the first dense district (Art Bible prompt 19: "a modular city kit, not whole buildings").
// A pure, deterministic layout in the south-west periphery: a main street continuing the 225° crown avenue, a
// ring street, a fountain plaza at their crossing, and narrow lots filled with kit pieces: wall modules floor by
// floor, arched doors, mashrabiya screens, awnings and market stalls on the busy streets, windcatchers, roof
// gardens and solar canopies on top, lanterns along the streets. The renderer instances each piece kind; the
// player collides with each lot; the crowd walks the street loops.

import { polar, registerDistrictLots, type Obb, type Vec2 } from './layout';

export type PieceKind =
  | 'wall'
  | 'arch'
  | 'mashrabiya'
  | 'awning'
  | 'stall'
  | 'windcatcher'
  | 'roofGarden'
  | 'solarCanopy'
  | 'lantern'
  | 'planter'
  | 'fountain'
  | 'window';

export interface Piece {
  kind: PieceKind;
  x: number;
  y: number;
  z: number;
  /** three.js rotation.y; local +x points away from the city centre (radial), local z runs along the street. */
  rot: number;
  /** Scale along local x / y / z (wall modules stretch to their lot). */
  sx: number;
  sy: number;
  sz: number;
}

export const DISTRICT = {
  name: 'Harat al-Qanat',
  a0: 207,
  a1: 243,
  mainAngle: 225,
  mainHalfDeg: 1.9,
  ringR: 197,
  ringHalf: 3.2,
  plazaR: 10,
  floorH: 3.2,
  radialBins: [
    [179, 186.5],
    [186.5, 193.6],
    [200.4, 207.2],
    [207.2, 214],
  ] as const,
  angleStep: 3,
} as const;

export const PLAZA: Vec2 = polar(DISTRICT.mainAngle, DISTRICT.ringR);

function hash(i: number, j: number, k = 0): number {
  let h = (i * 374761393 + j * 668265263 + k * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const rad = (d: number) => (d * Math.PI) / 180;

export interface DistrictLayout {
  pieces: Piece[];
  lots: Obb[];
  /** Closed polylines the crowd walks along (streets and plaza). */
  paths: Vec2[][];
}

function inStreet(aDeg: number, r: number): boolean {
  const p = polar(aDeg, r);
  return Math.abs(aDeg - DISTRICT.mainAngle) < DISTRICT.mainHalfDeg + 0.6 || Math.abs(r - DISTRICT.ringR) < DISTRICT.ringHalf || Math.hypot(p.x - PLAZA.x, p.z - PLAZA.z) < DISTRICT.plazaR + 2;
}

export function buildDistrict(): DistrictLayout {
  const pieces: Piece[] = [];
  const lots: Obb[] = [];
  const push = (kind: PieceKind, aDeg: number, r: number, y: number, sx = 1, sy = 1, sz = 1, turn = 0) => {
    const p = polar(aDeg, r);
    pieces.push({ kind, x: p.x, y, z: p.z, rot: rad(aDeg) + turn, sx, sy, sz });
  };
  let li = 0;
  for (let a = DISTRICT.a0 + DISTRICT.angleStep / 2; a < DISTRICT.a1; a += DISTRICT.angleStep) {
    for (let bi = 0; bi < DISTRICT.radialBins.length; bi++) {
      const [r0, r1] = DISTRICT.radialBins[bi];
      const r = (r0 + r1) / 2;
      if (inStreet(a, r)) continue;
      li++;
      const depth = r1 - r0 - 0.6;
      const width = r * rad(DISTRICT.angleStep) - 0.5;
      const floors = 1 + Math.floor(hash(li, bi) * 3);
      lots.push({ ...polar(a, r), hw: depth / 2, hd: width / 2, rot: rad(a) });
      for (let f = 0; f < floors; f++) push('wall', a, r, f * DISTRICT.floorH + DISTRICT.floorH / 2, depth, DISTRICT.floorH, width);
      // Window bands, lit at night, on every floor of the back facade (the one not on the ring street)
      // and on the flank that faces the main street.
      const backR = bi <= 1 ? r0 + 0.2 : r1 - 0.2;
      for (let f = 0; f < floors; f++) push('window', a, backR, f * DISTRICT.floorH + 1.6, 1, 1, Math.min(4, width * 0.55));
      const nearMain = Math.abs(a - DISTRICT.mainAngle) < DISTRICT.angleStep * 1.8;
      const flank = a < DISTRICT.mainAngle ? 1 : -1;
      if (nearMain) for (let f = 1; f < floors; f++) push('window', a + flank * (DISTRICT.angleStep / 2 - 0.1), r, f * DISTRICT.floorH + 1.6, 1, 1, Math.min(3, depth * 0.5), Math.PI / 2);
      // The face that looks onto the ring street (inner lots face out, outer lots face in).
      const facesRing = bi === 1 || bi === 2;
      const faceSign = bi <= 1 ? 1 : -1; // +1: facade on the lot's outer side (towards larger r)
      const faceR = faceSign > 0 ? r1 - 0.25 : r0 + 0.25;
      if (facesRing) {
        push('arch', a, faceR, 0, 1, 1, 1, faceSign > 0 ? 0 : Math.PI);
        for (let f = 1; f < floors; f++) push('mashrabiya', a, faceR, f * DISTRICT.floorH + 1.6, 1, 1, 1, faceSign > 0 ? 0 : Math.PI);
        if (hash(li, 7) > 0.45) {
          const sr = faceR + faceSign * 1.6;
          push('awning', a, faceR + faceSign * 0.9, 2.6, 1, 1, Math.min(1.2, width / 3.4), faceSign > 0 ? 0 : Math.PI);
          push('stall', a, sr, 0, 1, 1, 1, faceSign > 0 ? 0 : Math.PI);
        }
      }
      // Lots along the main street get an awning on that side too.
      const toMain = a < DISTRICT.mainAngle ? 1 : -1;
      if (Math.abs(a - DISTRICT.mainAngle) < DISTRICT.angleStep * 1.8) push('arch', a + toMain * (DISTRICT.angleStep / 2 - 0.1), r, 0, 1, 1, 1, toMain > 0 ? -Math.PI / 2 : Math.PI / 2);
      if (Math.abs(a - DISTRICT.mainAngle) < DISTRICT.angleStep * 1.8) push('awning', a + toMain * (DISTRICT.angleStep / 2 - 0.25), r, 2.6, Math.min(1.4, depth / 3), 1, 1, Math.PI / 2);
      // Roofs: windcatcher, garden or solar canopy.
      const roofY = floors * DISTRICT.floorH;
      const roll = hash(li, 3);
      if (roll < 0.33) push('windcatcher', a, r, roofY);
      else if (roll < 0.7) push('roofGarden', a, r, roofY, depth * 0.85, 1, width * 0.85);
      else push('solarCanopy', a, r, roofY, depth * 0.8, 1, width * 0.8);
    }
  }
  // Street furniture: lanterns on both sides of the streets, planters along the ring, the fountain in the plaza.
  for (let r = 180; r <= 214; r += 6) {
    if (Math.abs(r - DISTRICT.ringR) < DISTRICT.plazaR) continue;
    for (const side of [-1, 1]) push('lantern', DISTRICT.mainAngle + side * (DISTRICT.mainHalfDeg + 0.3), r, 0);
  }
  for (let a = DISTRICT.a0 + 2; a < DISTRICT.a1; a += 4) {
    const p = polar(a, DISTRICT.ringR);
    if (Math.hypot(p.x - PLAZA.x, p.z - PLAZA.z) < DISTRICT.plazaR + 1) continue;
    push('lantern', a, DISTRICT.ringR + DISTRICT.ringHalf - 0.3, 0);
    push('planter', a + 2, DISTRICT.ringR - DISTRICT.ringHalf + 0.6, 0);
  }
  push('fountain', DISTRICT.mainAngle, DISTRICT.ringR, 0);
  lots.push({ ...PLAZA, hw: 2.4, hd: 2.4, rot: 0 }); // the fountain basin

  const ring: Vec2[] = [];
  for (let a = DISTRICT.a0 + 1; a <= DISTRICT.a1 - 1; a += 1) ring.push(polar(a, DISTRICT.ringR + 1.2));
  for (let a = DISTRICT.a1 - 1; a >= DISTRICT.a0 + 1; a -= 1) ring.push(polar(a, DISTRICT.ringR - 1.2));
  const main: Vec2[] = [];
  for (let r = 176; r <= 216; r += 2) main.push(polar(DISTRICT.mainAngle - 0.7, r));
  for (let r = 216; r >= 176; r -= 2) main.push(polar(DISTRICT.mainAngle + 0.7, r));
  const plaza: Vec2[] = [];
  for (let k = 0; k < 24; k++) plaza.push({ x: PLAZA.x + Math.cos((k / 24) * Math.PI * 2) * 6.5, z: PLAZA.z + Math.sin((k / 24) * Math.PI * 2) * 6.5 });
  return { pieces, lots, paths: [ring, main, plaza] };
}

/** Computed once: the district never changes at runtime. */
export const HARAT = buildDistrict();
registerDistrictLots(HARAT.lots);
