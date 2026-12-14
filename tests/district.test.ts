import { describe, expect, it } from 'vitest';
import { DISTRICT, HARAT, PLAZA, buildDistrict } from '../src/domain/district';
import { VILLA_ANGLES, polar, walkable } from '../src/domain/layout';
import { insideObb } from '../src/domain/layout';

describe('Harat al-Qanat (dense district from the kit)', () => {
  it('is deterministic and dense: dozens of lots, hundreds of kit pieces, every kind used', () => {
    expect(JSON.stringify(buildDistrict())).toBe(JSON.stringify(HARAT));
    expect(HARAT.lots.length).toBeGreaterThan(30);
    expect(HARAT.pieces.length).toBeGreaterThan(150);
    const kinds = new Set(HARAT.pieces.map((p) => p.kind));
    for (const k of ['wall', 'arch', 'mashrabiya', 'awning', 'stall', 'windcatcher', 'roofGarden', 'solarCanopy', 'lantern', 'planter', 'fountain']) expect(kinds.has(k as never)).toBe(true);
  });
  it('keeps its streets and plaza walkable and its buildings solid', () => {
    expect(walkable(polar(DISTRICT.mainAngle, 182))).toBe(true); // main street
    expect(walkable(polar(215, DISTRICT.ringR))).toBe(true); // ring street
    expect(walkable({ x: PLAZA.x + 5, z: PLAZA.z })).toBe(true); // plaza
    expect(walkable(PLAZA)).toBe(false); // the fountain
    const lot = HARAT.lots[0];
    expect(walkable(lot)).toBe(false);
  });
  it('crowd paths never run through a building', () => {
    for (const path of HARAT.paths) for (const q of path) for (const lot of HARAT.lots.slice(0, -1)) expect(insideObb(q, lot, 0)).toBe(false);
  });
  it('replaced the villas of its wedge', () => {
    expect(VILLA_ANGLES.some((a) => a > 203 && a < 247)).toBe(false);
  });
});
