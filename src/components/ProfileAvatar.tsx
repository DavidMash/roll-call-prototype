import { Avatar } from '@mantine/core';
import { IconUser } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { PlayerAvatar, PlayerAvatarThemeKey } from '../../server/playerProfileStore';
import { PLAYER_AVATAR_THEMES_BY_KEY } from '../profile/avatarCatalog';

export const PROFILE_AVATAR_SIZE = 32;

export function ProfileThemeIcon({ themeKey, size }: { themeKey: PlayerAvatarThemeKey; size: number }) {
  const theme = PLAYER_AVATAR_THEMES_BY_KEY.get(themeKey)!;
  const dieNumber = themeKey.startsWith('die-') ? themeKey.slice(-1) : null;
  return <span className="game-die-avatar" style={{ color: `var(--mantine-color-${theme.color}-5)` }}>
    <theme.Icon size={Math.round(size * .72)} stroke={1.8} aria-hidden="true" />
    {dieNumber && <small>{dieNumber}</small>}
  </span>;
}

export function ProfileAvatar({ image, avatar, name, size = PROFILE_AVATAR_SIZE }: {
  image?: string | null;
  avatar?: PlayerAvatar | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const requestedImage = avatar?.imageUrl ?? image ?? null;
  useEffect(() => setFailed(false), [requestedImage]);
  const src = requestedImage && !failed ? requestedImage : null;
  const themeKey = avatar?.themeKey;
  return <Avatar src={src} alt={src ? `${name} profile image` : themeKey ? `${name} game profile` : `${name} profile`}
    size={size} radius="xl" color="gray" variant="light" data-testid="profile-avatar"
    data-avatar-key={themeKey ?? undefined} data-avatar-source={avatar?.source}
    data-avatar-fallback={!src || undefined}
    imageProps={{ onError: () => setFailed(true), referrerPolicy: 'no-referrer' }}>
    {themeKey ? <ProfileThemeIcon themeKey={themeKey} size={size} />
      : <IconUser size={Math.round(size * 0.65)} stroke={1.8} aria-hidden="true" />}
  </Avatar>;
}
