#!/usr/bin/env node
// Status, or record an approval the user gave in chat.  node tools/approve.mjs projects/<name> [roughcut|storyboard|edit|sound]
import { args, project, readJson, writeJson, approval, checkApprovable, stageHash, STAGES, die } from './lib.mjs';
const { pos: [dir, stage] } = args(); const P = project(dir);
if (stage) {
  if (!STAGES.includes(stage)) die(`stage is one of ${STAGES.join(', ')}`);
  checkApprovable(P, stage);
  writeJson(P.p('approvals.json'), { ...readJson(P.p('approvals.json'), {}), [stage]: { hash: stageHash(P, stage), at: new Date().toISOString(), via: 'chat' } });
}
for (const s of STAGES) console.log(s.padEnd(11), approval(P, s));
const open = readJson(P.p('notes.json'), []).filter((n) => !n.done);
if (open.length) console.log(`\n${open.length} open note(s):\n${open.map((n) => `  ${n.id}  [${n.stage}${n.beat ? ` ${n.beat}` : ''}${n.time !== undefined ? ` ${n.time.toFixed(2)}s` : ''}] ${n.text}`).join('\n')}`);
