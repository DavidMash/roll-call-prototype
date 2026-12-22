import { unlockFixtureShop } from './kingdoms/fixtures';
import { newRun, dispatch } from '../game/engine';
import { Resolver } from '../game/effects';
import { grantItem } from '../game/items';
import { ensureChapterPlan } from '../game/chapters';
import { createChapterQuest, emptyQuestJournal, liveQuestRegistry } from '../game/quests';
import { createDieEffect } from '../game/specialDice';
import { createCollectibleDie } from '../game/dice';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { placeFlameInstance } from '../game/flames';
import { authoredBattle, fixtureSettings, configuredBattle } from './battleFixtures';
import type { RunBattleOffer, BattleKind } from '../game/runBattle';
import { placePrey } from '../game/hunter';
import { initialProgression } from '../game/npcProgression';

export const cases = [
  'trial',
  'retry',
  'trialEscape',
  'hunter',
  'caravan',
  'collector',
  'intercept',
  'interceptLoss',
  'interceptEscape',
  'captureLoss',
  'additional',
  'additionalLoss',
  'additionalEscape',
  'tax',
  'active',
  'fairy',
  'badDream',
  'terminal',
  'fragile',
  'gold',
  'appreciation',
  'delivery',
  'inferno',
  'chapter',
  'duplicate',
  'identity',
] as const;
export type IntegrationCase = (typeof cases)[number];

export function integrationFixture(name: IntegrationCase, reviewChapter?: number) {
  const kind: BattleKind =
    name.startsWith('intercept') || name === 'captureLoss'
      ? 'interception'
      : name.startsWith('additional')
        ? 'additional'
        : 'finalTrial';
  const loss = name.endsWith('Loss') || ['retry', 'caravan', 'fairy', 'badDream', 'terminal'].includes(name);
  const character =
    name === 'hunter' || name === 'captureLoss'
      ? 'hunter'
      : name === 'collector'
        ? 'collector'
        : name === 'caravan' || name === 'delivery'
          ? 'caravan'
          : null;
  const chapter = reviewChapter ?? (character ? 2 : 1);
  const round = 6 * (chapter - 1) + (kind === 'finalTrial' ? 6 : 2);
  let run = newRun('integration-' + name, undefined, { rulesRevision: 18 }).state;
  if (name === 'badDream') {
    run = newRun('integration-badDream', undefined, { rulesRevision: 2 }).state;
    run.phase = 'specialOffer';
    run.round = 3;
    run.shop = null;
    run.specialOffer = { offers: [{ id: 100, type: 'badDream' }], acquired: false };
    const chosen = dispatch(run, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 100 });
    if (chosen.error) throw Error(chosen.error);
    run = chosen.state;
  }
  if (character) {
    for (let i = 0; i < 500; i++) {
      run = newRun('integration-' + name + '-' + i, undefined, { rulesRevision: 18 }).state;
      run.round = round;
      ensureChapterPlan(run, chapter);
      run.quests = emptyQuestJournal();
      run.quests.opportunities.push(chapter);
      const registry = liveQuestRegistry(run.rulesRevision);
      const q = createChapterQuest(run, chapter, character, registry);
      q.stage = 'active';
      if (character === 'caravan' && name === 'caravan' && !q.terms.highRisk) continue;
      if (character === 'hunter') {
        placePrey(run);
        if (run.prey?.hand !== 'chance') continue;
        delete run.prey;
      }
      registry[character]?.accepted?.(run, q);
      if (q.collection) {
        const owned = rosterDice(run)[0];
        owned.effects = [createDieEffect(owned.id, q.collection.type, 2)];
      }
      break;
    }
  }
  run.round = round - 1;
  run.npcProgression = initialProgression(chapter,run.quests?.favor);
  ensureChapterPlan(run, chapter);
  run.gold = 125;
  run.handLevels.chance = 10;
  if (name === 'fairy' || name === 'badDream' || name === 'terminal') run.lives = 1;
  if (name === 'inferno' || name === 'chapter' || name === 'gold') placeFlameInstance(run, 'fatCat', 50);
  for (const die of rosterDice(run)) {
    if (name === 'fragile') die.effects = [createDieEffect(die.id, 'fragileCargo', 20)];
    if (name === 'gold') die.effects = [createDieEffect(die.id, 'golden', 2)];
    if (name === 'appreciation')
      die.effects = [createDieEffect(die.id, 'vintage'), createDieEffect(die.id, 'blackMarket')];
  }
  new Resolver(run).openShop();
  if (run.shop?.encounterIntro) run.shop.encounterIntro.acknowledged = true;
  if (name.endsWith('Escape')) grantItem(run, 'escapeRope');
  if (name === 'fairy') grantItem(run, 'fairyInABottle');
  if (name === 'tax' || name === 'active') {
    const item = grantItem(run, 'taxEvasion');
    const used = dispatch(run, { type: 'ACTIVATE_ITEM', itemId: item.id });
    if (used.error) throw Error(used.error);
    run = used.state;
  }
  if (name === 'active') grantItem(run, 'hotIron');
  if (name === 'hunter' || name === 'captureLoss')
    for (const type of ['playbook', 'cherryBomb', 'escapeRope'] as const) grantItem(run, type);
  unlockFixtureShop(run);
  const settings = fixtureSettings('Equal boards');
  settings.seed = run.seed;
  settings.opponent.dice = [[]];
  settings.opponent.ranks = [6];
  settings.opponent.hands = ['sixes', 'ones'];
  settings.opponent.rerolls = 0;
  settings.opponent.score = loss ? '1000000' : '0';
  settings.human.rerolls = run.infernoRewards.upgrades.manualRerolls;
  const offer: RunBattleOffer = {
    kind,
    source: 'development',
    first: 'human',
    opponentName: 'Hunter',
    opponent: configuredBattle(settings).opponent,
    endZone: 1n,
  };
  return { run, offer, settings };
}

export const recoveryCases = [
  'allIn','allInMiss','doubleOrNothing','fullOfGrace',
  'stalemate',
  'human',
  'npc',
  'reroll',
  'hunterAP',
  'formation',
  'stand',
  'counter',
  'beforeFlurry',
  'afterFlurry',
  'pelt',
  'huge',
  'forged',
  'cloud',
  'replay',
  'settled',
] as const;
export type RecoveryCase = (typeof recoveryCases)[number];
export function recoveryFixture(name: IntegrationCase | RecoveryCase) {
  const fallback: IntegrationCase = name === 'pelt' ? 'hunter' : (cases.find((c) => c === name) ?? 'trial');
  const fixture = integrationFixture(fallback);
  const { run, offer } = fixture;
  if (name === 'allIn' || name === 'allInMiss' || name === 'doubleOrNothing' || name === 'fullOfGrace') {
    placeFlameInstance(run, name === 'allInMiss' ? 'allIn' : name, 100);
    unlockFixtureShop(run);
    offer.endZone = name === 'fullOfGrace' ? 6n : name === 'allInMiss' ? 1000000n : name === 'allIn' ? 1n : 5000n;
    offer.first = name === 'fullOfGrace' ? 'opponent' : 'human';
  }
  if (name === 'stalemate') {
    // The run exhausts its playable rows. The lone rival always refreshes at zero.
    for (const die of rosterDice(run)) for (const face of die.faces) face.rank = 6;
    const s = fixtureSettings('NPC guaranteed win');
    s.opponent.dice = [[['hollow', 1]]];
    s.opponent.hands = ['chance'];
    s.opponent.training = {};
    offer.endZone = 1000000n;
    offer.opponent = configuredBattle(s).opponent;
  }
  const npc =
    name === 'formation'
      ? 'Enforcer'
      : name === 'reroll'
        ? 'Police'
        : name === 'hunterAP' || name === 'npc'
          ? 'Hunter'
          : undefined;
  if (npc) {
    const s = authoredBattle(npc, npc === 'Enforcer' ? 10 : 3, run.seed);
    if (npc === 'Enforcer') s.opponent.ranks = [6, 6, 6, 6, 6];
    s.seed = run.seed;
    fixture.settings = s;
    offer.first = 'opponent';
    offer.opponentName = npc;
    offer.opponent = configuredBattle(s).opponent;
    offer.baseAP = s.baseAP;
    offer.endZone = 1000n;
  }
  if (['beforeFlurry', 'afterFlurry', 'human', 'stand', 'huge', 'counter', 'forged'].includes(name)) {
    run.battleUpgrades = { quicken: 5, flurry: true };
    offer.endZone = 10000n;
  }
  if (name === 'stand' || name === 'counter' || name === 'huge') {
    offer.first = 'opponent';
    offer.endZone = name === 'huge' ? 10n ** 410n : name === 'counter' ? 20n : 10000n;
    if (name === 'counter') {
      const s = fixture.settings;
      s.opponent.dice = [[], []];
      s.opponent.ranks = [6, 1];
      s.opponent.hands = ['ones', 'sixes'];
      offer.opponent = configuredBattle(s).opponent;
      run.battleUpgrades = { quicken: 0, flurry: false };
    }
    if (name === 'huge') {
      const d = rosterDice(run)[0];
      d.effects = [createDieEffect(d.id, 'kingpin', 100000), createDieEffect(d.id, 'jealous', 80)];
    }
    offer.opponent.initialScore = name === 'huge' ? 2n * offer.endZone : offer.endZone;
  }
  if (name === 'forged') {
    const inv = run.diceInventory;
    while (inv.roster.length < 7) {
      const id = inv.nextDieId++;
      inv.instances[id] = createCollectibleDie(id);
      inv.roster.push(id);
    }
    syncActiveDiceProjection(run);
    for (const d of rosterDice(run))
      d.effects = [createDieEffect(d.id, 'kingpin', 3), createDieEffect(d.id, 'vintage', 2)];
    const first = rosterDice(run)[0];
    first.effects = [createDieEffect(first.id, 'bootleg', 3)];
  }
  const controller = {
    profile: fixture.settings.combat?.character ?? ('Hunter' as const),
    tier: fixture.settings.combat?.tier ?? (1 as const),
    combat: fixture.settings.combat,
  };
  return { ...fixture, launch: { offer, controller, version: 3 } };
}
