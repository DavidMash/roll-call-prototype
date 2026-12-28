import { useState } from 'react';
import { CharacterStage } from '../components/characters/CharacterStage';
import { EncounterIntro } from '../components/characters/EncounterIntro';
import { CharacterEyes } from '../components/characters/CharacterEyes';
import { characters } from '../game/characters';
import { assignmentLines, assignmentLine, meeting } from '../game/assignmentLines';
import { issuers } from './assignmentReview';
import { retaliationChance, revengeRoll } from './retaliation';

export default function FavorReview() {
  const url = new URL(location.href),
    query = url.searchParams;
  const [intro, show] = useState(false);
  const [, refresh] = useState(0);
  const id = issuers.find((i) => i === query.get('id')) ?? 'caravan';
  const moods = ['neutral', 'friendly', 'unfriendly'];
  const mood = moods.find((m) => m === query.get('mood')) ?? moods[0];
  const balance = mood === 'friendly' ? 2 : mood === 'unfriendly' ? -2 : 0;
  const contexts = [
    'first',
    'repeat',
    ...Object.keys(assignmentLines[id]).filter(
      (k) => !['first', 'repeat', 'friendly', 'unfriendly'].includes(k),
    ),
  ];
  const key = contexts.find((k) => k === query.get('scene')) ?? 'repeat';

  const context =
    key === 'repeat' ? meeting(balance, 1) : key === 'refuse' && balance === 2 ? 'surprise' : key;
  const takes = Object.entries(assignmentLines[id])
    .find(([k]) => k === context)![1]
    .map((_: string, i: number) => String(i + 1));
  const visit = Math.max(0, takes.indexOf(query.get('take') ?? '1'));
  const line = assignmentLine(id, context, visit);
  const [name, , accent] = characters[id];
  function change(k: string, value: string) {
    query.set(k, value);
    if (k === 'id') query.delete('scene');
    history.replaceState(null, '', url);
    refresh((x) => x + 1);
  }
  const select = (k: string, label: string, values: readonly string[], value: string) => (
    <label>
      {label}{' '}
      <select
        style={{ padding: 6, background: '#151922', color: 'white' }}
        value={value}
        onChange={(e) => change(k, e.target.value)}
      >
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const seed = query.get('seed') || 'road-ash-1';
  const result = query.get('after') === 'bottom' ? -3 : query.get('after') === 'safe' ? -1 : -2;
  const scheduled = revengeRoll(seed, 5) < retaliationChance(result);
  if (intro)
    return (
      <EncounterIntro
        line={line}
        name={name.toUpperCase()}
        artwork={<CharacterEyes character={id} pose="entrance" />}
        accent={accent}
        done={() => show(false)}
      />
    );
  return (
    <main style={{ height: '100dvh', overflow: 'auto', background: '#06080d', padding: 14 }}>
      <section style={{ maxWidth: 600, margin: 'auto' }}>
        <h2>Quest dialogue</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {select('id', 'Presenter', issuers, id)}
          {select('mood', 'Relationship', moods, mood)}
          {select('scene', 'Context', contexts, key)}
          {select('take', 'Take', takes, String(visit + 1))}
        </div>
        <p>
          {key === 'pending'
            ? 'Future concept only'
            : key === 'debt'
              ? 'Committed debt'
              : key === 'first' || key === 'repeat'
                ? 'Roadside meeting'
                : 'Camp review'}{' '}
          · {context}
        </p>
        <CharacterStage pose="idle" id={id} line={line}>
          <span />
        </CharacterStage>
        {['first', 'repeat'].includes(key) && (
          <button onClick={() => show(true)}>Play roadside introduction</button>
        )}
        {id === 'hexer' && (
          <fieldset>
            <legend>Scheduling probe · Chapter 5 only</legend>
            {select(
              'after',
              'Failure outcome',
              ['safe', 'eligible', 'bottom'],
              result === -1 ? 'safe' : result === -2 ? 'eligible' : 'bottom',
            )}
            <label>
              {' '}
              Seed <input defaultValue={seed} onChange={(e) => change('seed', e.target.value)} />
            </label>
            <p>{scheduled ? 'Would reserve a visit' : 'No visit'} · simulation only</p>
          </fieldset>
        )}
        <p>
          Relationship changes repeat greetings and first betrayals. Other reactions follow the evidence. Some
          lines have a single take.
        </p>
        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            'offer',
            'full',
            ...(['pilgrim', 'hexer'].includes(id) ? [] : ['partial']),
            'fail',
            ...(id === 'cartel' ? ['sold', 'seized', 'surrendered'] : []),
          ].map((scene) => (
            <a
              style={{ color: accent }}
              key={scene}
              href={
                '/camp-review?pockets&reset&results&leg=2&assignment=' +
                id +
                '&scene=' +
                scene +
                '&mood=' +
                mood
              }
            >
              {scene} fixture
            </a>
          ))}
        </nav>
      </section>
    </main>
  );
}
