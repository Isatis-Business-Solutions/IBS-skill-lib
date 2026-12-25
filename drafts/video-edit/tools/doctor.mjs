#!/usr/bin/env node
// Checks every tool the workflow needs and prints how to get what is missing.  node tools/doctor.mjs
import fs from 'node:fs';
import path from 'node:path';
import { run, PYTHON, TOOLS, cpus, playwright } from './lib.mjs';
const rows = []; let bad = 0;
const check = async (name, why, fix, fn) => {
  try { rows.push(['ok', name, String(await fn()).split('\n')[0].slice(0, 60)]); }
  catch { bad++; rows.push(['MISSING', name, `${why}. Install: ${fix}`]); }
};
await check('Node 22.19+', 'runs the tools', 'https://nodejs.org', () => {
  const [a, b] = process.versions.node.split('.').map(Number);
  if (a < 22 || (a === 22 && b < 19)) throw 0; return process.version;
});
for (const b of ['ffmpeg', 'ffprobe']) await check(b, 'cuts, joins and encodes',
  { darwin: 'brew install ffmpeg', win32: 'winget install Gyan.FFmpeg' }[process.platform] || 'sudo apt install ffmpeg', () => run(b, ['-version']));
await check('faster-whisper', 'transcript with a time per word',
  `python3 -m venv tools/.venv && tools/.venv/${process.platform === 'win32' ? 'Scripts' : 'bin'}/pip install -r tools/requirements.txt`,
  () => run(PYTHON, ['-c', 'import faster_whisper, numpy; print(faster_whisper.__version__)']));
await check('HyperFrames', 'motion graphics from HTML', '(cd tools && npm install)', () => {
  const f = path.join(TOOLS, 'node_modules/hyperframes/package.json'); return JSON.parse(fs.readFileSync(f)).version;
});
await check('GSAP', 'animation library for the beats', '(cd tools && npm install)',
  () => JSON.parse(fs.readFileSync(path.join(TOOLS, 'node_modules/gsap/package.json'))).version);
await check('Playwright + Chromium', 'storyboard stills and checks', '(cd tools && npm install && npx playwright install chromium)', async () => {
  const b = await (await playwright()).chromium.launch(); const v = b.version(); await b.close(); return `Chromium ${v}`;
});
for (const r of rows) console.log(r[0].padEnd(8), r[1].padEnd(22), r[2]);
console.log(`\n${cpus()} CPU threads. ${bad ? `${bad} missing.` : 'Everything is there.'}`);
process.exit(bad ? 1 : 0);
