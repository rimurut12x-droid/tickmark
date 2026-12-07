import React from 'react';
import { invoke } from '@forge/bridge';
import { Box, Inline, Lozenge, Stack, Text, xcss, Link } from '@forge/react';

export async function call(name, payload = {}) {
  const res = await invoke(name, payload);
  if (!res || !res.ok) throw new Error(res?.error || 'Something went wrong.');
  return res.data;
}

export const TICK = {
  pass: { mark: '✓', label: 'No exception', appearance: 'success' },
  exception: { mark: '✗', label: 'Exception', appearance: 'removed' },
  pending: { mark: '…', label: 'Pending', appearance: 'inprogress' },
  na: { mark: '–', label: 'N/A', appearance: 'default' },
};

export const VERDICT = {
  pass: { label: 'No exceptions', appearance: 'success' },
  exception: { label: 'Exception', appearance: 'removed' },
  open: { label: 'Open change', appearance: 'inprogress' },
};

export function utc(iso) {
  if (!iso) return '';
  return `${new Date(iso).toISOString().replace('T', ' ').slice(0, 16)} UTC`;
}

export function Tick({ result }) {
  const t = TICK[result] || TICK.na;
  return <Lozenge appearance={t.appearance} isBold>{t.mark}</Lozenge>;
}

export function Verdict({ verdict }) {
  const v = VERDICT[verdict] || VERDICT.open;
  return <Lozenge appearance={v.appearance} isBold>{v.label}</Lozenge>;
}

export function IssueLink({ issueKey, children }) {
  return (
    <Link href={`/browse/${issueKey}`}>{children || issueKey}</Link>
  );
}

const evidenceStyle = xcss({ paddingLeft: 'space.400' });

export function AttributeRow({ attr, showEvidence = true }) {
  return (
    <Stack space="space.050">
      <Inline space="space.100" alignBlock="center">
        <Tick result={attr.result} />
        <Text><Text as="strong">{attr.id}. {attr.name}</Text></Text>
      </Inline>
      <Box xcss={evidenceStyle}>
        <Stack space="space.025">
          <Text>{attr.detail}</Text>
          {showEvidence && attr.evidence.slice(0, 4).map((e, i) => (
            <Text key={i} size="small" color="color.text.subtlest">
              {[e.kind, e.by, utc(e.at), e.ref].filter(Boolean).join(' · ')}{e.text ? ` — “${e.text}”` : ''}
            </Text>
          ))}
        </Stack>
      </Box>
    </Stack>
  );
}
