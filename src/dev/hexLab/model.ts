import {
  type FixtureSettings,
  finishFixture,
  authoredBattle,
  configuredBattle,
  equipHuman,
} from '../battleFixtures';
import { signatureKing } from '../king';
import { CompetitiveBattle, type BattleAction } from '../../game/battle';
import { battlePlays, recoveryRoll } from '../../game/battleAvailability';
import { planNpc, type ControllerConfig } from '../../game/npcController';
import { observeBattle } from '../../game/npcObservation';
import { targetForRound } from '../../game/goals';
import { cards, signature, type Parts } from './catalog';
import type { SpecialDieType } from '../../game/types';
export const models = ['A', 'B', 'C', 'D', 'E', 'Greedy', 'Card', 'Recovery', 'Enforcer', 'Guardian'];
export const builds = [
  'basic',
  'balanced',
  'right',
  'forged',
  'charge',
  'sustained',
  'income',
  'archiveProxy',
];
export const funding = ['G0', 'G1', 'G2', 'G3', 'G4'];
export const defaults = {
  model: 'E',
  build: 'balanced',
  gold: 20,
  ch: 5,
  seed: 'coal',
  fund: 'G0',
  curse: 'greedy',
  card: 'crown',
};
export type Options = typeof defaults;
export function setup(o: Options) {
  const { model, seed, ch, build, fund } = o;
  const s: FixtureSettings = authoredBattle(model === 'Enforcer' ? 'Enforcer' : 'Police', ch, seed);
  s.seed = seed;
  s.first = 'human';
  s.referenceGoal = String(targetForRound(ch * 6 - 1));
  equipHuman(s, ['charge', 'sustained'].includes(build) ? 'balanced' : build);
  if (build === 'archiveProxy') {
    s.human.dice[0] = [['flywheel', 1]];
    s.human.training = {
      pair: 4,
      threeKind: 4,
      fourKind: 4,
      fullHouse: 4,
      smallStraight: 4,
      largeStraight: 4,
    };
  }
  if (build === 'charge') s.flames = [{ type: 'burnItDown', investment: 100 }];
  if (build === 'sustained') {
    s.lives = 1;
    s.previousCampPurchase = true;
    s.flames = [
      { type: 'epinephrine', investment: 100 },
      { type: 'punchCard', investment: 100 },
    ];
  }
  s.human.gold = o.gold;
  const focus = signature[o.curse as SpecialDieType] ?? 'echo';
  const roster: Record<string, string[]> = {
    B: ['echo', 'glass'],
    C: ['wild', 'ridge', 'glass', 'kiln', 'shell'],
    D: [focus, 'glass', 'ridge'],
    E: ['echo', 'glass', 'ridge'],
    Greedy: ['kiln', 'kiln'],
    Card: [o.card],
  };
  const custom = roster[model];
  if (custom) {
    const slots: Parts[] = custom.map((k) => cards[k].parts);
    while (slots.length < 5) slots.push([]);
    if (model === 'Card' && o.card === 'magnet') slots[1] = [['pandora', 1]];
    s.opponent.dice = slots;
    if (model === 'Card' && !s.opponent.hands.includes('chance')) s.opponent.hands.push('chance');
    s.opponent.gold = fund === 'G1' ? 5 : fund === 'G0' ? 20 : 0;
  }
  if (model === 'Recovery') finishFixture(s, 'recover');
  const config = configuredBattle(s);
  const combat = s.combat!;
  let controller: ControllerConfig = { profile: combat.character, tier: combat.tier, combat };
  if (model === 'Guardian') {
    const king = signatureKing(seed, ch, 'clockwork');
    config.opponent = king.opponent;
    config.baseAP!.opponent = king.ap;
    config.endZone = (config.referenceGoal * 33n + 99n) / 100n;
    controller = king.controller;
  }
  return { config, controller, proxy: !!custom && ['G2', 'G3', 'G4'].includes(fund) };
}
export class Duel {
  readonly b: CompetitiveBattle;
  readonly spec: ReturnType<typeof setup>;
  stolen = 0;
  returned = 0;
  constructor(readonly o: Options) {
    this.spec = setup(o);
    this.b = new CompetitiveBattle(this.spec.config);
  }
  choices() {
    const b = this.b;
    if (b.result) return [];
    if (b.active === 'opponent') return [planNpc(observeBattle(b), this.spec.controller).action];
    const h = b.inspect('human').board;
    if (b.status('human').stage === 'recovery') return [{ type: 'DECLINE_RECOVERY' } as const];
    const options = battlePlays(h)
      .map((p) => ({ p, v: b.preview('human', p.hand, p.dieIds, p.qualificationClaims).movement }))
      .sort((a, b) => Number(b.v - a.v));
    const actions: BattleAction[] = options.map((p) => p.p);
    if (h.chargeXMult > 1 && !h.chargeArmed && b.status('human').stage === 'play')
      actions.unshift({ type: 'TOGGLE_CHARGE' });
    if (!actions.length) {
      const dieIds: number[] = [];
      recoveryRoll(h, (i) => dieIds.push(i));
      actions.push({ type: 'MANUAL_REROLL', dieIds });
    }
    return actions;
  }
  // Isolated in-memory probe. No save/export or campaign launch. Bind only for
  // resolution, never for voluntary NPC purchases or human actions.
  outcome() {
    return this.b.result?.outcome;
  }
  step(action = this.choices()[0]) {
    const b = this.b,
      actor = b.active;
    if (b.result || !action) throw Error('Finished');
    const boards = b['participants']['boards'];
    const loan = this.spec.proxy && actor === 'opponent' && action.type !== 'FEED_FURNACE';
    const before = boards.opponent.gold;
    const budget = loan ? Math.min(boards.human.gold, this.o.fund === 'G4' ? 5 - this.stolen : Infinity) : 0;
    if (loan) boards.opponent.gold = budget;
    let paid = 0;
    try {
      const r = b.submit(b.command(action));
      if (r.error) throw Error(r.error);
      const bites = r.events
        .filter(
          (e) =>
            e.type === 'SPECIAL_DIE_EFFECT' &&
            e.dieType === 'greedy' &&
            e.effectCause === 'play' &&
            e.dieIds?.length,
        )
        .map((e) => ({ id: e.dieIds![0], amount: Number(e.amount) }));
      if (loan) {
        paid = bites.reduce((v, x) => v + x.amount, 0);
        if (!Number.isSafeInteger(paid) || paid < 0 || paid > budget) throw Error('Invalid debit');
        boards.human.gold -= paid;
        this.stolen += paid;
      }
      if (this.o.fund === 'G3' && this.outcome() === 'victory' && !this.returned) {
        this.returned = this.stolen;
        boards.human.gold += this.returned;
      }
      return { actor, action, events: r.events, paid, bites };
    } finally {
      if (loan) boards.opponent.gold += before - budget + paid;
    }
  }
}
