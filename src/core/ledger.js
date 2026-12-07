import { hashOf } from './hash.js';

export const GENESIS = '0'.repeat(64);

/** Fields covered by the hash. Anything else on an entry is display-only. */
function body(entry) {
  return {
    seq: entry.seq,
    issueKey: entry.issueKey,
    approverId: entry.approverId,
    approverName: entry.approverName,
    at: entry.at,
    reason: entry.reason,
    snapshotHash: entry.snapshotHash,
    seeded: Boolean(entry.seeded),
    prevHash: entry.prevHash,
  };
}

export function sealEntry(record, head) {
  const seq = head ? head.seq + 1 : 1;
  const prevHash = head ? head.hash : GENESIS;
  const entry = { ...record, seq, prevHash, seeded: Boolean(record.seeded) };
  return { ...entry, hash: hashOf(body(entry)) };
}

/** Walk the chain in order; report the first entry whose link or seal is broken. */
export function verifyChain(entries) {
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);
  let prevHash = GENESIS;
  for (let i = 0; i < sorted.length; i += 1) {
    const e = sorted[i];
    if (e.seq !== i + 1) return { ok: false, count: sorted.length, brokenAt: i + 1, why: `missing entry #${i + 1}` };
    if (e.prevHash !== prevHash) return { ok: false, count: sorted.length, brokenAt: e.seq, why: 'link to previous entry does not match' };
    if (hashOf(body(e)) !== e.hash) return { ok: false, count: sorted.length, brokenAt: e.seq, why: 'entry contents changed after it was sealed' };
    prevHash = e.hash;
  }
  return { ok: true, count: sorted.length, head: prevHash };
}
