# Tickmark

**SOX change-management testing that runs on live Jira history.**

Every quarter, companies subject to SOX ask the same question about their software changes: *was each change approved, by someone independent, before release, after testing, without scope creeping afterwards?* Today the answer is assembled by hand. An auditor exports a population of Jira tickets, picks a sample in a spreadsheet, and asks engineers for screenshots of approvals and test runs. Exceptions surface months after the change shipped, when nobody remembers why.

Tickmark is an Atlassian Forge app that turns that ritual into a property of Jira itself:

- **Issue panel: audit check on every change.** Five change-management attributes are tested from the issue's real changelog, comments and attachments, with the evidence behind each tickmark. Developers see an exception *before* release, not in next quarter's audit.
- **Independent sign-off with segregation of duties enforced.** Anyone who was assigned the change or moved it into progress cannot approve it. Approvals are sealed into a SHA-256 hash-chained ledger together with a fingerprint of the approved scope; editing the scope later is flagged automatically.
- **Project page: reproducible sampling.** Define the population with JQL, pick a seeded random sample sized by a documented table, and test every sampled change. Same query + same seed = same sample, and the population hash proves the population did not change.
- **Workpaper filed in Jira.** One click writes the run (query, seed, population hash, tickmarks, exceptions with evidence) to a Jira work item the auditor can reference.
- **Rovo agent + MCP tools.** "Tickmark ITGC Auditor" answers *"Is PAY-14 audit-ready?"* or *"Test a sample of last quarter's changes"* in Rovo chat. The same three actions are exposed through the Atlassian MCP server (`rovo:mcp`), so an external agent can run the audit too.

Tickmark has no backend of its own. It reads Jira through Forge, stores sign-offs and runs in Forge KVS, and makes no calls to external domains.

## The five attributes

| | Attribute | Passes when |
|---|---|---|
| A | Authorized | A Tickmark sign-off or an approval comment (`Approved…`, `CAB approved…`, `Change approved…`) exists. |
| B | Approved before release | The first approval is dated before the last move into a Done-category status. |
| C | Segregated | At least one approver never developed the change, and the person who released it never developed it. |
| D | Tested before release | A test comment (`QA passed`, `UAT signed off`, `tests passed`…), a test/QA/UAT attachment, or a Done linked test exists before release. |
| E | Unaltered after approval | No summary, description, fix version or component edits after approval, and the signed scope fingerprint still matches. |

"Developers" are everyone who was assigned the change or moved it into an in-progress status. All timestamps are shown in UTC.

## Sampling

| Population | Normal risk | Elevated risk |
|---|---|---|
| 1–5 | all | all |
| 6–20 | 5 | 8 |
| 21–50 | 10 | 15 |
| 51–250 | 15 | 25 |
| > 250 | 25 | 40 |

Keys are sorted, hashed (SHA-256) and fed with the seed into a deterministic PRNG (xmur3 + mulberry32, partial Fisher–Yates). The table is a sensible default; teams should align it with their auditor's methodology.

## Try it (judges)

1. Open the installation link from the Devpost submission and install Tickmark on your Jira site.
2. Open any Jira project (a fresh Scrum or Kanban project works), then **Apps → Tickmark** in the project sidebar.
3. **Demo data** tab → **Create 14 demo changes**. This creates a payments team's change history in that project, labelled `tickmark-demo`, using two real identities: you and the Tickmark app user. It takes about a minute.
4. **Test a sample** tab → **Draw sample and test** (defaults: demo population, seed `FY26-Q4`, elevated risk). Review the tickmark table and the exception list, then **File workpaper in Jira**.
5. Open the change *"Tighten payout approval threshold to $10,000"* → the **Tickmark audit check** panel → write what you reviewed → **Sign off this change**. Then open *"Refactor fee calculator into its own service"*: sign-off is blocked because you moved it into progress.
6. **Sign-off ledger** tab re-verifies every seal.
7. Rovo (sites with Rovo enabled): open Rovo chat → agents → **Tickmark ITGC Auditor** → *"Test a sample of changes in project KEY"*.
8. MCP: an admin enables external MCP exposure for the app in Atlassian Administration, then a client connects to `https://mcp.atlassian.com/forge/05411e8e-a074-4b6b-9687-73d5a0ff3281` and sees the tools `tickmark-test-change`, `tickmark-run-sample`, `tickmark-verify-ledger`.

The demo works on any Jira workflow whose statuses map to the To Do / In Progress / Done categories (the defaults do).

## Develop

```bash
npm install
npm test                         # core logic: attributes, sampling, ledger
npx forge login                  # use npx: this repo pins @forge/cli
npx forge register               # first time only, writes app.id into manifest.yml
npx forge deploy -e development
npx forge install -e development --site <your-site>.atlassian.net --product jira
```

```
src/core/attributes.js   pure attribute tests (shared by panel, runs, Rovo, MCP)
src/core/sampling.js     sample-size table, seeded selection, population hash
src/core/ledger.js       hash-chained sign-off ledger
src/core/scenarios.js    demo change histories
src/jira.js              Jira REST adapter
src/service.js           review, sign-off, runs, workpaper, demo seeding
src/index.js             resolver + Rovo action handlers
src/frontend/            UI Kit issue panel and project page
```

## Permissions

`read:jira-work`, `write:jira-work` (demo data, comments, workpaper issue), `read:jira-user`, `storage:app`. No egress.

## License

MIT
