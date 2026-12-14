// Contract test: the Agent Office mirror + mapper against a REAL agent-office (no mock), read-only.
//   AGENT_OFFICE_URL=http://127.0.0.1:4600 AGENT_OFFICE_PASSWORD=dev npm run contract:agent-office
import assert from 'node:assert/strict';
import { AgentOfficeMirror } from '../src/server/agentOfficeMirror.ts';

const url = process.env.AGENT_OFFICE_URL ?? 'http://127.0.0.1:4600';
const password = process.env.AGENT_OFFICE_PASSWORD;
assert.ok(password, 'AGENT_OFFICE_PASSWORD missing');
const m = new AgentOfficeMirror(url, password).start();
const t0 = Date.now();
while (!m.live && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 200));
await new Promise((r) => setTimeout(r, 1500));
const s = m.snapshot();
m.stop();
assert.ok(s.live, `not live: ${s.error}`);
assert.ok(s.version, 'welcome carried no version');
assert.ok(s.floors >= 1, 'no floor');
for (const a of s.roster) {
  assert.equal(a.origin, 'agentoffice');
  assert.ok(a.pavilion, `${a.name} has no pavilion`);
}
assert.ok(s.items.every((i) => i.source === 'live' && i.id.startsWith('ao:')));
console.log(`Agent Office ${s.version}: floors=${s.floors} workers=${s.roster.length} items=${s.items.length}`);
console.log('contract OK');
