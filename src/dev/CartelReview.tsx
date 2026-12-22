import { useState } from 'react';
import { Container, Button, Group } from '@mantine/core';
import { cartelFixture } from './cartelFixture';
import { currentQuest } from '../game/quests';
import { dispatch, normalizeGameState } from '../game/engine';
import { QuestEncounter } from '../components/characters/QuestEncounter';
import { Police, Risk } from '../components/characters/Cartel';
import { encodePortableJson, decodePortableJson } from '../game/portableJson';
import type { Action, GameState } from '../game/types';
import KingTrial from './KingTrial';
import { fixtureAction } from './characters/questFixtures';
const p = new URLSearchParams(location.search);
export default function CartelReview() {
  const [s, set] = useState(() => cartelFixture(p.get('scene') || 'offer', Number(p.get('size') || 2)));
  const submit = (a: Action) => {
    const r = dispatch(s, a);
    if (r.error) throw Error(r.error);
    set(r.state);
  };
  const q = currentQuest(s),
    stop = s.routing?.gate?.stop;
  if (stop?.initiative || s.battleJournal?.awaiting)
    return <KingTrial run={s} commit={(r) => set(r.state)} instant={p.has('instant')} saving={false} />;
  const item = s.itemInventory.slots.find((i) => i?.type === 'timeMachine');
  return (
    <Container py="lg">
      <Group>
        <b>Chapter 5 · {s.seed}</b>
        <Button
          style={{ position: 'fixed', top: 3, right: 4, zIndex: 10001 }}
          size="compact-xs"
          variant="subtle"
          onClick={() =>
            set(
              normalizeGameState(
                decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState,
              ),
            )
          }
        >
          Restore snapshot
        </Button>
      </Group>
      {stop ? (
        <Police state={s} submit={submit} />
      ) : s.phase === 'quest' && q ? (
        <QuestEncounter key={q.id} state={s} round={s.round} quest={q} submit={submit} />
      ) : (
        <>
          <h2>
            {s.phase} · {s.lives} Hearts · {s.gold} Gold
          </h2>
          <p>
            {s.quests?.contracts.at(-1)?.stage} · Round {s.round}
          </p>
          <Risk state={s} />
          {s.phase === 'shop' && item && (
            <Button onClick={() => submit({ type: 'ACTIVATE_ITEM', itemId: item.id })}>Time Machine</Button>
          )}
          {fixtureAction(s) && (
            <Button onClick={() => submit(fixtureAction(s)!)}>Step · {fixtureAction(s)?.type}</Button>
          )}
        </>
      )}
    </Container>
  );
}
