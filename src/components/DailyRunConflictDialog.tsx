import { Button, Group, Modal, Paper, Stack, Text } from '@mantine/core';
import type { DailyRunController } from '../cloud/useDailyRun';
import { chapterPosition } from '../game/chapters';
import { decodePortableJson } from '../game/portableJson';
import type { PortableRunSnapshot } from '../game/runRepository';
import type { GameState } from '../game/types';

function snapshotSummary(snapshot: PortableRunSnapshot): string {
  const state = decodePortableJson(snapshot.session.state) as GameState;
  const position = chapterPosition(state.round);
  return `Chapter ${position.chapterNumber}, Round ${position.chapterRound} · ${snapshot.committedActionId} committed actions`;
}

export function DailyRunConflictDialog({ daily }: { daily: DailyRunController }) {
  const conflict = daily.conflict;
  const working = conflict?.resolving !== null;
  return <Modal opened={!!conflict} onClose={() => undefined} closeOnClickOutside={false}
    closeOnEscape={false} withCloseButton={false} title="Daily Run progress changed" centered size="lg">
    {conflict && <Stack gap="md">
      <Text>Another tab or device saved this Daily Run. Your progress on this device is still intact. Choose which version to continue with.</Text>
      <Group grow align="stretch">
        <Paper withBorder p="md" data-testid="daily-conflict-local">
          <Text fw={800}>THIS DEVICE</Text>
          <Text size="sm">{snapshotSummary(conflict.local)}</Text>
        </Paper>
        <Paper withBorder p="md" data-testid="daily-conflict-cloud">
          <Text fw={800}>CLOUD</Text>
          <Text size="sm">{snapshotSummary(conflict.cloud.snapshot)}</Text>
          <Text size="xs" c="dimmed">Revision {conflict.cloud.revision}</Text>
        </Paper>
      </Group>
      {daily.message && <Text size="sm" c={daily.phase === 'conflict' ? 'orange' : 'dimmed'}>{daily.message}</Text>}
      <Group justify="flex-end">
        <Button variant="default" disabled={working} onClick={() => { void daily.chooseCloud(); }}>
          LOAD CLOUD PROGRESS
        </Button>
        <Button disabled={working} onClick={() => { void daily.chooseLocal(); }}>KEEP THIS DEVICE</Button>
      </Group>
    </Stack>}
  </Modal>;
}
