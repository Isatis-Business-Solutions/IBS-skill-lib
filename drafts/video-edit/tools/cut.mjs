#!/usr/bin/env node
// Applies cut.json: build/cut.mp4 (picture) and build/cut.wav (sound), equal to the frame.  node tools/cut.mjs projects/<name>
import fs from 'node:fs';
import { args, load, ffmpeg, frameCount, cutFrames, hash, readJson, writeJson, die, tc } from './lib.mjs';

export async function makeCut(P) {
  const { segs, fps } = P, total = cutFrames(segs);
  if (!total) die('nothing is kept in cut.json');
  const st = fs.statSync(P.p('source.mp4')), key = hash(segs, st.size, st.mtimeMs);
  if (readJson(P.p('build/cut.json'), {}).key === key && fs.existsSync(P.p('build/cut.mp4'))) return total;
  const pick = segs.map((s) => `between(n,${s.from},${s.to - 1})`).join('+');
  fs.writeFileSync(P.p('build/cut.filter'), `select='${pick}',setpts=N/${fps}/TB`);
  await ffmpeg('-i', P.p('source.mp4'), '-an', '-filter_script:v', P.p('build/cut.filter'), '-r', String(fps), '-c:v', 'libx264',
    '-preset', 'veryfast', '-crf', '16', '-g', String(Math.ceil(fps / 2)), '-pix_fmt', 'yuv420p', P.p('build/cut.mp4'));
  // Sound is cut on the sample, with 4 ms fades so a cut never clicks.
  const src = fs.openSync(P.p('build/source.wav'), 'r'), out = fs.openSync(P.p('build/cut.raw'), 'w');
  const head = Buffer.alloc(4096); fs.readSync(src, head, 0, 4096, 0);
  const data = head.indexOf('data') + 8, spf = 48000 / fps, fade = 192;
  for (const s of segs) {
    const n = Math.round(s.to * spf) - Math.round(s.from * spf), buf = Buffer.alloc(n * 4);
    fs.readSync(src, buf, 0, buf.length, data + Math.round(s.from * spf) * 4);
    for (let i = 0; i < Math.min(fade, n >> 1); i++) for (const c of [0, 2]) for (const o of [i * 4 + c, (n - 1 - i) * 4 + c])
      buf.writeInt16LE(Math.round(buf.readInt16LE(o) * i / fade), o);
    fs.writeSync(out, buf);
  }
  fs.closeSync(src); fs.closeSync(out);
  await ffmpeg('-f', 's16le', '-ar', '48000', '-ac', '2', '-i', P.p('build/cut.raw'), P.p('build/cut.wav'));
  fs.rmSync(P.p('build/cut.raw'));
  const n = await frameCount(P.p('build/cut.mp4'));
  if (n !== total) die(`the cut has ${n} frames, expected ${total}; is a segment past the end of source.mp4?`);
  writeJson(P.p('build/cut.json'), { key, frames: total });
  return total;
}
if (import.meta.filename === process.argv[1]) {
  const P = load(args().pos[0]); const n = await makeCut(P);
  console.log(`build/cut.mp4: ${tc(n / P.fps)}, ${P.segs.length} segments`);
}
