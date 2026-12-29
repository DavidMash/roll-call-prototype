import { EncounterIntro } from '../components/characters/EncounterIntro';
import { useState } from 'react';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { characters } from '../game/characters';
import { guardian } from '../game/kingdoms';
import { graduated } from '../game/teaching';
import { HANDS } from '../game/hands';
import { addressedRng } from '../game/rng';
import type { Board, GameState } from '../game/types';
import type { Volunteer } from '../game/intervention';
import { activeFace } from '../game/dice';
import './guardian.css';

export type Guardian = ReturnType<typeof guardian>;
const shapes = {
  draconian: 'blade',
  clockwork: 'ledger',
  hypnotized: 'crescent',
  corrupted: 'weary',
  vassalized: 'round',
  feudal: 'wager',
  militant: 'brute',
} as const;
export function Crown({ g }: { g: Guardian }) {
  return (
    <div className="royal-eyes" style={{ color: g.primary }} aria-hidden>
      <svg
        viewBox="0 0 144 72"
        className="royal-crown"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      >
        <path fill={g.secondary} fillOpacity=".45" d="M19 54 7 16 44 35 72 5 100 35 137 16 125 54Z" />
        <path d="M19 64H125" />
        <path fill="currentColor" d="M72 26l6 9-6 9-6-9z" />
      </svg>
      <CharacterEyes character="hitman" royal={{ shape: shapes[g.id], color: g.primary }} />
    </div>
  );
}
const greetings = {
  Wanderer: [
    ["They're not alone.", 'steps in.'],
    ["You'll have to get through me, too.", 'takes a stand.'],
    ['I owe you one.', 'returns the favor.'],
    ['You helped me once.', 'offers a helping hand.'],
    ["Let's see if I've learned anything.", 'joins the fight.'],
    ["I haven't forgotten what you taught me.", 'puts his lessons to use.'],
  ],
  Hunter: [
    ["This one's too good a hunt to miss.", 'joins the hunt.'],
    ['Mind if I take a shot?', 'takes aim.'],
    ["I've been tracking this one.", 'catches up.'],
    ["Looks like you're in a bit of trouble.", 'comes to your aid.'],
    ['I was hoping for a challenge.', 'enters the fray.'],
  ],
};
export function interjection(run: GameState, ally: Volunteer) {
  if (ally === 'Wanderer' && graduated(run) && run.lives === 1)
    return ['I made you a promise.', 'keeps his word.'];
  const pool =
    ally === 'Wanderer' && !Object.keys(run.npcProgression.education ?? {}).length
      ? greetings.Wanderer.slice(0, 4)
      : greetings[ally];
  return pool[
    Math.floor(
      addressedRng(run.seed, 'guardian.cosmetic', run.round, ally, run.roundAttemptNumber).next() *
        pool.length,
    )
  ];
}
export function GuardianIntro({
  g,
  run,
  ally,
  allyOnly, instant, accelerated,
  done,
}: {
  g?: Guardian;
  run: GameState;
  ally?: Volunteer;
  allyOnly?: boolean; instant?:boolean; accelerated?: boolean;
  done: () => void;
}) {
  const [beat, next] = useState(allyOnly ? 1 : 0);
  const guest = beat === 1 && ally;
  const eyes = guest === 'Hunter' ? 'hunter' : 'pilgrim';
  const [line, subtitle] = guest ? interjection(run, guest) : g ? [g.line, g.subtitle] : ['We had an agreement.', 'comes to collect.'];
  const color = guest ? characters[eyes][2] : g?.primary ?? characters.enforcer[2];
  return <EncounterIntro instant={instant} accelerated={accelerated} key={beat} accent={color} line={(run.rulesRevision ?? 1) >= 26 && g && !guest ? g.flavor : line}
    artwork={guest ? <CharacterEyes character={eyes} pose={eyes==="pilgrim"?"determined":"idle"}/> : g ? <Crown g={g}/> : <CharacterEyes character="enforcer"/>}
    name={guest ? 'THE ' + guest : g?.king ?? 'THE ENFORCER'}
    subtitle={(run.rulesRevision ?? 1) >= 26 ? subtitle : subtitle.replace(/^and the /, 'and The ')}
    done={() => ally && !guest ? next(1) : done()}/>;
}
export function TrialStatus({
  g,
  board,
  choose,
  enabled,
}: {
  g: Guardian;
  board: Board;
  choose: (id: number) => void;
  enabled: boolean;
}) {
  const b = board.boss;
  let hint: string = g.rule;
  if (board.bossSilenced) hint = 'Silenced';
  else if (b?.type === 'pendulum') hint = b.requestedSection.toUpperCase() + ' requested · other side ×0.5';
  else if (b?.type === 'caller')
    hint =
      HANDS[b.calledHand].name + ' · ' + b.playsRemaining + ' manual Plays left · miss costs half your Score';
  else if (b?.type === 'magician')
    hint = b.returned
      ? 'Full Roster'
      : b.calledHands
          .filter((h) => !b.completedHands.includes(h))
          .map((h) => HANDS[h].name)
          .join(' · ') +
        ' to return Die ' +
        (b.missingDieId! + 1);
  else if (b?.type === 'warden' && b.startingDieId !== null)
    hint = b.activeDieIds.length + ' / ' + b.encounterDieIds.length + ' Dice released';
  const pick = !board.bossSilenced && b?.type === 'warden' && b.startingDieId === null;
  return (
    <div className="king-pendulum" role="status">
      <strong>{g.trialName}</strong> · {hint}
      {pick && enabled && (
        <div className="dungeon-choice">
          {board.dice
            .filter((d) => d.owner === 'player')
            .map((d, slot) => (
              <button key={d.id} disabled={!enabled} onClick={() => choose(d.id)}>
                Die {slot + 1} · {activeFace(d).rank}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
