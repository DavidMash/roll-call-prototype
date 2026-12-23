import type { CSSProperties, ReactNode } from 'react';
import { characters, type Character } from '../../game/characters';
import { CharacterEyes } from './CharacterEyes';
import type { Pose } from './portraits';
import './characterStage.css';

export function CharacterStage({ id, pose, line, sequence, children }: {
  id: Character; pose: Pose; line?: string; sequence?: number; children: ReactNode;
}) {
  const [name,,accent] = characters[id];
  return <section className="encounter-stage" aria-label={name + ' encounter'} style={{ '--accent': accent } as CSSProperties}>
    <div className="encounter-copy"><CharacterEyes key={sequence} character={id} pose={pose}/>
      <h1>{name}</h1>{line && <p key={line} className="encounter-line" aria-live="polite">{line}</p>}{children}
    </div>
  </section>;
}
