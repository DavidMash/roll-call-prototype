import { VisitorFilm } from '../dev/camp/VisitorFilm';
import { chooseSide, type Visitor } from '../dev/camp/visitor';
import { names } from '../dev/camp/clearing';
import { chapterDamage } from '../game/engulfment';
import {fireIdentity, hearth, palette} from './infernoPalette';
import { Cinema } from '../dev/camp/Cinema';
import { Scene } from '../dev/camp/Scene';
import { clearing } from '../dev/camp/clearing';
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
  visitor,
  visit,
  submit,
  speed,
  still,
}: {
  run: GameState;
  visitor?: { id: Visitor; line: string; done: () => void };
  visit?: () => void;
  submit: (a: Action) => void;
  speed: PlaybackSpeed;
  still: boolean;
}) {
  const gift = firstGift(run);
  const film = visitor || visit ? 'Visit' : gift ? 'Inferno' : run.shop!.arrival!;
  const modern = (run.rulesRevision ?? 1) >= 26;
  const opening = modern && (gift || visit);
  const chapter = chapterNumberForRound(run.round + Number(!!opening));
  const local = chapterRoundForRound(run.round);
  const id = run.chapterPlans[chapter]?.kingdom ?? kingdomForChapter(run.seed, chapter);
  const { map } = modern ? departure(run.seed, chapter, id) : landscape(geography(run.seed, chapter, id), id);
  const sides = clearing(map, opening ? 1 : local + Number(modern));
  const ink = fireIdentity(run.engulfmentLevel);
  const heat = modern && !opening && !run.bust ? chapterDamage(run, chapter, true)[local - 1] : 0;
  const scene = (
    <Scene
      variant="B"
      sides={sides}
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
      visible={names.map((_, i) => i < (run.campLevel ?? 0))}
      alt={false}
      eyes={1}
      scale={1}
      density={1}
      fire={hearth(heat, palette(ink['data-hue'], heat))}
      zoom={1}
      blink={!still}
      paused={still}
      frame={0}
    />
  );
  return (
    <main className="night-lab clean" {...ink}>
      <section className="night-stage">
        {visitor ? (
          <VisitorFilm
            id={visitor.id}
            side={chooseSide(
              [run.seed, chapter, local + 1, id, map.edge].join('/'),
              sides[0].kind,
              sides[1].kind,
            )}
            duration={3500}
            speed={speed}
            still={still}
            paused={false}
            seek={0}
            guides={false}
            expression={visitor.id !== 'pilgrim' ? undefined :
              run.quests?.contracts.at(-1)?.lesson?.assistance === 'guaranteed' ? 'pleased' : 'displeased'}
            line={visitor.line}
            onDialogue={visitor.done}
          >
            {scene}
          </VisitorFilm>
        ) : (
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
            {scene}
          </Cinema>
        )}
      </section>
    </main>
  );
}
