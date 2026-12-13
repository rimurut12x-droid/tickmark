# Devpost additional info (copy each block)

## Explain how your project meets the main technology requirement

Tickmark is built entirely on Atlassian Forge (UI Kit, Node.js runtime, Forge KVS) with no external backend and no egress.

- Jira: a jira:issuePanel tests five change-management attributes on every work item from its real changelog, comments and attachments, and records independent sign-offs. A jira:projectPage draws reproducible audit samples from a JQL population, tests them, and files the workpaper back into Jira as a work item. All Jira access goes through the Jira REST API v3 with api.asUser(), so users only see changes they are allowed to see.
- Forge KVS: stores the SHA-256 hash-chained sign-off ledger, saved runs and per-change results.
- Rovo: a rovo:agent ("Tickmark ITGC Auditor") with three actions (test a change, run a sample, verify the ledger) answers audit questions in Rovo chat by calling those actions.
- Atlassian MCP: a rovo:mcp module exposes the same three actions as MCP tools, so an external assistant can run the same audit tests with the user's Jira permissions.

## Please explain why you chose the above track

Tickmark is built for finance teams and every company subject to SOX, and the same controls appear in SOC 1, ISO 27001 and DORA. It encodes specialist IT-audit knowledge that generic Jira apps do not have: the five standard change-management attributes, segregation of duties, sample sizing by population and risk, reproducible selection with a population hash, and workpaper conventions such as tickmarks. Today this testing is done by hand in spreadsheets once a quarter; Tickmark makes it part of Jira at the moment of change.

## Please tell us about your experience building with Forge

What worked well: UI Kit gave a native Jira look with very little code, and sharing one pure attribute engine between the issue panel, the project page, the Rovo actions and the MCP tools was straightforward because every surface is just a Forge function. Forge KVS was enough to build a tamper-evident hash-chained ledger without any backend, and api.asUser() made permission handling simple.

What we struggled with: proving segregation of duties on a single-user test site (we used the Forge app user as a second real identity in Jira history), staying well inside function time limits for long sample runs (we moved orchestration to the UI with one resolver call per change), and Rovo action descriptions hitting manifest length limits.

What we would improve: a local emulator for Rovo agents and MCP tools, clearer docs for testing UI Kit screens end to end, and an easier way to create multiple test users on a developer site.

## Which AI tools have you leveraged while working on this project?

Claude Code (Anthropic) for code, tests and documentation. ElevenLabs for the demo video voice-over and caption timing. Remotion for rendering the demo video.
