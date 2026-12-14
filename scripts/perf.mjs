// Draw calls and triangles from fixed viewpoints (the GPU-independent half of the frame budget).
// npm run build && node scripts/perf.mjs  — fps here is CPU software rendering, NOT a laptop GPU figure.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort'], { stdio: 'pipe', detached: true });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('4174') && r()));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:4174/?fresh=1&nohelp=1&hour=11&perf=1&fixedres=1');
await page.waitForTimeout(3000);
const views = {
  'porte sud (spawn)': [0, 0, 184, 0, 0.22],
  'pavillon Forge': [-98, 0, 2, Math.PI / 2, 0.22],
  'vue aérienne eVTOL': [0, 90, 230, 0, 0.9],
  'Harat al-Qanat (rue)': [-134, 0, 129, -0.6, 0.15],
};
const out = {};
for (const [name, [x, y, z, yaw, pitch]] of Object.entries(views)) {
  await page.evaluate(([x, y, z]) => window.__madinat.player.pos.set(x, y, z), [x, y, z]);
  await page.waitForTimeout(2200);
  if (process.env.SHOTS) await page.screenshot({ path: `docs/screenshots/perf-${name.replace(/[^a-z]+/gi, '-')}.png` });
  out[name] = await page.evaluate(() => ({ calls: window.__perf.calls, ktri: Math.round(window.__perf.tris / 1000), fpsCPU: window.__perf.fps }));
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
try { process.kill(-server.pid); } catch {}
