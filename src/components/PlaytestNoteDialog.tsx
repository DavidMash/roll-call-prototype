import { Button, Group, Modal, SimpleGrid, Stack, Text, Textarea, UnstyledButton } from '@mantine/core';
import { useEffect, useState } from 'react';
import { savePlaytestNote } from '../cloud/cloudApi';
import type { PlaytestReaction, SavePlaytestNoteInput } from '../../server/runExplorer';

const REACTIONS: Array<{ value: PlaytestReaction; face: string; label: string; message: string }> = [
  { value: 'amazing', face: '🤩', label: 'Amazing', message: 'This message is about something surprisingly amazing!' },
  { value: 'positive', face: '🙂', label: 'Positive', message: 'This message is about something positive.' },
  { value: 'neutral', face: '😐', label: 'Neutral', message: 'This message is just a note.' },
  { value: 'negative', face: '🙁', label: 'Negative', message: 'This message is about something negative.' },
  { value: 'confused', face: '😕', label: 'Confused', message: 'This message is about something confusing.' },
  { value: 'frustrated', face: '😠', label: 'Frustrated', message: 'This message is about something frustrating.' },
];

export type PlaytestNoteContext = Omit<SavePlaytestNoteInput, 'body' | 'reaction'>;

export function PlaytestNoteDialog({ opened, accountId, context, onClose }: {
  opened: boolean;
  accountId: string;
  context: PlaytestNoteContext | null;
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
  const selected = REACTIONS.find(item => item.value === reaction);
  const save = async () => {
    if (!context || (!body.trim() && !reaction) || saving) return;
    setSaving(true); setError(null);
    try {
      await savePlaytestNote(accountId, { ...context, body, reaction });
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
          {REACTIONS.map(item => <UnstyledButton key={item.value} type="button"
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
      {error && <Text size="sm" c="red" role="alert">{error}</Text>}
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button onClick={() => void save()} loading={saving} disabled={!body.trim() && !reaction}>Save note</Button>
      </Group>
    </Stack>
  </Modal>;
}
