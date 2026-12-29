import { useState } from 'react';
import { cartelFixture } from './cartelFixture';
import { liveMerchantFixture } from './merchant/liveFixture';
import { currentQuest } from '../game/quests';
import { dispatch } from '../game/engine';
import type { Action } from '../game/types';
import { QuestEncounter } from '../components/characters/QuestEncounter';
import { Police } from '../components/characters/Cartel';
import { MerchantIntro, MerchantScreen } from '../components/merchant/MerchantScreen';
import { EncounterIntro } from '../components/characters/EncounterIntro';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { characters } from '../game/characters';
import KingTrial from './KingTrial';
import type { Sign } from './RoadArt';

export default function RoadStop({
  event,
  instant,
  finish,
}: {
  event: Sign;
  instant: boolean;
  finish: () => void;
}) {
  const [s, set] = useState(() =>
    event === 'merchant'
      ? liveMerchantFixture(3, 'normal', 25)
      : cartelFixture(event === 'quest' ? 'offer' : event),
  );
  const [intro, show] = useState(!instant);
  function submit(a: Action) {
    const r = dispatch(s, a);
    if (r.error) throw Error(r.error);
    const next = r.state;
    set(next);
    if (
      event === 'merchant'
        ? !next.merchant || next.phase !== 'merchant'
        : event === 'quest'
          ? next.phase !== 'quest'
          : !next.routing?.gate?.stop
    )
      finish();
  }
  if (s.routing?.gate?.stop?.initiative || s.battleJournal?.awaiting)
    return <KingTrial run={s} commit={(r) => set(r.state)} instant={instant} saving={false} />;
  if (event === 'merchant')
    return intro ? (
      <MerchantIntro state={s} done={() => show(false)} />
    ) : (
      <MerchantScreen state={s} busy={false} submit={submit} />
    );
  if (event === 'quest')
    return (
      <QuestEncounter state={s} round={s.round} quest={currentQuest(s)!} instant={instant} submit={submit} />
    );
  if (intro)
    return (
      <EncounterIntro
        accent={characters.police[2]}
        name="The Police"
        artwork={<CharacterEyes character="police" />}
        line="Mind showing us what you’re carrying?"
        done={() => show(false)}
      />
    );
  return <Police state={s} submit={submit} />;
}
