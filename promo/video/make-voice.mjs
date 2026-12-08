// Narration with the macOS "Samantha" voice: one clip per sentence, laid end to end with short
// pauses. Writes src/words.ts: CLIPS (audio placement), WORDS (caption timings), SCENES (start of each scene).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const RATE = process.env.RATE || '185';
// Tickmark demo narration. [scene, caption text, spoken text (optional)]
const S = [
  ['hook', 'Every quarter, an auditor asks your engineers for screenshots.'],
  ['hook', 'Was this change approved? By someone independent? Before release? After testing?'],
  ['title', 'This is Tickmark: SOX change-management testing that runs on live Jira history.', 'This is Tickmark: socks change management testing that runs on live Jira history.'],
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

mkdirSync('public/vo', { recursive: true });
const clips = [];
const words = [];
const scenes = {};
let t = 0.3;
let prevScene = null;
S.forEach(([scene, text, spoken], i) => {
  if (prevScene && scene !== prevScene) t += 0.55;
  if (!(scene in scenes)) scenes[scene] = Number(Math.max(0, t - 0.25).toFixed(3));
  prevScene = scene;
  const aiff = `/tmp/tm_vo_${i}.aiff`;
  const wav = `public/vo/s${String(i).padStart(2, '0')}.wav`;
  execFileSync('say', ['-v', 'Samantha', '-r', RATE, '-o', aiff, spoken || text]);
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', aiff, wav]);
  const dur = Number(/estimated duration: ([\d.]+)/.exec(execFileSync('afinfo', [wav]).toString())[1]);
  clips.push({ src: wav.replace('public/', ''), at: Number(t.toFixed(3)), dur: Number(dur.toFixed(3)) });
  const ws = text.split(' ');
  const weight = ws.map((w) => w.replace(/[^A-Za-z0-9]/g, '').length + 2);
  const total = weight.reduce((a, b) => a + b, 0);
  const pad = Math.min(0.12, dur * 0.05);
  let x = t + pad;
  ws.forEach((w, k) => {
    const d = (weight[k] / total) * (dur - 2 * pad);
    words.push({ t: w, s: Number(x.toFixed(3)), e: Number((x + d * 0.9).toFixed(3)) });
    x += d;
  });
  t += dur + 0.3;
});
console.log('narration ends at', t.toFixed(2), scenes);
writeFileSync('src/words.ts', `// Narration: macOS "Samantha" voice, one clip per sentence (make-voice.mjs). Word times are spread over each clip.\nexport const CLIPS = ${JSON.stringify(clips)};\nexport const WORDS = ${JSON.stringify(words)};\nexport const SCENES: Record<string, number> = ${JSON.stringify(scenes)};\nexport const END = ${t.toFixed(3)};\n`);
