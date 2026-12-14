import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildB3Technician } from '../src/characters/b3Technician';
import { walkable } from '../src/domain/layout';
import '../src/domain/district';

/** Reads the JSON chunk of a GLB (header 12 bytes, then [length, type, data] chunks). */
function glbJson(path: string) {
  const b = readFileSync(path);
  expect(b.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  expect(b.readUInt32LE(4)).toBe(2);
  const len = b.readUInt32LE(12);
  expect(b.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  return JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
}

describe('character chain: image → model → rig → motion → GLB', () => {
  it('builds one skinned mesh on an 18-bone humanoid skeleton with four clips', () => {
    const { root, clips } = buildB3Technician();
    let skinned = 0;
    root.traverse((o) => {
      if ((o as { isSkinnedMesh?: boolean }).isSkinnedMesh) skinned++;
    });
    expect(skinned).toBe(1);
    expect(clips.map((c) => c.name)).toEqual(['Idle', 'Walk', 'Work', 'Wave']);
    for (const c of clips) expect(c.validate()).toBe(true);
  });
  it('ships as a valid GLB with its skin and animations (the file the game loads)', () => {
    const j = glbJson('public/models/b3-technician.glb');
    expect(j.skins).toHaveLength(1);
    expect(j.skins[0].joints).toHaveLength(18);
    expect(j.animations.map((a: { name: string }) => a.name)).toEqual(['Idle', 'Walk', 'Work', 'Wave']);
    expect(j.nodes.some((n: { name?: string }) => n.name === 'Hips')).toBe(true);
    expect(readFileSync('public/models/b3-technician.glb').length).toBeLessThan(400 * 1024);
  });
  it('walks only where people can walk (her route from the South Gate to the fountain)', async () => {
    const { polar } = await import('../src/domain/layout');
    const { DISTRICT } = await import('../src/domain/district');
    const route = [{ x: -5, z: 175 }, ...[262, 254, 246, 238, 231].map((a) => polar(a, 176.5)), polar(DISTRICT.mainAngle, 176.5), polar(DISTRICT.mainAngle - 0.4, 185), polar(DISTRICT.mainAngle - 0.4, DISTRICT.ringR - 6.5)];
    for (let i = 0; i < route.length - 1; i++)
      for (let t = 0; t <= 1; t += 0.05) expect(walkable({ x: route[i].x + (route[i + 1].x - route[i].x) * t, z: route[i].z + (route[i + 1].z - route[i].z) * t })).toBe(true);
  });
});
