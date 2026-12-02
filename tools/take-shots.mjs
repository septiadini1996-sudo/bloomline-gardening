// Photograph the four dossier frames with headless Chrome: each frame is the
// game's own code rendering a staged scene (?shot=...), captured at 1280x800,
// then encoded as a JPEG small enough for the 256 KiB screenshot cap.
// Usage: node tools/take-shots.mjs
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const chrome = process.env.CHROME ?? '/opt/meta-chromium/chrome';
const port = 8123;
const shots = [
  { name: '1-day.jpg', query: '?shot=day&seed=2' },
  { name: '2-night.jpg', query: '?shot=night&seed=2' },
  { name: '3-ledger.jpg', query: '?shot=ledger&seed=2' },
  { name: '4-fair.jpg', query: '?shot=fair&seed=2' },
];

const server = spawn('node', [join(repo, 'serve.ts')], {
  env: { ...process.env, PORT: String(port) },
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 900));
mkdirSync(join(repo, 'screenshots'), { recursive: true });
try {
  for (const shot of shots) {
    const png = join(repo, 'screenshots', `.tmp-${shot.name}.png`);
    execFileSync(chrome, [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=1280,800', '--force-device-scale-factor=1',
      '--virtual-time-budget=20000',
      `--screenshot=${png}`,
      `http://localhost:${port}/${shot.query}`,
    ], { stdio: 'pipe', timeout: 60000 });
    const jpg = join(repo, 'screenshots', shot.name);
    execFileSync('python3', ['-c', `
from PIL import Image
import sys
im = Image.open(${JSON.stringify(png)}).convert('RGB')
for q in (90, 86, 82, 78, 72, 66):
    im.save(${JSON.stringify(jpg)}, 'JPEG', quality=q)
    import os
    if os.path.getsize(${JSON.stringify(jpg)}) <= 250000:
        break
print('jpeg quality', q)
`], { stdio: 'inherit' });
    rmSync(png);
    console.log(`${shot.name}: ${statSync(jpg).size} bytes`);
  }
} finally {
  server.kill();
}
