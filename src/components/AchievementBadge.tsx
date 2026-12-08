import { Group, Paper, Progress, Stack, Text, Tooltip, UnstyledButton } from '@mantine/core';
import { useClickOutside } from '@mantine/hooks';
import { IconBarbell, IconBolt, IconCampfire, IconCheck, IconFlame, IconGift, IconMedal,
  IconPuzzle, IconQuestionMark, IconShield, IconTargetArrow, IconTrophy } from '@tabler/icons-react';
import { useState } from 'react';
import { BADGES_BY_KEY, type BadgeDefinition, type BadgeIcon } from '../achievements/catalog';
import type { AchievementRow } from '../../server/playerProfileStore';

const icons: Record<BadgeIcon, typeof IconTrophy> = { trophy: IconTrophy, medal: IconMedal,
  shield: IconShield, target: IconTargetArrow, barbell: IconBarbell, campfire: IconCampfire,
  flame: IconFlame, puzzle: IconPuzzle, bolt: IconBolt, gift: IconGift };

export function AchievementBadgeIcon({ badge, size = 24 }: {
  badge: Pick<BadgeDefinition, 'icon'>; size?: number;
}) {
  const Icon = icons[badge.icon];
  return <Icon size={size} stroke={1.8} aria-hidden="true" />;
}

function BadgeDescription({ badge }: { badge: Pick<BadgeDefinition, 'goal' | 'minimumBoardSize'> }) {
  return <>
    <Text size="xs">{badge.goal}</Text>
    {badge.minimumBoardSize && <Text size="xs">Minimum board: {badge.minimumBoardSize} players</Text>}
  </>;
}

export function EarnedBadges({ keys }: { keys: readonly string[] }) {
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  function close() { setActive(null); setPinned(null); }
  const shelf = useClickOutside<HTMLDivElement>(close);
  if (!keys.length) return <Text c="dimmed">No badges earned yet.</Text>;
  return <div className="profile-badges" ref={shelf}>
    {keys.map(key => {
      const badge = BADGES_BY_KEY.get(key);
      if (!badge) return null;
      const open = (active ?? pinned) === key;
      return <Tooltip key={key} opened={open} withArrow multiline maw="min(16rem, 85vw)"
        label={<><Text fw={700} size="sm">{badge.name}</Text><BadgeDescription badge={badge} /></>}>
        <UnstyledButton type="button" aria-label={badge.name} className={`achievement-badge badge-tile accent-${badge.accent}`}
          onPointerEnter={event => { if (event.pointerType === 'mouse') setActive(key); }}
          onPointerLeave={() => setActive(null)} onFocus={() => setActive(key)} onBlur={close}
          onClick={() => { setActive(null); setPinned(pinned === key ? null : key); }}
          onKeyDown={event => { if (event.key === 'Escape' && open) {
            event.stopPropagation(); close();
          } }}>
          <AchievementBadgeIcon badge={badge} />
        </UnstyledButton>
      </Tooltip>;
    })}
  </div>;
}

export function AchievementBadge({ row, highlighted }: { row: AchievementRow; highlighted: boolean }) {
  const earned = row.earnedAt !== null;
  const showProgress = !earned && (row.metric === 'scenarios' || (row.metric === 'dailyWins' && row.target !== '1'));
  return <Paper withBorder p="xs" className={`achievement-badge accent-${row.accent}${highlighted ? ' is-highlighted' : ''}`}
    data-earned={earned || undefined}>
    <Group wrap="nowrap" align="flex-start" gap="sm">
      <span className="achievement-badge-icon"><AchievementBadgeIcon badge={row} /></span>
      <Stack gap={3} className="achievement-copy">
        <Group gap={5}><Text fw={700} size="sm">{row.name}</Text>
          {earned && <IconCheck size={16} role="img" aria-label="Completed" className="achievement-check" />}</Group>
        <BadgeDescription badge={row} />
        {showProgress && <Group wrap="nowrap" gap="xs">
          <Progress flex={1} value={100 * Number(row.progress) / Number(row.target)} size="xs"
            color="var(--achievement-accent)" aria-label={`${row.name} progress`} aria-valuetext={`${row.progress} of ${row.target}`} />
          <Text size="xs">{row.progress}/{row.target}</Text>
        </Group>}
      </Stack>
    </Group>
  </Paper>;
}

export function SecretPlaceholder({ accent }: Pick<BadgeDefinition, 'accent'>) {
  return <Paper withBorder p="xs" className={`achievement-badge accent-${accent}`}>
    <IconQuestionMark size={24} className="achievement-badge-icon" role="img" aria-label="Secret achievement" />
  </Paper>;
}
