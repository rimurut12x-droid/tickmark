/**
 * Tickmark attribute tests for one Jira change.
 *
 * Pure function: everything it needs is passed in, so the same code runs in
 * the issue panel, the sample run, the Rovo action and the unit tests.
 */

export const ATTRIBUTES = [
  { id: 'A', name: 'Authorized', question: 'Was the change approved?' },
  { id: 'B', name: 'Approved before release', question: 'Was approval recorded before the change was moved to Done?' },
  { id: 'C', name: 'Segregated', question: 'Is the approver independent of the developer, and did someone other than the developer release it?' },
  { id: 'D', name: 'Tested before release', question: 'Is there test evidence dated before release?' },
  { id: 'E', name: 'Unaltered after approval', question: 'Did scope stay the same after approval?' },
];

export const DEFAULT_CONFIG = {
  approvalPattern: '^\\s*(approved|cab approved|change approved|approval granted)\\b',
  testPattern: '\\b(qa passed|uat passed|uat signed off|tests? passed|tested in staging|verified in staging|regression passed)\\b',
  testAttachmentPattern: '(test|qa|uat)',
  scopeFields: ['summary', 'description', 'Fix Version', 'fixVersions', 'Component', 'components'],
};

const ms = (iso) => (iso ? new Date(iso).getTime() : Number.NaN);

function regex(source) {
  try {
    return new RegExp(source, 'i');
  } catch {
    return null;
  }
}

/**
 * @param {object} input
 * @param {object} input.issue      {key, summary, statusName, statusCategory, assigneeId, assigneeName, attachments[], links[]}
 * @param {Array}  input.changelog  [{id, authorId, authorName, created, items:[{field, from, fromString, to, toString}]}]
 * @param {Array}  input.comments   [{id, authorId, authorName, created, text}]
 * @param {object} input.statusCategoryById  {statusId: 'new'|'indeterminate'|'done'}
 * @param {Array}  input.signoffs   ledger entries for this issue
 * @param {string} input.snapshotHash  hash of the current scope fields
 * @param {object} [input.config]
 */
export function analyzeChange({ issue, changelog = [], comments = [], statusCategoryById = {}, signoffs = [], snapshotHash, config = {} }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const names = new Map();
  const remember = (id, name) => {
    if (id && name && !names.has(id)) names.set(id, name);
  };
  const history = [...changelog].sort((a, b) => ms(a.created) - ms(b.created));
  history.forEach((h) => remember(h.authorId, h.authorName));
  comments.forEach((c) => remember(c.authorId, c.authorName));
  signoffs.forEach((s) => remember(s.approverId, s.approverName));
  remember(issue.assigneeId, issue.assigneeName);

  // 1. Status timeline and developers.
  const transitions = [];
  const developers = new Map(); // id -> reason
  if (issue.assigneeId) developers.set(issue.assigneeId, 'current assignee');
  for (const h of history) {
    for (const item of h.items || []) {
      if (item.field === 'assignee' && item.to) {
        remember(item.to, item.toString);
        if (!developers.has(item.to)) developers.set(item.to, 'was assigned the change');
      }
      if (item.field === 'status') {
        const cat = statusCategoryById[item.to] || guessCategory(item.toString);
        transitions.push({ at: h.created, authorId: h.authorId, to: item.toString, cat, ref: h.id });
        if (cat === 'indeterminate' && h.authorId && !developers.has(h.authorId)) {
          developers.set(h.authorId, `moved it to ${item.toString}`);
        }
      }
    }
  }

  // 2. Release (implementation) = last move into a Done-category status, if it is Done now.
  const isDone = issue.statusCategory === 'done';
  const release = isDone ? [...transitions].reverse().find((t) => t.cat === 'done') || null : null;
  const releasedAt = release ? ms(release.at) : Number.NaN;

  // 3. Approvals: Tickmark sign-offs + approval comments.
  const approvalRe = regex(cfg.approvalPattern);
  const approvals = [
    ...signoffs.map((s) => ({
      kind: 'signoff', at: s.at, by: s.approverId, ref: `ledger #${s.seq}`,
      text: s.reason, snapshotHash: s.snapshotHash, seeded: s.seeded,
    })),
    ...comments
      .filter((c) => approvalRe && approvalRe.test(c.text || ''))
      .map((c) => ({ kind: 'comment', at: c.created, by: c.authorId, ref: `comment ${c.id}`, text: trim(c.text) })),
  ].sort((a, b) => ms(a.at) - ms(b.at));

  const independent = approvals.filter((a) => !developers.has(a.by));
  const reference = independent.find((a) => !release || ms(a.at) < releasedAt) || independent[0] || approvals[0] || null;

  const who = (id) => names.get(id) || 'Unknown user';
  const ev = (a) => ({ kind: a.kind, at: a.at, by: who(a.by), ref: a.ref, text: a.text });
  const results = [];

  // A. Authorized
  results.push(
    approvals.length
      ? res('A', 'pass', `${approvals.length} approval${approvals.length > 1 ? 's' : ''} found.`, approvals.map(ev))
      : res('A', isDone ? 'exception' : 'pending', isDone ? 'Released with no approval on record.' : 'Not approved yet.', []),
  );

  // B. Approved before release
  if (!approvals.length) {
    results.push(res('B', isDone ? 'exception' : 'pending', isDone ? 'No approval to compare with the release date.' : 'Waiting for approval and release.', []));
  } else if (!release) {
    results.push(res('B', 'pending', 'Not released yet.', []));
  } else {
    const before = approvals.filter((a) => ms(a.at) < releasedAt);
    results.push(
      before.length
        ? res('B', 'pass', `Approved ${gap(ms(before[0].at), releasedAt)} before release.`, [ev(before[0]), relEv(release, who)])
        : res('B', 'exception', `First approval came ${gap(releasedAt, ms(approvals[0].at))} after release.`, [relEv(release, who), ev(approvals[0])]),
    );
  }

  // C. Segregated
  {
    const problems = [];
    const evidence = [];
    if (approvals.length && !independent.length) {
      const a = approvals[0];
      problems.push(`approver ${who(a.by)} is also a developer (${developers.get(a.by)})`);
      evidence.push(ev(a));
    }
    if (release && developers.has(release.authorId)) {
      problems.push(`${who(release.authorId)} developed and released the change (${developers.get(release.authorId)})`);
      evidence.push(relEv(release, who));
    }
    if (problems.length) {
      results.push(res('C', 'exception', capital(problems.join('; ')) + '.', evidence));
    } else if (!approvals.length && !release) {
      results.push(res('C', 'pending', 'Nothing to compare yet.', []));
    } else {
      const parts = [];
      if (independent.length) parts.push(`approver ${who(independent[0].by)} is independent`);
      if (release) parts.push(`released by ${who(release.authorId)}, who did not develop it`);
      const open = !release ? ' Release still pending.' : !approvals.length ? ' Approval still pending.' : '';
      const state = release && approvals.length ? 'pass' : release ? 'na' : 'pending';
      results.push(res('C', state, capital(parts.join('; ')) + '.' + open, [
        ...(independent.length ? [ev(independent[0])] : []),
        ...(release ? [relEv(release, who)] : []),
      ]));
    }
  }

  // D. Tested before release
  {
    const testRe = regex(cfg.testPattern);
    const attachRe = regex(cfg.testAttachmentPattern);
    const evidence = [
      ...comments.filter((c) => testRe && testRe.test(c.text || ''))
        .map((c) => ({ kind: 'comment', at: c.created, by: who(c.authorId), ref: `comment ${c.id}`, text: trim(c.text) })),
      ...(issue.attachments || []).filter((a) => attachRe && attachRe.test(a.filename || ''))
        .map((a) => ({ kind: 'attachment', at: a.created, by: a.authorName || 'Unknown user', ref: a.filename })),
      ...(issue.links || []).filter((l) => /test/i.test(`${l.issuetype || ''} ${(l.labels || []).join(' ')}`) && l.statusCategory === 'done')
        .map((l) => ({ kind: 'linked test', at: null, by: '', ref: l.key, text: l.summary })),
    ];
    if (!release) {
      results.push(evidence.length
        ? res('D', 'pass', 'Test evidence on record.', evidence)
        : res('D', 'pending', 'No test evidence yet.', []));
    } else {
      const before = evidence.filter((e) => e.at === null || ms(e.at) < releasedAt);
      results.push(before.length
        ? res('D', 'pass', `${before.length} piece${before.length > 1 ? 's' : ''} of test evidence before release.`, before)
        : res('D', 'exception', evidence.length ? 'Test evidence exists, but only after release.' : 'Released with no test evidence.', evidence));
    }
  }

  // E. Unaltered after approval
  if (!reference) {
    results.push(res('E', isDone ? 'na' : 'pending', 'No approval to compare against.', []));
  } else {
    const fields = new Set(cfg.scopeFields.map((f) => f.toLowerCase()));
    const edits = history.filter((h) => ms(h.created) > ms(reference.at))
      .flatMap((h) => (h.items || []).filter((i) => fields.has(String(i.field).toLowerCase()))
        .map((i) => ({ kind: 'edit', at: h.created, by: who(h.authorId), ref: `change ${h.id}`, text: `${i.field} changed` })));
    const drift = reference.kind === 'signoff' && reference.snapshotHash && snapshotHash && reference.snapshotHash !== snapshotHash;
    if (edits.length || drift) {
      results.push(res('E', 'exception',
        edits.length ? `Scope changed ${edits.length} time${edits.length > 1 ? 's' : ''} after approval.` : 'Scope no longer matches the signed snapshot.',
        [ev(reference), ...edits]));
    } else {
      results.push(res('E', 'pass', 'No scope edits after approval.', [ev(reference)]));
    }
  }

  const exceptions = results.filter((r) => r.result === 'exception').length;
  const verdict = exceptions ? 'exception' : results.some((r) => r.result === 'pending') ? 'open' : 'pass';
  return {
    key: issue.key,
    summary: issue.summary,
    status: issue.statusName,
    released: release ? { at: release.at, by: who(release.authorId) } : null,
    verdict,
    exceptions,
    attributes: results,
    developers: [...developers.entries()].map(([id, why]) => ({ id, name: who(id), why })),
    approvers: [...new Set(approvals.map((a) => a.by))].map((id) => ({ id, name: who(id) })),
  };
}

/** Can this user sign off right now? Same SoD rule the audit applies afterwards. */
export function signOffGate(analysis, accountId) {
  const dev = analysis.developers.find((d) => d.id === accountId);
  if (dev) return { allowed: false, reason: `You can't approve this change: you ${dev.why}. Ask someone independent of the work.` };
  if (analysis.approvers.some((a) => a.id === accountId)) return { allowed: false, reason: 'You have already approved this change.' };
  if (analysis.released) return { allowed: true, warning: 'This change is already released. A sign-off now is recorded as retrospective and attribute B stays an exception.' };
  return { allowed: true };
}

function res(id, result, detail, evidence) {
  const a = ATTRIBUTES.find((x) => x.id === id);
  return { id, name: a.name, result, detail, evidence };
}

function relEv(release, who) {
  return { kind: 'release', at: release.at, by: who(release.authorId), ref: `change ${release.ref}`, text: `Moved to ${release.to}` };
}

function guessCategory(name = '') {
  const n = name.toLowerCase();
  if (/(done|closed|resolved|released|deployed|complete)/.test(n)) return 'done';
  if (/(to do|todo|open|backlog|new)/.test(n)) return 'new';
  return 'indeterminate';
}

function gap(from, to) {
  const s = Math.max(0, Math.round((to - from) / 1000));
  if (s < 90) return `${s}s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} days`;
}

function trim(text = '') {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > 140 ? `${t.slice(0, 137)}...` : t;
}

function capital(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
