/**
 * Demo change history for a fictional payments team.
 *
 * "bot" steps run as the Tickmark app user, "you" steps run as the person
 * clicking the seed button. Two real identities are enough to show every
 * segregation-of-duties pattern on a single-user test site.
 */
export const DEMO_LABEL = 'tickmark-demo';

const QA = 'QA passed in staging: 214/214 regression tests green, evidence in TestRail run R-5521.';
const QA2 = 'UAT signed off by Finance Ops (reconciliation sample of 40 transactions matched).';

export const SCENARIOS = [
  {
    summary: 'Upgrade TLS cipher suite on payments gateway',
    expect: 'Clean change',
    steps: [['progress', 'bot'], ['comment', 'bot', QA], ['signoff', 'you', 'Reviewed cipher list against PCI DSS 4.0 req. 4.2.1'], ['done', 'you']],
  },
  {
    summary: 'Rotate ledger database credentials',
    expect: 'Clean change (CAB comment approval)',
    steps: [['progress', 'you'], ['comment', 'bot', QA], ['comment', 'bot', 'CAB approved. Change window Saturday 02:00 UTC, rollback plan attached to CHG-1182.'], ['done', 'bot']],
  },
  {
    summary: 'Patch interest-accrual rounding for leap years',
    expect: 'Clean change',
    steps: [['progress', 'bot'], ['comment', 'bot', QA2], ['signoff', 'you', 'Recalculated 12 sample accounts, variance 0.00'], ['done', 'you']],
  },
  {
    summary: 'Add approver ID to journal-entry export',
    expect: 'Clean change (CAB comment approval)',
    steps: [['progress', 'you'], ['comment', 'bot', QA], ['comment', 'bot', 'Approved by Controller for the month-end close release.'], ['done', 'bot']],
  },
  {
    summary: 'Hotfix: FX rate cache TTL from 24h to 1h',
    expect: 'Exception: released with no approval',
    steps: [['progress', 'bot'], ['comment', 'bot', 'Tests passed locally and in staging.'], ['done', 'you']],
  },
  {
    summary: 'Change GL mapping for card refunds',
    expect: 'Exception: approved after release',
    steps: [['progress', 'bot'], ['comment', 'bot', QA], ['done', 'you'], ['signoff', 'you', 'Retrospective approval after month-end']],
  },
  {
    summary: 'Toggle 3-D Secure fallback for EU cards',
    expect: 'Exception: developer approved their own change',
    steps: [['progress', 'you'], ['comment', 'bot', QA], ['comment', 'you', 'Approved - low risk, feature flag only.'], ['done', 'bot']],
  },
  {
    summary: 'Raise card-limit batch size to 5,000',
    expect: 'Exception: developer released their own change',
    steps: [['progress', 'you'], ['comment', 'bot', QA], ['comment', 'bot', 'CAB approved for Tuesday release.'], ['done', 'you']],
  },
  {
    summary: 'Move bank reconciliation job to 02:00 UTC',
    expect: 'Exception: scope changed after approval',
    steps: [['progress', 'bot'], ['comment', 'bot', QA2], ['signoff', 'you', 'Schedule change only, no logic change'], ['edit', 'bot', 'Also lowers the matching tolerance from 0.05 to 0.01.'], ['done', 'you']],
  },
  {
    summary: 'Remove legacy SFTP export for vendor payments',
    expect: 'Exception: no test evidence',
    steps: [['progress', 'bot'], ['signoff', 'you', 'Vendor confirmed API cut-over'], ['done', 'you']],
  },
  {
    summary: 'Update sanctions-list feed endpoint',
    expect: 'Clean change',
    steps: [['progress', 'bot'], ['comment', 'bot', QA], ['signoff', 'you', 'Endpoint verified against provider notice'], ['done', 'you']],
  },
  {
    summary: 'Validate vendor bank-detail changes with call-back',
    expect: 'Clean change (CAB comment approval)',
    steps: [['progress', 'you'], ['comment', 'bot', QA2], ['comment', 'bot', 'Change approved by Treasury.'], ['done', 'bot']],
  },
  {
    summary: 'Tighten payout approval threshold to $10,000',
    expect: 'Open: ready for your sign-off',
    steps: [['progress', 'bot'], ['comment', 'bot', QA]],
  },
  {
    summary: 'Refactor fee calculator into its own service',
    expect: 'Open: your sign-off is blocked (you are the developer)',
    steps: [['progress', 'you'], ['comment', 'bot', QA]],
  },
];
