import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useState } from 'react';

export function PlaytestWelcome({ onDismiss }: { onDismiss: () => void }) {
  const [page, setPage] = useState(1);
  return <Modal opened onClose={onDismiss} title="Welcome to the Roll Call playtest!" centered size="md"
    xOffset="0.75rem" yOffset="0.75rem" closeOnClickOutside={false} closeButtonProps={{ 'aria-label': 'Close welcome' }}
    classNames={{ content: 'playtest-welcome', body: 'playtest-welcome-body' }}>
    <Text size="xs" fw={700} c="dimmed" aria-live="polite">Page {page} of 2</Text>
    <Stack key={page} className="playtest-welcome-copy" gap="sm">
      {page === 1 ? <>
        <Text>Thanks for playing. Your notes help us decide what to fix, what to explain better, and what to build next.</Text>
        <Text><strong>After a run</strong>, leave a quick note about how it went. What was fun? Was anything confusing? One sentence is plenty.</Text>
        <Text><strong>During a run</strong>, open the menu and choose <strong>Add a playtest note</strong>. Ideas, bugs, and questions are all welcome. Even “I have no idea what just happened” is a useful note.</Text>
      </> : <>
        <div><Text fw={700}>Free Play</Text><Text>Start from scratch and build whatever you like. If this is your first run, start here.</Text></div>
        <div><Text fw={700}>Daily Run</Text><Text>Take on the same challenge as everyone else, with one ranked attempt per day. Aim for the top of the leaderboard to earn badges. The final standings count when the Daily resets at 2 a.m. Eastern.</Text></div>
        <div><Text fw={700}>Scenarios</Text><Text>Jump into a setup built around an unusual combination of dice, effects, or rules. See what happens when you play it your way.</Text></div>
      </>}
    </Stack>
    <Group justify="flex-end" wrap="nowrap">
      {page === 2 && <Button variant="default" onClick={() => setPage(1)}>Back</Button>}
      <Button onClick={() => page === 1 ? setPage(2) : onDismiss()}>{page === 1 ? 'Next: Game modes' : 'Let’s play'}</Button>
    </Group>
  </Modal>;
}
