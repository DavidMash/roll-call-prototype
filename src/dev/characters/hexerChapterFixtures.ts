import { newRun, availableShopStages } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { createCollectibleDie } from '../../game/dice';
import { HEXER_CURSES } from '../../game/hexer';
import { grantItem } from '../../game/items';
import { syncActiveDiceProjection } from '../../game/inventory';
import { chunkForResolution, sessionForState } from '../../game/ledger';
import { emptyQuestJournal, liveQuestRegistry, selectChapterCharacter } from '../../game/quests';
import { createDieEffect } from '../../game/specialDice';
import type { HexerCurseType } from '../../game/types';

export const hexerChapters = {
  hexerChapter: 'Hexer · Chapter 2 before Inferno', hexerAfterInferno: 'Hexer · after Inferno',
  hexerOpen: 'Hexer · empty Roster slot', hexerFull: 'Hexer · Afflict a Forged Die',
  hexerRepeat: 'Hexer · consecutive Chapters and bag refill', hexerNone: 'Hexer · no character this Chapter',
  hexerJealous: 'Hexer · Jealous', hexerBrittle: 'Hexer · Brittle', hexerGreedy: 'Hexer · Greedy',
  hexerHollow: 'Hexer · Hollow', hexerPandora: "Hexer · Pandora’s", hexerDiminished: 'Hexer · Diminished',
} as const;
export type HexerChapterFixture = keyof typeof hexerChapters;
export const isHexerChapter = (key: string): key is HexerChapterFixture => Object.hasOwn(hexerChapters, key);

export function hexerChapterStart(kind: HexerChapterFixture) {
  const probe = newRun('hexer-chapter-probe', undefined, { rulesRevision: 18 }).state;
  const registry = liveQuestRegistry(11);
  function pick(seed: string, chapter: number) {
    return selectChapterCharacter({ ...probe, seed, quests: emptyQuestJournal() }, chapter, registry);
  }
  let seed: string | undefined;
  for (let i = 0; i < 10000; i++) {
    const candidate = 'chapter-hexer-' + i;
    if (pick(candidate, 2) === (kind === 'hexerNone' ? undefined : 'hexer')
      && (kind !== 'hexerRepeat' || pick(candidate, 3) === 'hexer')) { seed = candidate; break; }
  }
  if (!seed) throw new Error('Missing Chapter encounter seed.');
  const result = newRun(seed,undefined,{rulesRevision:17});
  const s = result.state, inventory = s.diceInventory;
  s.round = 6;
  if (kind === 'hexerAfterInferno') s.itemDiscovery.infernoEncountered = true;
  if (kind === 'hexerOpen') {
    inventory.storage[0] = inventory.roster[0];
    inventory.roster[0] = null;
  }
  if (kind === 'hexerFull') {
    for (let i = 0; i < inventory.storage.length; i++) {
      const die = createCollectibleDie(inventory.nextDieId++);
      inventory.instances[die.id] = die; inventory.storage[i] = die.id;
    }
    for (const id of inventory.roster) if (id !== null) inventory.instances[id].effects.push(createDieEffect(id, 'golden'));
  }
  const curse = HEXER_CURSES.find(c => kind.toLowerCase() === 'hexer' + c) as HexerCurseType | undefined;
  if (curse) s.hexer.curseBag = [curse, ...HEXER_CURSES.filter(c => c !== curse)];
  if (kind === 'hexerRepeat') s.hexer.curseBag = ['hollow'];
  for (const hand of Object.keys(s.handLevels) as (keyof typeof s.handLevels)[]) s.handLevels[hand] = 10000;
  grantItem(s, 'timeMachine');
  syncActiveDiceProjection(s);
  new Resolver(s).openShop();
  s.shop!.stage = availableShopStages(s).at(-1)!; s.shop!.exitUnlocked = true;
  return { ...result, session: sessionForState(s), ledgerChunk: chunkForResolution(s, null, null, 0) };
}
