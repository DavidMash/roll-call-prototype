import { Alert, Button, Group, Modal, SimpleGrid, Stack, Text, Textarea, UnstyledButton } from '@mantine/core';
import { useEffect, useState } from 'react';
import { savePlaytestNoteWithArchive } from '../cloud/cloudApi';
import type { PlaytestReaction, SavePlaytestNoteInput } from '../../server/runExplorer';
import { PLAYTEST_REACTIONS } from '../playtestFeedback';

export type PlaytestNoteContext = Omit<SavePlaytestNoteInput, 'body' | 'reaction'>;

export function PlaytestNoteDialog({ opened, accountId, context, ensureArchived, onClose }: {
  opened: boolean;
  accountId: string;
  context: PlaytestNoteContext | null;
  ensureArchived: () => Promise<void>;
  onClose: () => void;
}) {
  const [body, setBody] = useState('');
  const [reaction, setReaction] = useState<PlaytestReaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!opened) return;
    setBody(''); setReaction(null); setSaving(false); setError(null);
  }, [context?.id, opened]);
  const selected = PLAYTEST_REACTIONS.find(item => item.value === reaction);
  const save = async () => {
    if (!context || (!body.trim() && !reaction) || saving) return;
    setSaving(true); setError(null);
    try {
      await savePlaytestNoteWithArchive(accountId, { ...context, body, reaction }, ensureArchived);
      onClose();
    } catch {
      setError('The note could not be saved. Try again; your text is still here.');
    } finally { setSaving(false); }
  };
  return <Modal opened={opened} onClose={onClose} title="Add a playtest note" centered size="md"
    closeOnClickOutside={!saving} closeOnEscape={!saving}>
    <Stack gap="md">
      <div>
        <Text fw={800} mb="xs">What’s this feedback about?</Text>
        <SimpleGrid cols={6} spacing="xs">
          {PLAYTEST_REACTIONS.map(item => <UnstyledButton key={item.value} type="button"
            aria-label={item.label} aria-pressed={reaction === item.value}
            data-selected={reaction === item.value || undefined}
            onClick={() => setReaction(current => current === item.value ? null : item.value)}
            style={{ border: reaction === item.value ? '2px solid var(--mantine-color-orange-6)'
              : '1px solid var(--mantine-color-dark-3)', borderRadius: 8, padding: '8px 2px',
            textAlign: 'center', background: reaction === item.value ? 'var(--mantine-color-orange-light)' : undefined }}>
            <Text component="span" fz={28} aria-hidden="true">{item.face}</Text>
          </UnstyledButton>)}
        </SimpleGrid>
        <Text size="sm" c={selected ? undefined : 'dimmed'} mt="xs" aria-live="polite">
          {selected?.message ?? 'Choose a reaction if you’d like.'}
        </Text>
      </div>
      <div>
        <Textarea label="Note" placeholder="What happened, and what were you expecting?" value={body}
          onChange={event => setBody(event.currentTarget.value)} maxLength={500} autosize minRows={4} maxRows={8} />
        <Text size="xs" c="dimmed" ta="right" mt={3} aria-live="polite">{body.length} / 500</Text>
      </div>
      {error && <Alert color="red" variant="light" role="alert">{error}</Alert>}
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button onClick={() => void save()} loading={saving} disabled={!body.trim() && !reaction}>Save note</Button>
      </Group>
    </Stack>
  </Modal>;
}
