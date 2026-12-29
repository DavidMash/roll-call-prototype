import { useRef } from 'react';
import { EngulfFilm } from './EngulfFilm';
import { DealLight } from './DealLight';
import type { PlaybackSpeed } from '../game/playback';
import { fireIdentity, palette } from './infernoPalette';
import { Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { formatExactScore } from '../game/copy';
import { formatEffectLevel } from '../game/effectLevel';
import { FLAMES } from '../game/flames';
import { SPECIAL_DICE } from '../game/specialDice';
import type { Action, Board, DiceInventory } from '../game/types';

import { InfernoEyes } from './EncounterEyes';

const claimLabel = (count: number): string => count >= 3 ? 'CLAIM ALL 3' : `CHOOSE ${count}`;

export function InfernoEvaluationScreen({ board, inventory, submit, busy=false, live, speed="sequenced", still=false }: {
  busy?:boolean; live?:boolean; speed?:PlaybackSpeed; still?:boolean;
  board: Board;
  inventory: DiceInventory;
  submit: (action: Action) => void;
}) {
  const deal = board.infernoEvaluation!;
  const requestedDie = deal.requestedDieId === null ? null : inventory.instances[deal.requestedDieId];

  // Only the frozen request survives deletion of the Die. Keep its offer label for this live view.
  const offered = useRef(requestedDie);
  const shown = requestedDie ?? (offered.current?.id === deal.requestedDieId ? offered.current : null);
  const dieName = shown?.effects.length ? shown.effects.map(effect =>
    `${SPECIAL_DICE[effect.type].name} ${formatEffectLevel(effect.level)}`).join(' + ') : shown ? 'Basic I' : undefined;
  const ink=fireIdentity(board.engulfmentLevel);
  if (deal.engulfed) return <EngulfFilm busy={busy} dieName={dieName} deal={deal} speed={speed} still={still}
    live={!!live && board.engulfmentLevel===deal.infernoLevelAfter}
    advance={()=>submit({type:'CONTINUE_INFERNO_EVALUATION'})}/>;
  const fire=<DealLight level={board.engulfmentLevel} speed={speed} still={still}/>;

  return <Stack gap="lg" align="center" justify="center"
    className="inferno-evaluation-screen inferno-ready" data-testid="inferno-deal" {...ink}>
    {fire}
    {board.infernoVisit && <InfernoEyes pose="offer" tier={deal.tier} fire={ink['data-hue']==='orange'?undefined:palette(ink['data-hue'],0).slice(0,5)}/>}
    <div>
      <Text fw={950} tt="uppercase" lts=".18em" c="orange">THE INFERNO HAS AN OFFER</Text>
      <Title order={1}>TAKE THE DEAL?</Title>
      <Text c="dimmed" ta="center">{board.infernoVisit ? `Give up the listed assets for a permanent run multiplier and ${deal.rewardClaimCount === 1 ? 'a reward' : 'rewards'}. Decline to keep them and choose a Flame instead.` : 'This offer is frozen. Keep playing and the next one may be different.'}</Text>
    </div>
    <Paper className="inferno-ready-consequences" p="md" withBorder w="100%" maw={720}>
      <Text size="xs" fw={900} tt="uppercase" c="red">The Inferno wants</Text>
      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs" mt="xs" className="offered-flames"
        aria-label="Flames requested by the Inferno">
        {deal.flamesSnuffed.map(asset => <Paper withBorder p="sm" key={asset.instanceId}
          className="offered-flame is-selected" data-testid={`requested-flame-${asset.instanceId}`}>
          <Text fw={900}>{FLAMES[asset.flame].name}</Text>
          <Text size="xs" c="dimmed">{asset.kind === 'bonfire' ? 'BONFIRE' : 'EMBER'} · SLOT {asset.slot + 1}</Text>
        </Paper>)}
      </SimpleGrid>
      {requestedDie && <Paper withBorder p="sm" mt="sm" data-testid={`requested-die-${requestedDie.id}`}>
        <Text size="xs" fw={900} tt="uppercase" c="red">And this die</Text>
        <Text fw={900}>{inventory.roster.includes(requestedDie.id)
          ? 'Roster · Die '+(inventory.roster.indexOf(requestedDie.id)+1)
          : 'Storage · Slot '+(inventory.storage.indexOf(requestedDie.id)+1)}</Text>
        <Text size="sm">{dieName}</Text>
      </Paper>}
      <Stack gap={3} mt="md">
        <Text fw={950} data-testid="inferno-result-multiplier">Inferno ×{formatExactScore(deal.infernoMultiplierBefore)} → ×{formatExactScore(deal.infernoMultiplierAfter)}</Text>
        {board.runMode !== 'scenario' && <Text c="orange" fw={900}>{claimLabel(deal.rewardClaimCount)} INFERNO REWARD{deal.rewardClaimCount === 1 ? '' : 'S'}</Text>}
        <Text size="xs" c="red.3" fw={800} mt={5}>Accepting cannot be undone.</Text>
      </Stack>
    </Paper>
    <Group className="inferno-ready-actions" justify="center">
      <Button size="md" color="red" onClick={() => submit({ type: 'ENGULF_NOW' })}>TAKE THE DEAL</Button>
      <Button size="md" variant="default" onClick={() => submit({ type: 'NOT_YET' })}>NOT YET</Button>
    </Group>
  </Stack>;
}
