import { policy } from '../game/cartel';
import { contrabandTypes } from '../game/specialDice';
import { Badge, Button, Group, Modal, Paper, ScrollArea, SimpleGrid, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { activeFace, scoringPips } from '../game/dice';
import { dieSummary, forgedSummary, chameleonTieDetail, CURSED_ROSTER_RESTRICTION_SENTENCE } from '../game/effectDescriptions';
import { dieSellBreakdown } from '../game/forge';
import { effectDetails } from '../game/specialDiePresentation';
import { effectOf, effectiveEffects, isCollectibleCursed, SPECIAL_DICE } from '../game/specialDice';
import type { Action, Board, CollectibleDie, DieEffectInstance, Rank } from '../game/types';
import type { DiceDisplay } from '../uiSettings';
import { CollectibleDieVisual } from './CollectibleDieVisual';
import { DieEffectsLabel, DieTypeLabel } from './DieTypeLabel';
import { PipFace } from './PipFace';
import { RichDescription } from './RichDescription';
import { DieDetailsDialog } from './DieDetailsDialog';
import { CurrencyAmount } from './CurrencyAmount';
import { RiveDieVisual, useRiveDiceContext } from '../RiveDice';
import { CursedRosterLock, DieRankPool, DieValuationBreakdown } from './DieManagementPresentation';

export interface FaceDetailsTarget { dieId: number; face: Rank }

function EffectPanel({ board, die, effect }: {
  board: Board; die: CollectibleDie; effect: DieEffectInstance;
}) {
  const definition = SPECIAL_DICE[effect.type];
  const permanent = die.effects.find(e=>e.type===effect.type);
  const details = effectDetails(die, effect, board.dieRoundState[die.id], board.rulesRevision ?? 1);
  return <Paper withBorder p="sm" className="die-details-effect" data-effect-id={effect.id}>
    <Group justify="space-between" align="center"><Text fw={900}><DieTypeLabel type={effect.type} level={effect.level} /></Text>
      <Badge size="sm" variant="light" className={`rarity-badge rarity-${definition.rarity}`}>{definition.rarity}</Badge></Group>
    <Text size="sm">{dieSummary(effect.type,effect.level,board.rulesRevision??1,!!effectOf(die,'pandora'))}</Text>
    {(board.rulesRevision??1)>=21 && contrabandTypes.some(t=>t===effect.type) && permanent &&
      <Text size="sm">If equipped · Police Detection +{policy.component+permanent.level*policy.perLevel}%. Storage adds nothing.</Text>}
    {board.participant?.hexer && effect.type==='greedy' && <Text size="sm">The Hexer takes up to 5 Gold from your wallet across this battle, then uses her own reserve. Win or escape to recover stolen Gold.</Text>}
    <details><summary>How it works</summary><RichDescription copy={definition.verboseDescription(effect.level, board.rulesRevision ?? 1)} /></details>
    {effect.type === 'chameleon' && <RichDescription copy={chameleonTieDetail} size="xs" className="die-effect-detail" />}
    {details.status.length > 0 && <section aria-label={`${definition.name} current status`}>
      <Text size="xs" fw={850} tt="uppercase" c="dimmed" mt="xs" mb={4}>Current status</Text>
      <div className="die-details-status-list">{details.status.map(item => <div className="die-details-status-row" key={item.label}>
        <span>{item.label}</span><strong>{item.value}</strong></div>)}</div>
    </section>}
  </Paper>;
}

export function CollectibleDetails({ board, die, displayedFace, animatedDice, liveRuntime, onClose }: {
  board: Board; die: CollectibleDie; displayedFace: Rank; animatedDice: boolean; liveRuntime: boolean; onClose: () => void;
}) {
  const face = die.faces[displayedFace - 1] ?? activeFace(die);
  // Restoring a specialized-rank die can remap the exposed physical slot while the
  // encounter mutation remains attached to its original face. Details are whole-die
  // scoped, so retain that die-local context instead of silently losing the warning.
  const markedFace = face.bossMutation ? face : die.faces.find(candidate => candidate.bossMutation);
  const mutation = markedFace?.bossMutation;
  const bootleg = die.effects.some(effect => effect.type === 'bootleg');
  const copy = die.bootlegCopy;
  const sale = dieSellBreakdown(die, board.rulesRevision ?? 1);
  return <DieDetailsDialog onClose={onClose} title={die.effects.length ? <DieEffectsLabel effects={die.effects} uppercase /> : 'DIE DETAILS'}>
      <Group align="center" wrap="nowrap" className="die-details-identity">
        <CollectibleDieVisual die={die} animated={animatedDice} variant="detail" preview={!liveRuntime}
          runtime={liveRuntime ? board.dieRoundState[die.id] : undefined} presentationId={`face-detail-${die.id}`} />
        <Stack gap={4} className="die-details-heading"><Text fw={900}>{die.effects.length ? <DieEffectsLabel effects={die.effects} /> : 'Normal'}</Text>
          <Text size="sm" c="dimmed">Current {sale.total > 0 ? 'sell' : 'removal'} value: <CurrencyAmount currency="gold" value={sale.total} /></Text>
          <CursedRosterLock die={die} /></Stack>
      </Group>
      {bootleg && <Paper withBorder p="sm"><Text fw={800}>Copied this Round</Text>
        {copy ? <><Text size="sm">From Die #{copy.sourceId}</Text>{copy.effects.map(effect => <Text key={effect.type} size="sm">
          {SPECIAL_DICE[effect.type].name} +{effect.level} · effective level {effectOf(die, effect.type)!.level}
        </Text>)}</> : <Text size="sm">No eligible effects to the right.</Text>}</Paper>}
      {forgedSummary(effectiveEffects(die))}
      {effectiveEffects(die).map(effect => <EffectPanel key={effect.id} board={board} die={die} effect={effect} />)}
      {isCollectibleCursed(die) && <Text fw={700}>{CURSED_ROSTER_RESTRICTION_SENTENCE}</Text>}
      <DieRankPool key={die.id} die={die} fetchTarget={board.fetchTarget} />
      <DieValuationBreakdown revision={board.rulesRevision ?? 1} die={die} />
      {!die.effects.length && <Text c="dimmed">Basic Dice have no special effects.</Text>}
      {mutation?.kind === 'infected' && <Paper className="die-mutation-warning infected" p="xs" role="status"><Text size="xs" fw={900}>INFECTED FACE</Text>
        <Text size="sm">−3 Pips while exposed.{die.effects.length ? " This die's effects are suppressed." : ''}</Text></Paper>}
      {mutation?.kind === 'snakeEyes' && <Paper className="die-mutation-warning snake-eyes" p="xs" role="status"><Text size="xs" fw={900}>{(board.rulesRevision ?? 1) >= 19 ? 'THE SNAKE EYES' : (board.rulesRevision ?? 1) >= 12 ? 'THE FIRST LEGION' : 'SNAKE EYES'}</Text>
        <Text size="sm">This face was changed from {mutation.originalRank} to {markedFace!.rank} for this encounter.</Text></Paper>}
      <Button variant="default" onClick={onClose}>Close</Button>
  </DieDetailsDialog>;
}

function CursedDieDetails({ board, dieId, initialFace, diceDisplay, animatedDice, onClose }: {
  board: Board; dieId: number; initialFace: Rank; diceDisplay: DiceDisplay; animatedDice: boolean; onClose: () => void;
}) {
  const riveDice = useRiveDiceContext();
  const [focusedFace, setFocusedFace] = useState<Rank>(initialFace);
  const die = board.dice.find(item => item.id === dieId && item.owner === 'boss');
  useEffect(() => setFocusedFace(initialFace), [dieId, initialFace]);
  if (!die) return null;
  const face = die.faces[focusedFace - 1];
  if (!face) return null;
  const previewDie = { ...die, value: focusedFace };
  const animatedReady = animatedDice && riveDice?.status === 'success' && !!riveDice.riveFile;
  return <Modal opened onClose={onClose} title="CURSED DIE · FACES" size="lg" centered transitionProps={{ duration: 0 }}
    data-testid="cursed-die-details-modal" scrollAreaComponent={ScrollArea.Autosize}>
    <Stack gap="sm">{animatedReady && <div className="cursed-detail-rive" aria-hidden="true">
      <RiveDieVisual key={`cursed-detail-${die.id}-${focusedFace}`} die={previewDie} runtime={board.dieRoundState[die.id]}
        surface="contained" previewMode presentationId={`cursed-detail-${die.id}-${focusedFace}`}
        label={`Cursed Die showing ${face.rank}`} />
    </div>}<SimpleGrid cols={{ base: 3, sm: 7 }} spacing="xs" className="manage-face-grid" aria-label="Cursed Die faces">
      {die.faces.map((candidate, index) => { const physicalFace = index + 1 as Rank; return <Paper component="button" type="button" key={physicalFace} withBorder p="xs"
        className={`manage-face-tile ${focusedFace === physicalFace ? 'focused' : ''} ${die.value === physicalFace ? 'exposed-face' : ''}`}
        aria-label={`Cursed Die face ${physicalFace}`} aria-pressed={focusedFace === physicalFace} onClick={() => setFocusedFace(physicalFace)}>
        {diceDisplay === 'pips' ? <PipFace value={candidate.rank} compact label={`Cursed Die face ${physicalFace}`} />
          : <span className="manage-face-number" aria-label={`Cursed Die face ${physicalFace}`}>{candidate.rank}</span>}
        <strong>FACE {physicalFace}</strong>{die.value === physicalFace && <span className="manage-face-exposed">EXPOSED</span>}</Paper>; })}
    </SimpleGrid><Text fw={850}>Face {focusedFace} · {scoringPips(face)} Pips</Text><Text c="dimmed">Cursed Die</Text>
    <Button variant="default" onClick={onClose}>Close</Button></Stack>
  </Modal>;
}

export function FaceDetailsModal({ board, target, diceDisplay, busy: _busy, actionsEnabled, animatedDice = false, onClose, submit: _submit }: {
  board: Board; target: FaceDetailsTarget | null; diceDisplay: DiceDisplay; busy: boolean; actionsEnabled: boolean;
  animatedDice?: boolean; onClose: () => void; submit: (action: Action) => void;
}) {
  const die = target ? board.dice.find(item => item.id === target.dieId) ?? null : null;
  if (!target || !die) return null;
  return die.owner === 'boss' ? <CursedDieDetails board={board} dieId={die.id} initialFace={target.face} diceDisplay={diceDisplay}
    animatedDice={animatedDice} onClose={onClose} />
    : <CollectibleDetails board={board} die={die} displayedFace={target.face} animatedDice={animatedDice}
      liveRuntime={actionsEnabled} onClose={onClose} />;
}
