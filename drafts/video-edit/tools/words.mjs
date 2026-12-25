#!/usr/bin/env node
// Prints the transcript with word numbers, for choosing beats and retakes.  node tools/words.mjs projects/<name> [--all]
// Default: only what the rough cut keeps, with cut times. --all: the whole recording, with source times.
import { args, load, tc } from './lib.mjs';
const { pos: [dir], opt } = args(); const P = load(dir);
const list = opt.all ? P.transcript.words.map((w, i) => ({ ...w, i })) : P.words;
let line = '', prev;
for (const w of list) {
  if (!prev || w.s - prev.e > 0.45 || /[.?!]$/.test(prev.w) || line.length > 110) { if (line) console.log(line); line = `[${w.i}] ${tc(w.s)}  `; }
  line += w.w + (w.i % 5 === 4 ? `‹${w.i}› ` : ' '); prev = w;
}
console.log(line);
