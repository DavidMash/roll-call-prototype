import { Badge, Button, Group, Modal, Paper, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import type { PortableRunSnapshot } from '../game/runRepository';
import type { CloudAccountController } from '../cloud/useCloudAccount';

function snapshotSummary(snapshot: PortableRunSnapshot): string {
  const state = snapshot.session.state as Record<string, unknown>;
  return `Round ${String(state.round ?? '?')} · ${snapshot.committedActionId} actions · seed ${String(state.seed ?? '?')}`;
}

const statusCopy = {
  'signed-out': 'Guest', checking: 'Checking cloud save…', syncing: 'Syncing…',
  saved: 'Saved to cloud', offline: 'Waiting for connection', 'too-large': 'Saved on this device',
  conflict: 'Choose a save',
} as const;

export function CloudAccountControl({ account }: { account: CloudAccountController }) {
  const [opened, setOpened] = useState(false);
  const conflict = account.sync.conflict;
  const working = conflict?.resolving !== null;
  if (account.configured === null) return null;
  return <>
    <Button className="cloud-account-trigger" size="compact-sm" variant="default"
      onClick={() => setOpened(true)} data-testid="cloud-account-button">
      {account.user ? `${account.user.name} · ${statusCopy[account.sync.status]}` : account.configured ? 'SIGN IN' : 'GUEST'}
    </Button>
    <Modal opened={opened} onClose={() => setOpened(false)} title="Roll Call account" centered>
      {!account.configured ? <Stack gap="sm">
        <Text>Guest play is available. Google sign-in is not configured for this server.</Text>
        <Text size="xs" c="dimmed">Set Roll Call’s OAuth secret, Google client, callback URL, and database path to enable accounts.</Text>
      </Stack> : !account.user ? <Stack gap="md">
        <Text>Sign in to carry one active standard run between browsers. Your guest run stays on this device.</Text>
        <Button onClick={account.signIn}>CONTINUE WITH GOOGLE</Button>
      </Stack> : <Stack gap="md">
        <div><Title order={4}>{account.user.name}</Title><Text size="sm" c="dimmed">{account.user.email}</Text></div>
        <Group gap="xs"><Badge color={account.sync.status === 'offline' || account.sync.status === 'too-large' ? 'orange'
          : account.sync.status === 'conflict' ? 'red' : 'teal'}>{statusCopy[account.sync.status]}</Badge>
          {(account.sync.status === 'offline' || account.sync.status === 'too-large')
            && <Button size="compact-xs" variant="light" onClick={account.retry}>RETRY</Button>}</Group>
        {account.sync.message && <Text size="sm" c="orange">{account.sync.message}</Text>}
        {account.admin && <Button component="a" href="/admin/runs" variant="light">RUN EXPLORER</Button>}
        <Button variant="default" color="gray" onClick={account.signOut}>SIGN OUT</Button>
      </Stack>}
      {account.accountError && <Text mt="sm" size="sm" c="red">{account.accountError}</Text>}
    </Modal>
    <Modal opened={!!conflict} onClose={() => undefined} closeOnClickOutside={false} closeOnEscape={false}
      withCloseButton={false} title="Choose your active run" centered size="lg">
      {conflict && <Stack gap="md">
        <Text>{conflict.reason === 'cloud_advanced'
          ? 'This account was saved on another device. Choose which progress to keep.'
          : 'This device and your account have different active runs. Choose which one to keep.'}</Text>
        <Group grow align="stretch">
          <Paper withBorder p="md"><Text fw={800}>THIS DEVICE</Text>
            <Text size="sm">{snapshotSummary(conflict.local)}</Text></Paper>
          <Paper withBorder p="md"><Text fw={800}>CLOUD</Text>
            <Text size="sm">{snapshotSummary(conflict.cloud.snapshot)}</Text>
            <Text size="xs" c="dimmed">Revision {conflict.cloud.revision}</Text></Paper>
        </Group>
        <Group justify="flex-end">
          <Button variant="default" disabled={working} onClick={account.chooseCloud}>LOAD CLOUD SAVE</Button>
          <Button disabled={working} onClick={account.chooseLocal}>KEEP THIS DEVICE</Button>
        </Group>
        {working && <Text size="sm" c="dimmed">Finishing your choice…</Text>}
      </Stack>}
    </Modal>
  </>;
}
