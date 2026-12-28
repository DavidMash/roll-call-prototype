import { Button, Stack, Text, Title } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useMemo, useState } from 'react';
import { formatEffectLevel } from '../game/effectLevel';
import { hexerCurseName, hexerDrawbackDescription } from '../game/hexer';
import { SPECIAL_DICE } from '../game/specialDice';
import type { Action, GameState } from '../game/types';
import { CollectibleDieVisual } from './CollectibleDieVisual';
import { HexerEyes } from './EncounterEyes';

import { EncounterIntro } from './characters/EncounterIntro';

export function HexerEncounterScreen({ state, animatedDice, submit, instant }: {
  instant?: boolean;
  state: GameState;
  animatedDice: boolean;
  submit: (action: Action) => void;
}) {
  const encounter = state.hexer.pendingEncounter!;
  const reducedMotion = useReducedMotion();
  const [introduce, setIntroduce] = useState(encounter.presentationPending);
  const die = state.diceInventory.instances[encounter.dieId];
  const displaced = encounter.displacedDieId === null ? null : state.diceInventory.instances[encounter.displacedDieId];

  useEffect(() => {
    if (encounter.presentationPending) submit({ type: 'START_HEXER_PRESENTATION', ...(encounter.chapter && { encounterId: encounter.id }) });
    // The committed encounter ID owns this one-shot mount. The persisted false value makes refresh settle on reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encounter.id]);

  const targetIdentity = useMemo(() => die.effects.filter(effect => effect.type !== encounter.curse)
    .map(effect => `${SPECIAL_DICE[effect.type].name}${effect.level > 1 ? ` ${formatEffectLevel(effect.level)}` : ''}`)
    .join(' + ') || 'Normal Die', [die.effects, encounter.curse]);
  const resultTitle = encounter.kind === 'manifestation'
    ? `${hexerCurseName(encounter.curse)} ${formatEffectLevel(encounter.resultingLevel)}`
    : encounter.previousLevel > 0
      ? `${hexerCurseName(encounter.curse)} increased to ${formatEffectLevel(encounter.resultingLevel)}`
      : `${hexerCurseName(encounter.curse)} ${formatEffectLevel(encounter.resultingLevel)} added to ${targetIdentity}`;
  const signedValue = `${encounter.valuation >= 0 ? '+' : '−'}${Math.abs(encounter.valuation)} Gold`;

  if (introduce) return <EncounterIntro name="THE HEXER" accent="#b4d798" line={encounter.firstLine}
    artwork={<div className="stage-second"><HexerEyes/></div>} done={() => setIntroduce(false)} instant={instant}/>;
  return <section className={`hexer-encounter-screen stage-reveal${reducedMotion ? ' reduced-motion' : ''}`}
    data-testid="hexer-encounter" data-encounter-id={encounter.id} aria-label="Hexer encounter">
    <div className="hexer-encounter-content" aria-live="polite">
      <Stack className="hexer-reveal" align="center" gap="md" data-testid="hexer-reveal">
        <Title order={1} className="hexer-name">THE HEXER</Title>
        <CollectibleDieVisual die={die} variant="detail" animated={animatedDice} preview
          presentationId={`hexer-reveal-${encounter.id}`} />
        <Title order={2} ta="center">{resultTitle}</Title>
        <Text className="hexer-drawback" ta="center">{hexerDrawbackDescription(die)}</Text>
        <Text fw={900} className={encounter.valuation < 0 ? 'hexer-negative-value' : ''}
          data-testid="hexer-value">{signedValue}</Text>
        {displaced && <Text size="sm" c="dimmed" data-testid="hexer-displacement">
          Your {displaced.effects.map(effect => SPECIAL_DICE[effect.type].name).join(' + ') || 'Normal'} Die was moved to Storage.
        </Text>}
        {state.rulesRevision===28&&state.quests?.contracts.at(-1)?.curse&&<Text fw={700}>Keep this Cursed Die until the final Camp.<br/>{state.quests.contracts.at(-1)!.terms.expectedGold} Gold · Choose 1 Item</Text>}
        <Button size="md" data-testid="hexer-continue"
          onClick={() => submit({ type: 'CONTINUE_HEXER_ENCOUNTER', ...(encounter.chapter && { encounterId: encounter.id }) })}>CONTINUE</Button>
      </Stack>
    </div>
  </section>;
}
