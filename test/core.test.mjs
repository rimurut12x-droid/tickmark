import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeChange, signOffGate } from '../src/core/attributes.js';
import { SCENARIOS } from '../src/core/scenarios.js';
import { drawSample, sampleSize, populationHash, sortKeys } from '../src/core/sampling.js';
import { sealEntry, verifyChain } from '../src/core/ledger.js';
import { canonical } from '../src/core/hash.js';

const ACTORS = { bot: { id: 'bot-1', name: 'Tickmark' }, you: { id: 'user-1', name: 'Dana Reviewer' } };
const CATS = { 1: 'new', 3: 'indeterminate', 10001: 'done' };

/** Replays a scenario into the same shapes the Jira adapter produces. */
function simulate(scenario) {
  let t = Date.parse('2026-12-01T09:00:00Z');
  const tick = () => new Date((t += 60_000)).toISOString();
  const changelog = [];
  const comments = [];
  const signoffs = [];
  let status = { name: 'To Do', cat: 'new' };
  for (const [op, who, arg] of scenario.steps) {
    const a = ACTORS[who];
    const at = tick();
    if (op === 'progress' || op === 'done') {
      const to = op === 'progress' ? { id: '3', name: 'In Progress', cat: 'indeterminate' } : { id: '10001', name: 'Done', cat: 'done' };
      changelog.push({ id: String(changelog.length + 1), authorId: a.id, authorName: a.name, created: at, items: [{ field: 'status', to: to.id, toString: to.name }] });
      status = to;
    } else if (op === 'comment') {
      comments.push({ id: String(100 + comments.length), authorId: a.id, authorName: a.name, created: at, text: arg });
    } else if (op === 'signoff') {
      signoffs.push({ seq: signoffs.length + 1, approverId: a.id, approverName: a.name, at, reason: arg, snapshotHash: 'snap-1' });
    } else if (op === 'edit') {
      changelog.push({ id: String(changelog.length + 1), authorId: a.id, authorName: a.name, created: at, items: [{ field: 'description' }] });
    }
  }
  return analyzeChange({
    issue: { key: 'PAY-1', summary: scenario.summary, statusName: status.name, statusCategory: status.cat },
    changelog, comments, signoffs, statusCategoryById: CATS, snapshotHash: 'snap-1',
  });
}

const byId = (r) => Object.fromEntries(r.attributes.map((a) => [a.id, a.result]));

test('clean scenarios pass every attribute', () => {
  for (const s of SCENARIOS.filter((x) => x.expect.startsWith('Clean'))) {
    const r = simulate(s);
    assert.equal(r.verdict, 'pass', `${s.summary}: ${JSON.stringify(r.attributes.map((a) => [a.id, a.result, a.detail]))}`);
  }
});

test('each exception scenario fails exactly the intended attribute', () => {
  const expected = {
    'Exception: released with no approval': ['A', 'B'],
    'Exception: approved after release': ['B'],
    'Exception: developer approved their own change': ['C'],
    'Exception: developer released their own change': ['C'],
    'Exception: scope changed after approval': ['E'],
    'Exception: no test evidence': ['D'],
  };
  for (const s of SCENARIOS.filter((x) => x.expect.startsWith('Exception'))) {
    const r = simulate(s);
    const failed = r.attributes.filter((a) => a.result === 'exception').map((a) => a.id);
    assert.deepEqual(failed, expected[s.expect], `${s.summary}: ${JSON.stringify(r.attributes)}`);
    assert.equal(r.verdict, 'exception');
  }
});

test('open changes stay open and the sign-off gate enforces SoD', () => {
  const [ready, blocked] = SCENARIOS.filter((x) => x.expect.startsWith('Open'));
  const r1 = simulate(ready);
  assert.equal(r1.verdict, 'open');
  assert.equal(signOffGate(r1, 'user-1').allowed, true);
  const r2 = simulate(blocked);
  const gate = signOffGate(r2, 'user-1');
  assert.equal(gate.allowed, false);
  assert.match(gate.reason, /moved it to In Progress/);
});

test('signed snapshot drift is an exception even without changelog', () => {
  const s = SCENARIOS[0];
  const r = analyzeChange({
    issue: { key: 'PAY-2', summary: s.summary, statusName: 'Done', statusCategory: 'done' },
    changelog: [
      { id: '1', authorId: 'bot-1', authorName: 'Tickmark', created: '2026-12-01T09:01:00Z', items: [{ field: 'status', to: '3', toString: 'In Progress' }] },
      { id: '2', authorId: 'user-1', authorName: 'Dana', created: '2026-12-01T09:05:00Z', items: [{ field: 'status', to: '10001', toString: 'Done' }] },
    ],
    comments: [{ id: '9', authorId: 'bot-1', created: '2026-12-01T09:02:00Z', text: 'QA passed' }],
    signoffs: [{ seq: 1, approverId: 'user-1', approverName: 'Dana', at: '2026-12-01T09:03:00Z', snapshotHash: 'old' }],
    statusCategoryById: CATS,
    snapshotHash: 'new',
  });
  assert.equal(byId(r).E, 'exception');
});

test('sample size table', () => {
  assert.equal(sampleSize(0), 0);
  assert.equal(sampleSize(4), 4);
  assert.equal(sampleSize(12), 5);
  assert.equal(sampleSize(12, 'elevated'), 8);
  assert.equal(sampleSize(300), 25);
  assert.equal(sampleSize(300, 'elevated'), 40);
});

test('sampling is reproducible and order-independent', () => {
  const keys = Array.from({ length: 60 }, (_, i) => `PAY-${i + 1}`);
  const shuffled = [...keys].reverse();
  const a = drawSample(keys, 10, 'Q4-2026');
  const b = drawSample(shuffled, 10, 'Q4-2026');
  const c = drawSample(keys, 10, 'Q3-2026');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(new Set(a).size, 10);
  assert.deepEqual(sortKeys(['PAY-10', 'PAY-9', 'OPS-2']), ['OPS-2', 'PAY-9', 'PAY-10']);
  assert.equal(populationHash(keys), populationHash(shuffled));
});

test('ledger seals and detects tampering', () => {
  let head = null;
  const entries = [];
  for (let i = 0; i < 3; i += 1) {
    const e = sealEntry({ issueKey: `PAY-${i}`, approverId: 'u', approverName: 'U', at: `2026-12-0${i + 1}T00:00:00Z`, reason: 'ok', snapshotHash: 'x' }, head);
    entries.push(e);
    head = { seq: e.seq, hash: e.hash };
  }
  assert.equal(verifyChain(entries).ok, true);
  const tampered = entries.map((e) => (e.seq === 2 ? { ...e, approverName: 'Someone else' } : e));
  const v = verifyChain(tampered);
  assert.equal(v.ok, false);
  assert.equal(v.brokenAt, 2);
  assert.equal(verifyChain(entries.filter((e) => e.seq !== 2)).ok, false);
  assert.equal(canonical({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
});
