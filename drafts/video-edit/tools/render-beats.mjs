#!/usr/bin/env node
// Renders every beat as its own clip and joins them. Only beats that changed are rendered again.
//   node tools/render-beats.mjs projects/<name> [beat …] [--quality preview|final] [--resolution landscape-4k …] [--jobs n]
import fs from 'node:fs';
import path from 'node:path';
import { args, load, ffmpeg, frameCount, hyperframes, hash, pool, cpus, die, requireApproval, readJson, writeAtomic, writeJson, timingKey, TOOLS, tc } from './lib.mjs';
import { makeCut } from './cut.mjs';

const GENERATED = new Set(['beat.js', 'footage.mp4', 'gsap.min.js']); // written here, not by the author
function files(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap((e) => {
    const f = path.join(dir, e.name);
    if (dir === base && e.name === 'shared' && path.basename(path.dirname(base)) === 'beats') return []; // a copy, see below
    return e.isDirectory() ? files(f, base) : GENERATED.has(path.relative(base, f)) ? [] : [f];
  });
}
// The part of the source this beat shows, so a trim elsewhere does not touch it.
const sourceOf = (b, segs) => segs.map((s) => [Math.max(b.from, s.at) - s.at + s.from, Math.min(b.to, s.at + s.to - s.from) - s.at + s.from]).filter(([x, y]) => y > x);
const slice = (P, b, out, crf, vf = []) => ffmpeg('-ss', String(Math.max(0, b.start - 0.5 / P.fps)), '-i', P.p('build/cut.mp4'), '-an', '-vf',
  [...vf, `fps=${P.fps}`, 'setsar=1', 'format=yuv420p'].join(','), '-frames:v', String(b.frames), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf),
  '-bf', '0', '-g', String(Math.ceil(P.fps / 2)), '-video_track_timescale', '90000', out);

export async function renderBeats(P, { quality = 'preview', resolution, jobs, only = [], dry = false } = {}) {
  await makeCut(P);
  const final = quality === 'final', shared = P.p('shared'), dir = P.p('build', `clips-${quality}${resolution ? `-${resolution}` : ''}`);
  fs.mkdirSync(dir, { recursive: true });
  const sharedHash = fs.existsSync(shared) ? hash(...files(shared).map((f) => fs.readFileSync(f))) : '';
  const srcKey = fs.statSync(P.p('source.mp4')).size, { width: W, height: H } = P.cfg;
  const scale = resolution ? Math.max(1, Math.round((/4k/.test(resolution) ? 2160 : 1080) / Math.min(W, H))) : 1;
  const work = P.beats.map((b) => {
    const folder = P.p('beats', b.id), graphic = b.kind === 'graphic';
    if (graphic && !fs.existsSync(path.join(folder, 'index.html'))) die(`${b.id}: beats/${b.id}/index.html is missing`);
    const key = hash(b.kind, b.frames, b.wordsIn, sourceOf(b, P.segs), srcKey, P.fps, W, H, quality, resolution || '',
      ...(graphic ? [sharedHash, ...files(folder).flatMap((f) => [path.relative(folder, f), fs.readFileSync(f)])] : []));
    return { b, folder, graphic, key, out: path.join(dir, `${b.id}.mp4`), keyFile: path.join(dir, `${b.id}.key`) };
  });
  const allKeys = () => hash(...work.map((w) => w.key));
  if (dry) return { key: allKeys() };
  const todo = work.filter((w) => only.includes(w.b.id) || !fs.existsSync(w.out) || !fs.existsSync(w.keyFile) || fs.readFileSync(w.keyFile, 'utf8') !== w.key);
  console.log(`${todo.length} of ${work.length} beats to render${todo.length ? `: ${todo.map((w) => w.b.id).join(', ')}` : ''}`);
  const failed = [];
  await pool(todo, Number(jobs) || Math.max(1, Math.floor(cpus() / 4)), async (w) => {
    const { b, folder, graphic, out, keyFile } = w, t0 = Date.now();
    try {
      if (!graphic) await slice(P, b, out, final ? 14 : 20, scale > 1 ? [`scale=${W * scale}:${H * scale}:flags=lanczos`] : []);
      else {
        const html = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
        // HyperFrames renders only what is inside the beat's own folder.
        fs.rmSync(path.join(folder, 'shared'), { recursive: true, force: true });
        if (fs.existsSync(shared)) fs.cpSync(shared, path.join(folder, 'shared'), { recursive: true });
        if (html.includes('gsap.min.js')) fs.copyFileSync(path.join(TOOLS, 'node_modules/gsap/dist/gsap.min.js'), path.join(folder, 'gsap.min.js'));
        if (html.includes('footage.mp4')) await slice(P, b, path.join(folder, 'footage.mp4'), 14);
        // Word times inside this beat: animations hang on words, so a trim moves them along.
        fs.writeFileSync(path.join(folder, 'beat.js'), `window.BEAT=${JSON.stringify({ id: b.id, duration: b.duration, fps: P.fps, words: b.wordsIn })};
BEAT.at=(word,nth=1)=>{const n=s=>s.toLowerCase().replace(/[^\\p{L}\\p{N}]/gu,'');const w=BEAT.words.filter(x=>n(x.w)===n(word))[nth-1];if(!w)throw new Error('beat '+BEAT.id+': word "'+word+'" is not spoken here');return w.s};\n`);
        // The length always follows the cut: data-duration="BEAT" would not render, so write the number in.
        const timed = html.replace(/(data-duration=")[^"]*(" data-beat-length)/g, `$1${b.duration}$2`);
        if (!/data-beat-length/.test(html)) throw new Error('no element has data-beat-length; put it right after data-duration on the root and on clips that last the whole beat');
        if (timed !== html) writeAtomic(path.join(folder, 'index.html'), timed);
        const lint = JSON.parse((await hyperframes(['lint', '--json'], folder).catch((e) => '{}')) || '{}');
        const errs = (lint.findings || lint.results || []).filter?.((f) => f.severity === 'error') || [];
        if (errs.length) throw new Error(errs.map((f) => `${f.code || f.rule}: ${f.message}`).join('\n'));
        const raw = path.join(dir, `${b.id}.raw.mp4`);
        await hyperframes(['render', '.', '-o', raw, '-f', String(P.fps), '-q', final ? 'delivery' : 'draft', '--quiet', ...(resolution ? [`--resolution=${resolution}`] : [])], folder);
        await ffmpeg('-i', raw, '-an', '-vf', `scale=${W * scale}:${H * scale},fps=${P.fps},setsar=1,format=yuv420p,tpad=stop_mode=clone:stop=${P.fps}`, '-frames:v', String(b.frames), '-c:v', 'libx264',
          '-preset', 'veryfast', '-crf', final ? '14' : '20', '-bf', '0', '-g', String(Math.ceil(P.fps / 2)), '-video_track_timescale', '90000', out);
        fs.rmSync(raw);
        // index.html may just have received its new length: key it as it is now.
        w.key = hash(b.kind, b.frames, b.wordsIn, sourceOf(b, P.segs), srcKey, P.fps, W, H, quality, resolution || '',
          sharedHash, ...files(folder).flatMap((f) => [path.relative(folder, f), fs.readFileSync(f)]));
      }
      const n = await frameCount(out); if (n !== b.frames) throw new Error(`${n} frames, expected ${b.frames}`);
      fs.writeFileSync(keyFile, w.key); console.log(`  ${b.id}  ${b.duration.toFixed(1)}s of video in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    } catch (e) { fs.rmSync(keyFile, { force: true }); failed.push(b.id); console.error(`  ${b.id} FAILED: ${e.message}`); }
  });
  if (failed.length) die(`${failed.length} beat(s) failed: ${failed.join(', ')}`);
  const joined = P.p('build', `${path.basename(dir)}.mp4`), list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, work.map((w) => `file '${w.b.id}.mp4'`).join('\n'));
  await ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', joined);
  const n = await frameCount(joined); if (n !== P.total) die(`joined video has ${n} frames, expected ${P.total}`);
  return { joined, key: allKeys() };
}
if (import.meta.filename === process.argv[1]) {
  const { pos: [dir, ...only], opt } = args(); const P = load(dir);
  requireApproval(P, 'roughcut'); requireApproval(P, 'storyboard');
  const r = await renderBeats(P, { ...opt, only });
  if ((opt.quality || 'preview') === 'preview') {
    writeJson(P.p('build/edit.json'), { key: r.key, timing: timingKey(P.beats) });
    const { mix } = await import('./mix.mjs'); await mix(P, r.joined, P.p('build/preview.mp4'));
    console.log(`build/preview.mp4: ${tc(P.total / P.fps)}`);
  } else console.log(r.joined);
}
