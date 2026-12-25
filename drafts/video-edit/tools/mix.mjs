#!/usr/bin/env node
// Lays the voice, the sound cues and the music under the joined beats.  node tools/mix.mjs projects/<name>
import fs from 'node:fs';
import { args, load, ffmpeg, readJson, inWorkspace, die, hash, writeJson } from './lib.mjs';
// Cues hang on a beat (and a word in it), so they move along with trims too.
export function cueTimes(P) {
  const sound = readJson(P.p('sound.json'), { cues: [] });
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (sound.cues || []).map((c) => {
    const b = P.beats.find((x) => x.id === c.beat);
    if (!b) return { ...c, problem: 'beat is not in the cut' };
    let t = b.start;
    if (c.word) { const w = b.wordsIn.filter((x) => norm(x.w) === norm(c.word))[(c.nth || 1) - 1]; if (!w) return { ...c, problem: `word "${c.word}" is not in ${c.beat}` }; t += w.s; }
    return { ...c, time: Math.max(0, t + (c.offset || 0)) };
  });
}
export async function mix(P, video, out, { audioOnly = false, loudness } = {}) {
  const sound = readJson(P.p('sound.json'), { cues: [] }), all = cueTimes(P), dur = P.total / P.fps;
  all.filter((c) => c.problem && c.enabled !== false).forEach((c) => console.log(`note   sound ${c.id}: ${c.problem}, skipped`));
  const cues = all.filter((c) => !c.problem && c.enabled !== false);
  for (const c of cues) { const n = cues.filter((x) => x.time >= c.time && x.time < c.time + 30).length; if (n > 8) { console.log(`note   ${n} sounds in the 30 seconds after ${c.id}; more than about 8 gets tiring`); break; } }
  const inp = ['-i', P.p('build/cut.wav')], g = ['[0:a]aformat=channel_layouts=stereo[voice]'], mixIn = ['[voice]'];
  cues.forEach((c, i) => {
    inp.push('-i', inWorkspace(c.file));
    g.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${Number(c.gain ?? -14)}dB,adelay=${Math.round(c.time * 1000)}:all=1[c${i}]`); mixIn.push(`[c${i}]`);
  });
  if (sound.music?.file && sound.music.enabled !== false) {
    const k = cues.length + 1; inp.push('-stream_loop', '-1', '-i', inWorkspace(sound.music.file));
    g.push(`[${k}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${dur},volume=${Number(sound.music.gain ?? -26)}dB,afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, dur - 1.5)}:d=1.5[m]`); mixIn.push('[m]');
  }
  const mixed = `${mixIn.join('')}amix=inputs=${mixIn.length}:duration=first:normalize=0`;
  let tail = 'alimiter=limit=0.89:level=false';
  if (loudness) { // measure first, then one even gain change: speech keeps its dynamics
    const log = await new Promise((ok, no) => import('node:child_process').then(({ execFile }) => execFile('ffmpeg', ['-hide_banner', '-nostdin', ...inp, '-filter_complex',
      `${g.join(';')};${mixed},loudnorm=print_format=json[o]`, '-map', '[o]', '-f', 'null', '-'], { maxBuffer: 1e8 }, (e, _, err) => e ? no(new Error(err.slice(-2000))) : ok(err))));
    const m = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
    if (Number.isFinite(Number(m.input_i))) tail = `volume=${loudness - Number(m.input_i)}dB,alimiter=limit=0.84:level=false`;
  }
  g.push(`${mixed},${tail}[out]`);
  fs.writeFileSync(P.p('build/mix.filter'), g.join(';'));
  await ffmpeg(inp, ...(audioOnly ? [] : ['-i', video]), '-filter_complex_script', P.p('build/mix.filter'), '-map', '[out]',
    ...(audioOnly ? ['-c:a', 'pcm_s16le'] : ['-map', `${inp.filter((x) => x === '-i').length}:v`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']), '-t', String(dur), out);
  if (!audioOnly) writeJson(P.p('build/mix.json'), { sound: hash(fs.existsSync(P.p('sound.json')) ? fs.readFileSync(P.p('sound.json')) : '') });
  return cues.length;
}
if (import.meta.filename === process.argv[1]) {
  const P = load(args().pos[0]), v = P.p('build/clips-preview.mp4');
  if (!fs.existsSync(v)) die('render the beats first: tools/render-beats.mjs');
  console.log(`build/preview.mp4 with ${await mix(P, v, P.p('build/preview.mp4'))} sounds`);
}
