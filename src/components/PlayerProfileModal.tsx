import { Button, Group, Loader, Modal, Stack, Tabs, Text, TextInput, Title } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { BADGES_BY_KEY } from '../achievements/catalog';
import type { CloudAccountController } from '../cloud/useCloudAccount';
import type { PlayerProfilesController } from '../cloud/usePlayerProfiles';
import type { OwnerPlayerProfile } from '../../server/playerProfileStore';
import { AchievementBadge } from './AchievementBadge';
import { ProfileAvatar } from './ProfileAvatar';

const statusCopy = { 'signed-out': 'Guest', checking: 'Checking cloud save…', syncing: 'Syncing…',
  saved: 'Saved to cloud', offline: 'Waiting for connection', 'too-large': 'Saved on this device',
  conflict: 'Choose a save' } as const;

export function PlayerProfileModal({ controller, account }: { controller: PlayerProfilesController;
  account: CloudAccountController }) {
  const [editing, setEditing] = useState(false); const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  const owner = controller.ownerMode ? controller.profile as OwnerPlayerProfile | null : null;
  useEffect(() => { if (controller.profile) setName(controller.profile.displayName); }, [controller.profile]);
  useEffect(() => {
    if (!controller.focusBadgeKey || controller.tab !== 'achievements' || !controller.opened) return;
    const timer = window.setTimeout(() => document.querySelector<HTMLElement>(
      `[data-achievement-key="${CSS.escape(controller.focusBadgeKey!)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    return () => window.clearTimeout(timer);
  }, [controller.focusBadgeKey, controller.opened, controller.tab]);
  async function saveName() { setSaving(true); setError(null); try { await controller.updateName(name); setEditing(false); }
    catch { setError('That display name is not available. Choose another name.'); } finally { setSaving(false); } }
  const earned = controller.profile?.earnedBadgeKeys.map(key => BADGES_BY_KEY.get(key)).filter(Boolean) ?? [];
  return <Modal opened={controller.opened} onClose={() => controller.setOpened(false)} centered size="lg"
    title={controller.ownerMode ? 'Your player profile' : 'Player profile'}>
    {controller.loading && !controller.profile ? <Group justify="center" py="xl"><Loader /></Group>
      : controller.profile && <Stack gap="md">
        <Group wrap="nowrap"><ProfileAvatar avatarKey={controller.profile.avatarKey}
          name={controller.profile.displayName} size={56} />
          <div style={{ flex: 1 }}><Title order={3}>{controller.profile.displayName}</Title>
            <Text size="xs" c="dimmed">Player {controller.profile.playerId}</Text></div>
          {owner && <Button size="compact-sm" variant="light" onClick={() => setEditing(value => !value)}>EDIT NAME</Button>}
        </Group>
        {owner && editing && <Stack gap="xs"><TextInput label="Display name" value={name} maxLength={24}
          onChange={event => setName(event.currentTarget.value)} error={error} />
          <Group><Button size="compact-sm" loading={saving} onClick={() => void saveName()}>SAVE</Button>
            <Button size="compact-sm" variant="default" onClick={() => setEditing(false)}>CANCEL</Button></Group></Stack>}
        {owner ? <Tabs value={controller.tab} onChange={controller.setTab} keepMounted={false}>
          <Tabs.List grow><Tabs.Tab value="badges">Badges</Tabs.Tab><Tabs.Tab value="achievements">Achievements</Tabs.Tab></Tabs.List>
          <Tabs.Panel value="badges" pt="md"><div className="achievement-grid">
            {earned.length ? earned.map(badge => <AchievementBadge key={badge!.key} badge={badge!} compact />)
              : <Text c="dimmed">No badges earned yet.</Text>}
          </div></Tabs.Panel>
          <Tabs.Panel value="achievements" pt="md"><Stack gap="xs">
            {owner.achievements.map(row => <div key={row.key} data-achievement-key={row.key}>
              <AchievementBadge badge={row} progress={row.progress} earned={row.earnedAt !== null}
                highlighted={controller.focusBadgeKey === row.key} compact /></div>)}
          </Stack></Tabs.Panel>
        </Tabs> : <><Text fw={800}>Earned badges</Text><div className="achievement-grid">
          {earned.length ? earned.map(badge => <AchievementBadge key={badge!.key} badge={badge!} compact />)
            : <Text c="dimmed">No badges earned yet.</Text>}
        </div></>}
        {owner && <Stack gap="xs" className="profile-account-details"><Text size="sm" c="dimmed">{account.user?.email}</Text>
          <Text size="xs">{statusCopy[account.sync.status]}</Text>
          {account.admin && <Button component="a" href="/admin/runs" variant="light">RUN EXPLORER</Button>}
          <Button variant="default" onClick={account.signOut}>SIGN OUT</Button></Stack>}
      </Stack>}
  </Modal>;
}

export function AchievementNotification({ controller }: { controller: PlayerProfilesController }) {
  const pending = controller.ownerProfile?.pendingNotifications[0];
  const badge = pending ? BADGES_BY_KEY.get(pending.badgeKey) : null;
  if (!pending || !badge) return null;
  return <div className="achievement-notification" role="status" data-testid="achievement-notification">
    <button className="achievement-notification-main" type="button"
      onClick={() => void controller.acknowledge(pending.badgeKey, true)}>
      <AchievementBadge badge={badge} compact /><Text size="xs">{badge.notification}</Text>
    </button>
    <Button variant="subtle" color="gray" aria-label="Dismiss achievement notification" p={4}
      onClick={() => void controller.acknowledge(pending.badgeKey, false)}><IconX size={18} /></Button>
  </div>;
}
