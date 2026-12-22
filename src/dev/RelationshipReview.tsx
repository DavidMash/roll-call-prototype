import { Button, Group, Stack, Text } from '@mantine/core';
import {
  classify,
  disposition,
  eligibleVariant,
  interactionHistory,
  npcFavor,
  type Contact,
} from '../game/relationships';
import type { World } from '../game/npcProgression';
import { adjust, resetContact, variants } from './relationshipFixtures';

export function RelationshipReview({
  id,
  world,
  compare,
  change,
}: {
  id: Contact;
  world: World;
  compare?: World;
  change: (fn: (w: World) => void) => void;
}) {
  const favor = npcFavor(world, id),
    value = disposition(world, id);
  const history = interactionHistory(world, id);
  const pinned = compare && disposition(compare, id);
  return (
    <Stack gap={4} style={{ overflowWrap: 'anywhere' }}>
      <Text>
        {value === undefined
          ? 'No Favor relationship'
          : (favor === undefined ? 'Cartel disposition ' : 'Favor ') + value + ' · ' + classify(value)}
      </Text>
      <Text size="sm">Hypothetical eligibility · {eligibleVariant(world, id, variants) ?? 'No rule'}</Text>
      <Text size="sm">
        {history
          ? 'First Ch. ' +
            history.first +
            ' · Latest Ch. ' +
            history.latest +
            ' · ' +
            Object.entries(history)
              .filter(([key]) => !['first', 'latest'].includes(key))
              .map(([key, count]) => key + ' ' + count)
              .join(' · ')
          : 'Unmet'}
      </Text>
      {compare && (
        <Text size="sm" c="cyan">
          Pinned · {pinned === undefined ? 'No Favor' : classify(pinned) + ' (' + pinned + ')'} ·{' '}
          {interactionHistory(compare, id)?.meetings ?? 0} meetings
        </Text>
      )}
      <Group gap={6}>
        {favor !== undefined &&
          ([-1, 1] as const).map((n) => (
            <Button
              key={n}
              size="xs"
              variant="light"
              disabled={favor === 3 * n}
              onClick={() => change((w) => adjust(w, id, undefined, n))}
            >
              {n === 1 ? '+' : '−'} Favor
            </Button>
          ))}
        <Button variant="subtle" size="xs" onClick={() => change((w) => resetContact(w, id))}>
          Reset {id}
        </Button>
      </Group>
    </Stack>
  );
}
