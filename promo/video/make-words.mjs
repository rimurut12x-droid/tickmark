// ElevenLabs narration ("Max" voice, one take of the whole script in public/vo/narration.mp3).
// Word timestamps come from an ElevenLabs Scribe transcript (public/vo/narration-words.json).
// Writes src/words.ts: CLIPS (one span per sentence, for captions), WORDS, SCENES, END.
import { readFileSync, writeFileSync } from 'node:fs';

const OFFSET = 0.4; // narration starts this many seconds into the video
// [scene, caption text]; spoken words map 1:1 to caption words ("SOX" is spoken as "socks").
const S = [
  ['hook', 'Every quarter, an auditor asks your engineers for screenshots.'],
  ['hook', 'Was this change approved? By someone independent? Before release? After testing?'],
  ['title', 'This is Tickmark: SOX change-management testing that runs on live Jira history.'],
  ['panel', 'Open any change. Tickmark tests five audit attributes from the real changelog, comments and attachments.'],
  ['panel', 'Every tickmark shows its evidence: who, when, and which comment or history entry.'],
  ['sod', 'Sign-off is independent by design. You moved this change into progress, so Tickmark will not let you approve it.'],
  ['signoff', 'On a change you did not build, write what you reviewed, and sign off.'],
  ['signoff', 'The approval is sealed into a hash-chained ledger, with a fingerprint of the approved scope. Edit the scope later, and attribute E becomes an exception.'],
  ['sample', 'For the audit itself, open the Tickmark project page.'],
  ['sample', 'Define the population with JQL, pick a risk level and a seed. Tickmark draws a reproducible random sample and tests every change.'],
  ['results', 'Same query and same seed, same sample. The population hash proves nothing changed in between.'],
  ['results', 'Exceptions come with their evidence: approved after release, a developer who approved their own work, scope that changed after sign-off.'],
  ['workpaper', 'One click files the workpaper in Jira: query, seed, hash, tickmarks and every exception.'],
  ['ledger', 'The ledger tab re-verifies every seal, and points to the first entry that was altered.'],
  ['agent', 'The same engine powers a Rovo agent, and MCP tools, so any assistant can ask: is this change audit-ready?'],
  ['close', 'No backend, no egress. Built on Forge.'],
  ['close', 'Tickmark. Audit-ready at the moment of change.'],
];

const raw = JSON.parse(readFileSync('public/vo/narration-words.json', 'utf8'));
const spoken = (Array.isArray(raw) ? raw : raw.words).filter((w) => w.type === 'word');
const total = S.reduce((n, [, t]) => n + t.split(' ').length, 0);
if (spoken.length !== total) throw new Error(`transcript has ${spoken.length} words, script has ${total}`);

const r = (x) => Number((x + OFFSET).toFixed(3));
const clips = [], words = [], scenes = {};
let k = 0;
for (const [scene, text] of S) {
  const ws = text.split(' ');
  const first = spoken[k], last = spoken[k + ws.length - 1];
  if (!(scene in scenes)) scenes[scene] = Math.max(0, Number((r(first.start) - 0.35).toFixed(3)));
  clips.push({ at: r(first.start), dur: Number((last.end - first.start).toFixed(3)) });
  ws.forEach((t, i) => words.push({ t, s: r(spoken[k + i].start), e: r(spoken[k + i].end) }));
  k += ws.length;
}
scenes.hook = 0;
const END = Number((r(spoken.at(-1).end) + 1.2).toFixed(3));
writeFileSync('src/words.ts', `// Narration: ElevenLabs "Max" voice (make-words.mjs). Word times from an ElevenLabs Scribe transcript.\nexport const VO = "vo/narration.mp3";\nexport const CLIPS = ${JSON.stringify(clips)};\nexport const WORDS = ${JSON.stringify(words)};\nexport const SCENES: Record<string, number> = ${JSON.stringify(scenes)};\nexport const END = ${END};\n`);
console.log('END', END, scenes);
