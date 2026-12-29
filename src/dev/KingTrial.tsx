import {HeartLoss} from '../components/Resolution';
import { reviewOverlay } from './conquest';
import { conquered } from '../game/conquest';
import { ConquestReady, KingdomConquest } from './KingdomConquest';
import type { PlayerProfilesController } from '../cloud/usePlayerProfiles';
import { EncounterIntro } from '../components/characters/EncounterIntro';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { Container } from '@mantine/core';
import { RunMapTransition } from '../components/RunMapTransition';
import { isChapterMapTransition } from '../game/playback';
import { useEffect, useState } from 'react';
import { acknowledgeBattle, openEncounter, type Launch } from '../game/battlePersistence';
import { cloneGameState } from '../game/ledger';
import type { GameState, Resolution } from '../game/types';
import { guardian } from '../game/kingdoms';
import { AlliedStage } from './AlliedStage';
import { streetLaunch, resumeLesson, saveLessonMove } from './alliedTrial';
import { GuardianIntro } from './Guardian';
import { guardianLaunch, clockworkLaunch } from './king';

function session(run: GameState, prepared?: Launch) {
  if (run.battleJournal?.awaiting) return null;
  const street =
    run.routing?.gate?.stop.source === 'hexer-revenge' ||
    run.routing?.gate?.stop.at === 'patrol' ||
    (run.shop?.road === 'police' && run.routing?.gate?.stop.source === 'police') ||
    run.routing?.gate?.stop.source === 'cartel-debt';
  const entry = run.battleJournal?.pending
    ? null
    : openEncounter(
        cloneGameState(run),
        prepared ??
          ((run.rulesRevision ?? 1) >= 19
            ? street
              ? streetLaunch(run)
              : guardianLaunch(run)
            : clockworkLaunch(run)),
      );
  const battle = entry?.battle ?? resumeLesson(run);
  const j = (entry?.resolution.state ?? run).battleJournal!;
  const g =
    !street && (run.rulesRevision ?? 1) >= 19
      ? guardian(run.chapterPlans[j.pending!.chapter]!.kingdom!,run.rulesRevision)
      : undefined;
  return {
    street,
    entry: entry?.resolution,
    battle,
    g,
    flight: j.flight!,
    map:
      entry && !run.shop?.road && !((run.rulesRevision ?? 1) >= 20 && run.battleJournal?.retry)
        ? battle.events.flatMap((r) => r.events).find(isChapterMapTransition)
        : undefined,
  };
}
export default function KingTrial({
  run,
  commit,
  saving,
  instant,
  prepared,
  accelerated,
  profiles,
  still,
}: {
  profiles?: PlayerProfilesController;
  still?: boolean;
  prepared?: Launch;
  run: GameState;
  commit: (next: Resolution) => void;
  saving: boolean;
  instant: boolean;
  accelerated?: boolean;
}) {
  const [initial] = useState(() => session(run, prepared));
  const [map, setMap] = useState(prepared ? undefined : initial?.map);
  const [intro, setIntro] = useState(!prepared && !!initial?.entry);
  useEffect(() => {
    if (initial?.entry) commit(initial.entry);
  }, [initial]);
  const receipt = run.battleJournal?.awaiting ? run.battleJournal.receipts.at(-1) : undefined;
  const [settled, show] = useState(!initial);
  const victory = profiles && receipt && conquered(run);
  if (victory && settled && profiles)
    return (
      <KingdomConquest
        run={run}
        profiles={profiles}
        review={
          import.meta.env.DEV &&
          location.pathname === '/camp-review' &&
          new URLSearchParams(location.search).has('victory')
            ? reviewOverlay(new URLSearchParams(location.search).get('victory')!)
            : undefined
        }
        restored={!initial}
        instant={instant}
        still={!!still}
        accelerated={accelerated}
        saving={saving}
        finish={finish}
      />
    );
  function finish() {
    if (!saving && run.battleJournal?.awaiting)
      commit(acknowledgeBattle(cloneGameState(run), run.battleJournal.awaiting));
  }
  if (map)
    return (
      <Container size={1180} py={8} style={(run.rulesRevision ?? 1) >= 20 ? { height: '100dvh' } : undefined}>
        <RunMapTransition
          run={run}
          instant={instant}
          seed={run.seed}
          event={map}
          onContinue={() => setMap(undefined)}
        />
      </Container>
    );
  if (!initial)
    return (
      <Container py="xl">
        {receipt?.intervention?.selected === 'Wanderer' && receipt.result.outcome !== 'escape' &&
          <div style={{width:180,margin:'auto'}}><CharacterEyes character="pilgrim" pose={receipt.result.outcome==='victory'?'pleased':'displeased'}/></div>}
        {receipt?.result.outcome==='defeat'&&(run.rulesRevision??1)>=30&&
          <HeartLoss before={receipt.result.livesBefore} after={receipt.result.livesAfter}/>}
        <h2>
          {receipt?.opponentName.toUpperCase()} · {receipt?.result.outcome.toUpperCase()}
        </h2>
        <p>
          {receipt?.result.reason} · {run.lives} Hearts remaining
        </p>
        <button disabled={saving} onClick={finish}>
          Continue
        </button>
      </Container>
    );
  const { battle, flight, g } = initial;
  if (intro && flight.offer.source === 'hexer-revenge')
    return (
      <EncounterIntro
        instant={instant}
        name="THE HEXER"
        accent="#b4d798"
        artwork={<CharacterEyes character="hexer" pose="idle" />}
        line="You don't seem very fond of my dice."
        subtitle="Well, let me show you just how powerful they can be!"
        accelerated={accelerated}
        done={() => setIntro(false)}
      />
    );
  const debt = initial.street && flight.offer.source === 'cartel-debt';
  if (intro && (g || debt || flight.offer.intervention?.selected))
    return (
      <GuardianIntro
        instant={instant} accelerated={accelerated}
        run={run}
        allyOnly={!!initial.street && !debt}
        g={g}
        ally={flight.offer.intervention?.selected}
        done={() => setIntro(false)}
      />
    );
  return (
    <ConquestReady.Provider value={victory ? () => show(true) : null}>
      <AlliedStage
        battle={battle}
        guardian={g}
        introduced={!!initial.street}
        legacyKing={!g && !initial.street}
        fresh={!!initial.entry}
        instant={instant}
        controller={flight.controller}
        busy={saving || (!run.battleJournal?.pending && !receipt)}
        receipt={receipt}
        continueRun={finish}
        restart={finish}
        commit={(owner) => commit(saveLessonMove(run, owner))}
      />
    </ConquestReady.Provider>
  );
}
