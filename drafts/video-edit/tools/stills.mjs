#!/usr/bin/env node
// Storyboard stills, no video render.  node tools/stills.mjs projects/<name> [beat …]
// Per beat: a frame from the cut (storyboard/<id>.frame.jpg), plus a screenshot of every board you wrote
// (storyboard/<id>.html, storyboard/<id>--2.html …). A board may use its beat's frame as an image.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { args, load, ffmpeg, playwright, pool, isBoard } from './lib.mjs';
import { makeCut } from './cut.mjs';
const { pos: [dir, ...only] } = args(); const P = load(dir); await makeCut(P);
fs.mkdirSync(P.p('storyboard'), { recursive: true });
const beats = P.beats.filter((b) => !only.length || only.includes(b.id));
await pool(beats, 4, (b) => ffmpeg('-ss', String(b.start + Math.min(b.duration * 0.6, b.duration - 1 / P.fps)), '-i', P.p('build/cut.mp4'), '-frames:v', '1', '-q:v', '3', P.p('storyboard', `${b.id}.frame.jpg`)));
const { width, height } = P.cfg, browser = await (await playwright()).chromium.launch();
const page = await browser.newPage({ viewport: { width, height } }); let shots = 0;
const all = fs.readdirSync(P.p('storyboard')).filter((f) => f.endsWith('.html'));
for (const b of beats) for (const f of all.filter((f) => isBoard(f, b.id, '.html'))) {
  await page.goto(pathToFileURL(P.p('storyboard', f)).href); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: P.p('storyboard', f.replace('.html', '.png')) }); shots++;
}
await browser.close(); console.log(`${beats.length} frames, ${shots} board stills → storyboard/`);
