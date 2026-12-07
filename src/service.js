import { kvs } from '@forge/kvs';
import { analyzeChange, signOffGate, ATTRIBUTES, DEFAULT_CONFIG } from './core/attributes.js';
import { drawSample, sampleSize, populationHash, sortKeys, SAMPLE_TABLE } from './core/sampling.js';
import { SCENARIOS, DEMO_LABEL } from './core/scenarios.js';
import { doc, p, strong, code, heading, table } from './core/adf.js';
import * as J from './jira.js';
import * as S from './store.js';

const TICK = { pass: '✓', exception: '✗', pending: '…', na: '–' };

export async function reviewIssue(issueKey, accountId) {
  const [issue, changelog, comments, cats, signoffs] = await Promise.all([
    J.getIssue(issueKey), J.getChangelog(issueKey), J.getComments(issueKey), J.statusCategoryById(), S.signoffsFor(issueKey),
  ]);
  const analysis = analyzeChange({ issue, changelog, comments, statusCategoryById: cats, signoffs, snapshotHash: issue.snapshotHash });
  return {
    ...analysis,
    projectKey: issue.projectKey,
    signoffs: signoffs.map((s) => ({ seq: s.seq, by: s.approverName, at: s.at, reason: s.reason, hash: s.hash, seeded: s.seeded })),
    gate: accountId ? signOffGate(analysis, accountId) : null,
  };
}

export async function signOff(issueKey, accountId, reason) {
  const review = await reviewIssue(issueKey, accountId);
  if (!review.gate.allowed) throw new Error(review.gate.reason);
  const me = await J.myself();
  const issue = await J.getIssue(issueKey);
  const entry = await S.appendSignoff({
    issueKey,
    approverId: accountId,
    approverName: me.displayName,
    at: new Date().toISOString(),
    reason: (reason || '').slice(0, 500) || 'Approved',
    snapshotHash: issue.snapshotHash,
  });
  return { entry, review: await reviewIssue(issueKey, accountId) };
}

export async function startRun({ projectKey, jql, seed, risk = 'normal', name, accountId }) {
  const { keys, truncated } = await J.searchKeys(jql);
  const population = sortKeys(keys);
  const size = sampleSize(population.length, risk);
  const sample = drawSample(population, size, seed);
  const me = await J.myself();
  const run = {
    id: `${Date.now().toString(36)}`,
    projectKey,
    name: name || `Change management test ${new Date().toISOString().slice(0, 10)}`,
    at: new Date().toISOString(),
    by: me.displayName,
    byId: accountId,
    jql,
    seed,
    risk,
    population: { count: population.length, hash: populationHash(population), truncated },
    sample,
    results: [],
    exceptionCount: 0,
    status: 'testing',
  };
  await S.updateRun(run);
  return run;
}

/** Tests one sampled change and stores it under its own key (no write races). */
export async function testRunItem({ projectKey, runId, issueKey }) {
  const run = await S.getRun(projectKey, runId);
  if (!run || !run.sample.includes(issueKey)) throw new Error(`${issueKey} is not in the sample for this run.`);
  const review = await reviewIssue(issueKey);
  const { gate, ...result } = review;
  await kvs.set(`runitem:${runId}:${issueKey}`, result);
  return result;
}

export async function finishRun({ projectKey, runId }) {
  const run = await S.getRun(projectKey, runId);
  const results = (await Promise.all(run.sample.map((k) => kvs.get(`runitem:${runId}:${k}`)))).filter(Boolean);
  if (results.length !== run.sample.length) throw new Error(`Only ${results.length} of ${run.sample.length} sampled changes have been tested.`);
  run.results = results;
  run.exceptionCount = results.filter((r) => r.verdict === 'exception').length;
  run.status = 'complete';
  await S.saveRun(run);
  await Promise.all(run.sample.map((k) => kvs.delete(`runitem:${runId}:${k}`)));
  return run;
}

/** One-shot run for Rovo / MCP callers: same steps, small sample cap. */
export async function runAudit({ projectKey, jql, seed, risk, accountId }) {
  const run = await startRun({ projectKey, jql, seed, risk, accountId, name: `Agent run ${new Date().toISOString().slice(0, 16)} UTC` });
  if (run.sample.length > 25) throw new Error(`Sample of ${run.sample.length} is too large for a single agent call. Use the Tickmark project page.`);
  for (let i = 0; i < run.sample.length; i += 5) {
    await Promise.all(run.sample.slice(i, i + 5).map((issueKey) => testRunItem({ projectKey, runId: run.id, issueKey })));
  }
  return finishRun({ projectKey, runId: run.id });
}

export async function fileWorkpaper({ projectKey, runId }) {
  const run = await S.getRun(projectKey, runId);
  if (!run || run.status !== 'complete') throw new Error('Finish the run before filing a workpaper.');
  if (run.workpaperKey) return { key: run.workpaperKey, existing: true };
  const rows = run.results.map((r) => [r.key, r.summary, ...r.attributes.map((a) => TICK[a.result]), r.verdict === 'exception' ? 'Exception' : r.verdict === 'pass' ? 'No exception' : 'Open']);
  const exceptions = run.results.filter((r) => r.verdict === 'exception').flatMap((r) => r.attributes
    .filter((a) => a.result === 'exception')
    .map((a) => p(strong(`${r.key} · ${a.id} ${a.name}: `), a.detail)));
  const body = doc(
    p('Prepared by ', strong(run.by), ` on ${run.at.replace('T', ' ').slice(0, 16)} UTC with Tickmark.`),
    heading(3, 'Population and sample'),
    p('Population query: ', code(run.jql)),
    p(`Population: ${run.population.count} changes. Population hash (SHA-256 of sorted keys): `, code(run.population.hash)),
    p(`Sample: ${run.sample.length} changes, ${run.risk} risk, seed `, code(run.seed), '. Re-running Tickmark with the same query and seed reselects the same changes.'),
    heading(3, 'Attributes tested'),
    ...ATTRIBUTES.map((a) => p(strong(`${a.id}. ${a.name}: `), a.question)),
    p('Tickmarks: ✓ no exception · ✗ exception · – not applicable · … not yet determinable.'),
    heading(3, 'Results'),
    table(['Key', 'Change', 'A', 'B', 'C', 'D', 'E', 'Conclusion'], rows),
    heading(3, `Exceptions (${run.exceptionCount} of ${run.sample.length} changes)`),
    ...(exceptions.length ? exceptions : [p('None noted.')]),
  );
  const issueTypeId = await J.standardIssueTypeId(projectKey);
  const created = await J.createIssue({
    project: { key: projectKey },
    issuetype: { id: issueTypeId },
    summary: `ITGC workpaper: ${run.name}`.slice(0, 250),
    description: body,
    labels: ['tickmark-workpaper'],
  });
  run.workpaperKey = created.key;
  await S.updateRun(run);
  return { key: created.key, existing: false };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Creates one demo change and replays its history as two real actors. */
export async function seedScenario({ projectKey, index, accountId }) {
  const scenario = SCENARIOS[index];
  if (!scenario) throw new Error(`No demo scenario #${index}.`);
  const issueTypeId = await J.standardIssueTypeId(projectKey);
  const created = await J.createIssue({
    project: { key: projectKey },
    issuetype: { id: issueTypeId },
    summary: scenario.summary,
    labels: [DEMO_LABEL],
    description: doc(p(`Demo change created by Tickmark. Expected audit outcome: ${scenario.expect}.`)),
  });
  const key = created.key;
  const me = await J.myself();
  const as = (who) => (who === 'bot' ? 'app' : 'user');
  for (const [op, who, arg] of scenario.steps) {
    await sleep(1100);
    if (op === 'progress') await J.transitionTo(key, 'indeterminate', as(who));
    else if (op === 'done') await J.transitionTo(key, 'done', as(who));
    else if (op === 'comment') await J.addComment(key, doc(p(arg)), as(who));
    else if (op === 'edit') {
      const description = await J.getDescription(key, 'app');
      await J.updateIssue(key, { description: { ...description, content: [...(description?.content || []), p(arg)] } }, 'app');
    } else if (op === 'signoff') {
      const issue = await J.getIssue(key);
      await S.appendSignoff({
        issueKey: key, approverId: accountId, approverName: me.displayName,
        at: new Date().toISOString(), reason: arg, snapshotHash: issue.snapshotHash, seeded: true,
      });
    }
  }
  return { key, summary: scenario.summary, expect: scenario.expect };
}

export function method() {
  return { attributes: ATTRIBUTES, sampleTable: SAMPLE_TABLE.map((r) => ({ ...r, maxPopulation: r.maxPopulation === Infinity ? null : r.maxPopulation })), config: DEFAULT_CONFIG, scenarios: SCENARIOS.map((s) => ({ summary: s.summary, expect: s.expect })), demoLabel: DEMO_LABEL };
}
