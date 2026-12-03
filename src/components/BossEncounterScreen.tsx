import { Badge, Button, Paper, Stack, Text, Title } from '@mantine/core';
import { BOSSES, isMiniBossType } from '../game/bosses';
import { chapterLabel } from '../game/chapters';
import type { Action, Board } from '../game/types';
import { CurrencyAmount } from './CurrencyAmount';
import { RunActionLayout, RunActionPortal } from './RunActionRow';

export function BossEncounterScreen({ board, busy, submit }: {
  board: Board;
  busy: boolean;
  submit: (action: Action) => void;
}) {
  const intro = board.shop?.encounterIntro;
  if (!intro || intro.acknowledged) return null;
  const boss = BOSSES[intro.boss];
  const miniBoss = isMiniBossType(intro.boss);
  const tier = miniBoss ? 'MINI-BOSS' : 'BOSS';
  const reward = miniBoss ? 2 : 3;

  return <section className="boss-encounter-screen" data-testid="boss-encounter-screen"
    data-boss={intro.boss} data-round={intro.round} aria-labelledby="boss-encounter-name"
    style={{ '--boss-primary': boss.primary, '--boss-secondary': boss.secondary } as React.CSSProperties}>
    <div className="boss-encounter-light" aria-hidden="true" />
    <Paper className="boss-encounter-card">
      <Stack align="center" gap="md">
        <Badge className="boss-encounter-tier" variant="light">{tier} · {chapterLabel(intro.round)}</Badge>
        <Text className="boss-encounter-kicker">ENCOUNTER AHEAD</Text>
        <Title id="boss-encounter-name" order={1}>{boss.name}</Title>
        <Text className="boss-encounter-rule" ta="center">{boss.shortRule}</Text>
        <Text className="boss-encounter-reward" fw={900}>Defeat: <CurrencyAmount currency="temper" value={reward} sign="+" /></Text>
      </Stack>
    </Paper>
    <RunActionPortal><RunActionLayout className="boss-encounter-actions" right={<Button size="md" autoFocus
      disabled={busy} data-testid="boss-encounter-continue"
      onClick={() => submit({ type: 'CONTINUE_BOSS_INTRO' })}>CONTINUE TO SHOP →</Button>} /></RunActionPortal>
  </section>;
}
