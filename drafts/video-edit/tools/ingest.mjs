#!/usr/bin/env node
// Raw footage → one steady source file for a project.
//   node tools/ingest.mjs projects/<name> raw/a.mp4 [raw/b.mp4 …] [--audio raw/mic.wav [--offset s]]
//        [--size 1920x1080] [--fps 30] [--fit crop|pad]
// Several clips are joined in the given order. --audio replaces the camera sound; without --offset it is synced.
import fs from 'node:fs';
import path from 'node:path';
import { args, die, ffmpeg, probe, run, writeJson, readJson, PYTHON, TOOLS, tc } from './lib.mjs';
const { pos: [dir, ...files], opt } = args();
if (!dir || !files.length) die('usage: ingest.mjs projects/<name> raw/clip.mp4 …');
files.forEach((f) => fs.existsSync(f) || die(`${f} does not exist`));
if (opt.audio && files.length > 1) die('--audio works with one video file; sync and ingest the clips one by one');
const root = path.resolve(dir), p = (...x) => path.join(root, ...x);
if (fs.existsSync(p('cut.json')) && !opt.force) die('this project already has a cut; new footage changes every time in it. Use a new project, or --force');
fs.mkdirSync(p('build'), { recursive: true });
const info = await Promise.all(files.map(probe));
info.forEach((i, k) => i.video || die(`${files[k]} has no video`));
const known = [24, 25, 30, 50, 60];
const fps = Number(opt.fps) || known.reduce((a, b) => Math.abs(b - info[0].fps) < Math.abs(a - info[0].fps) ? b : a);
if (!Number.isInteger(fps)) die('--fps must be a whole number');
let [W, H] = opt.size ? String(opt.size).split('x').map(Number) : [info[0].width, info[0].height];
if (!(W > 0 && H > 0)) die('--size looks like 1920x1080');
W -= W % 2; H -= H % 2;
let offset = Number(opt.offset);
if (opt.audio && opt.offset === undefined) {
  const r = JSON.parse(await run(PYTHON, [path.join(TOOLS, 'sync.py'), files[0], opt.audio]));
  if (r.confidence < 3) die(`could not sync the microphone with certainty (score ${r.confidence}). Find the clap and pass --offset <seconds>`);
  offset = r.offset; console.log(`Microphone synced: offset ${offset}s (score ${r.confidence})`);
}
const fit = opt.fit === 'pad'
  ? `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:-1:-1`
  : `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`;
const inputs = [], graph = [];
files.forEach((f, i) => {
  inputs.push('-i', f);
  graph.push(`[${i}:v:0]${fit},setsar=1,fps=${fps},format=yuv420p[v${i}]`);
  const d = info[i].duration;
  if (!opt.audio) graph.push(info[i].audio
    ? `[${i}:a:0]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,apad,atrim=0:${d}[a${i}]`
    : `anullsrc=r=48000:cl=stereo,atrim=0:${d}[a${i}]`);
});
if (opt.audio) {
  inputs.push('-i', opt.audio);
  // offset > 0: the microphone started that much later than the camera
  const shift = offset >= 0 ? `adelay=${Math.round(offset * 1000)}:all=1` : `atrim=start=${-offset},asetpts=PTS-STARTPTS`;
  graph.push(`[1:a:0]aresample=48000,aformat=channel_layouts=stereo,${shift},apad,atrim=0:${info[0].duration}[a0]`);
}
graph.push(files.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${files.length}:v=1:a=1[v][a]`);
console.log(`Making source.mp4 (${W}x${H}, ${fps} fps) …`);
// A keyframe twice a second keeps scrubbing in the player quick.
await ffmpeg(inputs, '-filter_complex', graph.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast',
  '-crf', '16', '-g', String(Math.ceil(fps / 2)), '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', p('source.mp4'));
await ffmpeg('-i', p('source.mp4'), '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', p('build/source.wav'));
// Loudness per 10 ms, for the waveform in the player.
const pcm = await new Promise((ok) => { const chunks = []; fs.createReadStream(p('build/source.wav'), { start: 78 }).on('data', (c) => chunks.push(c)).on('end', () => ok(Buffer.concat(chunks))); });
const peaks = []; const step = 480 * 4;
for (let i = 0; i + step <= pcm.length; i += step) { let m = 0; for (let j = i; j < i + step; j += 16) m = Math.max(m, Math.abs(pcm.readInt16LE(j))); peaks.push(Math.round(m / 327.67)); }
writeJson(p('build/peaks.json'), peaks);
if (Math.max(0, ...peaks) < 3) die('the recording has no audible sound; was the right microphone on? Pass it with --audio');
const dur = (await probe(p('source.mp4'))).duration;
writeJson(p('project.json'), { ...readJson(p('project.json'), {}), name: path.basename(root), files, ...(opt.audio ? { audio: opt.audio, offset } : {}),
  width: W, height: H, fps, duration: dur });
console.log(`source.mp4: ${tc(dur)}`);
