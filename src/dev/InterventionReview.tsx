import { useState, useEffect } from 'react';
import { openEncounter, acknowledgeBattle } from '../game/battlePersistence';
import { savePersistedRun, loadPersistedRun } from '../game/persistence';
import { interventionFixture, interventionCases } from './interventionFixtures';
import { AlliedStage } from './AlliedStage';
import { resumeLesson, saveLessonMove, automaticLaunch } from './alliedTrial';
import { controllerVersion } from '../game/npcController';
import { unlockFixtureShop } from './kingdoms/fixtures';
export { interventionCases };

export function InterventionReview({ name }: { name: (typeof interventionCases)[number] }) {
  const key = 'intervention/' + name;
  const storage = {
    getItem: () => sessionStorage.getItem(key),
    setItem: (_: string, v: string) => sessionStorage.setItem(key, v),
  };
  const [session] = useState(() => {
    const saved = loadPersistedRun(storage, null);
    if (saved?.battleJournal?.flight)
      return { run: saved, battle: resumeLesson(saved), fresh: false, launch: saved.battleJournal.flight };
    const retry = saved?.battleJournal?.retry;
    if (saved && retry?.controller && saved.battleJournal?.awaiting) {
      acknowledgeBattle(saved, saved.battleJournal.awaiting);
      unlockFixtureShop(saved);
      const launch = automaticLaunch(saved, {
        offer: retry.offer,
        controller: retry.controller,
        version: controllerVersion,
      });
      return { run: saved, battle: openEncounter(saved, launch).battle, fresh: true, launch };
    }
    const { run, launch } = interventionFixture(name);
    const entry = openEncounter(run, launch);
    return { run, battle: entry.battle, fresh: true, launch };
  });
  useEffect(() => {
    if (session.fresh && session.run.battleJournal?.flight) savePersistedRun(storage, session.run);
  }, [session]);
  const [, refresh] = useState(0);
  const { run, battle, launch } = session;
  const journal = run.battleJournal!;
  const restart = () => {
    sessionStorage.removeItem(key);
    location.reload();
  };
  return (
    <AlliedStage
      battle={battle}
      fresh={session.fresh}
      controller={launch.controller}
      restart={restart}
      receipt={journal.awaiting ? journal.receipts.at(-1) : undefined}
      commit={(b) => {
        session.run = saveLessonMove(session.run, b).state;
        if (session.run.battleJournal?.flight || session.run.battleJournal?.retry) {
          if (!savePersistedRun(storage, session.run)) throw Error('Unable to save fixture');
        } else sessionStorage.removeItem(key);
        refresh((n) => n + 1);
      }}
      continueRun={journal.retry && journal.awaiting ? () => location.reload() : undefined}
    />
  );
}
