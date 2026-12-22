import { useState } from 'react';
import { Button, Stack, Title, Text } from '@mantine/core';
import { InfernoRewardScreen } from '../../components/InfernoRewardScreen';
import { loadPersistedRun, savePersistedRun } from '../../game/persistence';
import { infernoBattleUpgrades } from '../../game/infernoRewards';
import { quickenRanks } from '../../game/battleUpgrades';
import { AlliedStage } from '../AlliedStage';
import { resumeLesson, saveLessonMove } from '../alliedTrial';
import { powerFixture, powerAction, powerCamp, powerBattle } from './powers';
import type { GameState } from '../../game/types';

export default function PowerReview({ tier }: { tier: number }) {
  const key = 'inferno-power/' + tier;
  const store = {
    getItem: () => sessionStorage.getItem(key),
    setItem: (_: string, value: string) => sessionStorage.setItem(key, value),
  };
  const [run, setRun] = useState(() => loadPersistedRun(store, null) ?? powerFixture(tier));
  const [battle, setBattle] = useState(() => (run.battleJournal?.flight ? resumeLesson(run) : null));
  const [restored] = useState(!!battle);
  const restart = () => {
    sessionStorage.removeItem(key);
    location.reload();
  };
  function save(next: GameState) {
    if (next.battleJournal?.awaiting) sessionStorage.removeItem(key);
    else if (!savePersistedRun(store, next)) throw Error('Unable to save this review');
    setRun(next);
  }
  if (battle)
    return (
      <AlliedStage
        battle={battle}
        fresh={!restored}
        restart={restart}
        receipt={run.battleJournal?.receipts.at(-1)}
        commit={(b) => save(saveLessonMove(run, b).state)}
      />
    );
  const powers = infernoBattleUpgrades(run.infernoRewards)!;
  function launch(stand: boolean) {
    const camp = powerCamp(run);
    setBattle(powerBattle(camp, stand));
    save(camp);
  }
  return (
    <Stack component="main" p="sm" maw={960} mx="auto" h="100dvh" style={{ overflowY: 'auto' }}>
      <Button variant="subtle" onClick={restart}>
        Reset review
      </Button>
      {run.phase === 'infernoReward' ? (
        <InfernoRewardScreen
          board={run}
          inventory={run.diceInventory}
          busy={false}
          submit={(a) => save(powerAction(run, a))}
        />
      ) : (
        <>
          <Title order={2}>Reward claimed</Title>
          <Text>
            {[powers.quicken ? 'Quicken ' + quickenRanks[powers.quicken] : '', powers.flurry ? 'Flurry' : '']
              .filter(Boolean)
              .join(' · ') || 'No battle powers'}
          </Text>
          <Text>
            Continue to Chapter 3 with the Wanderer. This preview skips the Flame gift and clears the opening
            Round.
          </Text>
          <Button onClick={() => launch(false)}>Allied battle</Button>
          <Button onClick={() => launch(true)}>Last Stand</Button>
        </>
      )}
    </Stack>
  );
}
