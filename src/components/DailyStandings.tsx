import { Badge, Table, Text, UnstyledButton, VisuallyHidden } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type { DailyLeaderboardEntry, DailyStanding } from '../../server/dailyRunStore';
import { compactScore, formatExactScore, formatPlayerNumber } from '../game/copy';
import { ProfileAvatar } from './ProfileAvatar';

export function DailyStandings({ entries, archived = false, onOpenPlayer }: {
  entries: (DailyStanding & Partial<Pick<DailyLeaderboardEntry, 'status'>>)[];
  archived?: boolean;
  onOpenPlayer: (playerId: string) => void;
}) {
  const compact = useMediaQuery('(max-width: 40rem)');
  if (!entries.length) return <Text size="sm" c="dimmed">No scores yet.</Text>;
  const viewer = entries.findIndex(entry => entry.isPlayer);
  const rows = [];
  let previous = -1;
  for (const [index, entry] of entries.entries()) {
    const visible = entries.length <= 10 || (viewer < 0 ? index < 10 : index < 3 || Math.abs(index - viewer) <= 2);
    if (!visible) continue;
    const skipped = index - previous - 1;
    if (skipped > 0) {
      const gap = <><span aria-hidden="true">…</span><VisuallyHidden>{skipped} {skipped === 1 ? 'player' : 'players'} skipped</VisuallyHidden></>;
      rows.push(compact ? <li key="gap" className="daily-standings-gap">{gap}</li>
        : <Table.Tr key="gap"><Table.Td className="daily-standings-gap" colSpan={archived ? 3 : 4}>{gap}</Table.Td></Table.Tr>);
    }
    previous = index;
    const rank = <Text size="sm" fw={entry.isPlayer ? 800 : 500}>#{entry.rank}</Text>;
    const player = <UnstyledButton className="daily-player-button"
      aria-label={`Open ${entry.displayName} player profile${entry.isPlayer ? ' (You)' : ''}`} onClick={() => onOpenPlayer(entry.playerId)}>
      <ProfileAvatar avatar={entry.avatar} name={entry.displayName} size={28} />
      <Text component="span" size="sm" fw={entry.isPlayer ? 800 : 400}>{entry.displayName}{entry.isPlayer && ' (You)'}</Text>
    </UnstyledButton>;
    const status = !archived && <Badge size="xs" variant="light" color={entry.status === 'completed' ? 'green' : 'orange'}
      data-testid={`daily-entry-status-${entry.playerId}`}>{entry.status === 'completed' ? 'FINISHED' : 'IN PROGRESS'}</Badge>;
    const result = <Text size="sm" className="daily-result">{compact && 'Score '}<span title={formatExactScore(entry.score)} aria-label={formatExactScore(entry.score)}>{compact?compactScore(BigInt(entry.score)):formatExactScore(entry.score)}</span> · Round {formatPlayerNumber(entry.furthestRoundReached)}</Text>;
    const testId = entry.isPlayer ? 'daily-player-placement' : undefined;
    rows.push(compact
      ? <li key={entry.playerId} data-testid={testId} className="daily-standing">
        {rank}{player}<div className="daily-standing-detail">{result}{status}</div>
      </li>
      : <Table.Tr key={entry.playerId} data-testid={testId}>
        <Table.Td>{rank}</Table.Td><Table.Td>{player}</Table.Td>{!archived && <Table.Td>{status}</Table.Td>}<Table.Td>{result}</Table.Td>
      </Table.Tr>);
  }
  const label = archived ? 'Final standings' : 'Live standings';
  return compact ? <ol className="daily-standing-list" aria-label={label}>{rows}</ol>
    : <Table verticalSpacing="xs" horizontalSpacing="xs" highlightOnHover aria-label={label}>
      <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Player</Table.Th>
        {!archived && <Table.Th>Status</Table.Th>}<Table.Th>Result</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{rows}</Table.Tbody>
    </Table>;
}
