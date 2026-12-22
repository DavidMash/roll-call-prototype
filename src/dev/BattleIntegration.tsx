import { chapterPosition } from '../game/chapters';
import { battleTerms } from '../game/battleTerms';
import { allCampaigns as campaigns, campaignLaunch } from './campaign';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { useState, useEffect } from 'react';
import { Button, Stack, Group, Title, Text } from '@mantine/core';
import { loadIntegration, resetIntegration } from './battleRecovery';
import { cases, recoveryCases } from './integratedFixtures';
import { openBattle, acceptedBattleCommand, acknowledgeBattle } from '../game/battlePersistence';
import { settleRunBattle } from '../game/runBattle';
import { currentQuest } from '../game/quests';
import type { CompetitiveBattle } from '../game/battle';
import BattleLab from './BattleLab';
import KingdomLab from './kingdoms/KingdomLab';

export default function BattleIntegration() {
  const all = [...cases, ...recoveryCases, ...campaigns];
  const name = all.find((c) => c === new URLSearchParams(location.search).get('case')) ?? 'trial';
  const [store, loaded] = useState<Awaited<ReturnType<typeof loadIntegration>>>();
  const [failure, fail] = useState('');
  const [, render] = useState(0);
  const [restored, resume] = useState(false);
  const [battle, set] = useState<CompetitiveBattle>();
  const [completed, remember] = useState<CompetitiveBattle>();
  const [message, show] = useState('');
  useEffect(() => {
    loadIntegration(name)
      .then((s) => {
        loaded(s);
        set(s.active);
        resume(!!s.active);
      })
      .catch((e) => fail(String(e)));
  }, [name]);
  if (failure)
    return (
      <div role="alert">
        {failure} · Reload to check the last committed save.
        <button onClick={() => void resetIntegration(name)}>Reset this development fixture</button>
      </div>
    );
  if (!store) return <p>Restoring encounter…</p>;
  const { run, settings, campaign } = store;
  const launch = run.battleJournal?.flight ?? (campaign && campaignLaunch(run)) ?? store.launch;
  const offer = launch.offer;
  const save = (r: import('../game/types').Resolution) => {
    try {
      store.persist(r).catch((e) => fail(String(e)));
    } catch (e) {
      fail(String(e));
    }
  };
  const receipt = run.battleJournal?.receipts.at(-1);
  function start() {
    if (!campaign) unlockFixtureShop(run);
    const next = openBattle(run, launch);
    store!.initialEvents = [];
    save(next.resolution);
    resume(false);
    set(next.battle);
  }
  const gate = run.routing?.gate;
  const record = run.battleJournal?.pending ?? receipt;
  const ready = gate?.stage === 'ready' && !run.battleJournal?.pending && !run.battleJournal?.awaiting;
  const terms = ready ? (offer.kind === 'finalTrial' ? run.battleJournal?.retry?.terms : undefined) ?? battleTerms(run, gate.stop.round, offer, gate.stop) : record?.terms;
  const round = ready ? gate.stop.round : record?.round;
  const diagnostics = (
    <details
      style={{
        position: 'fixed',
        right: 4,
        bottom: 2,
        zIndex: 500,
        background: '#17181b',
        maxWidth: '90vw',
        maxHeight: '85dvh',
        overflowY: 'auto',
        overflowWrap: 'anywhere',
      }}
    >
      <summary aria-label="Battle save diagnostics">Save</summary>
      <button
        onClick={() =>
          void store
            .inspect()
            .then(show)
            .catch((e) => fail(String(e)))
        }
      >
        Inspect replay
      </button>
      <button onClick={() => location.reload()}>Reload</button>
      <button onClick={() => void store.reset()}>Reset fixture</button>
      {terms && round && <div data-testid="encounter-terms">
        {ready ? gate.stop.source : record?.source} · Chapter {chapterPosition(round).chapterNumber} · Round {chapterPosition(round).chapterRound} ·
        {terms.goalSource} (global R{terms.goalRound}) · Reference Goal {String(terms.referenceGoal)} ·
        End Zone {String(terms.endZone)} · {terms.first} first ({terms.policy})
      </div>}
      <div>{message}</div>
    </details>
  );
  function acknowledge() {
    render((n) => n + 1);
    save(acknowledgeBattle(run, run.battleJournal!.awaiting!));
    set(undefined);
    resume(false);
    show('');
  }
  if (!battle && run.battleJournal?.awaiting && receipt)
    return (
      <Stack p="xl">
        {diagnostics}
        <Title>{receipt.result.outcome}</Title>
        <Text>
          {receipt.opponentName} · Attempt {receipt.attempt} · {receipt.result.reason}
        </Text>
        <Text style={{ overflowWrap: 'anywhere' }}>
          {String(receipt.result.humanScore)} vs {String(receipt.result.opponentScore)}
        </Text>
        <Text>
          {run.gold} Gold · {run.temper} Temper · {run.lives} Lives
        </Text>
        <Button className="outcome-continue" onClick={acknowledge}>
          Continue
        </Button>
      </Stack>
    );
  if (battle)
    return (
      <>
        {diagnostics}
        <BattleLab
          integration={{
            cinematic: !!gate?.stop.initiative,
            controller: launch.controller,
            receipt: () => (run.battleJournal?.pending ? undefined : run.battleJournal?.receipts.at(-1)),
            session: { battle, settings: offer.npcLevel && offer.baseAP ? {...settings,baseAP:{...settings.baseAP,...offer.baseAP}} : settings,
              opening: restored ? [] : battle.events.flatMap((e) => e.events) },
            commit: (command) => save(acceptedBattleCommand(run, battle, command)),
            continueRun: () => {
              remember(battle);
              acknowledge();
            },
          }}
        />
      </>
    );
  if (campaign)
    return (
      <>
        {diagnostics}
        <KingdomLab
          integrated={run}
          initialEvents={store.initialEvents}
          initiative={ready && terms && gate.stop.initiative ?
            terms.first === 'human' ? 'You act first.' : 'The ' + offer.opponentName + (offer.opponentName === 'Police' ? ' act first.' : ' acts first.') : undefined}
          onEnter={start}
          onCommit={(r) => {
            store.run = r.state;
            store.initialEvents = [];
            save(r);
            render((n) => n + 1);
          }}
        />
      </>
    );
  return (
    <Stack maw={960} mx="auto" p="md">
      {diagnostics}
      <Title order={3}>
        {receipt ? receipt.result.outcome : 'Camp'} · {offer.kind} · Round {run.round}
      </Title>
      <Text data-testid="wallet">
        {receipt && 'At settlement · '}
        {run.gold} Gold · {run.temper} Temper · {run.lives} Lives · {currentQuest(run)?.stage}
      </Text>
      {receipt && (
        <Text data-testid="receipt">
          Attempt {receipt.attempt} · {receipt.result.reason} · {receipt.destination} ·{' '}
          {receipt.payout?.interestGold ?? 0} Interest
        </Text>
      )}
      {!receipt || run.battleJournal?.retry?.round === run.round ? (
        <Button onClick={start}>{receipt ? 'Retry Final Trial' : 'Enter battle'}</Button>
      ) : run.phase === 'lost' ? (
        <Title>Game Over</Title>
      ) : (
        <KingdomLab integrated={run} onCommit={save} />
      )}
      {name === 'duplicate' && receipt && (
        <Button
          onClick={() => {
            try {
              settleRunBattle(run, completed!, receipt.result.id);
            } catch (e) {
              show(String(e));
            }
          }}
        >
          Repeat settlement
        </Button>
      )}
      {message && <Text>{message}</Text>}
      {!receipt && (
        <Group>
          {all.map((c) => (
            <a key={c} href={'?case=' + c}>
              {c}
            </a>
          ))}
        </Group>
      )}
    </Stack>
  );
}
