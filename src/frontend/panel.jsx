import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, Heading, Inline, SectionMessage, Spinner, Stack, Text, TextArea, Label, useProductContext, xcss,
} from '@forge/react';
import { call, Verdict, AttributeRow, utc } from './shared';

const card = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'color.background.neutral.subtle', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });

function App() {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = async () => {
    setError(null);
    try {
      setReview(await call('review', { issueKey }));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { if (issueKey) void load(); }, [issueKey]);

  const signOff = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await call('signOff', { issueKey, reason });
      setReview(res.review);
      setReason('');
      setNotice(`Sign-off sealed as ledger entry #${res.entry.seq} (${res.entry.hash.slice(0, 12)}…).`);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  if (error && !review) return <SectionMessage appearance="error" title="Tickmark could not read this change"><Text>{error}</Text></SectionMessage>;
  if (!review) return <Inline space="space.100" alignBlock="center"><Spinner size="small" /><Text>Testing this change…</Text></Inline>;

  const clear = review.attributes.filter((a) => a.result === 'pass' || a.result === 'na').length;

  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.100" alignBlock="center">
          <Verdict verdict={review.verdict} />
          <Text>{clear} of 5 audit attributes clear</Text>
        </Inline>
        <Button appearance="subtle" onClick={load}>Re-test</Button>
      </Inline>

      <Stack space="space.150">
        {review.attributes.map((a) => <AttributeRow key={a.id} attr={a} />)}
      </Stack>

      <Box xcss={card}>
        <Stack space="space.100">
          <Heading size="xsmall">Who touched this change</Heading>
          <Text><Text as="strong">Developers: </Text>{review.developers.length ? review.developers.map((d) => `${d.name} (${d.why})`).join(', ') : 'none recorded yet'}</Text>
          <Text><Text as="strong">Approvers: </Text>{review.approvers.length ? review.approvers.map((d) => d.name).join(', ') : 'none yet'}</Text>
          <Text><Text as="strong">Released: </Text>{review.released ? `${review.released.by}, ${utc(review.released.at)}` : 'not yet'}</Text>
        </Stack>
      </Box>

      <Stack space="space.100">
        <Heading size="xsmall">Independent sign-off</Heading>
        {notice && <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage>}
        {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
        {review.gate && !review.gate.allowed && (
          <SectionMessage appearance="warning" title="Segregation of duties">
            <Text>{review.gate.reason}</Text>
          </SectionMessage>
        )}
        {review.gate && review.gate.allowed && (
          <Stack space="space.100">
            {review.gate.warning && <SectionMessage appearance="warning"><Text>{review.gate.warning}</Text></SectionMessage>}
            <Label labelFor="tm-reason">What did you review?</Label>
            <TextArea id="tm-reason" value={reason} placeholder="e.g. Reviewed diff and rollback plan; risk accepted for Saturday window" onChange={(e) => setReason(e.target.value)} />
            <Inline>
              <Button appearance="primary" isDisabled={busy || !reason.trim()} onClick={signOff}>{busy ? 'Sealing…' : 'Sign off this change'}</Button>
            </Inline>
            <Text size="small" color="color.text.subtlest">Your sign-off is sealed into a hash-chained ledger together with a fingerprint of the current summary, description, fix versions and components. Editing scope later turns attribute E into an exception.</Text>
          </Stack>
        )}
        {review.signoffs.length > 0 && (
          <Stack space="space.050">
            {review.signoffs.map((s) => (
              <Text key={s.seq} size="small">
                #{s.seq} · {s.by} · {utc(s.at)} · “{s.reason}” · {s.hash.slice(0, 12)}…{s.seeded ? ' · demo seed' : ''}
              </Text>
            ))}
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
