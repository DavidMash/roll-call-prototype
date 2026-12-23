import { Button, Group, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { flameEffectText, flameStokeLimits, FLAMES } from '../game/flames';
import { INFERNO_GREETINGS } from '../game/infernoDialogue';
import type { Action, Board } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';
import { InfernoEyes } from './EncounterEyes';

import { currencySpendTarget, useCurrencyController, usePendingSpendPresentation } from './CurrencyTransfers';

const closings = ["Let's see what you can do with it.", "Come along. There's so much more to see.", "Shall we?"];

export function ChapterInferno({ board, busy, submit }: {
  board: Board; busy: boolean; submit: (action: Action) => void;
}) {
  const transfers = useCurrencyController();
  const pending = usePendingSpendPresentation();
  const investing = pending?.actionType === 'STOKE_FLAME' && pending.before.infernoVisit?.stage === 'invest';
  if (investing) {
    board = pending.before;
    busy = true;
  }
  const visit = board.infernoVisit!;
  const [line, setLine] = useState(0);
  const [amount, setAmount] = useState(1);
  const greeting = INFERNO_GREETINGS[visit.greeting];
  const lines = visit.timeTravelled ? ["Messing with time can be a powerful thing...",
    "Let's see how powerful those flames of yours are.", ...greeting] : greeting;
  const flame = board.flameSlots.find(f => f?.instanceId === visit.flameInstanceId);
  const maximum = flame ? flameStokeLimits(board, flame.instanceId).maximumAmount : 0;
  function advance() {
    if (visit.stage === 'intro' || visit.stage === 'invest' || visit.stage === 'closing')
      submit({ type: 'ADVANCE_INFERNO_VISIT', chapter: visit.chapter, stage: visit.stage });
  }

  return <Stack className="chapter-inferno" data-stage={visit.stage} align="center" gap="sm" data-testid="chapter-inferno">
    <InfernoEyes pose="watching"/>
    <Title order={1}>THE INFERNO</Title>
    {visit.stage === 'intro' && <>
      <Text aria-live="polite">{lines[line]}</Text>
      <Group>
        {line < lines.length - 1 && <Button disabled={busy} variant="subtle" onClick={advance}>Skip dialogue</Button>}
        <Button disabled={busy} onClick={() => line < lines.length - 1 ? setLine(line + 1) : advance()}>Continue</Button>
      </Group>
    </>}
    {visit.stage === 'invest' && flame && <>
      <Title order={2}>Stoke your new Flame</Title>
      <Text fw={800} data-currency-spend-target={currencySpendTarget.flame(flame.instanceId)} data-testid={`fire-keeping-flame-${flame.instanceId}`}>{FLAMES[flame.type].name}</Text>
      <Text size="sm">{flameEffectText(flame.type, flame.investedGold, board)}</Text>
      <Text>Available Gold · <CurrencyAmount currency="gold" value={board.gold}/></Text>
      <label>Investment · {amount}G / 100G
        <input disabled={busy} aria-label="Gold to invest" type="range" min={1} max={maximum} value={amount}
          onChange={e => setAmount(Number(e.target.value))}/>
      </label>
      <Text size="sm" aria-live="polite">{flameEffectText(flame.type, flame.investedGold + amount, board)}</Text>
      {amount === 100 && <Text>Bonfire · +10 Temper</Text>}
      <Group justify="center">
        {investing && <Button variant="subtle" onClick={() => transfers?.cancelAndSnapCommitted()}>Skip</Button>}
        <Button disabled={busy} variant="default" onClick={advance}>Not now</Button>
        <Button disabled={busy} color="orange" onClick={() => submit({ type: 'STOKE_FLAME', flameInstanceId: flame.instanceId, amount })}>
          Stoke Flame · {amount}G
        </Button>
      </Group>
    </>}
    {visit.stage === 'closing' && <>
      {flame && flame.investedGold > 0 && <Text aria-live="polite" data-testid={`fire-keeping-flame-${flame.instanceId}`}>
        {FLAMES[flame.type].name} · {flame.investedGold}G invested{flame.stage === 'bonfire' && ' · Bonfire · +10 Temper'} · {board.gold}G remaining
      </Text>}
      <Text>{closings[(visit.chapter - 1) % closings.length]}</Text>
      <Button disabled={busy} onClick={advance}>Next Chapter</Button>
    </>}
  </Stack>;
}
