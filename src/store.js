import { kvs, WhereConditions } from '@forge/kvs';
import { sealEntry, verifyChain } from './core/ledger.js';

const pad = (n) => String(n).padStart(6, '0');

export async function appendSignoff(record) {
  const head = await kvs.get('ledger-head');
  const entry = sealEntry(record, head);
  await kvs.set(`ledger:${pad(entry.seq)}`, entry);
  await kvs.set('ledger-head', { seq: entry.seq, hash: entry.hash });
  const index = (await kvs.get(`signoffs:${record.issueKey}`)) || [];
  await kvs.set(`signoffs:${record.issueKey}`, [...index, entry.seq]);
  return entry;
}

export async function signoffsFor(issueKey) {
  const seqs = (await kvs.get(`signoffs:${issueKey}`)) || [];
  const entries = await Promise.all(seqs.map((s) => kvs.get(`ledger:${pad(s)}`)));
  return entries.filter(Boolean);
}

export async function allLedgerEntries() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('ledger:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out.sort((a, b) => a.seq - b.seq);
}

export async function verifyLedger() {
  const entries = await allLedgerEntries();
  const head = await kvs.get('ledger-head');
  const result = verifyChain(entries);
  if (result.ok && head && head.hash !== result.head) {
    return { ok: false, count: entries.length, brokenAt: head.seq, why: 'latest entries were removed', entries };
  }
  return { ...result, entries };
}

export async function saveRun(run) {
  await kvs.set(`run:${run.projectKey}:${run.id}`, run);
  const index = (await kvs.get(`runs:${run.projectKey}`)) || [];
  const summary = {
    id: run.id, name: run.name, at: run.at, by: run.by, seed: run.seed,
    population: run.population.count, sample: run.sample.length, exceptions: run.exceptionCount,
  };
  await kvs.set(`runs:${run.projectKey}`, [summary, ...index.filter((r) => r.id !== run.id)].slice(0, 25));
  return summary;
}

export async function listRuns(projectKey) {
  return (await kvs.get(`runs:${projectKey}`)) || [];
}

export async function getRun(projectKey, id) {
  return kvs.get(`run:${projectKey}:${id}`);
}

export async function updateRun(run) {
  await kvs.set(`run:${run.projectKey}:${run.id}`, run);
}
