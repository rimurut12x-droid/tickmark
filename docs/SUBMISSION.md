# Codegeist 2026 submission: Tickmark

Submit at https://codegeist2026.devpost.com (Join hackathon, then Enter a submission).
Deadline: **Tuesday 2026-12-22, 12:00 PT = 20:00 UTC**. Judging 2027-01-05 to 2027-02-03 UTC: keep the app deployed and the install link working until then.

| Field | Value |
| --- | --- |
| Project name | Tickmark |
| Tagline (elevator pitch) | SOX change-management testing that runs on live Jira history: tickmarks, independent sign-off and reproducible audit samples inside Jira. |
| Category | Apps for Specialized Industries (finance / regulated companies) |
| Bonus prizes | Best Agents (Rovo / assignable agents) · Best app with Atlassian MCP |
| Built with | Atlassian Forge, UI Kit, Jira Cloud REST API, Forge KVS, Rovo agents and actions, Atlassian MCP (`rovo:mcp`), Node.js 24 |
| Installation link | https://developer.atlassian.com/console/install/05411e8e-a074-4b6b-9687-73d5a0ff3281?signature=AYABeM8cJEEH7t7wFzjRypw6C9sAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfIqWLjBHwk%2BCPZGulhoIswAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDDnikCw65UzudePhAgIBEIA71pOePa5IhLTNJ385ti%2BdGHSaNlwoVjZtXJcus9rw3N1GnSEFqQPMsCa5ZPkx0xNZkCOiQMPa1a0qQwoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEsEv2S%2FjOTwKZvphzmHRSDAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMwqSlvCJH4wmM90akAgEQgDudb%2FYJFHov%2B4KpNQsjRM5Gt5Bbsj0nAlFnOkOZnwvEXo%2B8W%2B0FhMoxCkQpsEkUxQRZGR8%2B4t33dvQevQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd%2BIcuGaFko7eTEM76rg51AAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy0M9dOrXB3sgIBqiMCARCAOzfDpwfjgzs9AaKZX7nQ3H1Smji1ICkKM0QUTtPppoXY7ztxu6AVfPih6bj8QfjyyCpRejNfdTmM6NkDAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJ4i%2FLZcqhbZT0ivbBtW2YH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJoY2jvooC1BonOy6MgkjqYDNaTne92nWsgkYB4mcsz1KFyCwKwpBB7vkRiF8gV9veJFeII77%2BpWFeVWmIE%2FITGX8s%3D&product=jira |
| App ID | `05411e8e-a074-4b6b-9687-73d5a0ff3281` |
| Repo (optional) | https://github.com/rimurut12x-droid/tickmark |
| Demo video (YouTube, public) | https://youtu.be/sG_2I10VSd0 |
| Team | solo |

## Text description (paste into "About the project")

### Inspiration

Every public company runs the same quarterly ritual for its IT general controls. An auditor exports the population of software changes from Jira, picks a sample in a spreadsheet, and asks engineers for screenshots of approvals and test runs. For each change they check the same handful of attributes: was it approved, by someone independent, before release, after testing, and without the scope changing afterwards? Exceptions surface months after the change shipped, when the person who could explain them has moved on. All of the evidence was in Jira the whole time.

### What it does

Tickmark turns change-management testing into a property of Jira itself.

- **Audit check on every change (issue panel).** Five attributes, A to E, are tested from the work item's real changelog, comments and attachments. Each tickmark (✓ no exception, ✗ exception, … pending, – n/a) comes with the evidence behind it: who, when in UTC, which comment or changelog entry. Developers see an exception before release instead of in next quarter's audit.
- **Independent sign-off with segregation of duties enforced.** Anyone who was assigned the change or moved it into progress is blocked from approving it, with the reason shown. Every sign-off is sealed into a SHA-256 hash-chained ledger together with a fingerprint of the approved scope (summary, description, fix versions, components). If scope is edited after approval, attribute E flips to an exception automatically.
- **Reproducible sampling (project page).** Define the population with JQL, choose normal or elevated risk, give a seed. Tickmark sorts and hashes the population, sizes the sample from a documented table, draws a deterministic random sample, and tests every change with live progress. Same query + same seed = same sample, and the population hash shows the population did not change between selection and review.
- **Workpaper filed in Jira.** One click writes the run to a Jira work item: query, seed, population hash, attribute definitions, the full tickmark table and every exception with evidence. Runs are also saved and can be reopened.
- **Ledger verification.** The ledger tab re-verifies every seal and link on demand and pinpoints the first broken entry if anything was altered or removed.
- **Rovo agent "Tickmark ITGC Auditor".** Ask "Is PAY-14 audit-ready?", "Test a sample of last quarter's changes in PAY" or "Has anyone tampered with the sign-off ledger?". The agent calls Tickmark actions and answers in auditor language with tickmarks and evidence, never guessing a result.
- **MCP tools.** The same three actions are exposed through the Atlassian MCP server with the `rovo:mcp` module, so an external agent (for example an audit firm's own assistant) can test changes with the user's Jira permissions.
- **Demo data in one click.** Fourteen realistic changes for a payments team, each replaying a real history with two identities (you and the app user), covering clean changes and every exception type.

### How we built it

- Forge UI Kit for a native Jira issue panel (`jira:issuePanel`) and project page (`jira:projectPage`).
- One pure attribute engine (`src/core/attributes.js`) shared by the panel, sample runs, Rovo actions and MCP tools, so every surface gives the same answer. It reads status categories from Jira, so it works on any workflow that maps to To Do / In Progress / Done.
- Jira REST API v3 through `api.asUser()`, so testers only ever see changes they are allowed to see. The demo seeder uses `api.asApp()` for the second identity.
- Forge KVS for the sign-off ledger (hash-chained entries plus a head pointer), saved runs and per-item results (one key per tested change, so parallel testing never races).
- Long runs are orchestrated from the UI: one resolver call per sampled change, three in parallel, so no call comes close to Forge function limits and the user sees progress.
- `rovo:agent`, three `action` modules and a `rovo:mcp` module reuse the same functions.
- Unit tests replay every demo scenario through the engine and check that each one fails exactly the attribute it was built to fail, plus sampling reproducibility and ledger tamper detection.
- No egress: no external domains, no Forge LLM calls, no remote backend.

### Challenges we ran into

- Proving segregation of duties on a single-user test site. The answer was two real identities: the person clicking and the Forge app user, which shows up in Jira history as its own actor.
- Defining "developer" and "release" without custom fields: Tickmark derives them from assignee history and status-category transitions, so it needs no workflow changes.
- Making approvals tamper-evident inside an app with no backend: a hash chain in Forge storage plus a scope fingerprint at signing time.

### Accomplishments that we're proud of

- Every tickmark links back to Jira evidence, which is the standard auditors actually work to.
- The same engine answers in the issue panel, the project page, Rovo chat and over MCP.
- A judge can go from install to a filed workpaper in about three minutes.

### What we learned

Auditors and engineers already share one system of record. The missing piece was a shared definition of "audit-ready" that both can see at the moment of change.

### What's next for Tickmark

Per-project attribute configuration (approval statuses, test link types), a Bitbucket deployment check for release evidence, Confluence workpaper export, and a Marketplace listing.

## Category + bonus explanation (paste into the "how it meets the requirement" / bonus fields)

**Main technology requirement.** Tickmark is a Forge app (UI Kit, Node.js 24 runtime) that integrates with Jira through a `jira:issuePanel`, a `jira:projectPage` and the Jira REST API v3, and with Rovo through `rovo:agent`, `action` and `rovo:mcp` modules. All data stays in Forge KVS; there is no external backend.

**Specialized Industries.** Built for finance teams and any company subject to SOX (or similar regimes such as SOC 1, ISO 27001 change management and DORA). It encodes the insider knowledge of IT audit: the five standard change-management attributes, sample sizing by population and risk, reproducible selection, and workpaper conventions such as tickmarks and population completeness hashes.

**Best Agents (Rovo).** The `tickmark-auditor` `rovo:agent` uses three reusable actions: `tickmark-test-change` (GET, one work item), `tickmark-run-sample` (GET, seeded sample of a project or JQL population, saved as a run), and `tickmark-verify-ledger` (GET). The prompt forces the agent to call an action instead of guessing and to cite evidence for every exception. The agent and its actions are declared in `manifest.yml` and share the engine shown in the demo video.

**Best app with Atlassian MCP.** The `rovo:mcp` module `tickmark-mcp` exposes the same three actions as MCP tools. An admin enables external MCP exposure for the app in Atlassian Administration; clients connect to `https://mcp.atlassian.com/forge/05411e8e-a074-4b6b-9687-73d5a0ff3281` with OAuth 2.1 and call the tools with the signed-in user's Jira permissions.

## Testing instructions for judges (paste)

1. Install Tickmark with the installation link above on a Jira Cloud site (choose Jira).
2. Open any project you can create work items in (a fresh Scrum or Kanban project is fine). In the project sidebar open **Apps → Tickmark**.
3. **Demo data** tab → **Create 14 demo changes** (about one minute). The table lists each created work item and the audit outcome it was built to show.
4. **Test a sample** tab → keep the defaults (demo population, seed `FY26-Q4`, elevated risk) → **Draw sample and test**. Review the tickmarks and exceptions, then **File workpaper in Jira** and open the created work item.
5. Open the work item "Tighten payout approval threshold to $10,000" → **Tickmark audit check** panel → describe what you reviewed → **Sign off this change**. Then open "Refactor fee calculator into its own service": sign-off is blocked because you moved it into progress (segregation of duties).
6. **Sign-off ledger** tab: every seal is re-verified.
7. Rovo (only on sites with Rovo enabled): open Rovo chat → **Tickmark ITGC Auditor** → "Test a sample of changes in project KEY with seed FY26-Q4" or "Is KEY-13 audit-ready?".
8. MCP (optional): Atlassian Administration → enable external MCP exposure for Tickmark → connect an MCP client to `https://mcp.atlassian.com/forge/05411e8e-a074-4b6b-9687-73d5a0ff3281`.

No configuration, API keys or external services are needed. The default workflow status categories (To Do / In Progress / Done) are all Tickmark requires.
