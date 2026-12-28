import { chapterDamage } from '../game/engulfment';
import { roundFire } from '../dev/camp/hearth';
import { Cinema } from '../dev/camp/Cinema';
import { Scene } from '../dev/camp/Scene';
import { clearing, fireDefaults } from '../dev/camp/clearing';
import '../dev/camp/camp.css';
import { departure } from '../dev/departure';
import { landscape } from './mapLandscape';
import { geography } from '../game/worldMap';
import { guardian, kingdomForChapter } from '../game/kingdoms';
import { chapterNumberForRound, chapterRoundForRound } from '../game/chapters';
import type { GameState, Action } from '../game/types';
import type { PlaybackSpeed } from '../game/playback';
import { firstGift } from '../game/campProgress';

export function CampArrival({
  run,
  visit,
  submit,
  speed,
  still,
}: {
  run: GameState;
  visit?: () => void;
  submit: (a: Action) => void;
  speed: PlaybackSpeed;
  still: boolean;
}) {
  const gift = firstGift(run);
  const film = visit ? 'Visit' : gift ? 'Inferno' : run.shop!.arrival!;
  const modern = (run.rulesRevision ?? 1) >= 26;
  const opening = modern && (gift || visit);
  const chapter = chapterNumberForRound(run.round + Number(!!opening));
  const local = chapterRoundForRound(run.round);
  const id = run.chapterPlans[chapter]?.kingdom ?? kingdomForChapter(run.seed, chapter);
  const { map } = modern ? departure(run.seed, chapter, id) : landscape(geography(run.seed, chapter, id), id);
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
          onComplete={
            visit ??
            (() =>
              submit(
                gift
                  ? { type: 'ADVANCE_INFERNO_VISIT', chapter: 1, stage: 'intro' }
                  : { type: 'ACK_CAMP', visitId: run.shop!.visitId! },
              ))
          }
        >
          <Scene
            variant="B"
            sides={clearing(map, opening ? 1 : local + Number(modern))}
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
            fire={
              modern && !opening && !run.bust
                ? roundFire(chapterDamage(run, chapter, true)[local - 1])
                : fireDefaults
            }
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
