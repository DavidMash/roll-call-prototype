import { legalHandCombinations } from '../../game/selection';
import { availableHandIds } from '../../game/hands';
import { canonicalPlayPreview } from '../../game/playPreview';
import { newRun, dispatch, availableShopStages, validateAction } from '../../game/engine';
import { guardianLaunch } from '../king';
import { TeamBattle } from '../../game/teamBattle';
import { openEncounter, acceptedBattleCommand, acknowledgeBattle } from '../../game/battlePersistence';
import { observeBattle } from '../../game/npcObservation';
import { planNpc } from '../../game/npcController';
import { battlePlays } from '../../game/battleAvailability';
import { handScore } from '../../game/scoring';
import { currentQuest, questCommand } from '../../game/quests';
import { merchantError } from '../../game/merchant';
import { roadside } from '../../game/roadside';
import { suggested } from '../campaign';
import { classifyForge, forgeCompatibilityError, previewForge } from '../../game/forge';
import type { Action, Resolution, ShopStage } from '../../game/types';

export const policies = ['train', 'save', 'dice', 'balanced', 'beginner'] as const;
export function journey(
  seed: string,
  revision: 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34,
  policy: (typeof policies)[number] | 'right',
  stop = 'study',
  shopping?: 'buy' | 'pass',
  until?: 'settlement' | 'merchant' | 'reward' | 'onroad' | 'taught' | 'second',
  study?: { observe: (state: Resolution['state']) => void; invest?: boolean },
) {
  let r = newRun(seed, undefined, { rulesRevision: revision }),
    s = r.state;
  const chunks = [r.ledgerChunk];
  const installs: {round:number;source?:string;phase:string;count:number}[] = [];
  const metrics = {
    installs,
    seed,
    revision,
    policy,
    clears: 0,
    busts: 0,
    earned: 0,
    spent: 0,
    temper: 0,
    used: 0,
    trained: 0,
    bought: 0,
    guardian: 0,
    won: 0,
    firstGold: -1,
    affordable: 0,
    gift: -1,
    smith: -1,
    pairs: [] as string[],
  };
  function save(next: Resolution) {
    if (next.error || next.state.phase === 'error')
      throw Error(s.round + ' ' + s.phase + ' ' + (next.error ?? 'engine error'));
    for (const item of next.state.itemInventory.slots) if(item && !s.itemInventory.slots.some(i=>i?.id===item.id)) {
      const source = s.phase === 'specialOffer' ? s.specialOffer?.reward?.source ?? 'special' :
        s.phase === 'merchant' ? 'merchant' : item.type === 'pelt' ? 'hunt' : 'stockpile';
      installs.push({round:next.state.round,source,phase:s.phase,
        count:next.state.itemInventory.slots.filter(Boolean).length});
    }
    r = next;
    s = next.state;
    chunks.push(next.ledgerChunk);
    study?.observe(s);
  }
  function act(a: Action) {
    const gold = s.gold,
      temp = s.temper;
    save(dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a));
    metrics.earned += Math.max(0, s.gold - gold);
    metrics.spent += Math.max(0, gold - s.gold);
    metrics.temper += Math.max(0, s.temper - temp);
    metrics.used += Math.max(0, temp - s.temper);
  }
  function stage(stage: ShopStage) {
    if (s.shop!.stage !== stage) act({ type: 'SET_SHOP_STAGE', stage });
  }
  let held = false;
  function trial() {
    const gold = s.gold,
      temp = s.temper;
    const launch = guardianLaunch(s);
    const { resolution, battle: b } = openEncounter(s, launch);
    save(resolution);
    metrics.guardian++;
    if(stop==='power' && s.battleJournal?.pending?.round===12){held=true;return}
    const won=()=>b.result?.outcome==='victory';
    for (let i = 0; i < 96 && !b.result; i++) {
      const board = b.inspect('human').board;
      const value = (p: ReturnType<typeof battlePlays>[number]) =>
        handScore(board.dice, p.hand, p.dieIds, board.handLevels[p.hand]).score;
      const humanMove = () => {
        if (board.boss?.type === 'warden' && board.boss.startingDieId === null)
          return { type: 'UNLOCK_WARDEN_DIE' as const, dieId: board.boss.encounterDieIds[0] };
        const play = battlePlays(board).sort((a, b) => Number(value(b) - value(a)))[0];
        if (play) return play;
        const die = board.dice.find(d => !validateAction(board, { type: 'MANUAL_REROLL', dieIds: [d.id] }));
        if (!die) throw Error('No supported policy action at Round ' + board.round);
        return { type: 'MANUAL_REROLL' as const, dieIds: [die.id] };
      };
      if (b instanceof TeamBattle) {
        if (b.active === 'human') b.human(b.ticket(), humanMove());
        else b.step();
        if(stop==='lastMove' && won()){held=true;return}
        save(acceptedBattleCommand(s,b,b.lastCommand!));
        continue;
      }
      const move = b.active === 'opponent' ? planNpc(observeBattle(b), launch.controller).action : humanMove();
      const cmd = b.command(move);
      const reply = b.submit(cmd);
      if (reply.error) throw Error(reply.error + ' ' + i + ' ' + JSON.stringify(move));
      if(stop==='lastMove' && won()){held=true;return}
      save(acceptedBattleCommand(s, b, cmd));
    }
    if (!b.result) throw Error('battle bound');
    if (b.result.outcome === 'victory') metrics.won++;
    if(stop==='won'&&b.result.outcome==='victory'){held=true;return}
    save(acknowledgeBattle(s, b.result.id));
    metrics.earned += Math.max(0, s.gold - gold);
    metrics.temper += Math.max(0, s.temper - temp);
  }
  const destination = stop.startsWith('leg-') ? Number(stop.slice(4)) : 0;
  for (let step = 0; step < (destination?320:190); step++) {
    if(held)break;
    if ((until==='settlement' && s.round===17 && s.phase==='roundSummary') ||
        (until === 'merchant' && s.phase === 'merchant') ||
        (until === 'reward' && s.phase === 'specialOffer' && s.specialOffer?.reward) ||
        (until === 'onroad' && s.round === 13 && s.phase === 'round') ||
        (until === 'taught' && s.round === 2 && s.phase === 'round') ||
        (until === 'second' && s.round === 7 && s.phase === 'round')) break;
    if (
      (stop === 'ordinary' && s.round === 10 && s.phase === 'shop') ||
      stop === 'fresh' ||
      s.phase === 'lost' ||
      s.round > (destination||(['third','later','power'].includes(stop) ? 12 : stop === 'ordinary' ? 10 : 9))
    )
      break;
    if (s.phase === 'roundSummary') {
      if (stop === 'third' && s.round === 12) break;
      metrics.clears = s.round;
      if ((stop === 'conquest' && s.round === 6) || (stop === 'receipt' && s.round === 1)) break;
    }
    if (s.phase === 'infernoVisit') {
      if (s.infernoVisit!.stage === 'intro' && stop === 'inferno') break;
      if (s.infernoVisit!.stage === 'invest') {
        metrics.gift = s.gold;
        if (stop === 'invest') break;
      }
    }
    if (s.phase === 'flameSelection' && stop === 'gift') break;
    if (s.phase === 'shop') {
      const shop = s.shop!;
      if (s.round === 3 && !s.bust && metrics.firstGold < 0) {
        metrics.firstGold = s.gold;
        metrics.affordable = shop.offers.filter((o) => o.price! <= s.gold).length;
      }
      if (s.round === 9 && !s.bust) {
        metrics.smith = s.temper;
        const dice = Object.values(s.diceInventory.instances);
        for (const [i, a] of dice.entries())
          for (const b of dice.slice(i + 1))
            if (!forgeCompatibilityError(a, b) && previewForge(a, b, revision).cost <= BigInt(s.temper))
              metrics.pairs.push(classifyForge(a, b));
        if (!destination && stop !== 'power' && stop !== 'third' && stop !== 'later' && stop !== 'full' && stop !== 'ordinary') break;
      }
      if (
        !s.bust &&
        ({ treasury:2,trainer: 1, visit: 2, dealer: 3, chapter: 5, opening: 6, before: 8 } as Record<string, number>)[
          stop
        ] === s.round
      )
        break;
      if (shopping && shop.road) {
        if (s.round % 6 === 5) trial();
        else act({type:'NEXT_ROUND'});
        continue;
      }
      if (shop.arrival) act({ type: 'ACK_CAMP', visitId: shop.visitId! });
      if (s.shop?.encounterIntro && !s.shop.encounterIntro.acknowledged && !s.bust)
        act({ type: 'CONTINUE_BOSS_INTRO' });
      if (shop.exitUnlocked === false) act({ type: 'UNLOCK_SHOP_EXIT' });
      if(destination===s.round+1&&!s.bust)break;
      if (stop === 'full' && s.round === 9) break;
      const stages = availableShopStages(s);
      if (study?.invest && !s.bust && stages.includes('flames')) {
        const ember = s.flameSlots.find(f => f?.stage === 'ember');
        if (ember && s.gold > 0) {
          stage('flames');
          const buy = { type: 'STOKE_FLAME', flameInstanceId: ember.instanceId,
            amount: Math.min(100 - ember.investedGold, s.gold) } as const;
          if (!validateAction(s, buy)) act(buy);
        }
      }
      if (
        !s.bust &&
        stages.includes('shop') &&
        (['dice', 'balanced'].includes(policy) || (policy === 'right' && s.round === 6))
      ) {
        stage('shop');
        const offer = [...s.shop!.offers]
          .sort((a, b) => a.price! - b.price!)
          .find((o) => !validateAction(s, { type: 'BUY_DIE', offerId: o.id }));
        if (offer) {
          act({ type: 'BUY_DIE', offerId: offer.id });
          metrics.bought++;
        }
      }
      if (!s.bust && stages.includes('train') && ['train', 'balanced', 'beginner'].includes(policy)) {
        stage('train');
        for (const hand of ['chance', 'sixes', 'pair', 'fives'] as const) {
          const a = { type: 'TRAIN_HAND', hand } as const;
          if (!validateAction(s, a)) {
            act(a);
            metrics.trained++;
            if (policy !== 'train' && policy !== 'balanced') break;
          }
        }
      }
      if (policy === 'right' && !s.bust && stages.includes('train')) {
        stage('train');
        const right = [
          'largeStraight',
          'fullHouse',
          'smallStraight',
          'threeKind',
          'fourKind',
          'pair',
          'fiveKind',
        ] as const;
        for (let n = 0; n < 50; n++) {
          const hand = right.reduce((x, y) => (s.handLevels[x] <= s.handLevels[y] ? x : y));
          const buy = { type: 'TRAIN_HAND', hand } as const;
          if ((shopping && s.round >= 12 && s.gold <= 50) || validateAction(s, buy)) break;
          act(buy);
          metrics.trained++;
        }
      }
      if (revision === 24) stage(stages.at(-1)!);
      if (stop === 'later' && s.round === 12 && !s.bust) break;
      if ((s.round + Number(!s.bust)) % 6 === 0 && !(shopping && roadside(s))) {
        trial();
        continue;
      }
      act({ type: s.bust ? 'RETRY_ROUND' : shop.kind === 'post_boss' ? 'NEXT_CHAPTER' : 'NEXT_ROUND' });
      continue;
    }
    const q = currentQuest(s);
    if (shopping && s.phase === 'merchant' && !s.merchant!.purchases && shopping === 'buy') {
      const v = s.merchant!;
      const offer = v.offers.find(o => !merchantError(s, {kind:'buy', offerId:o.id}));
      if (offer) {
        act({type:'MERCHANT',chapter:v.chapter,generation:v.generation,expectedActionId:s.nextActionId,
          decision:{kind:'buy',offerId:offer.id}});
        continue;
      }
    }
    if (shopping && s.phase === 'quest' && q) {
      if (q.lesson?.pending) { act(questCommand(q,'ACK_LESSON')); continue; }
      if (q.stage === 'settlement') {
        const review=q.collection?.review;
        const die=review?.dice.find(d=>!review.selected.includes(d.id));
        if(die && !review?.decision){act({...questCommand(q,'SELECT_SPECIMEN'),dieId:die.id});continue;}
        const confirm=questCommand(q,'REVIEW_HANDOVER');
        act(!validateAction(s,confirm)?confirm:questCommand(q,'SETTLE_QUEST'));
        continue;
      }
    }
    let a = suggested(s, !!shopping);
    if (s.phase === 'flameSelection' && policy === 'right') {
      const f = s.flameSelection!.offers.find((o) =>
        ['speedDemon', 'jumpStart', 'casual', 'highRoller', 'heavyHitters', 'hotStreak'].includes(o.flame),
      );
      if (f) a = { type: 'CHOOSE_FLAME', offerId: f.id };
    }
    if (s.phase === 'round') {
      if (policy === 'beginner') {
        const dice = legalHandCombinations(s, 'chance')[0];
        if (dice) a = { type: 'PLAY', hand: 'chance', dieIds: dice };
      } else if (s.round >= 7) {
        const best = availableHandIds(s)
          .flatMap((hand) => {
            const dieIds = legalHandCombinations(s, hand)[0];
            return dieIds ? [{ hand, dieIds, score: canonicalPlayPreview(s, hand, dieIds).score }] : [];
          })
          .sort((a, b) => Number(b.score - a.score))[0];
        if (best) {
          const weakest = s.dice.reduce((d, x) => (d.value < x.value ? d : x));
          a =
            s.manualRerollsRemaining && best.score * 15n < s.target && s.score + best.score < s.target
              ? { type: 'MANUAL_REROLL', dieIds: [weakest.id] }
              : { type: 'PLAY', hand: best.hand, dieIds: best.dieIds };
        }
      }
    }
    if (a.type === 'PLAY' && policy === 'right') a.decisionMs = 600;
    act(a);
  }
  metrics.busts = s.stats.busts.length;
  return { run: r, chunks, metrics: { ...metrics, hearts: s.lives, round: s.round, gold: s.gold } };
}
