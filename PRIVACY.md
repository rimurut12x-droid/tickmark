# Tickmark privacy policy

Last updated: 2026-12-13 (UTC)

Tickmark is an Atlassian Forge app for Jira Cloud. It runs entirely on Atlassian's Forge platform. It has no backend of its own and makes no calls to external domains (no egress).

## What Tickmark reads

Tickmark reads Jira work items, their changelog, comments, attachments metadata and issue links through the Jira REST API, only on the site where it is installed and only with the scopes listed in its manifest (`read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`).

## What Tickmark stores

Tickmark stores the following in Forge storage (Forge KVS), which is hosted by Atlassian:

- Sign-off ledger entries: work item key, the approver's Atlassian account ID and display name, the approver's review note, a timestamp (UTC), a fingerprint of the approved scope and the hash chain.
- Sample runs: the JQL query, seed, risk level, population hash, the sampled work item keys and their test results, and the account ID and display name of the person who started the run.

Tickmark writes to Jira only when a user asks it to: creating demo work items, adding comments, and filing a workpaper work item.

## What Tickmark does not do

- It does not send any data outside Atlassian's platform.
- It does not use analytics, tracking or advertising.
- It does not sell or share data with third parties.

## Retention and deletion

Data stays in the Forge storage of the site where Tickmark is installed. Uninstalling the app removes its Forge storage, as described in Atlassian's Forge documentation. Tickmark honours the Atlassian Personal Data Reporting process for account IDs it stores.

## Contact

Questions about this policy: open an issue in this repository.
