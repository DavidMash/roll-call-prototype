import { displayScreenName } from '../game/copy';
import { Alert, Badge, Button, Checkbox, Container, Group, Loader, Paper, Select, Stack, Switch, Table, Text, Title } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { getExplorerRun, listExplorerRuns } from '../cloud/cloudApi';
import type { CloudAccountController } from '../cloud/useCloudAccount';
import type { ArchivedRunMode, PlaytestNoteRecord, PlaytestReaction, RunDetailProjection, RunSummaryProjection } from '../../server/runExplorer';
import { CloudAccountControl } from './CloudAccountControl';
import { PLAYTEST_REACTIONS } from '../playtestFeedback';
import { ProfileAvatar } from './ProfileAvatar';

const reaction = (value: PlaytestReaction | null) => PLAYTEST_REACTIONS.find(item => item.value === value);
const date = (value: number) => new Date(value).toLocaleString();
const RUN_MODES: Array<{ value: ArchivedRunMode; label: string }> = [
  { value: 'normal', label: 'Free Play' }, { value: 'tutorial', label: 'Legacy Tutorial Archive' },
  { value: 'scenario', label: 'Scenario' }, { value: 'daily', label: 'Daily' },
];
const modeLabel = (value: ArchivedRunMode) => RUN_MODES.find(item => item.value === value)?.label ?? value;

function NoteCard({ note }: { note: PlaytestNoteRecord }) {
  const item = reaction(note.reaction);
  return <Paper withBorder p="sm" data-testid={`playtest-note-${note.id}`}>
    <Group justify="space-between" align="flex-start">
      <Group gap="xs">{item && <Badge variant="light">{item.face} {item.label}</Badge>}
        <Text size="xs" c="dimmed">{date(note.createdAt)}</Text></Group>
      {note.diagnostics && <details><summary>Reliability snapshot</summary>
        <pre>{JSON.stringify(note.diagnostics,null,2)}</pre></details>}
      {note.scope === 'mid_run'  && <Text size="xs" c="dimmed">Round {note.round} · {displayScreenName(note.screen ?? '')} · action {note.latestActionId}</Text>}
    </Group>
    {note.body && <Text mt="xs" style={{ whiteSpace: 'pre-wrap' }}>{note.body}</Text>}
  </Paper>;
}

function ReactionBreakdown({ summary }: { summary: RunSummaryProjection }) {
  const values = PLAYTEST_REACTIONS.filter(item => summary.reactions[item.value] > 0);
  return values.length ? <Group gap={4}>{values.map(item => <Badge key={item.value} size="sm" variant="light">
    {item.face} {summary.reactions[item.value]}</Badge>)}</Group> : <Text size="sm" c="dimmed">—</Text>;
}

function SummaryFields({ summary }: { summary: RunSummaryProjection }) {
  return <Group gap="lg" align="flex-start">
    <Group gap="xs" wrap="nowrap"><ProfileAvatar image={summary.testerImage} name={summary.testerName} />
      <div><Text size="xs" c="dimmed">Tester</Text><Text fw={700}>{summary.testerName}</Text></div></Group>
    <div><Text size="xs" c="dimmed">Last activity</Text><Text>{date(summary.lastActivity)}</Text></div>
    <div><Text size="xs" c="dimmed">Mode</Text><Badge variant="light">{modeLabel(summary.runMode)}</Badge></div>
    <div><Text size="xs" c="dimmed">Game version</Text><Text>{summary.gameVersion}</Text></div>
    <div><Text size="xs" c="dimmed">Furthest cleared</Text><Text>Round {summary.furthestRoundCleared}</Text></div>
    <div><Text size="xs" c="dimmed">Status</Text><Badge>{summary.status}</Badge></div>
    <div><Text size="xs" c="dimmed">Notes</Text><Text>{summary.noteCount}</Text></div>
  </Group>;
}

function RunDetail({ runId }: { runId: string }) {
  const [run, setRun] = useState<RunDetailProjection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notesOnly, setNotesOnly] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void getExplorerRun(runId, controller.signal).then(setRun).catch(() => setError('This run could not be loaded.'));
    return () => controller.abort();
  }, [runId]);
  if (error) return <Alert color="red" variant="light" role="alert">{error}</Alert>;
  if (!run) return <Loader />;
  const overall = run.notes.filter(note => note.scope === 'overall');
  const midRun = run.notes.filter(note => note.scope === 'mid_run');
  return <Stack gap="lg">
    <Group justify="space-between"><div><Button component="a" href="/admin/runs" variant="subtle" px={0}>← All runs</Button>
      <Title order={2}>Run {run.summary.runId}</Title></div>
      <Switch label="Notes only" checked={notesOnly} onChange={event => setNotesOnly(event.currentTarget.checked)} /></Group>
    <Paper withBorder p="md"><SummaryFields summary={run.summary} />
      <Text size="xs" c="dimmed" mt="md">Reactions</Text><ReactionBreakdown summary={run.summary} /></Paper>
    <section><Title order={3} mb="sm">Overall feedback</Title>
      <Stack gap="xs">{overall.length ? overall.map(item => <NoteCard key={item.id} note={item} />)
        : <Text c="dimmed">No overall feedback.</Text>}</Stack></section>
    <section><Title order={3} mb="sm">{notesOnly ? 'Mid-run notes' : 'Run timeline'}</Title>
      <Stack gap="xs">
        {notesOnly ? midRun.map(item => <NoteCard key={item.id} note={item} />) : <Timeline run={run} />}
        {notesOnly && !midRun.length && <Text c="dimmed">No mid-run notes.</Text>}
      </Stack>
    </section>
  </Stack>;
}

function Timeline({ run }: { run: RunDetailProjection }) {
  const notes = run.notes.filter(note => note.scope === 'mid_run');
  const before = notes.filter(note => (note.latestActionId ?? 0) < (run.events[0]?.actionId ?? Infinity));
  return <>{before.map(item => <NoteCard key={item.id} note={item} />)}{run.events.map((event, index) => {
    const nextAction = run.events[index + 1]?.actionId ?? Infinity;
    const anchored = notes.filter(note => (note.latestActionId ?? -1) >= event.actionId
      && (note.latestActionId ?? -1) < nextAction);
    return <div key={event.seq}>
      <Paper withBorder p="sm"><Group gap="xs"><Badge variant="outline">Round {event.round}</Badge>
        <Text size="xs" c="dimmed">Action {event.actionId} · {event.kind}</Text></Group>
        <Text mt={4}>{event.text}</Text></Paper>
      {anchored.length > 0 && <Stack gap="xs" mt="xs" ml="md">{anchored.map(item => <NoteCard key={item.id} note={item} />)}</Stack>}
    </div>;
  })}</>;
}

function RunList() {
  const [runs, setRuns] = useState<RunSummaryProjection[]>([]);
  const [knownVersions, setKnownVersions] = useState<string[]>([]);
  const [hasNotes, setHasNotes] = useState(false);
  const [reactionFilter, setReactionFilter] = useState<string | null>(null);
  const [gameVersion, setGameVersion] = useState<string | null>(null);
  const [runMode, setRunMode] = useState<ArchivedRunMode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(null);
    void listExplorerRuns({ hasNotes, reaction: reactionFilter ?? undefined, gameVersion: gameVersion ?? undefined,
      runMode: runMode ?? undefined },
      controller.signal).then(result => {
        setRuns(result); setKnownVersions(current => [...new Set([...current, ...result.map(run => run.gameVersion)])].sort());
      }).catch(() => setError('Runs could not be loaded.')).finally(() => setLoading(false));
    return () => controller.abort();
  }, [gameVersion, hasNotes, reactionFilter, runMode]);
  return <Stack gap="lg">
    <div><Title order={1}>Run Explorer</Title><Text c="dimmed">Archived signed-in playtests and their notes.</Text></div>
    <Paper withBorder p="md"><Group align="flex-end">
      <Checkbox label="Has notes" checked={hasNotes} onChange={event => setHasNotes(event.currentTarget.checked)} />
      <Select label="Mode" clearable value={runMode}
        onChange={value => setRunMode(value as ArchivedRunMode | null)} data={RUN_MODES} />
      <Select label="Reaction" clearable value={reactionFilter} onChange={setReactionFilter}
        data={PLAYTEST_REACTIONS.map(item => ({ value: item.value, label: `${item.face} ${item.label}` }))} />
      <Select label="Game version" clearable searchable value={gameVersion} onChange={setGameVersion}
        data={knownVersions} /></Group></Paper>
    {error && <Alert color="red" variant="light" role="alert">{error}</Alert>}
    {loading ? <Loader /> : <Table.ScrollContainer minWidth={900}><Table striped highlightOnHover>
      <Table.Thead><Table.Tr><Table.Th>Tester</Table.Th><Table.Th>Last activity</Table.Th><Table.Th>Mode</Table.Th><Table.Th>Version</Table.Th>
        <Table.Th>Furthest round</Table.Th><Table.Th>Status</Table.Th><Table.Th>Notes</Table.Th>
        <Table.Th>Reactions</Table.Th><Table.Th /></Table.Tr></Table.Thead>
      <Table.Tbody>{runs.map(run => <Table.Tr key={run.runId}><Table.Td><Group gap="xs" wrap="nowrap">
        <ProfileAvatar image={run.testerImage} name={run.testerName} /><Text>{run.testerName}</Text>
      </Group></Table.Td>
        <Table.Td>{date(run.lastActivity)}</Table.Td><Table.Td><Badge variant="light">{modeLabel(run.runMode)}</Badge></Table.Td><Table.Td>{run.gameVersion}</Table.Td>
        <Table.Td>{run.furthestRoundCleared}</Table.Td><Table.Td><Badge>{run.status}</Badge></Table.Td>
        <Table.Td>{run.noteCount}</Table.Td><Table.Td><ReactionBreakdown summary={run} /></Table.Td>
        <Table.Td><Button component="a" href={`/admin/runs/${encodeURIComponent(run.runId)}`} size="compact-sm">OPEN</Button></Table.Td>
      </Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>}
    {!loading && !runs.length && <Text c="dimmed">No runs match these filters.</Text>}
  </Stack>;
}

export function RunExplorer({ account }: { account: CloudAccountController }) {
  const runId = useMemo(() => {
    const prefix = '/admin/runs/';
    if (!window.location.pathname.startsWith(prefix)) return null;
    try { return decodeURIComponent(window.location.pathname.slice(prefix.length)); } catch { return ''; }
  }, []);
  return <><CloudAccountControl account={account} /><Container size={1180} py="xl">
    {account.configured === null ? <Loader /> : !account.user ? <Stack><Title order={2}>Run Explorer</Title>
      <Text>Sign in with an administrator account to continue.</Text></Stack>
      : !account.admin ? <Stack><Title order={2}>Access denied</Title><Text>This account cannot access the Run Explorer.</Text></Stack>
      : runId ? <RunDetail runId={runId} /> : <RunList />}
  </Container></>;
}
