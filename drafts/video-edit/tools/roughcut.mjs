#!/usr/bin/env node
// First rough cut from the transcript: removes dead air and filler sounds.
//   node tools/roughcut.mjs projects/<name> [--max-pause 0.6] [--lead 0.12] [--tail 0.2] [--fillers "uh,um"] [--force]
// Writes cut.json: segments in source seconds, each kept or not. Edit `keep`, `start` and `end` freely afterwards.
import fs from 'node:fs';
import { args, project, readJson, writeJson, die, tc } from './lib.mjs';
const { pos: [dir], opt } = args(); const P = project(dir);
if (fs.existsSync(P.p('cut.json')) && !opt.force) die('cut.json exists (it may hold the user\'s trims). --force starts over');
const { words } = readJson(P.p('transcript.json'));
const maxPause = Number(opt['max-pause'] ?? 0.6), lead = Number(opt.lead ?? 0.12), tail = Number(opt.tail ?? 0.2);
const fillers = new Set(String(opt.fillers ?? 'uh,uhh,uhm,um,umm,eh,ehh,ehm,euh,euhm,hmm').toLowerCase().split(',').map((s) => s.trim()));
const bare = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const segs = []; let cur = null;
words.forEach((w, i) => {
  const keep = !fillers.has(bare(w.w)), prev = words[i - 1];
  if (!cur || cur.keep !== keep || w.s - prev.e > maxPause) segs.push(cur = { keep, from: i, to: i, start: w.s, end: w.e });
  cur.to = i; cur.end = Math.max(cur.end, w.e);
});
// Leave a little air around speech, without running into the neighbour.
const raw = segs.map((s) => ({ ...s }));
segs.forEach((s, k) => {
  if (!s.keep) return;
  const a = raw[k - 1]?.end ?? 0, b = raw[k + 1]?.start ?? P.cfg.duration;
  const gapA = Math.max(0, raw[k].start - a), gapB = Math.max(0, b - raw[k].end);
  s.start = Math.max(0, raw[k].start - Math.min(lead, gapA / 2));
  s.end = Math.min(P.cfg.duration, raw[k].end + Math.min(tail, gapB / 2));
});
const r = (x) => +x.toFixed(3);
const segments = segs.map((s, k) => ({ id: `s${k + 1}`, start: r(s.start), end: r(s.end), keep: s.keep, ...(s.keep ? {} : { reason: 'filler' }),
  words: [s.from, s.to], text: words.slice(s.from, s.to + 1).map((w) => w.w).join(' ') }));
writeJson(P.p('cut.json'), { settings: { maxPause, lead, tail }, segments });
const kept = segments.filter((s) => s.keep).reduce((t, s) => t + s.end - s.start, 0);
console.log(`${segments.length} segments, ${segments.filter((s) => !s.keep).length} fillers removed. ${tc(P.cfg.duration)} → ${tc(kept)}`);
