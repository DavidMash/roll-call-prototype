import { ActionIcon, Alert, Badge, Button, Group, Loader, Modal, Stack, Text, Title, Tooltip } from '@mantine/core';
import { useState } from 'react';
import type { CloudAccountController } from '../cloud/useCloudAccount';
import { ProfileAvatar } from './ProfileAvatar';
import type { OwnerPlayerProfile } from '../../server/playerProfileStore';

const statusCopy = {
  'signed-out': 'Guest', checking: 'Checking cloud save…', syncing: 'Syncing…',
  saved: 'Saved to cloud', offline: 'Waiting for connection', 'too-large': 'Saved on this device',
  conflict: 'Choose a save',
} as const;

export function CloudAccountControl({ account, profile = null, onOpenProfile, embedded = false, disabled = false,
  signInPrompt = null, onSignInPromptClose }: {
  account: CloudAccountController;
  profile?: OwnerPlayerProfile | null;
  onOpenProfile?: () => void;
  embedded?: boolean;
  disabled?: boolean;
  signInPrompt?: string | null;
  onSignInPromptClose?: () => void;
}) {
  const [opened, setOpened] = useState(false);
  const loading = account.configured === null;
  const triggerLabel = account.user ? `${profile?.displayName ?? 'Player'} account` : account.configured ? 'Sign in with Google' : 'Roll Call account';
  const tooltip = account.user ? `${profile?.displayName ?? 'Player'} · ${statusCopy[account.sync.status]}`
    : account.configured ? 'Sign in with Google' : loading ? 'Loading account' : 'Roll Call account';
  const closeAccountModal = () => {
    setOpened(false);
    onSignInPromptClose?.();
  };
  return <>
    <Tooltip label={tooltip} withArrow>
      <ActionIcon className={`cloud-account-trigger${embedded ? ' is-embedded' : ''}`} variant="default"
        onClick={() => account.user && onOpenProfile ? onOpenProfile() : setOpened(true)} data-testid="cloud-account-button" aria-label={triggerLabel}
        disabled={loading || disabled} data-embedded={embedded || undefined}>
        <ProfileAvatar avatar={profile?.avatar} name={profile?.displayName ?? 'Account'} />
      </ActionIcon>
    </Tooltip>
    <Modal opened={(opened || signInPrompt !== null) && !(account.user && onOpenProfile)} onClose={closeAccountModal} title="Roll Call account" centered>
      {loading ? <Group justify="center" py="md"><Loader aria-label="Loading account" /></Group>
        : !account.configured ? <Stack gap="sm">
        <Text>Guest play is available. Google sign-in is not configured for this server.</Text>
        <Text size="xs" c="dimmed">Set Roll Call’s OAuth secret, Google client, callback URL, and database path to enable accounts.</Text>
      </Stack> : !account.user ? <Stack gap="md">
        <Text>{signInPrompt ?? 'Sign in to continue your Free Play and Scenario runs on another device.'}</Text>
        <Button onClick={account.signIn}>CONTINUE WITH GOOGLE</Button>
      </Stack> : <Stack gap="md">
        <Group wrap="nowrap"><ProfileAvatar image={account.user.image} name={account.user.name} />
          <div><Title order={4}>{account.user.name}</Title><Text size="sm" c="dimmed">{account.user.email}</Text></div></Group>
        <Group gap="xs"><Badge color={account.sync.status === 'offline' || account.sync.status === 'too-large' ? 'orange'
          : account.sync.status === 'conflict' ? 'red' : 'teal'}>{statusCopy[account.sync.status]}</Badge>
          {(account.sync.status === 'offline' || account.sync.status === 'too-large')
            && <Button size="compact-xs" variant="light" onClick={account.retry}>RETRY</Button>}</Group>
        {account.sync.message && <Alert color="orange" variant="light" role="status">{account.sync.message}</Alert>}
        {account.admin && <Button component="a" href="/admin/runs" variant="light">RUN EXPLORER</Button>}
        <Button variant="default" color="gray" onClick={account.signOut}>SIGN OUT</Button>
      </Stack>}
      {account.accountError && <Alert mt="sm" color="red" variant="light" role="alert">{account.accountError}</Alert>}
    </Modal>
  </>;
}
