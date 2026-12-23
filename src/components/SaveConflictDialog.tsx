import { displayScreenName } from '../game/copy';
import { Button, SimpleGrid, Modal, Paper, Stack, Text } from '@mantine/core';
import { chapterPosition } from '../game/chapters';
import { decodePortableJson } from '../game/portableJson';
import type { GameState } from '../game/types';
import type { CloudSaveConflict } from '../cloud/cloudSync';

export function SaveConflictDialog({ conflict, date, message, chooseLocal, chooseCloud, back }: {
  conflict: CloudSaveConflict; date?: string; message: string | null;
  chooseLocal: () => void; chooseCloud: () => void; back: () => void;
}) {
  const mode = conflict.local.slot === 'daily' ? 'Daily Run' : conflict.local.slot === 'scenario' ? 'Scenario' : 'Free Play';
  const working = !!conflict.resolving;
  return <Modal opened onClose={back} closeOnClickOutside={false} closeOnEscape={!working}
    withCloseButton={false} title={`Choose a ${mode} save`} centered size="lg">
    <Stack gap="md">
      <Text>{conflict.reason === 'different_run' ? (mode === 'Daily Run' ? 'The saves belong to different runs for this Daily challenge.' : `You have two different ${mode} runs.`)
        : conflict.reason === 'diverged' ? 'Both devices played this run from the same point and made different moves.'
          : 'The moves match, but the saved game states differ.'} Choose the save to continue on both devices.</Text>
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        {(['local', 'cloud'] as const).map(source => {
          const local = source === 'local';
          const snap = local ? conflict.local : conflict.cloud.snapshot;
          const state = decodePortableJson(snap.session.state) as GameState;
          const pos = chapterPosition(state.round);
          const label = mode === 'Scenario' ? `Scenario · ${state.scenario?.name ?? 'Unknown scenario'}`
            : date ? `Daily Run · ${date}` : mode;
          const phase = displayScreenName(state.phase.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase());
          const location = local ? 'This device' : 'Cloud';
          return <Paper key={source} withBorder p="sm" data-testid={`save-choice-${source}`}>
            <Stack gap={4}>
              <Text size="xs" c="dimmed">{location}</Text><Text fw={800}>{label}</Text>
              <Text size="sm">Chapter {pos.chapterNumber}, Round {pos.chapterRound} · {phase}</Text>
              <Text size="sm">{snap.committedActionId} {snap.committedActionId === 1 ? 'action' : 'actions'}</Text>
              <Button mt="xs" size="compact-sm" disabled={working} aria-label={`Continue with ${location.toLowerCase()} save`}
                onClick={local ? chooseLocal : chooseCloud}>Continue with {local ? 'local' : 'cloud'} save</Button>
            </Stack>
          </Paper>;
        })}
      </SimpleGrid>
      {message && <Text size="sm" role="status">{message}</Text>}
      <Button variant="subtle" disabled={working} onClick={back}>Back to home</Button>
    </Stack>
  </Modal>;
}
