import { Button, Group, Loader, Modal, SimpleGrid, Stack, Tabs, Text, TextInput, Title,
  UnstyledButton } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BADGES_BY_KEY } from '../achievements/catalog';
import type { CloudAccountController } from '../cloud/useCloudAccount';
import type { PlayerProfilesController } from '../cloud/usePlayerProfiles';
import type { PlayerAvatarSource, PlayerAvatarThemeKey } from '../../server/playerProfileStore';
import { AchievementBadge, AchievementBadgeIcon, EarnedBadges, SecretPlaceholder } from './AchievementBadge';
import { ProfileAvatar } from './ProfileAvatar';
import { PLAYER_AVATAR_THEMES } from '../profile/avatarCatalog';

const statusCopy = { 'signed-out': 'Guest', checking: 'Checking cloud save…', syncing: 'Syncing…',
  saved: 'Saved to cloud', offline: 'Waiting for connection', 'too-large': 'Saved on this device',
  conflict: 'Choose a save' } as const;

export function PlayerProfileModal({ controller, account }: { controller: PlayerProfilesController;
  account: CloudAccountController }) {
  const [editor, setEditor] = useState<'avatar' | 'name' | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  const [avatarSource, setAvatarSource] = useState<PlayerAvatarSource>('themed');
  const [themeKey, setThemeKey] = useState<PlayerAvatarThemeKey>('die-1');
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const owner = controller.ownerMode ? controller.ownerProfile : null;
  const profile = controller.ownerMode ? owner : controller.profile;
  const scrollBody = useRef<HTMLDivElement>(null);
  const focusKey = controller.focusBadgeKey;
  const hasTarget = owner?.achievements.some(row => row.key === focusKey);
  useEffect(() => {
    setEditor(null);
  }, [controller.opened, profile?.playerId, controller.tab, focusKey]);
  function toggleEditor(next: 'avatar' | 'name') {
    if (!owner) return;
    setName(owner.displayName);
    setAvatarSource(owner.avatar.source);
    setThemeKey(owner.avatar.themeKey);
    setError(null);
    setAvatarError(null);
    setEditor(editor === next ? null : next);
    scrollBody.current?.scrollTo(0, 0);
  }
  const positionScroll = useCallback(() => {
    const body = scrollBody.current;
    if (!controller.opened || !body) return;
    const row = hasTarget && focusKey && controller.tab === 'achievements'
      ? body.querySelector<HTMLElement>(`[data-achievement-key="${CSS.escape(focusKey)}"]`) : null;
    body.scrollTop = row ? body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top
      - (body.clientHeight - row.offsetHeight) / 2 : 0;
  }, [focusKey, hasTarget, controller.opened, controller.tab, profile?.playerId]);
  useEffect(positionScroll, [positionScroll]);
  async function saveName() { setSaving(true); setError(null); try { await controller.updateName(name); setEditor(null); }
    catch { setError('That display name is not available. Choose another name.'); } finally { setSaving(false); } }
  async function saveAvatar() { setSaving(true); setAvatarError(null); try {
    await controller.updateAvatar(avatarSource, avatarSource === 'themed' ? themeKey : undefined);
    setEditor(null);
  } catch { setAvatarError('That profile image is unavailable. Choose a Roll Call icon instead.'); }
  finally { setSaving(false); } }
  const lockedSecrets = owner ? [...BADGES_BY_KEY.values()].filter(badge =>
    badge.secret && !owner.earnedBadgeKeys.includes(badge.key)) : [];
  return <Modal opened={controller.opened} onClose={() => controller.setOpened(false)} centered size="lg"
    yOffset="1rem" xOffset="0.5rem" onEnterTransitionEnd={positionScroll}
    classNames={{ content: 'player-profile-modal', body: 'player-profile-body' }}
    title={controller.ownerMode ? 'Your player profile' : 'Player profile'}>
    {controller.loading && !profile ? <Group justify="center" py="xl"><Loader /></Group>
      : profile && <>
        <div className="profile-identity"><ProfileAvatar avatar={profile.avatar}
          name={profile.displayName} size={48} />
          <div><Title order={3}>{profile.displayName}</Title>
            <Text size="xs" c="dimmed">Player {profile.playerId}</Text></div>
          {owner && <Group gap="xs"><Button size="compact-sm" variant="light"
            onClick={() => toggleEditor('avatar')}>EDIT AVATAR</Button>
            <Button size="compact-sm" variant="light" onClick={() => toggleEditor('name')}>EDIT NAME</Button></Group>}
        </div>
        {owner ? <Tabs className="profile-tabs" value={controller.tab} onChange={controller.setTab} keepMounted={false}>
          <Tabs.List grow><Tabs.Tab value="badges">Badges</Tabs.Tab><Tabs.Tab value="achievements">Achievements</Tabs.Tab></Tabs.List>
          <div className="profile-scroll-body" ref={scrollBody}>
            {editor === 'avatar' && <Stack gap="sm" className="profile-avatar-editor">
              <Text fw={800}>Choose your profile image</Text>
              <UnstyledButton className="profile-avatar-choice" data-selected={avatarSource === 'google' || undefined}
                aria-pressed={avatarSource === 'google'} disabled={!owner.avatarOptions.googleAvailable}
                onClick={() => setAvatarSource('google')}>
                <ProfileAvatar avatar={{ source: 'google', themeKey,
                  imageUrl: owner.avatarOptions.googlePreviewUrl }} name={owner.displayName} size={44} />
                <span><Text fw={700}>Google photo</Text><Text size="xs" c="dimmed">
                  {owner.avatarOptions.googleAvailable ? 'Use your Google account photo.' : 'No Google photo is available.'}
                </Text></span>
              </UnstyledButton>
              <Text size="sm" fw={700}>Roll Call icons</Text>
              <SimpleGrid cols={{ base: 3, xs: 4, sm: 6 }} spacing="xs">
                {PLAYER_AVATAR_THEMES.map(theme => <UnstyledButton key={theme.key}
                  className="profile-avatar-theme-choice" aria-label={`Use ${theme.name} avatar`}
                  aria-pressed={avatarSource === 'themed' && themeKey === theme.key}
                  data-selected={avatarSource === 'themed' && themeKey === theme.key || undefined}
                  onClick={() => { setAvatarSource('themed'); setThemeKey(theme.key); }}>
                  <ProfileAvatar avatar={{ source: 'themed', themeKey: theme.key, imageUrl: null }}
                    name={theme.name} size={42} /><Text size="xs" ta="center">{theme.name}</Text>
                </UnstyledButton>)}
              </SimpleGrid>
              {avatarError && <Text size="sm" c="red">{avatarError}</Text>}
              <Group><Button size="compact-sm" loading={saving} onClick={() => void saveAvatar()}>SAVE AVATAR</Button>
                <Button size="compact-sm" variant="default" onClick={() => setEditor(null)}>CANCEL</Button></Group>
            </Stack>}
            {editor === 'name' && <Stack gap="xs"><TextInput label="Display name" value={name} maxLength={24}
              onChange={event => setName(event.currentTarget.value)} error={error} />
              <Group><Button size="compact-sm" loading={saving} onClick={() => void saveName()}>SAVE</Button>
                <Button size="compact-sm" variant="default" onClick={() => setEditor(null)}>CANCEL</Button></Group></Stack>}
            <Tabs.Panel value="badges"><EarnedBadges keys={owner.earnedBadgeKeys} /></Tabs.Panel>
            <Tabs.Panel value="achievements"><Stack gap="xs">
              {owner.achievements.map(row => <div key={row.key} data-achievement-key={row.key}>
                <AchievementBadge row={row} highlighted={focusKey === row.key} /></div>)}
              {lockedSecrets.map(badge => <SecretPlaceholder key={badge.key} accent={badge.accent} />)}
            </Stack></Tabs.Panel>
          </div>
        </Tabs> : <><Text fw={700}>Earned badges</Text><div className="profile-scroll-body">
          <EarnedBadges keys={profile.earnedBadgeKeys} />
        </div></>}
        {owner && <footer className="profile-account-details">
          <div><Text size="sm" c="dimmed">{account.user?.email}</Text><Text size="xs">{statusCopy[account.sync.status]}</Text></div>
          <Group gap="xs">{account.admin && <Button size="compact-sm" component="a" href="/admin/runs" variant="light">RUN EXPLORER</Button>}
            <Button size="compact-sm" variant="default" onClick={account.signOut}>SIGN OUT</Button></Group>
        </footer>}
      </>}
  </Modal>;
}

export function AchievementNotification({ controller }: { controller: PlayerProfilesController }) {
  const pending = controller.ownerProfile?.pendingNotifications[0];
  const badge = pending ? BADGES_BY_KEY.get(pending.badgeKey) : null;
  const [retry, setRetry] = useState(0);
  const handled = useRef(new Set<string>());
  const acknowledge = controller.acknowledge;
  const accountId = controller.accountId;
  useEffect(() => {
    if (!accountId || !pending || !badge) return;
    const id = `achievement:${accountId}:${pending.badgeKey}`;
    const acknowledgeDismissal = () => {
      if (handled.current.delete(id)) return;
      void acknowledge(pending.badgeKey, false).catch(() => setRetry(value => value + 1));
    };
    const openAchievement = async () => {
      handled.current.add(id);
      try {
        await acknowledge(pending.badgeKey, true);
        notifications.hide(id);
      } catch {
        handled.current.delete(id);
      }
    };
    notifications.show({
      id,
      title: badge.name,
      message: <button className="achievement-notification-main" type="button"
        onClick={() => void openAchievement()}>
        <Text size="sm">{badge.notification}</Text>
        <Text size="xs" c="dimmed">View achievement</Text>
      </button>,
      icon: <AchievementBadgeIcon badge={badge} />,
      color: badge.accent === 'gold' ? '#e0a000' : badge.accent,
      autoClose: 5_000,
      withBorder: true,
      closeButtonProps: { 'aria-label': 'Dismiss achievement notification' },
      onClose: acknowledgeDismissal,
      'data-testid': 'achievement-notification',
      'data-badge-key': badge.key,
    });
    return () => {
      handled.current.add(id);
      notifications.hide(id);
      handled.current.delete(id);
    };
  }, [accountId, acknowledge, badge, pending, retry]);
  return null;
}
