import { Badge, Table, Text, UnstyledButton } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type { DailyLeaderboardEntry } from '../../server/dailyRunStore';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import { ProfileAvatar } from './ProfileAvatar';

export function DailyStandings({ entries, onOpenPlayer }: {
  entries: DailyLeaderboardEntry[];
  onOpenPlayer: (playerId: string) => void;
}) {
  const compact = useMediaQuery('(max-width: 40rem)');
  if (!entries.length) return <Text size="sm" c="dimmed">No scores yet.</Text>;
  const rows = entries.slice(0, 10).map(entry => {
    const rank = <Text size="sm" fw={entry.isPlayer ? 800 : 500}>#{entry.rank}</Text>;
    const player = <UnstyledButton className="daily-player-button"
      aria-label={`Open ${entry.displayName} player profile`} onClick={() => onOpenPlayer(entry.playerId)}>
      <ProfileAvatar avatar={entry.avatar} name={entry.displayName} size={28} />
      <Text component="span" size="sm" fw={entry.isPlayer ? 800 : 400}>{entry.displayName}</Text>
    </UnstyledButton>;
    const status = <Badge size="xs" variant="light" color={entry.status === 'completed' ? 'green' : 'orange'}
      data-testid={`daily-entry-status-${entry.playerId}`}>{entry.status === 'completed' ? 'FINISHED' : 'IN PROGRESS'}</Badge>;
    const result = <Text size="sm" className="daily-result">{compact && 'Score '}{formatExactScore(entry.score)} · Round {formatPlayerNumber(entry.furthestRoundReached)}</Text>;
    const testId = entry.isPlayer ? 'daily-player-placement' : undefined;
    return compact
      ? <li key={entry.playerId} data-testid={testId} className="daily-standing">
        {rank}{player}<div className="daily-standing-detail">{result}{status}</div>
      </li>
      : <Table.Tr key={entry.playerId} data-testid={testId}>
        <Table.Td>{rank}</Table.Td><Table.Td>{player}</Table.Td><Table.Td>{status}</Table.Td><Table.Td>{result}</Table.Td>
      </Table.Tr>;
  });
  return compact ? <ol className="daily-standing-list" aria-label="Live standings">{rows}</ol>
    : <Table verticalSpacing="xs" horizontalSpacing="xs" highlightOnHover aria-label="Live standings">
      <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Player</Table.Th>
        <Table.Th>Status</Table.Th><Table.Th>Result</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{rows}</Table.Tbody>
    </Table>;
}
