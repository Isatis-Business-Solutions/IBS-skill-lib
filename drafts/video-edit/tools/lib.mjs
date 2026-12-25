// Shared helpers. A project is a folder with project.json; every tool takes that folder as its first argument.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const TOOLS = path.dirname(fileURLToPath(import.meta.url));
export const WORKSPACE = path.dirname(TOOLS);
export const PYTHON = [path.join(TOOLS, '.venv/bin/python'), path.join(TOOLS, '.venv/Scripts/python.exe')]
  .find((p) => fs.existsSync(p)) || process.env.VIDEO_EDIT_PYTHON || 'python3';

let onDie = (msg) => { console.error(`error: ${msg}`); process.exit(1); };
export const die = (msg) => onDie(msg);
// For the player: one bad file must not stop the server.
export const dieByThrowing = () => { onDie = (msg) => { throw new Error(msg); }; };
export const readJson = (f, fallback) => {
  if (!fs.existsSync(f)) { if (fallback !== undefined) return fallback; die(`${f} is missing`); }
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { die(`${f} is not valid JSON: ${e.message}`); }
};
// Write next to the target and rename, so a reader never sees half a file.
export const writeAtomic = (f, data) => {
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, data); fs.renameSync(tmp, f);
};
export const writeJson = (f, v) => writeAtomic(f, JSON.stringify(v, null, 2) + '\n');
export const hash = (...parts) => {
  const h = crypto.createHash('sha256');
  for (const p of parts) h.update(Buffer.isBuffer(p) ? p : typeof p === 'string' ? p : JSON.stringify(p)).update('\0');
  return h.digest('hex').slice(0, 16);
};

export function args(argv = process.argv.slice(2)) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
    const [k, v] = argv[i].slice(2).split(/=(.*)/s);
    if (v !== undefined) opt[k] = v;
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) opt[k] = argv[++i];
    else opt[k] = true;
  }
  return { pos, opt };
}
export function project(dir) {
  if (!dir) die('give the project folder, e.g. projects/my-video');
  const root = path.resolve(dir);
  return { root, cfg: readJson(path.join(root, 'project.json')), p: (...x) => path.join(root, ...x) };
}

export function run(cmd, argv, { quiet = true, env, cwd } = {}) {
  return new Promise((ok, fail) => {
    const c = spawn(cmd, argv, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; if (!quiet) process.stdout.write(d); });
    c.stderr.on('data', (d) => { err = (err + d).slice(-8000); if (!quiet) process.stderr.write(d); });
    c.on('error', fail);
    c.on('close', (code) => code ? fail(new Error(`${cmd} exited ${code}\n${(err || out).trim().slice(-3000)}`)) : ok(out));
  });
}
export const ffmpeg = (...a) => run('ffmpeg', ['-y', '-v', 'error', '-nostdin', ...a.flat()]);
export async function probe(file) {
  const j = JSON.parse(await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
  const v = j.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const rot = Math.abs(v?.side_data_list?.find((d) => d.rotation !== undefined)?.rotation || 0) % 180 === 90;
  const [n, d] = (v?.avg_frame_rate || '0/1').split('/').map(Number);
  return { duration: Number(j.format.duration), audio: !!a, video: !!v, fps: d ? n / d : 0,
    width: rot ? v.height : v?.width, height: rot ? v.width : v?.height };
}
export async function frameCount(file) {
  return Number((await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets',
    '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file])).trim().replace(/,$/, ''));
}
export async function pool(items, n, fn) {
  const q = [...items.entries()];
  await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => {
    for (let e; (e = q.shift());) await fn(e[1], e[0]);
  }));
}
export const cpus = () => os.availableParallelism();
export const tc = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

// ---------- Time: the source clock and the cut clock ----------
// Everything after the rough cut runs on whole frames, so clips never drift against the sound.
export function keptSegments(cut, fps) {
  let at = 0;
  return cut.segments.filter((s) => s.keep).map((s) => {
    const from = Math.round(s.start * fps), to = Math.round(s.end * fps);
    const seg = { id: s.id, from, to, at }; // frames; `at` is the position in the cut
    at += Math.max(0, to - from);
    return seg;
  }).filter((s) => s.to > s.from);
}
export const cutFrames = (segs) => segs.length ? segs.at(-1).at + segs.at(-1).to - segs.at(-1).from : 0;

// Words that survive the cut, with their time in the cut (seconds). `i` is the index in transcript.json.
export function cutWords(transcript, segs, fps) {
  const out = [];
  transcript.words.forEach((w, i) => {
    const mid = ((w.s + w.e) / 2) * fps;
    const s = segs.find((g) => mid >= g.from && mid < g.to);
    if (!s) return;
    const map = (t) => (Math.min(Math.max(t * fps, s.from), s.to) - s.from + s.at) / fps;
    out.push({ i, w: w.w, s: map(w.s), e: map(w.e), seg: s });
  });
  return out;
}

// Beats point at words, not at seconds. Their times are worked out here from the current cut, so a trim
// moves every beat along. Returns only beats that still have words.
export function resolveBeats(board, transcript, cut, fps) {
  const segs = keptSegments(cut, fps), words = cutWords(transcript, segs, fps), total = cutFrames(segs);
  const beats = [], dropped = [];
  for (const b of board.beats) {
    const own = words.filter((w) => w.i >= b.words[0] && w.i <= b.words[1]);
    if (!own.length) { dropped.push(b.id); continue; }
    // Start on the segment when the beat opens it (keeps the breath before the word), else on the word.
    const first = own[0], before = words.findLast((w) => w.i < first.i);
    const opens = !before || before.seg !== first.seg;
    beats.push({ ...b, from: opens ? first.seg.at : Math.round(first.s * fps), own });
  }
  beats.sort((a, b) => a.from - b.from);
  beats.forEach((b, k) => {
    if (k === 0) b.from = 0;
    b.to = k + 1 < beats.length ? beats[k + 1].from : total;
    b.frames = b.to - b.from; b.start = b.from / fps; b.duration = b.frames / fps;
    b.text = b.own.map((w) => w.w).join(' ');
    b.wordsIn = b.own.map((w) => ({ w: w.w, s: +(w.s - b.start).toFixed(3), e: +(w.e - b.start).toFixed(3) }));
    delete b.own;
  });
  return { beats, dropped, segs, words, total };
}
export function load(dir) {
  const P = project(dir), { fps } = P.cfg;
  const transcript = readJson(P.p('transcript.json')), cut = readJson(P.p('cut.json'));
  const board = readJson(P.p('beats.json'), { beats: [] });
  return { ...P, fps, transcript, cut, board, ...resolveBeats(board, transcript, cut, fps) };
}

// ---------- Approvals: they belong to the content that was approved ----------
export const STAGES = ['roughcut', 'storyboard', 'edit', 'sound'];
export function stageHash(P, stage) {
  const f = (n) => fs.existsSync(P.p(n)) ? fs.readFileSync(P.p(n)) : '';
  if (stage === 'roughcut') return hash(f('cut.json'));
  if (stage === 'storyboard') return hash(f('beats.json'));
  if (stage === 'edit') return hash(f('cut.json'), f('beats.json'), readJson(P.p('build/edit.json'), {}).key || '');
  return hash(stageHash(P, 'edit'), f('sound.json'));
}
// The user can only approve what the preview really shows.
export const timingKey = (beats) => hash(beats.map((b) => [b.id, b.from, b.frames]));
export function previewProblem(P, stage) {
  const e = readJson(P.p('build/edit.json'), {}), f = (n) => fs.existsSync(P.p(n)) ? fs.readFileSync(P.p(n)) : '';
  if (!e.key || !fs.existsSync(P.p('build/preview.mp4'))) return 'there is no preview yet';
  if (e.timing !== timingKey(load(P.root).beats)) return 'the preview is older than the cut or the storyboard; Claude has to render the changed beats first';
  if (stage === 'sound' && readJson(P.p('build/mix.json'), {}).sound !== hash(f('sound.json'))) return 'the preview does not have these sounds yet; Claude has to mix it again';
  return '';
}
export function checkApprovable(P, stage) {
  const p = ['edit', 'sound'].includes(stage) && previewProblem(P, stage);
  if (p) die(`${stage} cannot be approved: ${p}`);
}
export function approval(P, stage) {
  const a = readJson(P.p('approvals.json'), {})[stage];
  return !a ? 'open' : a.hash === stageHash(P, stage) ? 'approved' : 'stale';
}
export function requireApproval(P, stage) {
  const s = approval(P, stage);
  if (s !== 'approved') die(`${stage} is ${s === 'stale' ? 'changed since it was approved' : 'not approved yet'}. ` +
    `The user approves it in the player (or says so in chat: node tools/approve.mjs ${path.relative(process.cwd(), P.root)} ${stage}).`);
}

// Boards of a beat: <id>.html, <id>--2.html … (double hyphen, because ids may contain hyphens and digits)
export const isBoard = (file, id, ext) => file === `${id}${ext}` ||
  (file.startsWith(`${id}--`) && file.endsWith(ext) && /^\d+$/.test(file.slice(id.length + 2, -ext.length)));

// Safe media paths from JSON files: inside the workspace only.
export function inWorkspace(file) {
  const f = path.resolve(WORKSPACE, file);
  if (path.relative(WORKSPACE, f).startsWith('..') || path.isAbsolute(path.relative(WORKSPACE, f))) die(`${file} is outside the workspace`);
  if (!fs.existsSync(f)) die(`${file} does not exist (paths are relative to the workspace)`);
  return f;
}

// ---------- Tools installed in tools/node_modules, or globally ----------
export async function playwright() {
  try { return (await import('playwright')).default ?? await import('playwright'); } catch { /* try global */ }
  try {
    const { createRequire } = await import('node:module');
    const root = (await run('npm', ['root', '-g'])).trim();
    return createRequire(path.join(root, 'x.js'))('playwright');
  } catch { die('Playwright is missing: node tools/doctor.mjs'); }
}
export async function hyperframes(argv, cwd) {
  const bin = path.join(TOOLS, 'node_modules/hyperframes/bin/hyperframes.mjs');
  if (!fs.existsSync(bin)) die('HyperFrames is missing: cd tools && npm install');
  // No usage statistics leave the machine from these tools.
  return run('node', [bin, ...argv], { cwd, env: { HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1' } });
}
