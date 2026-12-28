import { Container } from '@mantine/core';
import { encounterNode } from '../game/progression';
import type { GameState } from '../game/types';
import type { PlaybackSpeed } from '../game/playback';
import { RunMapTransition } from './RunMapTransition';

export function RoadApproach({
  run,
  sign,
  speed,
  still,
  done,
}: {
  run: GameState;
  sign: 'quest' | 'merchant' | 'police';
  speed: PlaybackSpeed;
  still: boolean;
  done: () => void;
}) {
  const round = run.round + Number(sign !== 'quest');
  const boss = run.bossSchedule[round] ?? null;
  const node = encounterNode(round, boss);
  return (
    <Container size={1180} py={8} style={{ height: '100dvh' }}>
      <RunMapTransition
        split={sign}
        speed={speed}
        still={still}
        instant={speed === 'instant'}
        run={run}
        seed={run.seed}
        event={{
          type: 'MAP_TRANSITION',
          board: run,
          round,
          id: run.nextActionId,
          message: '',
          fromNode: run.currentNodeId,
          toNode: node.id,
          boss: boss ?? undefined,
          nodeType: node.type,
          direction: 'forward',
        }}
        onContinue={done}
      />
    </Container>
  );
}
