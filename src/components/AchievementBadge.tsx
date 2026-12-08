import { Badge, Group, Paper, Progress, Stack, Text } from '@mantine/core';
import { IconBarbell, IconBolt, IconCampfire, IconFlame, IconGift, IconMedal, IconPuzzle,
  IconShield, IconTargetArrow, IconTrophy } from '@tabler/icons-react';
import type { BadgeDefinition, BadgeIcon } from '../achievements/catalog';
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

export function AchievementBadge({ badge, progress, earned = true, compact = false, highlighted = false }: {
  badge: BadgeDefinition | AchievementRow; progress?: string; earned?: boolean; compact?: boolean; highlighted?: boolean;
}) {
  const target = BigInt(badge.target);
  const scaledProgress = progress === undefined || target <= 0n ? null : BigInt(progress) * 10_000n / target;
  const progressValue = scaledProgress === null ? null : Number(scaledProgress > 10_000n ? 10_000n : scaledProgress) / 100;
  return <Paper withBorder p={compact ? 'xs' : 'sm'} className={`achievement-badge accent-${badge.accent}${highlighted ? ' is-highlighted' : ''}`}
    data-badge-key={badge.key} data-earned={earned || undefined}>
    <Group wrap="nowrap" align="flex-start" gap="sm">
      <div className="achievement-badge-icon"><AchievementBadgeIcon badge={badge} size={compact ? 23 : 28} />
        {badge.milestone && <Badge size="xs" variant="filled">{badge.milestone}</Badge>}</div>
      <Stack gap={2} style={{ minWidth: 0 }}><Text fw={800} size={compact ? 'sm' : undefined}>{badge.name}</Text>
        <Text size="xs" c="dimmed">{badge.goal}</Text>
        {badge.minimumBoardSize && <Text size="xs">Minimum board: {badge.minimumBoardSize} players</Text>}
        {progress !== undefined && <Stack gap={3} mt={2}>
          <Group justify="space-between" gap="xs"><Text size="xs" fw={700}>Progress</Text>
            <Text size="xs" fw={700}>{progress}/{badge.target.toString()}</Text></Group>
          <Progress value={progressValue ?? 0} size="xs" radius="xl" color="var(--badge-color)"
            aria-label={`${badge.name} progress: ${progress} of ${badge.target.toString()}`} />
        </Stack>}
      </Stack>
    </Group>
  </Paper>;
}
