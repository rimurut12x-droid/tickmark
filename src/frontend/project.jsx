import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge, Box, Button, DynamicTable, Heading, Inline, Label, Lozenge, ProgressBar, SectionMessage, Select, Spinner, Stack,
  Tab, TabList, TabPanel, Tabs, Text, Textfield, Code, useProductContext, xcss,
} from '@forge/react';
import { call, Tick, Verdict, AttributeRow, IssueLink, utc } from './shared';

const panel = xcss({ paddingTop: 'space.200' });
const card = xcss({ padding: 'space.200', borderRadius: 'border.radius.200', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });
const stat = xcss({ padding: 'space.150', borderRadius: 'border.radius.200', backgroundColor: 'color.background.neutral.subtle', minWidth: '140px' });

const RISKS = [
  { label: 'Normal risk', value: 'normal' },
  { label: 'Elevated risk', value: 'elevated' },
];

function Stat({ label, value, appearance = 'default' }) {
  return (
    <Box xcss={stat}>
      <Stack space="space.050">
        <Text size="small" color="color.text.subtle">{label}</Text>
        <Inline><Badge appearance={appearance} max={false}>{value}</Badge></Inline>
      </Stack>
    </Box>
  );
}

function ResultsTable({ results }) {
  const head = {
    cells: [
      { key: 'key', content: 'Change' },
      { key: 'summary', content: 'Summary' },
      ...['A', 'B', 'C', 'D', 'E'].map((k) => ({ key: k, content: k })),
      { key: 'v', content: 'Conclusion' },
    ],
  };
  const rows = results.map((r) => ({
    key: r.key,
    cells: [
      { key: 'key', content: <IssueLink issueKey={r.key} /> },
      { key: 'summary', content: r.summary },
      ...r.attributes.map((a) => ({ key: a.id, content: <Tick result={a.result} /> })),
      { key: 'v', content: <Verdict verdict={r.verdict} /> },
    ],
  }));
  return <DynamicTable head={head} rows={rows} />;
}

function ExceptionList({ results }) {
  const items = results.filter((r) => r.verdict === 'exception');
  if (!items.length) return <SectionMessage appearance="success" title="No exceptions noted"><Text>Every sampled change met all five attributes.</Text></SectionMessage>;
  return (
    <Stack space="space.200">
      {items.map((r) => (
        <Box key={r.key} xcss={card}>
          <Stack space="space.100">
            <Inline space="space.100" alignBlock="center"><IssueLink issueKey={r.key} /><Text><Text as="strong">{r.summary}</Text></Text></Inline>
            {r.attributes.filter((a) => a.result === 'exception').map((a) => <AttributeRow key={a.id} attr={a} />)}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function RunView({ run, projectKey, onUpdated }) {
  const [filing, setFiling] = useState(false);
  const [error, setError] = useState(null);
  const file = async () => {
    setFiling(true);
    setError(null);
    try {
      const res = await call('fileWorkpaper', { projectKey, runId: run.id });
      onUpdated({ ...run, workpaperKey: res.key });
    } catch (e) {
      setError(e.message);
    }
    setFiling(false);
  };
  const pass = run.results.filter((r) => r.verdict === 'pass').length;
  const open = run.results.filter((r) => r.verdict === 'open').length;
  return (
    <Stack space="space.300">
      <Inline space="space.150" shouldWrap>
        <Stat label="Population" value={run.population.count} />
        <Stat label="Sampled" value={run.sample.length} appearance="primary" />
        <Stat label="No exceptions" value={pass} appearance="success" />
        <Stat label="Exceptions" value={run.exceptionCount} appearance={run.exceptionCount ? 'important' : 'default'} />
        {open > 0 && <Stat label="Still open" value={open} appearance="warning" />}
      </Inline>
      <Text size="small" color="color.text.subtle">
        {run.name} · by {run.by} · {utc(run.at)} · seed “{run.seed}” · {run.risk} risk · population hash {run.population.hash.slice(0, 16)}…{run.population.truncated ? ' · population capped at 2,000' : ''}
      </Text>
      <ResultsTable results={run.results} />
      <Heading size="small">Exceptions</Heading>
      <ExceptionList results={run.results} />
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      <Inline space="space.150" alignBlock="center">
        {run.workpaperKey
          ? <SectionMessage appearance="success" title="Workpaper filed"><Text>Saved as <IssueLink issueKey={run.workpaperKey} />, with the query, seed, population hash and every tickmark.</Text></SectionMessage>
          : <Button appearance="primary" isDisabled={filing} onClick={file}>{filing ? 'Filing…' : 'File workpaper in Jira'}</Button>}
      </Inline>
    </Stack>
  );
}

function TestTab({ projectKey, onRunSaved }) {
  const demoJql = `project = ${projectKey} AND labels = tickmark-demo AND statusCategory = Done ORDER BY key`;
  const [jql, setJql] = useState(demoJql);
  const [seed, setSeed] = useState('FY26-Q4');
  const [risk, setRisk] = useState(RISKS[1]);
  const [name, setName] = useState('Q4 change management, payments platform');
  const [run, setRun] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  const go = async () => {
    setError(null);
    setRun(null);
    try {
      setProgress({ done: 0, total: 0, label: 'Reading population…' });
      const started = await call('startRun', { projectKey, jql, seed, risk: risk.value, name });
      if (!started.sample.length) throw new Error('The query matched no changes. Create demo data first, or widen the query.');
      let done = 0;
      setProgress({ done, total: started.sample.length, label: `Sampled ${started.sample.length} of ${started.population.count}. Testing…` });
      const queue = [...started.sample];
      const worker = async () => {
        while (queue.length) {
          const issueKey = queue.shift();
          await call('testRunItem', { projectKey, runId: started.id, issueKey });
          done += 1;
          setProgress({ done, total: started.sample.length, label: `Tested ${issueKey}` });
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      const finished = await call('finishRun', { projectKey, runId: started.id });
      setRun(finished);
      onRunSaved();
    } catch (e) {
      setError(e.message);
    }
    setProgress(null);
  };

  return (
    <Stack space="space.300">
      <Box xcss={card}>
        <Stack space="space.150">
          <Heading size="small">Select and test a sample</Heading>
          <Text>Tickmark pulls the population with JQL, picks a reproducible random sample, and tests each change for the five change-management attributes from its real Jira history.</Text>
          <Stack space="space.050">
            <Label labelFor="tm-name">Test name</Label>
            <Textfield id="tm-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="tm-jql">Population (JQL)</Label>
            <Textfield id="tm-jql" value={jql} onChange={(e) => setJql(e.target.value)} />
            <Text size="small" color="color.text.subtlest">Real use: {`project = ${projectKey} AND statusCategory = Done AND statusCategoryChangedDate >= "2026-10-01"`}</Text>
          </Stack>
          <Inline space="space.200">
            <Stack space="space.050">
              <Label labelFor="tm-seed">Seed</Label>
              <Textfield id="tm-seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="tm-risk">Risk of the control</Label>
              <Select inputId="tm-risk" options={RISKS} value={risk} onChange={(o) => setRisk(o)} />
            </Stack>
          </Inline>
          <Inline>
            <Button appearance="primary" isDisabled={Boolean(progress) || !jql.trim() || !seed.trim()} onClick={go}>Draw sample and test</Button>
          </Inline>
          {progress && (
            <Stack space="space.050">
              <ProgressBar value={progress.total ? progress.done / progress.total : 0} isIndeterminate={!progress.total} ariaLabel="Testing progress" />
              <Text size="small">{progress.label}</Text>
            </Stack>
          )}
          {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
        </Stack>
      </Box>
      {run && <RunView run={run} projectKey={projectKey} onUpdated={setRun} />}
    </Stack>
  );
}

function RunsTab({ projectKey, refresh }) {
  const [runs, setRuns] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { call('listRuns', { projectKey }).then(setRuns).catch((e) => setError(e.message)); }, [projectKey, refresh]);
  const show = async (id) => {
    try { setOpen(await call('getRun', { projectKey, runId: id })); } catch (e) { setError(e.message); }
  };
  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!runs) return <Spinner />;
  if (open) {
    return (
      <Stack space="space.200">
        <Inline><Button appearance="subtle" onClick={() => setOpen(null)}>← All runs</Button></Inline>
        <RunView run={open} projectKey={projectKey} onUpdated={setOpen} />
      </Stack>
    );
  }
  if (!runs.length) return <SectionMessage title="No runs yet"><Text>Run a test from the first tab. Every run is saved here with its seed and population hash.</Text></SectionMessage>;
  return (
    <DynamicTable
      head={{ cells: ['When', 'Test', 'By', 'Seed', 'Population', 'Sample', 'Exceptions', ''].map((c, i) => ({ key: String(i), content: c })) }}
      rows={runs.map((r) => ({
        key: r.id,
        cells: [
          utc(r.at), r.name, r.by, r.seed, r.population, r.sample,
          <Lozenge appearance={r.exceptions ? 'removed' : 'success'}>{String(r.exceptions)}</Lozenge>,
          <Button appearance="link" onClick={() => show(r.id)}>Open</Button>,
        ].map((content, i) => ({ key: String(i), content })),
      }))}
    />
  );
}

function LedgerTab() {
  const [ledger, setLedger] = useState(null);
  const [error, setError] = useState(null);
  const load = () => { setLedger(null); call('ledger').then(setLedger).catch((e) => setError(e.message)); };
  useEffect(load, []);
  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!ledger) return <Spinner />;
  return (
    <Stack space="space.200">
      {ledger.ok
        ? <SectionMessage appearance="success" title={`Ledger intact: ${ledger.count} sign-off${ledger.count === 1 ? '' : 's'}`}><Text>Every entry's SHA-256 seal and link to the previous entry re-verified just now. Head: </Text><Code>{(ledger.head || '').slice(0, 24)}…</Code></SectionMessage>
        : <SectionMessage appearance="error" title="Ledger broken"><Text>Entry #{ledger.brokenAt}: {ledger.why}.</Text></SectionMessage>}
      <Inline><Button onClick={load}>Re-verify</Button></Inline>
      <DynamicTable
        head={{ cells: ['#', 'Change', 'Approver', 'When', 'What they reviewed', 'Seal'].map((c, i) => ({ key: String(i), content: c })) }}
        rows={ledger.entries.map((e) => ({
          key: String(e.seq),
          cells: [
            String(e.seq), <IssueLink issueKey={e.issueKey} />, e.approverName + (e.seeded ? ' (demo seed)' : ''), utc(e.at), e.reason,
            <Code>{e.hash.slice(0, 12)}</Code>,
          ].map((content, i) => ({ key: String(i), content })),
        }))}
        emptyView="No sign-offs yet."
      />
    </Stack>
  );
}

function DemoTab({ projectKey, method }) {
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const total = method ? method.scenarios.length : 0;
  const seed = async () => {
    setBusy(true);
    setError(null);
    setLog([]);
    const out = [];
    for (let i = 0; i < total; i += 1) {
      try {
        out.push(await call('seedScenario', { projectKey, index: i }));
      } catch (e) {
        setError(`Scenario ${i + 1}: ${e.message}`);
        break;
      }
      setLog([...out]);
    }
    setBusy(false);
  };
  return (
    <Stack space="space.200">
      <Text>Creates {total} realistic changes for a payments team in <Text as="strong">{projectKey}</Text>, labelled <Code>tickmark-demo</Code>. Each one replays a real history using two identities: you and the Tickmark app user. Takes about a minute.</Text>
      <Inline><Button appearance="primary" isDisabled={busy || !method} onClick={seed}>{busy ? `Creating ${log.length + 1} of ${total}…` : `Create ${total} demo changes`}</Button></Inline>
      {busy && <ProgressBar value={log.length / Math.max(total, 1)} ariaLabel="Seeding progress" />}
      {error && <SectionMessage appearance="error" title="Seeding stopped"><Text>{error}</Text></SectionMessage>}
      {log.length > 0 && (
        <DynamicTable
          head={{ cells: ['Change', 'Summary', 'Built to show'].map((c, i) => ({ key: String(i), content: c })) }}
          rows={log.map((r) => ({ key: r.key, cells: [<IssueLink issueKey={r.key} />, r.summary, r.expect].map((content, i) => ({ key: String(i), content })) }))}
        />
      )}
    </Stack>
  );
}

function MethodTab({ method }) {
  if (!method) return <Spinner />;
  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="small">Attributes</Heading>
        {method.attributes.map((a) => <Text key={a.id}><Text as="strong">{a.id}. {a.name}.</Text> {a.question}</Text>)}
        <Text size="small" color="color.text.subtle">Developers are everyone who was assigned the change or moved it into an in-progress status. Release is the last move into a Done-category status. Approvals are Tickmark sign-offs or comments that start with “Approved”, “CAB approved” or “Change approved”. Test evidence is a comment such as “QA passed” or “UAT signed off”, an attachment named test/QA/UAT, or a linked test that is Done.</Text>
      </Stack>
      <Stack space="space.100">
        <Heading size="small">Default sample sizes</Heading>
        <DynamicTable
          head={{ cells: ['Population up to', 'Normal risk', 'Elevated risk'].map((c, i) => ({ key: String(i), content: c })) }}
          rows={method.sampleTable.map((r, i) => ({ key: String(i), cells: [r.maxPopulation === null ? 'more than 250' : String(r.maxPopulation), String(r.normal), String(r.elevated)].map((content, j) => ({ key: String(j), content })) }))}
        />
        <Text size="small" color="color.text.subtle">The selection is seeded: the same population and seed always give the same sample, so a reviewer can re-perform it. Align sizes with your firm's methodology.</Text>
      </Stack>
    </Stack>
  );
}

function App() {
  const context = useProductContext();
  const projectKey = context?.extension?.project?.key;
  const [method, setMethod] = useState(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => { call('method').then(setMethod).catch(() => {}); }, []);
  if (!projectKey) return <Spinner />;
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Heading size="large">Tickmark</Heading>
        <Text>Change-management testing for SOX IT general controls, run on live Jira history instead of screenshots.</Text>
      </Stack>
      <Tabs id="tickmark-tabs">
        <TabList>
          <Tab>Test a sample</Tab>
          <Tab>Saved runs</Tab>
          <Tab>Sign-off ledger</Tab>
          <Tab>Demo data</Tab>
          <Tab>Method</Tab>
        </TabList>
        <TabPanel><Box xcss={panel}><TestTab projectKey={projectKey} onRunSaved={() => setRefresh((n) => n + 1)} /></Box></TabPanel>
        <TabPanel><Box xcss={panel}><RunsTab projectKey={projectKey} refresh={refresh} /></Box></TabPanel>
        <TabPanel><Box xcss={panel}><LedgerTab /></Box></TabPanel>
        <TabPanel><Box xcss={panel}><DemoTab projectKey={projectKey} method={method} /></Box></TabPanel>
        <TabPanel><Box xcss={panel}><MethodTab method={method} /></Box></TabPanel>
      </Tabs>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
