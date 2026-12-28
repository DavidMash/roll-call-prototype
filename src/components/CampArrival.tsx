import { Cinema } from '../dev/camp/Cinema';
import { Scene } from '../dev/camp/Scene';
import { clearing, fireDefaults } from '../dev/camp/clearing';
import '../dev/camp/camp.css';
import { landscape } from './mapLandscape';
import { geography } from '../game/worldMap';
import { guardian, kingdomForChapter } from '../game/kingdoms';
import { chapterNumberForRound, chapterRoundForRound } from '../game/chapters';
import type { GameState, Action } from '../game/types';
import type { PlaybackSpeed } from '../game/playback';
import { firstGift } from '../game/campProgress';

export function CampArrival({
  run,
  submit,
  speed,
  still,
}: {
  run: GameState;
  submit: (a: Action) => void;
  speed: PlaybackSpeed;
  still: boolean;
}) {
  const gift = firstGift(run);
  const film = gift ? 'Inferno' : run.shop!.arrival!;
  const chapter = chapterNumberForRound(run.round);
  const local = chapterRoundForRound(run.round);
  const id = run.chapterPlans[chapter]?.kingdom ?? kingdomForChapter(run.seed, chapter);
  const { map } = landscape(geography(run.seed, chapter, id), id);
  return (
    <main className="night-lab clean">
      <section className="night-stage">
        <Cinema
          film={film}
          previous={film === 'Visit' ? run.campLevel : undefined}
          paused={false}
          seek={0}
          speed={speed}
          still={still}
          reaction
          onComplete={() =>
            submit(
              gift
                ? { type: 'ADVANCE_INFERNO_VISIT', chapter: 1, stage: 'intro' }
                : { type: 'ACK_CAMP', visitId: run.shop!.visitId! },
            )
          }
        >
          <Scene
            variant="B"
            sides={clearing(map, local)}
            uniform={id === 'hypnotized'}
            guides={false}
            surround={{
              frame: 'F2',
              fuller: true,
              reach: 1,
              ambient: 1.15,
              shade: 1,
              warmth: 1,
              ink: guardian(id).primary,
            }}
            moon={(local % 6) + 1}
            light={1}
            visible={[]}
            alt={false}
            eyes={1}
            scale={1}
            density={1}
            fire={fireDefaults}
            zoom={1}
            blink={!still}
            paused={still}
            frame={0}
          />
        </Cinema>
      </section>
    </main>
  );
}
