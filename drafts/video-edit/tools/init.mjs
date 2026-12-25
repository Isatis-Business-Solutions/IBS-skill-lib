#!/usr/bin/env node
// Create (or refresh the tools of) an editing workspace:  node init.mjs <workspace-folder>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const ws = path.resolve(process.argv[2] || 'video-edit');
for (const d of ['raw', 'references', 'b-roll', 'sounds', 'templates', 'projects', 'final', 'tools'])
  fs.mkdirSync(path.join(ws, d), { recursive: true });
for (const f of fs.readdirSync(here)) {
  if (['node_modules', '.venv'].includes(f)) continue;
  if (path.join(ws, 'tools') !== here) fs.cpSync(path.join(here, f), path.join(ws, 'tools', f), { recursive: true });
}
const gi = path.join(ws, '.gitignore');
if (!fs.existsSync(gi)) fs.writeFileSync(gi, ['# Footage and renders are large and often private.', 'raw/', 'references/', 'b-roll/', 'sounds/',
  'final/', 'projects/*/build/', 'projects/*/source.*', 'tools/node_modules/', 'tools/.venv/', ''].join('\n'));
console.log(`Workspace ready: ${ws}\nNext: cd ${ws} && node tools/doctor.mjs`);
