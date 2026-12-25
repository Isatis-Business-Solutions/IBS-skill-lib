#!/usr/bin/env node
// Checks beats.json against the current cut and prints the times.  node tools/beats.mjs projects/<name>
import fs from 'node:fs';
import { args, load, tc } from './lib.mjs';
const P = load(args().pos[0]); const errors = [], warn = [];
const ids = new Set(); let next = null;
const N = P.transcript.words.length;
if (!P.board.beats.length) errors.push('beats.json has no beats');
for (const b of P.board.beats) {
  if (!/^[a-z0-9-]+$/.test(b.id || '')) { errors.push(`"${b.id}": id must be lowercase letters, digits and hyphens`); continue; }
  if (ids.has(b.id)) errors.push(`${b.id}: id used twice`); ids.add(b.id);
  if (!Array.isArray(b.words) || b.words.length !== 2 || !b.words.every(Number.isInteger) || b.words[0] > b.words[1] || b.words[0] < 0 || b.words[1] >= N) { errors.push(`${b.id}: words must be [first, last] between 0 and ${N - 1}`); continue; }
  if (next !== null && b.words[0] !== next) errors.push(`${b.id}: starts at word ${b.words[0]}, expected ${next} (beats must cover every word once, in order)`);
  if (next === null && b.words[0] !== 0) errors.push(`${b.id}: the first beat must start at word 0`);
  next = b.words[1] + 1;
  if (b.kind === 'graphic' && !Array.isArray(b.wording)) errors.push(`${b.id}: wording is missing; list the exact text on screen ([] for none)`);
  if (!['footage', 'graphic'].includes(b.kind)) errors.push(`${b.id}: kind must be "footage" or "graphic"`);
  if (!b.visual) errors.push(`${b.id}: visual is empty; say what the viewer sees`);
  if (b.kind === 'graphic' && !fs.existsSync(P.p('beats', b.id, 'index.html'))) warn.push(`${b.id}: not built yet (beats/${b.id}/index.html)`);
}
if (next !== null && next !== N) errors.push(`the last beat ends at word ${next - 1}, the transcript at ${N - 1}`);
for (const b of P.beats) {
  console.log(`${b.id.padEnd(8)} ${tc(b.start)}  ${b.duration.toFixed(1).padStart(5)}s  ${b.kind.padEnd(8)} ${b.text.slice(0, 70)}`);
  if (b.duration < 0.8) warn.push(`${b.id}: only ${b.duration.toFixed(2)}s`);
  if (b.duration > 20) warn.push(`${b.id}: ${b.duration.toFixed(0)}s is long for one beat; a change re-renders all of it`);
}
if (P.dropped.length) console.log(`cut away: ${P.dropped.join(', ')}`);
warn.forEach((w) => console.log(`note   ${w}`)); errors.forEach((e) => console.log(`ERROR  ${e}`));
console.log(`${P.beats.length} beats, ${tc(P.total / P.fps)}`); process.exit(errors.length ? 1 : 0);
