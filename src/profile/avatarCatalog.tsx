import type { ComponentType } from 'react';
import type { IconProps } from '@tabler/icons-react';
import { IconCampfire, IconDice, IconFlame, IconFlameFilled, IconHammer,
  IconHandStop, IconWand } from '@tabler/icons-react';
import type { PlayerAvatarThemeKey } from '../../server/playerProfileStore';

export interface PlayerAvatarTheme {
  key: PlayerAvatarThemeKey;
  name: string;
  color: string;
  Icon: ComponentType<IconProps>;
}

export const PLAYER_AVATAR_THEMES: readonly PlayerAvatarTheme[] = [
  { key: 'die-1', name: 'One die', color: 'violet', Icon: IconDice },
  { key: 'die-2', name: 'Two die', color: 'cyan', Icon: IconDice },
  { key: 'die-3', name: 'Three die', color: 'teal', Icon: IconDice },
  { key: 'die-4', name: 'Four die', color: 'green', Icon: IconDice },
  { key: 'die-5', name: 'Five die', color: 'orange', Icon: IconDice },
  { key: 'die-6', name: 'Six die', color: 'pink', Icon: IconDice },
  { key: 'flame', name: 'Flame', color: 'orange', Icon: IconFlame },
  { key: 'hand', name: 'Hand', color: 'cyan', Icon: IconHandStop },
  { key: 'forge', name: 'Forge', color: 'gray', Icon: IconHammer },
  { key: 'hexer', name: 'Hexer', color: 'violet', Icon: IconWand },
  { key: 'bonfire', name: 'Bonfire', color: 'yellow', Icon: IconCampfire },
  { key: 'inferno', name: 'Inferno', color: 'red', Icon: IconFlameFilled },
] as const;

export const PLAYER_AVATAR_THEMES_BY_KEY = new Map(PLAYER_AVATAR_THEMES.map(theme => [theme.key, theme]));
