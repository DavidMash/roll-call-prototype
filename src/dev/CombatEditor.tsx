import { useState } from 'react';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import {
  combatProfiles,
  reviewLevels as milestones,
  strategies,
  personalities,
  type Profile,
  type Strategy,
  type Personality,
  type Tier,
} from '../game/combatProfiles';
import { characters } from '../game/characters';
import { HANDS } from '../game/hands';
import { effectiveEffects, SPECIAL_DICE, runtimeFor } from '../game/specialDice';
import { authoredBattle, type FixtureSettings } from './battleFixtures';
import type { Board } from '../game/types';

export function CombatEditor({
  settings,
  board,
  launch,
}: {
  settings: FixtureSettings;
  board: Board;
  launch: (s: FixtureSettings, id: Profile, tier: Tier) => void;
}) {
  const current = settings.combat;
  const [id, setId] = useState<Profile>(current?.character ?? 'Wanderer');
  const [level, setLevel] = useState(current?.level ?? 1);
  const [seed, setSeed] = useState(current?.seed ?? 'standard');
  const [style, setStyle] = useState<Strategy>(current?.strategy ?? combatProfiles[id].strategy);
  const [personality, setPersonality] = useState<Personality>(
    current?.personality ?? combatProfiles[id].personality,
  );
  function generate(key: string, reset = false) {
    if (!Number.isSafeInteger(level) || level < 1) return;
    const next = authoredBattle(id, level, key);
    if (!reset) Object.assign(next.combat!, { strategy: style, personality });
    launch(
      {
        ...settings,
        combat: next.combat,
        opponent: next.opponent,
        baseAP: { ...settings.baseAP, opponent: next.baseAP.opponent },
      },
      id,
      next.combat!.tier,
    );
  }
  const portrait = current && combatProfiles[current.character].portrait;
  return (
    <section className="combat-editor">
      {current && portrait && (
        <div className="combat-identity">
          <CharacterEyes character={portrait} />
          <div>
            <strong>
              {characters[portrait][0]} · Lv {current.level}
            </strong>
            <br />
            <small>
              {current.strategy} · {current.personality} · {settings.baseAP.opponent} AP ·{' '}
              {settings.opponent.rerolls} rerolls
            </small>
          </div>
        </div>
      )}
      <details>
        <summary>Character loadout{current ? ' · ' + current.seed : ''}</summary>
        <div className="battle-fields">
          <label>
            NPC character
            <select
              value={id}
              onChange={(e) => {
                const key = e.target.value as Profile;
                setId(key);
                setStyle(combatProfiles[key].strategy);
                setPersonality(combatProfiles[key].personality);
              }}
            >
              {Object.keys(combatProfiles).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            NPC level
            <input
              list="milestones"
              type="number"
              min="1"
              value={level}
              onChange={(e) => setLevel(e.target.valueAsNumber)}
            />
          </label>
          <datalist id="milestones">
            {milestones.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </datalist>
          <label>
            Loadout seed
            <input value={seed} onChange={(e) => setSeed(e.target.value)} />
          </label>
          <label>
            Archetype
            <select value={style} onChange={(e) => setStyle(e.target.value as Strategy)}>
              {strategies.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Personality
            <select value={personality} onChange={(e) => setPersonality(e.target.value as Personality)}>
              {Object.keys(personalities).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="action-grid">
          <button onClick={() => generate(seed)}>Generate opponent</button>
          <button onClick={() => generate(seed.replace(/(?:-(\d+))?$/, (_, n) => '-' + (Number(n || 0) + 1)))}>
            Another loadout
          </button>
          <button onClick={() => generate('standard', true)}>Restore authored defaults</button>
        </div>
        {current && (
          <>
            <ol>
              {board.dice.map(
                (d) =>
                  d.owner === 'player' && (
                    <li key={d.id}>
                      {effectiveEffects(d)
                        .map((e) => SPECIAL_DICE[e.type].name + ' ' + e.level)
                        .join(' + ')}
                      {d.bootlegCopy ? ' · copies #' + (d.bootlegCopy.sourceId + 1) : ''}
                      {runtimeFor(d, board.dieRoundState[d.id], 'tank')?.tankDeployed ? ' · deployed' : ''}
                    </li>
                  ),
              )}
            </ol>
            <p>{settings.opponent.hands.map((h) => HANDS[h].name + ' ' + board.handLevels[h]).join(' · ')}</p>
          </>
        )}
        <small>
          Generating starts a new battle. Edit individual Dice, Hands and resources under Development controls.
        </small>
      </details>
    </section>
  );
}
