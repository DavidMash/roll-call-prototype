import { createDiceInventory } from '../game/dice';
import { createTesterCollectibleDie } from '../game/diceAnimationTester';
import { ParticipantEncounter, type HumanLoadout, type ParticipantAction } from '../game/participants';
import type { MemberId, ParticipantId } from '../game/participantScope';
import type { Rank, SpecialDieType } from '../game/types';

/** Headless fixture. Each loadout starts numbering its physical Dice at zero. */
export function participantLoadout(slots: [SpecialDieType, number][][] = [[]], ranks?: Rank[]): HumanLoadout {
  const inventory = createDiceInventory();
  inventory.instances = {};
  inventory.roster = Array(Math.max(5, slots.length)).fill(null);
  inventory.nextDieId = slots.length;
  slots.forEach((parts, id) => {
    const die = createTesterCollectibleDie({editorId:id, effects:parts.map(([type, level]) => ({type, level}))}, id);
    if (ranks) die.faces.forEach(face => { face.baseRank = face.rank; face.rank = ranks[id]; });
    inventory.instances[id] = die;
    inventory.roster[id] = id;
  });
  return {inventory, hands:['chance','ones','twos','threes','fours','fives','sixes'], gold:20, temper:1, rerolls:4};
}

export function participantFixture(human = participantLoadout(), opponent = participantLoadout(), seed = 'local-ownership', round = 1) {
  const encounter = new ParticipantEncounter('diagnostic', seed, human, opponent, round);
  const scope = (participantId: MemberId) => ({encounterId:encounter.id, participantId});
  return {encounter, scope, inspect:(id: ParticipantId) => encounter.inspect(scope(id)),
    act:(id: ParticipantId, action: ParticipantAction) => encounter.submit(scope(id),
      {...scope(id), expectedSequence:encounter.nextSequence, action})};
}
