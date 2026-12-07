import api, { route } from '@forge/api';
import { adfToText } from './core/adf.js';
import { hashOf } from './core/hash.js';

const actor = (as) => (as === 'app' ? api.asApp() : api.asUser());

export async function jira(as, path, { method = 'GET', body } = {}) {
  const res = await actor(as).requestJira(path, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 204) return null;
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try {
      const j = JSON.parse(text);
      msg = [...(j.errorMessages || []), ...Object.values(j.errors || {})].join(' ') || text;
    } catch { /* keep raw text */ }
    const err = new Error(`Jira ${res.status}: ${msg}`.slice(0, 400));
    err.status = res.status;
    throw err;
  }
  return text ? JSON.parse(text) : null;
}

let statusCache = null;
export async function statusCategoryById() {
  if (statusCache) return statusCache;
  const list = await jira('user', route`/rest/api/3/status`);
  statusCache = Object.fromEntries(list.map((s) => [String(s.id), s.statusCategory?.key || 'indeterminate']));
  return statusCache;
}

export async function myself() {
  return jira('user', route`/rest/api/3/myself`);
}

const ISSUE_FIELDS = 'summary,status,assignee,attachment,issuelinks,description,fixVersions,components,project,labels';

export async function getIssue(key, as = 'user') {
  const raw = await jira(as, route`/rest/api/3/issue/${key}?fields=${ISSUE_FIELDS}`);
  const f = raw.fields;
  const links = (f.issuelinks || []).map((l) => l.outwardIssue || l.inwardIssue).filter(Boolean).map((i) => ({
    key: i.key,
    summary: i.fields?.summary,
    issuetype: i.fields?.issuetype?.name,
    statusCategory: i.fields?.status?.statusCategory?.key,
    labels: [],
  }));
  return {
    key: raw.key,
    id: raw.id,
    projectKey: f.project?.key,
    summary: f.summary,
    statusName: f.status?.name,
    statusCategory: f.status?.statusCategory?.key,
    assigneeId: f.assignee?.accountId,
    assigneeName: f.assignee?.displayName,
    labels: f.labels || [],
    attachments: (f.attachment || []).map((a) => ({ filename: a.filename, created: a.created, authorName: a.author?.displayName })),
    links,
    snapshotHash: snapshotOf(f),
  };
}

/** Hash of the fields that define the approved scope of a change. */
export function snapshotOf(fields) {
  return hashOf({
    summary: fields.summary || '',
    description: adfToText(fields.description).trim(),
    fixVersions: (fields.fixVersions || []).map((v) => v.name).sort(),
    components: (fields.components || []).map((c) => c.name).sort(),
  });
}

export async function getChangelog(key) {
  const out = [];
  let startAt = 0;
  for (let page = 0; page < 10; page += 1) {
    const res = await jira('user', route`/rest/api/3/issue/${key}/changelog?startAt=${startAt}&maxResults=100`);
    for (const h of res.values || []) {
      out.push({
        id: h.id,
        authorId: h.author?.accountId,
        authorName: h.author?.displayName,
        created: h.created,
        items: (h.items || []).map((i) => ({ field: i.field, fieldId: i.fieldId, from: i.from, fromString: i.fromString, to: i.to, toString: i.toString })),
      });
    }
    startAt += (res.values || []).length;
    if (res.isLast || !(res.values || []).length) break;
  }
  return out;
}

export async function getComments(key) {
  const res = await jira('user', route`/rest/api/3/issue/${key}/comment?maxResults=100&orderBy=created`);
  return (res.comments || []).map((c) => ({
    id: c.id,
    authorId: c.author?.accountId,
    authorName: c.author?.displayName,
    created: c.created,
    text: adfToText(c.body).trim(),
  }));
}

/** Every issue key matching the JQL, capped so a run stays inside function limits. */
export async function searchKeys(jql, cap = 2000) {
  const keys = [];
  let nextPageToken;
  do {
    const res = await jira('user', route`/rest/api/3/search/jql`, {
      method: 'POST',
      body: { jql, fields: ['summary'], maxResults: 500, ...(nextPageToken ? { nextPageToken } : {}) },
    });
    for (const i of res.issues || []) keys.push(i.key);
    nextPageToken = res.nextPageToken;
  } while (nextPageToken && keys.length < cap);
  return { keys: keys.slice(0, cap), truncated: Boolean(nextPageToken) };
}

export async function transitionTo(key, category, as) {
  const res = await jira(as, route`/rest/api/3/issue/${key}/transitions`);
  const t = (res.transitions || []).find((x) => x.to?.statusCategory?.key === category);
  if (!t) throw new Error(`No transition to a "${category}" status from the current status of ${key}.`);
  await jira(as, route`/rest/api/3/issue/${key}/transitions`, { method: 'POST', body: { transition: { id: t.id } } });
  return t.to?.name;
}

export async function addComment(key, adfBody, as) {
  return jira(as, route`/rest/api/3/issue/${key}/comment`, { method: 'POST', body: { body: adfBody } });
}

export async function standardIssueTypeId(projectKey) {
  const res = await jira('user', route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  const types = (res.issueTypes || res.values || []).filter((t) => !t.subtask);
  const pick = types.find((t) => /^task$/i.test(t.name)) || types.find((t) => /story/i.test(t.name)) || types[0];
  if (!pick) throw new Error(`Project ${projectKey} has no issue type I can create.`);
  return pick.id;
}

export async function createIssue(fields, as = 'user') {
  return jira(as, route`/rest/api/3/issue`, { method: 'POST', body: { fields } });
}

export async function updateIssue(key, fields, as) {
  return jira(as, route`/rest/api/3/issue/${key}`, { method: 'PUT', body: { fields } });
}

export async function getDescription(key, as) {
  const raw = await jira(as, route`/rest/api/3/issue/${key}?fields=description`);
  return raw.fields.description;
}
