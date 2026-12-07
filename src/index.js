import Resolver from '@forge/resolver';
import * as svc from './service.js';
import * as S from './store.js';

const resolver = new Resolver();
const accountOf = (req) => req.context.accountId;

resolver.define('review', ({ payload, context }) => svc.reviewIssue(payload.issueKey, context.accountId));
resolver.define('signOff', ({ payload, context }) => svc.signOff(payload.issueKey, context.accountId, payload.reason));
resolver.define('method', () => svc.method());
resolver.define('startRun', (req) => svc.startRun({ ...req.payload, accountId: accountOf(req) }));
resolver.define('testRunItem', ({ payload }) => svc.testRunItem(payload));
resolver.define('finishRun', ({ payload }) => svc.finishRun(payload));
resolver.define('listRuns', ({ payload }) => S.listRuns(payload.projectKey));
resolver.define('getRun', ({ payload }) => S.getRun(payload.projectKey, payload.runId));
resolver.define('fileWorkpaper', ({ payload }) => svc.fileWorkpaper(payload));
resolver.define('ledger', async () => {
  const v = await S.verifyLedger();
  return { ...v, entries: v.entries.slice(-50).reverse() };
});
resolver.define('seedScenario', (req) => svc.seedScenario({ ...req.payload, accountId: accountOf(req) }));

/** Wraps a resolver call so UI errors arrive as data instead of a generic failure. */
const definitions = resolver.getDefinitions();
export const handler = async (req, runtime) => {
  try {
    return { ok: true, data: await definitions(req, runtime) };
  } catch (e) {
    console.error(e);
    return { ok: false, error: e.message || String(e) };
  }
};

/* ---------- Rovo actions (also exposed as MCP tools) ---------- */

const issueKeyFrom = (payload) => String(payload.issueKey || payload.context?.jira?.issueKey || '').trim().toUpperCase();
const projectKeyFrom = (payload) => String(payload.projectKey || payload.context?.jira?.projectKey || '').trim().toUpperCase();

function brief(r) {
  return {
    key: r.key,
    summary: r.summary,
    status: r.status,
    conclusion: r.verdict === 'exception' ? `${r.exceptions} exception(s)` : r.verdict === 'pass' ? 'No exceptions' : 'Open: not yet fully testable',
    attributes: r.attributes.map((a) => ({
      attribute: `${a.id}. ${a.name}`,
      result: a.result,
      detail: a.detail,
      evidence: a.evidence.slice(0, 3).map((e) => [e.kind, e.by, e.at, e.ref].filter(Boolean).join(' | ')),
    })),
  };
}

export async function actionTestChange(payload) {
  try {
    const key = issueKeyFrom(payload);
    if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(key)) return { error: 'Give me a Jira work item key such as PAY-12.' };
    return brief(await svc.reviewIssue(key));
  } catch (e) {
    return { error: e.message };
  }
}

export async function actionRunSample(payload, runtime) {
  try {
    const projectKey = projectKeyFrom(payload);
    if (!projectKey) return { error: 'Tell me which Jira project to test, for example PAY.' };
    const jql = payload.jql || `project = ${projectKey} AND statusCategory = Done ORDER BY key`;
    const seed = String(payload.seed || `agent-${new Date().toISOString().slice(0, 10)}`);
    const run = await svc.runAudit({ projectKey, jql, seed, risk: payload.risk === 'elevated' ? 'elevated' : 'normal', accountId: runtime?.principal?.accountId || payload.context?.accountId });
    return {
      run: run.name,
      population: run.population,
      seed: run.seed,
      sampleSize: run.sample.length,
      exceptions: run.exceptionCount,
      results: run.results.map(brief),
      note: 'Saved to the Tickmark project page, where it can be filed as a workpaper.',
    };
  } catch (e) {
    return { error: e.message };
  }
}

export async function actionVerifyLedger() {
  try {
    const v = await S.verifyLedger();
    return {
      intact: v.ok,
      entries: v.count,
      problem: v.ok ? null : `Entry #${v.brokenAt}: ${v.why}`,
      latest: v.entries.slice(-10).reverse().map((e) => ({ seq: e.seq, issue: e.issueKey, approver: e.approverName, at: e.at, reason: e.reason, seeded: e.seeded })),
    };
  } catch (e) {
    return { error: e.message };
  }
}
