import { Avatar } from '@mantine/core';
import { IconUser } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

export const PROFILE_AVATAR_SIZE = 32;

export function ProfileAvatar({ image, name, size = PROFILE_AVATAR_SIZE }: {
  image?: string | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [image]);
  const src = image && !failed ? image : null;
  return <Avatar src={src} alt={src ? `${name} profile image` : `${name} profile`}
    size={size} radius="xl" color="gray" variant="light" data-testid="profile-avatar"
    data-avatar-fallback={!src || undefined}
    imageProps={{ onError: () => setFailed(true), referrerPolicy: 'no-referrer' }}>
    <IconUser size={Math.round(size * 0.65)} stroke={1.8} aria-hidden="true" />
  </Avatar>;
}
