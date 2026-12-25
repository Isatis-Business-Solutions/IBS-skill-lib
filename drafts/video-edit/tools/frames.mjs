#!/usr/bin/env node
// Contact sheets of the rendered beats, for the checker.  node tools/frames.mjs projects/<name> [beat …] [--count 6]
import fs from 'node:fs';
import { args, load, ffmpeg, pool, die } from './lib.mjs';
const { pos: [dir, ...only], opt } = args(); const P = load(dir), n = Number(opt.count) || 6;
fs.mkdirSync(P.p('build/check'), { recursive: true });
const beats = P.beats.filter((b) => !only.length || only.includes(b.id)), cols = P.cfg.width >= P.cfg.height ? 2 : 3;
await pool(beats, 4, async (b) => {
  const f = P.p('build/clips-preview', `${b.id}.mp4`); if (!fs.existsSync(f)) die(`${b.id} is not rendered`);
  // First and last frame included: that is where entrances and exits go wrong.
  const at = [...new Set(Array.from({ length: n }, (_, i) => Math.round(i * (b.frames - 1) / (n - 1))))];
  await ffmpeg('-i', f, '-vf', `select='${at.map((x) => `eq(n,${x})`).join('+')}',scale=${cols === 2 ? 960 : 540}:-2,tile=${cols}x${Math.ceil(at.length / cols)}:padding=8`, '-fps_mode', 'vfr', '-frames:v', '1', '-q:v', '3', P.p('build/check', `${b.id}.jpg`));
  console.log(`build/check/${b.id}.jpg  ${b.duration.toFixed(1)}s  "${b.text.slice(0, 80)}"  plan: ${b.visual}`);
});
