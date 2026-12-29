import { scheduledStake } from '../game/battleTerms';
import { EncounterRule } from './EncounterRule';
import { targetForRound, startingTargetForScenario } from '../game/goals';
import { formatExactScore } from '../game/copy';
import { Badge, Button, Paper, Stack, Text, Title } from '@mantine/core';
import { encounterInfo } from '../game/bosses';
import { chapterLabel } from '../game/chapters';
import type { Action, Board } from '../game/types';
import { EncounterBonus } from './EncounterBonus';
import { RunActionLayout, RunActionPortal } from './RunActionRow';

export function BossEncounterScreen({ board, busy, submit }: {
  board: Board;
  busy: boolean;
  submit: (action: Action) => void;
}) {
  const intro = board.shop?.encounterIntro;
  if (!intro || intro.acknowledged) return null;
  const boss = encounterInfo(board, intro.round, intro.boss);
  const { mini: miniBoss, tier } = boss;

  return <section className="boss-encounter-screen" data-testid="boss-encounter-screen"
    data-boss={intro.boss} data-round={intro.round} aria-labelledby="boss-encounter-name"
    style={{ '--boss-primary': boss.primary, '--boss-secondary': boss.secondary } as React.CSSProperties}>
    <div className="boss-encounter-light" aria-hidden="true" />
    <Paper className="boss-encounter-card">
      <Stack align="center" gap="md">
        <Badge className="boss-encounter-tier" variant="light">{tier} · {board.runMode!=='scenario' && intro.round<=6 ? `Round ${intro.round}` : chapterLabel(intro.round)}</Badge>
        <Text className="boss-encounter-kicker">ENCOUNTER AHEAD</Text>
        <Title id="boss-encounter-name" order={1}>{boss.name}</Title>
        <Text className="boss-encounter-rule" ta="center">{boss.treasury?.mechanic === 'juggler' ? 'Manually Play a Left Hand to roll an extra available Die and earn Gold. Up to 25 Gold.' : <EncounterRule encounter={boss}/>}</Text>
        {boss.treasury && <Text fs="italic" ta="center">{boss.treasury.flavor}</Text>}
        {(boss.kingdom || boss.treasury) && <Text>{boss.kingdom && (board.rulesRevision ?? 1) >= 19 ? 'End Zone' : 'Goal'} · {formatExactScore(scheduledStake(board,intro.round,targetForRound(intro.round, intro.boss, r => board.bossSchedule[r],
          startingTargetForScenario(board.scenario), board.rulesRevision)))}</Text>}
        <Text className="boss-encounter-reward" fw={900}><EncounterBonus revision={board.rulesRevision} treasuryPaid={boss?.treasuryPaid} treasury={!!boss?.treasury} miniBoss={miniBoss} /></Text>
      </Stack>
    </Paper>
    <RunActionPortal><RunActionLayout className="boss-encounter-actions" right={<Button size="md" autoFocus
      disabled={busy} data-testid="boss-encounter-continue"
      onClick={() => submit({ type: 'CONTINUE_BOSS_INTRO' })}>CONTINUE TO CAMP →</Button>} /></RunActionPortal>
  </section>;
}
