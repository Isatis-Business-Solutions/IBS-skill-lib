#!/usr/bin/env node
// The editor in the browser: rough cut, storyboard, edit and sounds on one page.
//   node tools/player.mjs projects/<name> [--port 4600]     Only reachable from this computer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { args, project, readJson, writeJson, load, approval, checkApprovable, previewProblem, stageHash, STAGES, WORKSPACE, TOOLS, dieByThrowing, isBoard } from './lib.mjs';
import { cueTimes } from './mix.mjs';

const { pos: [dir], opt } = args();
const P = project(dir), port = Number(opt.port) || 4600;
dieByThrowing(); // from here on a bad file is shown in the page instead of stopping the server
const MIME = { '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac' };
const SOUNDS = path.join(WORKSPACE, 'sounds'), LIBRARY = path.join(SOUNDS, 'library.json');
const mtime = (f) => fs.existsSync(f) ? Math.round(fs.statSync(f).mtimeMs) : 0;
const listSounds = () => !fs.existsSync(SOUNDS) ? [] : fs.readdirSync(SOUNDS, { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile() && /^\.(wav|mp3|ogg|m4a|flac)$/i.test(path.extname(e.name)))
  .map((e) => path.relative(WORKSPACE, path.join(e.parentPath, e.name)).split(path.sep).join('/')).sort();

function state() {
  const has = (f) => fs.existsSync(P.p(f));
  const s = { cfg: readJson(P.p('project.json')), notes: readJson(P.p('notes.json'), []),
    approvals: Object.fromEntries(STAGES.map((x) => [x, approval(P, x)])),
    source: mtime(P.p('source.mp4')), preview: mtime(P.p('build/preview.mp4')), peaks: readJson(P.p('build/peaks.json'), []),
    library: readJson(LIBRARY, {}), sounds: listSounds() };
  if (has('transcript.json') && has('cut.json')) {
    const L = load(P.root), d = P.p('storyboard'), files = fs.existsSync(d) ? fs.readdirSync(d) : [];
    Object.assign(s, { cut: L.cut, words: L.transcript.words.map((w) => [w.w, (w.s + w.e) / 2]), dropped: L.dropped, total: L.total / L.fps, cues: cueTimes(L), music: readJson(P.p('sound.json'), {}).music });
    s.problem = s.preview ? { edit: previewProblem(P, 'edit'), sound: previewProblem(P, 'sound') } : {};
    s.beats = L.beats.map((b) => {
      const boards = files.filter((f) => isBoard(f, b.id, '.png')).sort();
      const stills = boards.length ? boards : files.filter((f) => f === `${b.id}.frame.jpg`);
      return { ...b, wordsIn: undefined, stills: stills.map((f) => `${f}?${mtime(path.join(d, f))}`) };
    });
  }
  return s;
}

const bad = (m) => Object.assign(new Error(m), { code: 400 });
const actions = {
  cut(v) { // trims, splits and on/off come from the page
    const cut = readJson(P.p('cut.json')), max = readJson(P.p('project.json')).duration;
    const { words } = readJson(P.p('transcript.json')), ids = new Set(), old = new Map(cut.segments.map((s) => [s.id, s]));
    let end = 0;
    cut.segments = v.segments.map((n) => {
      const ok = /^[\w-]{1,40}$/.test(n.id) && !ids.has(n.id) && n.start >= 0 && n.end <= max + 0.05 && n.end > n.start &&
        Array.isArray(n.words) && n.words.length === 2 && n.words.every((i) => Number.isInteger(i) && i >= 0 && i < words.length);
      if (!ok) throw bad(`segment ${String(n.id).slice(0, 40)} is not valid`);
      ids.add(n.id);
      const reason = old.get(n.id)?.reason;
      return { id: n.id, start: +n.start.toFixed(3), end: +n.end.toFixed(3), keep: !!n.keep, ...(reason ? { reason } : {}), words: n.words,
        text: words.slice(n.words[0], n.words[1] + 1).map((w) => w.w).join(' ') };
    });
    for (const s of cut.segments.filter((x) => x.keep)) {
      if (s.start < end - 0.002) throw bad(`${s.id} overlaps the segment before it`);
      end = s.end;
    }
    writeJson(P.p('cut.json'), cut);
  },
  note(v) {
    const text = String(v.text || '').trim().slice(0, 2000);
    if (!text) throw bad('empty note');
    const notes = readJson(P.p('notes.json'), []);
    notes.push({ id: `n${Math.max(0, ...notes.map((n) => +n.id.slice(1))) + 1}`, stage: String(v.stage), beat: v.beat || undefined,
      time: Number.isFinite(v.time) ? +v.time.toFixed(2) : undefined, text, done: false, at: new Date().toISOString() });
    writeJson(P.p('notes.json'), notes);
  },
  deleteNote(v) { writeJson(P.p('notes.json'), readJson(P.p('notes.json'), []).filter((n) => n.id !== v.id)); },
  approve(v) {
    if (!STAGES.includes(v.stage)) throw bad('unknown stage');
    if (v.on) try { checkApprovable(P, v.stage); } catch (e) { throw bad(e.message); }
    const all = readJson(P.p('approvals.json'), {});
    if (v.on) all[v.stage] = { hash: stageHash(P, v.stage), at: new Date().toISOString(), via: 'player' };
    else delete all[v.stage];
    writeJson(P.p('approvals.json'), all);
  },
  cue(v) {
    const s = readJson(P.p('sound.json')), c = s.cues.find((x) => x.id === v.id);
    if (!c) throw bad('unknown sound');
    c.enabled = !!v.enabled; writeJson(P.p('sound.json'), s);
  },
  library(v) {
    if (!listSounds().includes(v.file)) throw bad('unknown file');
    const l = readJson(LIBRARY, {});
    if (v.keep === null) delete l[v.file]; else l[v.file] = { ...l[v.file], keep: !!v.keep };
    writeJson(LIBRARY, l);
  },
};

function sendFile(req, res, file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  const size = fs.statSync(file).size, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  const part = m && (m[1] || m[2]);
  let a = 0, b = size - 1;
  if (part) {
    a = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    if (m[1] && m[2]) b = Math.min(b, +m[2]);
    if (a > b) return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
  }
  res.writeHead(part ? 206 : 200, { 'Content-Type': MIME[path.extname(file).toLowerCase()], 'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache', 'Content-Length': b - a + 1, ...(part ? { 'Content-Range': `bytes ${a}-${b}/${size}` } : {}) });
  fs.createReadStream(file, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const json = (c, v) => res.writeHead(c, { 'Content-Type': 'application/json' }).end(JSON.stringify(v));
  try {
    // Other websites must not reach this server through the user's browser.
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return json(403, { error: 'local only' });
    const at = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (req.method === 'POST') {
      const { origin, host } = req.headers;
      if (!/^application\/json/.test(req.headers['content-type'] || '') || (origin && origin !== `http://${host}`)) return json(403, { error: 'not allowed' });
      const name = at.replace('/api/', '');
      if (!Object.hasOwn(actions, name)) return json(404, { error: 'unknown action' });
      let body = '';
      for await (const c of req) { body += c; if (body.length > 5e6) throw bad('too large'); }
      actions[name](JSON.parse(body));
      return json(200, state());
    }
    if (at === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(fs.readFileSync(path.join(TOOLS, 'player.html')));
    if (at === '/api/state') return json(200, state());
    if (at === '/source.mp4') return sendFile(req, res, P.p('source.mp4'));
    if (at === '/preview.mp4') return sendFile(req, res, P.p('build/preview.mp4'));
    for (const [pre, base] of [['/storyboard/', P.p('storyboard')], ['/sounds/', SOUNDS]]) {
      if (!at.startsWith(pre)) continue;
      const f = path.resolve(base, at.slice(pre.length));
      if (f.startsWith(base + path.sep) && MIME[path.extname(f).toLowerCase()]) return sendFile(req, res, f);
    }
    json(404, { error: 'not found' });
  } catch (e) { if (res.headersSent) res.destroy(); else json(e.code === 400 ? 400 : 500, { error: e.message }); }
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `error: port ${port} is in use; is the player already open? Else use --port` : e.message);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => console.log(`Player: http://localhost:${port}`));
