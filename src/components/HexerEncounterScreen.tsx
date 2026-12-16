import { Button, Stack, Text, Title } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatEffectLevel } from '../game/effectLevel';
import { hexerCurseName, hexerDrawbackDescription } from '../game/hexer';
import { SPECIAL_DICE } from '../game/specialDice';
import type { Action, GameState } from '../game/types';
import { CollectibleDieVisual } from './CollectibleDieVisual';
import { HexerEyes } from './EncounterEyes';

type Stage = 'black' | 'first' | 'second' | 'reveal';

export function HexerEncounterScreen({ state, animatedDice, submit }: {
  state: GameState;
  animatedDice: boolean;
  submit: (action: Action) => void;
}) {
  const encounter = state.hexer.pendingEncounter!;
  const reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<Stage>(() => encounter.presentationPending ? 'black' : 'reveal');
  const die = state.diceInventory.instances[encounter.dieId];
  const displaced = encounter.displacedDieId === null ? null : state.diceInventory.instances[encounter.displacedDieId];

  useEffect(() => {
    if (encounter.presentationPending) submit({ type: 'START_HEXER_PRESENTATION', ...(encounter.chapter && { encounterId: encounter.id }) });
    // The committed encounter ID owns this one-shot mount. The persisted false value makes refresh settle on reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encounter.id]);

  useEffect(() => {
    if (stage === 'reveal') return;
    const next: Record<Exclude<Stage, 'reveal'>, Stage> = { black: 'first', first: 'second', second: 'reveal' };
    const ordinary: Record<Exclude<Stage, 'reveal'>, number> = { black: 600, first: 3200, second: 2200 };
    const reduced: Record<Exclude<Stage, 'reveal'>, number> = { black: 50, first: 900, second: 900 };
    const timer = window.setTimeout(() => setStage(next[stage]), (reducedMotion ? reduced : ordinary)[stage]);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, stage]);

  const advance = useCallback(() => setStage(current => current === 'black' ? 'first'
    : current === 'first' ? 'second' : 'reveal'), []);
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (stage === 'reveal') return;
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); advance(); }
      else if (event.key === 'Escape') setStage('reveal');
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [advance, stage]);

  const targetIdentity = useMemo(() => die.effects.filter(effect => effect.type !== encounter.curse)
    .map(effect => `${SPECIAL_DICE[effect.type].name}${effect.level > 1 ? ` ${formatEffectLevel(effect.level)}` : ''}`)
    .join(' + ') || 'Normal Die', [die.effects, encounter.curse]);
  const resultTitle = encounter.kind === 'manifestation'
    ? `${hexerCurseName(encounter.curse)} ${formatEffectLevel(encounter.resultingLevel)}`
    : encounter.previousLevel > 0
      ? `${hexerCurseName(encounter.curse)} increased to ${formatEffectLevel(encounter.resultingLevel)}`
      : `${hexerCurseName(encounter.curse)} ${formatEffectLevel(encounter.resultingLevel)} added to ${targetIdentity}`;
  const signedValue = `${encounter.valuation >= 0 ? '+' : '−'}${Math.abs(encounter.valuation)} Gold`;

  return <section className={`hexer-encounter-screen stage-${stage}${reducedMotion ? ' reduced-motion' : ''}`}
    data-testid="hexer-encounter" data-encounter-id={encounter.id} aria-label="Hexer encounter"
    onClick={stage === 'reveal' ? undefined : advance}>
    {stage !== 'reveal' && <Button className="hexer-skip" size="compact-xs" variant="subtle"
      onClick={event => { event.stopPropagation(); setStage('reveal'); }}>SKIP</Button>}
    <div className="hexer-encounter-content" aria-live="polite">
      {(stage === 'first' || stage === 'second') && <>
        <HexerEyes />
        <Title order={1} className="hexer-name">THE HEXER</Title>
      </>}
      {stage === 'first' && <Text className="hexer-dialogue" data-testid="hexer-dialogue-first">
        {encounter.firstLine}
      </Text>}
      {stage === 'second' && <Text className="hexer-dialogue" data-testid="hexer-dialogue-second">
        {encounter.secondLine}
      </Text>}
      {stage === 'reveal' && <Stack className="hexer-reveal" align="center" gap="md" data-testid="hexer-reveal">
        <CollectibleDieVisual die={die} variant="detail" animated={animatedDice} preview
          presentationId={`hexer-reveal-${encounter.id}`} />
        <Title order={2} ta="center">{resultTitle}</Title>
        <Text className="hexer-drawback" ta="center">{hexerDrawbackDescription(die)}</Text>
        <Text fw={900} className={encounter.valuation < 0 ? 'hexer-negative-value' : ''}
          data-testid="hexer-value">{signedValue}</Text>
        {displaced && <Text size="sm" c="dimmed" data-testid="hexer-displacement">
          Your {displaced.effects.map(effect => SPECIAL_DICE[effect.type].name).join(' + ') || 'Normal'} Die was moved to Storage.
        </Text>}
        <Button size="md" data-testid="hexer-continue"
          onClick={() => submit({ type: 'CONTINUE_HEXER_ENCOUNTER', ...(encounter.chapter && { encounterId: encounter.id }) })}>CONTINUE</Button>
      </Stack>}
    </div>
  </section>;
}
