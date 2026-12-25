#!/usr/bin/env node
// Final render.  node tools/final.mjs projects/<name> [--resolution 1080p|4k] [--encoder auto|libx264|h264_nvenc|…] [--name file]
//   --probe  only test which encoders really work on this machine, and how fast they are
import fs from 'node:fs';
import path from 'node:path';
import { args, load, ffmpeg, frameCount, probe, requireApproval, readJson, die, tc, cpus, WORKSPACE } from './lib.mjs';
import { renderBeats } from './render-beats.mjs';
import { mix } from './mix.mjs';
const { pos: [dir], opt } = args();
const QUALITY = { libx264: ['-preset', 'slow', '-crf', '17'], h264_nvenc: ['-preset', 'p6', '-rc', 'vbr', '-cq', '19', '-b:v', '0'],
  h264_videotoolbox: ['-q:v', '70'], h264_qsv: ['-global_quality', '19'], h264_amf: ['-rc', 'cqp', '-qp_i', '19', '-qp_p', '21'] };
async function speeds(size) {
  const r = {};
  for (const e of Object.keys(QUALITY)) { // one by one: they would slow each other down
    const t = Date.now();
    try { await ffmpeg('-f', 'lavfi', '-i', `testsrc2=s=${size}:r=30:d=2`, '-c:v', e, ...QUALITY[e], '-pix_fmt', 'yuv420p', '-f', 'null', '-'); r[e] = Math.round(60000 / (Date.now() - t)); } catch { /* not on this machine */ }
  }
  return r;
}
if (opt.probe) { const s = await speeds(opt.resolution === '4k' ? '3840x2160' : '1920x1080'); console.log(`${cpus()} CPU threads`); for (const [e, f] of Object.entries(s)) console.log(`${e.padEnd(20)} ${f} frames/s`); process.exit(); }
const P = load(dir); for (const s of ['roughcut', 'storyboard', 'edit']) requireApproval(P, s);
if ((readJson(P.p('sound.json'), {}).cues || []).length) requireApproval(P, 'sound');
const open = readJson(P.p('notes.json'), []).filter((n) => !n.done); if (open.length && !opt.force) die(`${open.length} note(s) still open: node tools/approve.mjs ${dir}`);
if ((await renderBeats(P, { dry: true })).key !== readJson(P.p('build/edit.json'), {}).key) die('beats changed after the last preview; render them and let the user approve the edit again');
const { width: W, height: H } = P.cfg, four = opt.resolution === '4k';
if (opt.resolution && !['1080p', '4k'].includes(opt.resolution)) die('--resolution is 1080p or 4k');
let resolution;
if (four && Math.min(W, H) !== 2160) {
  resolution = { '16:9': 'landscape-4k', '9:16': 'portrait-4k', '1:1': 'square-4k' }[[[16, 9], [9, 16], [1, 1]].filter(([a, b]) => W * b === H * a).map((x) => x.join(':'))[0]];
  if (!resolution || Math.min(W, H) !== 1080) die('4k needs a 1080p project in 16:9, 9:16 or 1:1');
  console.log('Graphics are rendered in real 4K; footage in this project is 1080p and is scaled up.');
}
let encoder = opt.encoder || 'auto';
if (encoder === 'auto') { const s = await speeds(four ? '3840x2160' : '1920x1080'); encoder = Object.entries(s).sort((a, b) => b[1] - a[1])[0]?.[0] || die('no working H.264 encoder'); console.log(`Encoder: ${encoder} (${s[encoder]} frames/s)`); }
if (!QUALITY[encoder]) die(`--encoder is one of ${Object.keys(QUALITY).join(', ')}`);
const t0 = Date.now(), { joined } = await renderBeats(P, { quality: 'final', resolution });
await mix(P, null, P.p('build/final.wav'), { audioOnly: true, loudness: -14 });
const name = String(opt.name || P.cfg.name).replace(/[^\w.-]+/g, '-').replace(/\.mp4$/, '');
fs.mkdirSync(path.join(WORKSPACE, 'final'), { recursive: true });
let out = path.join(WORKSPACE, 'final', `${name}.mp4`); for (let v = 2; fs.existsSync(out); v++) out = path.join(WORKSPACE, 'final', `${name}-v${v}.mp4`);
const tmp = P.p('build/final.mp4');
await ffmpeg('-i', joined, '-i', P.p('build/final.wav'), '-map', '0:v', '-map', '1:a', '-c:v', encoder, ...QUALITY[encoder], '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', tmp);
const n = await frameCount(tmp), i = await probe(tmp); if (n !== P.total || !i.audio) die(`final has ${n} frames, expected ${P.total}`);
try { fs.renameSync(tmp, out); } catch { fs.copyFileSync(tmp, out); fs.rmSync(tmp); }
console.log(`${path.relative(process.cwd(), out)}  ${i.width}x${i.height}, ${tc(P.total / P.fps)}, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
