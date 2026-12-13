## Inspiration

Every public company runs the same quarterly ritual for its IT general controls. An auditor exports the population of software changes from Jira, picks a sample in a spreadsheet, and asks engineers for screenshots of approvals and test runs. For each change they check the same handful of attributes: was it approved, by someone independent, before release, after testing, and without the scope changing afterwards? Exceptions surface months after the change shipped, when the person who could explain them has moved on. All of the evidence was in Jira the whole time.

## What it does

Tickmark turns change-management testing into a property of Jira itself.

- **Audit check on every change (issue panel).** Five attributes, A to E, are tested from the work item's real changelog, comments and attachments. Each tickmark (✓ no exception, ✗ exception, … pending, – n/a) comes with the evidence behind it: who, when in UTC, which comment or changelog entry. Developers see an exception before release instead of in next quarter's audit.
- **Independent sign-off with segregation of duties enforced.** Anyone who was assigned the change or moved it into progress is blocked from approving it, with the reason shown. Every sign-off is sealed into a SHA-256 hash-chained ledger together with a fingerprint of the approved scope (summary, description, fix versions, components). If scope is edited after approval, attribute E flips to an exception automatically.
- **Reproducible sampling (project page).** Define the population with JQL, choose normal or elevated risk, give a seed. Tickmark sorts and hashes the population, sizes the sample from a documented table, draws a deterministic random sample, and tests every change with live progress. Same query + same seed = same sample, and the population hash shows the population did not change between selection and review.
- **Workpaper filed in Jira.** One click writes the run to a Jira work item: query, seed, population hash, attribute definitions, the full tickmark table and every exception with evidence. Runs are also saved and can be reopened.
- **Ledger verification.** The ledger tab re-verifies every seal and link on demand and pinpoints the first broken entry if anything was altered or removed.
- **Rovo agent "Tickmark ITGC Auditor".** Ask "Is PAY-14 audit-ready?", "Test a sample of last quarter's changes in PAY" or "Has anyone tampered with the sign-off ledger?". The agent calls Tickmark actions and answers in auditor language with tickmarks and evidence, never guessing a result.
- **MCP tools.** The same three actions are exposed through the Atlassian MCP server with the `rovo:mcp` module, so an external agent (for example an audit firm's own assistant) can test changes with the user's Jira permissions.
- **Demo data in one click.** Fourteen realistic changes for a payments team, each replaying a real history with two identities (you and the app user), covering clean changes and every exception type.

## How we built it

- Forge UI Kit for a native Jira issue panel (`jira:issuePanel`) and project page (`jira:projectPage`).
- One pure attribute engine (`src/core/attributes.js`) shared by the panel, sample runs, Rovo actions and MCP tools, so every surface gives the same answer. It reads status categories from Jira, so it works on any workflow that maps to To Do / In Progress / Done.
- Jira REST API v3 through `api.asUser()`, so testers only ever see changes they are allowed to see. The demo seeder uses `api.asApp()` for the second identity.
- Forge KVS for the sign-off ledger (hash-chained entries plus a head pointer), saved runs and per-item results (one key per tested change, so parallel testing never races).
- Long runs are orchestrated from the UI: one resolver call per sampled change, three in parallel, so no call comes close to Forge function limits and the user sees progress.
- `rovo:agent`, three `action` modules and a `rovo:mcp` module reuse the same functions.
- Unit tests replay every demo scenario through the engine and check that each one fails exactly the attribute it was built to fail, plus sampling reproducibility and ledger tamper detection.
- No egress: no external domains, no Forge LLM calls, no remote backend.

## Challenges we ran into

- Proving segregation of duties on a single-user test site. The answer was two real identities: the person clicking and the Forge app user, which shows up in Jira history as its own actor.
- Defining "developer" and "release" without custom fields: Tickmark derives them from assignee history and status-category transitions, so it needs no workflow changes.
- Making approvals tamper-evident inside an app with no backend: a hash chain in Forge storage plus a scope fingerprint at signing time.

## Accomplishments that we're proud of

- Every tickmark links back to Jira evidence, which is the standard auditors actually work to.
- The same engine answers in the issue panel, the project page, Rovo chat and over MCP.
- A judge can go from install to a filed workpaper in about three minutes.

## What we learned

Auditors and engineers already share one system of record. The missing piece was a shared definition of "audit-ready" that both can see at the moment of change.

## What's next for Tickmark

Per-project attribute configuration (approval statuses, test link types), a Bitbucket deployment check for release evidence, Confluence workpaper export, and a Marketplace listing.

