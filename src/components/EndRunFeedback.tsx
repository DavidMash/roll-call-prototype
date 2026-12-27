import { Alert, Button, Paper, SimpleGrid, Stack, Text, Textarea, Title, UnstyledButton } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import type { PlaytestReaction } from '../../server/runExplorer';
import { savePlaytestNoteWithArchive } from '../cloud/cloudApi';
import { PLAYTEST_REACTIONS } from '../playtestFeedback';

export function EndRunFeedback({ accountId, runId, ensureArchived, diagnostics }: {
  diagnostics?: () => import('../reliability').Reliability | undefined;
  accountId: string; runId: string; ensureArchived: () => Promise<void>;
}) {
  const [id, setId] = useState(() => crypto.randomUUID());
  const [body, setBody] = useState('');
  const [reaction, setReaction] = useState<PlaytestReaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = useMemo(() => PLAYTEST_REACTIONS.find(item => item.value === reaction), [reaction]);

  useEffect(() => {
    setId(crypto.randomUUID());
    setBody('');
    setReaction(null);
    setSaving(false);
    setSaved(false);
    setError(null);
  }, [accountId, runId]);

  async function save() {
    if ((!body.trim() && !reaction) || saving || saved) return;
    setSaving(true);
    setError(null);
    try {
      await savePlaytestNoteWithArchive(accountId, {
        id,
        runId,
        scope: 'overall', diagnostics: diagnostics?.(),
        round: null,
        screen: null,
        latestActionId: null,
        body,
        reaction,
      }, ensureArchived);
      setSaved(true);
    } catch {
      setError('Feedback could not be saved. Try again; your note is still here.');
    } finally {
      setSaving(false);
    }
  }

  if (saved) return <Paper withBorder p="md" mt="md">
    <Text fw={800} role="status">Feedback saved</Text>
  </Paper>;

  return <Paper withBorder p="md" mt="md" ta="left">
    <Stack gap="md">
      <Title order={3}>How was this run?</Title>
      <div>
        <SimpleGrid cols={6} spacing="xs">
          {PLAYTEST_REACTIONS.map(item => <UnstyledButton key={item.value} type="button"
            aria-label={item.label} aria-pressed={reaction === item.value}
            data-selected={reaction === item.value || undefined}
            onClick={() => setReaction(current => current === item.value ? null : item.value)}
            style={{
              border: reaction === item.value ? '2px solid var(--mantine-color-orange-6)'
                : '1px solid var(--mantine-color-dark-3)',
              borderRadius: 8,
              padding: '8px 2px',
              textAlign: 'center',
              background: reaction === item.value ? 'var(--mantine-color-orange-light)' : undefined,
            }}>
            <Text component="span" fz={28} aria-hidden="true">{item.face}</Text>
          </UnstyledButton>)}
        </SimpleGrid>
        <Text size="sm" c={selected ? undefined : 'dimmed'} mt="xs" aria-live="polite">
          {selected?.message ?? 'Choose a reaction if you’d like.'}
        </Text>
      </div>
      <div>
        <Textarea label="Note (optional)" placeholder="What stood out about this run?" value={body}
          onChange={event => setBody(event.currentTarget.value)} maxLength={500} autosize minRows={3} maxRows={8} />
        <Text size="xs" c="dimmed" ta="right" mt={3} aria-live="polite">{body.length} / 500</Text>
      </div>
      {error && <Alert color="red" variant="light" role="alert">{error}</Alert>}
      <Button onClick={() => void save()} loading={saving} disabled={!body.trim() && !reaction}>Save feedback</Button>
    </Stack>
  </Paper>;
}
