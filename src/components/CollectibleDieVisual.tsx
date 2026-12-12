import { activeFace } from '../game/dice';
import { resolveDieFinish } from '../game/dieFinish';
import { SPECIAL_DICE } from '../game/specialDice';
import type { CollectibleDie, DieRoundRuntime } from '../game/types';
import { RiveDieVisual, useRiveDiceContext } from '../RiveDice';
import { diePresentationStyle } from './DieTypeLabel';
import { PipFace } from './PipFace';

export type CollectibleDieVisualVariant = 'card' | 'compact' | 'forge' | 'detail';

export function collectibleDiePresentationSignature(die: CollectibleDie, presentationId: string): string {
  return JSON.stringify({
    presentationId,
    dieId: die.id,
    physicalFace: die.value,
    faces: die.faces.map(face => ({ rank: face.rank, bossMutation: face.bossMutation ?? null })),
    effects: [...die.effects]
      .sort((left, right) => left.type.localeCompare(right.type))
      .map(effect => ({ type: effect.type, level: effect.level, persistent: effect.persistent })),
  });
}

export function CollectibleDieVisual({ die, slotLabel, variant = 'card', rolling = false, animated = false,
  runtime, selected = false, preview = true, presentationId = `collectible-${die.id}`, riveSize }: {
  die: CollectibleDie;
  slotLabel?: string;
  variant?: CollectibleDieVisualVariant;
  rolling?: boolean;
  animated?: boolean;
  runtime?: DieRoundRuntime;
  selected?: boolean;
  preview?: boolean;
  presentationId?: string;
  riveSize?: number;
}) {
  const shared = useRiveDiceContext();
  const finish = resolveDieFinish(die);
  const face = activeFace(die).rank;
  const names = die.effects.map(effect => SPECIAL_DICE[effect.type].name).join(' + ') || 'Normal';
  const animatedReady = animated && shared?.status === 'success' && !!shared.riveFile;
  const animatedPending = animated && !animatedReady && !!shared && shared.status !== 'failed';
  const signature = collectibleDiePresentationSignature(die, presentationId);
  const compact = variant === 'compact';
  return <div className={`collectible-die-visual variant-${variant}${compact ? ' compact' : ''}${die.effects.length ? ' special' : ' normal'}${rolling ? ' rolling' : ''}${animatedReady ? ' animated' : animatedPending ? ' animated-pending classic' : ' classic'}`}
    style={diePresentationStyle(die)} data-conjoined={die.effects.some(effect => effect.type === 'conjoined') || undefined} data-single-workout={die.effects.length === 1 && die.effects[0].type === 'workout' || undefined}
    data-effect-count={die.effects.length}
    data-finish-mode={finish.gradientMode} data-finish-stops={finish.gradientColorCount}
    data-foil-strength={finish.foilStrength} data-presentation-signature={signature} aria-hidden="true">
    {slotLabel && <span className="collectible-die-slot-label">{slotLabel}</span>}
    <PipFace value={face} label={`${names} die showing ${face}`} />
    {animatedReady && <RiveDieVisual key={signature} die={die} runtime={runtime} selected={selected} preview={preview} previewMode
      poses={preview ? [] : shared.activePoses[die.id] ?? []} surface="contained" presentationId={presentationId}
      riveSize={riveSize} label={`${names} die showing ${face}`} />}
  </div>;
}
