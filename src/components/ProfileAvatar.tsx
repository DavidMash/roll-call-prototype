import { Avatar } from '@mantine/core';
import { IconDice, IconUser } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

export const PROFILE_AVATAR_SIZE = 32;

export function ProfileAvatar({ image, avatarKey, name, size = PROFILE_AVATAR_SIZE }: {
  image?: string | null;
  avatarKey?: `die-${1 | 2 | 3 | 4 | 5 | 6}` | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image]);
  const src = image && !failed ? image : null;
  return <Avatar src={avatarKey ? null : src} alt={avatarKey ? `${name} game profile`
    : src ? `${name} profile image` : `${name} profile`}
    size={size} radius="xl" color="gray" variant="light" data-testid="profile-avatar"
    data-avatar-key={avatarKey ?? undefined} data-avatar-fallback={!avatarKey && !src || undefined}
    imageProps={{ onError: () => setFailed(true), referrerPolicy: 'no-referrer' }}>
    {avatarKey ? <span className="game-die-avatar"><IconDice size={Math.round(size * .72)} stroke={1.8}
      aria-hidden="true" /><small>{avatarKey.slice(-1)}</small></span>
      : <IconUser size={Math.round(size * 0.65)} stroke={1.8} aria-hidden="true" />}
  </Avatar>;
}
