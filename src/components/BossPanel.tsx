import { RESERVE, STEP, treasuryStatus } from '../game/treasuries';
import { EncounterRule } from './EncounterRule';
import { ActionIcon, Badge, Group, Modal, Paper, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { encounterInfo } from '../game/bosses';
import { SPECIAL_DICE } from '../game/specialDice';
import { HANDS } from '../game/hands';
import type { Board } from '../game/types';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import { InfoCircleIcon } from './InfoPopover';
import { EncounterBonus } from './EncounterBonus';
import { activeDieLabel } from '../game/inventory';

export function BossPanel({ board }: { board: Board }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const boss = board.boss;
  if (!boss) return null;
  const definition = encounterInfo(board, board.round, boss.type);
  const tier = definition.tier;
  const compactStatus = (() => {
    if (board.treasury) return treasuryStatus(board.treasury, board.treasury.mintRoll && activeDieLabel(board, board.treasury.mintRoll.dieId)) + (board.bossSilenced ? ' · restriction silenced' : board.treasury.id === 'bank' && board.treasury.bankPackage ? ' · Right Hands ×0.25' : '');
    if (board.bossSilenced) return 'SILENCED';
    switch (boss.type) {
      case 'caller': return `${HANDS[boss.calledHand].name} · ${formatPlayerNumber(boss.playsRemaining)} play${boss.playsRemaining === 1 ? '' : 's'} left`;
      case 'warden': return boss.startingDieId === null ? 'Choose your initial active die'
        : boss.activeDieIds.length === boss.encounterDieIds.length
          ? `All ${formatPlayerNumber(boss.encounterDieIds.length)} dice active`
          : `${formatPlayerNumber(boss.activeDieIds.length)} of ${formatPlayerNumber(boss.encounterDieIds.length)} dice active · Next Play frees one`;
      case 'marathon': return 'Hands return after 6 plays';
      case 'quickdraw': return boss.rightShotUsed ? 'Later Right Plays ×0.25' : 'First Right Play scores normally';
      case 'pendulum': return `${boss.requestedSection.toUpperCase()} requested`;
      case 'fly': return boss.caught ? 'Caught' : `Catch: ${boss.flyHand ? HANDS[boss.flyHand].name : 'Right hand'}`;
      case 'snakeEyes': return 'Scored faces become 1s';
      case 'infected': return `${formatPlayerNumber(boss.infectedFaces.length)} infected face${boss.infectedFaces.length === 1 ? '' : 's'}`;
      case 'juggler': return 'Left Play Rolls 1 extra die';
      case 'capitalReturn': return 'Right hands cost 1 Gold';
      case 'neglected': return boss.restored ? 'Neglected hands restored'
        : `${formatPlayerNumber(boss.handsPlayed)} of 6 hands played`;
      case 'tightrope': return '0 Rerolls · half Goal';
      case 'crawler': return 'Only 1 scoring die rerolls';
      case 'magician': return `${formatPlayerNumber(boss.completedHands.length)} of ${formatPlayerNumber(boss.calledHands.length)} calls completed`;
      case 'mugger': return boss.spent && boss.revealedHand ? `${HANDS[boss.revealedHand].name} · spent` : 'Hidden Right hand';
    }
  })();
  const modalState = (() => {
    if (board.treasury) return treasuryStatus(board.treasury, board.treasury.mintRoll && activeDieLabel(board, board.treasury.mintRoll.dieId));
    if (board.bossSilenced) return 'This encounter rule is currently silenced.';
    switch (boss.type) {
      case 'caller': return `Current call: ${HANDS[boss.calledHand].name}. ${formatPlayerNumber(boss.playsRemaining)} play${boss.playsRemaining === 1 ? '' : 's'} remaining.`;
      case 'warden': return boss.startingDieId === null ? 'Choose the one die that begins active.'
        : boss.activeDieIds.length === boss.encounterDieIds.length
          ? `All ${formatPlayerNumber(boss.encounterDieIds.length)} Roster dice are active.`
          : `${formatPlayerNumber(boss.activeDieIds.length)} of ${formatPlayerNumber(boss.encounterDieIds.length)} Roster dice are active. Your next manual Hand Play releases one locked die.`;
      case 'fly': return boss.caught ? 'The Fly has been caught.' : `Current catch hand: ${boss.flyHand ? HANDS[boss.flyHand].name : 'none'}.`;
      case 'magician': return `${formatPlayerNumber(boss.completedHands.length)} of ${formatPlayerNumber(boss.calledHands.length)} calls completed.`;
      case 'neglected': return boss.restored
        ? `Restored: ${boss.neglectedHands.map(hand => HANDS[hand].name).join(' and ')}.`
        : `Unavailable: ${boss.neglectedHands.map(hand => HANDS[hand].name).join(' and ')}. ${formatPlayerNumber(boss.handsPlayed)} of 6 hands played.`;
      case 'marathon': return Object.entries(boss.cooldowns).filter(([, remaining]) => remaining > 0)
        .map(([hand, remaining]) => `${HANDS[hand as keyof typeof HANDS].name} · ${remaining} Play${remaining === 1 ? '' : 's'} remaining`).join(', ') || 'All hands are ready.';
      case 'quickdraw': return boss.rightShotUsed ? 'Opening Right Play spent.' : 'Opening Right Play available.';
      case 'pendulum': return `Requested section · ${boss.requestedSection.toUpperCase()}`;
      case 'mugger': return boss.spent && boss.revealedHand ? `Ambush spent on ${HANDS[boss.revealedHand].name}.` : 'The ambush is still hidden.';
      case 'snakeEyes':
      case 'infected': {
        const faces = boss.type === 'snakeEyes' ? boss.mutatedFaces : boss.infectedFaces;
        return faces.map(({ dieId, physicalFace }) => {
          const label = `${activeDieLabel(board, dieId)} · face ${physicalFace}`;
          if (!definition.kingdom) return label;
          if (boss.type === 'snakeEyes') return label + ' → One';
          const die = board.dice.find(candidate => candidate.id === dieId);
          if (!die || die.owner !== 'player') return label;
          const effects = die.effects.map(effect => SPECIAL_DICE[effect.type].name).join(', ');
          return effects && die.value === physicalFace ? `${label} (suppressed: ${effects})` : label;
        }).join(', ')
          || 'No faces affected yet.';
      }
      default: return null;
    }
  })();
  return <>
    <Paper p="xs" className={`boss-panel boss-${boss.type}${board.treasury ? ' treasury-panel' : ''}`} data-testid="boss-panel" data-tutorial="boss">
      <div className="boss-compact-row" aria-label={`${definition.name}. ${compactStatus}`}>
        <div className="boss-bar-copy">
          <Text component="span" fw={900} className="boss-bar-name">{definition.name}</Text>
          <Text component="span" size="xs" fw={800} className="boss-bar-status" data-testid={`boss-status-${boss.type}`}>{board.treasury ? '' : ' · '}{compactStatus}</Text>
        </div>
        <ActionIcon className="info-popover-trigger boss-info-button" size="sm" variant="subtle" color="gray"
          aria-label={definition.treasury ? 'Treasury information' : definition.kingdom ? 'Final Trial information' : 'Boss information'} onClick={() => setInfoOpen(true)}><InfoCircleIcon /></ActionIcon>
      </div>
    </Paper>
    <Modal opened={infoOpen} onClose={() => setInfoOpen(false)} title={`${tier} · ${definition.name}`} centered
      classNames={{ root: 'boss-info-modal' }} data-testid="boss-info-modal">
      <Stack gap="sm">
        <Text><EncounterRule encounter={definition}/></Text>
        {(definition.kingdom || definition.treasury) && <Text size="sm">Goal · {formatExactScore(board.target)}</Text>}
        {definition.kingdom && boss.type === 'caller' && <Text size="sm">Manual plays until deadline · {boss.playsRemaining}.
          A missed demand halves your accumulated score. Current amount at risk · {formatExactScore(board.score / 2n)}.</Text>}
        {modalState && <Paper p="sm" className="boss-info-current"><Text size="xs" fw={900} tt="uppercase" c="dimmed">Current state</Text>
          <Text size="sm" mt={3}>{modalState}</Text></Paper>}
        {board.treasury && !board.treasury.settledPreviously && ['mine','mint'].includes(board.treasury.id) &&
          <Text size="sm">{RESERVE - board.treasury.bonus} more Gold available.</Text>}
        {board.treasury?.id === 'archive' && !board.treasury.settledPreviously && <Text size="sm">
          {Math.min(RESERVE - board.treasury.bonus, STEP * (board.treasury.eligible.length - board.treasury.rewarded.length))} more Gold available from marked Hands.
        </Text>}
        <EncounterBonus revision={board.rulesRevision} treasuryPaid={definition?.treasuryPaid} treasury={!!definition?.treasury} miniBoss={definition.mini} />
        {boss.type === 'magician' && !boss.returned && <Group gap={4} data-testid="magician-calls">
          {boss.calledHands.map(hand => <Badge key={hand} size="xs" variant="light"
            color={boss.completedHands.includes(hand) ? 'teal' : 'grape'}>{boss.completedHands.includes(hand) ? '✓ ' : ''}{HANDS[hand].name}</Badge>)}
        </Group>}
      </Stack>
    </Modal>
  </>;
}
