import { firewoodHistory } from './firewoodHistory';
import { decimalPips } from './scoring';
import { TREASURIES } from './treasuries';
import { kingdomInfo, KINGDOMS } from './kingdoms';
import { ITEMS } from './items';
import { FLAMES } from './flames';
import { HANDS } from './hands';
import { formatExactScore, formatPlayerNumber } from './copy';
import type { FlameOrigin, HandScoredEvent, RunHistoryV2Coverage, RunHistoryV2Event, XMultContribution } from './runHistoryV2';
import { chapterNumberForRound, chapterRoundForRound } from './chapters';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import { SPECIAL_DICE } from './specialDice';
import { formatEffectLevel } from './effectLevel';

const number = (value: number | bigint) => typeof value === 'bigint' ? formatExactScore(value) : formatPlayerNumber(value);
const signed = (value: number) => `${value < 0 ? '−' : '+'}${number(Math.abs(value))}`;
const chance = (basisPoints: number | undefined) => `${number((basisPoints ?? 0) / 100)}%`;
// A collectible ID is stable identity, not a Roster position.
const die = (id: number) => `Die ID ${id}`;
const scoredDie = (item: HandScoredEvent['scoringDice'][number]) => item.face === item.pips
  ? `${die(item.dieId)}=${number(item.pips)}`
  : `${die(item.dieId)} face ${number(item.face)} · ${number(item.pips)} Pips`;
const resolvedDie = (item: HandScoredEvent['resolvedDicePips'][number]) => {
  const amount = item.exactHalfPipsAfter !== undefined && item.exactHalfPipsBefore !== undefined
    ? decimalPips((BigInt(item.exactHalfPipsAfter) - BigInt(item.exactHalfPipsBefore)).toString()) : number(item.totalPips);
  return item.face.rank === item.totalPips ? `${die(item.dieId)}=${amount}`
    : `${die(item.dieId)} face ${number(item.face.rank)} · ${amount} Pips`;
};
const label = (value: string) => campHistoryText(value.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'))
  .replace(/\b\w/g, character => character.toUpperCase());
const specialDieLabel = (type: keyof typeof SPECIAL_DICE) => SPECIAL_DICE[type].name;

const originLabel: Record<FlameOrigin, string> = {
  ember: 'Ember', bonfire: 'Bonfire', charge: 'Charge', boss: 'Boss',
  special_offer: 'Special Offer', external: 'External',
};

function xMultLabel(contribution: XMultContribution): string {
  if (contribution.sourceId === 'charge') return `Charge ×${number(contribution.factor)}${contribution.chargeSources?.length
    ? ` [${contribution.chargeSources.map(source => `${FLAMES[source.flame].name}${source.instanceId === undefined ? '' : ` #${number(source.instanceId)}`} ×${number(source.factor)}`).join(', ')}]` : ''}`;
  const source = contribution.sourceId in FLAMES
    ? FLAMES[contribution.sourceId as keyof typeof FLAMES].name
    : label(String(contribution.sourceId));
  const location = originLabel[contribution.origin];
  return `${location} ${source} ×${number(contribution.factor)}`;
}

function scoreEquation(event: HandScoredEvent): string {
  const effectiveXMult = event.score.finalXMult * event.score.bossFactor;
  const factors = [`${event.score.exactHalfPips ? decimalPips(event.score.exactHalfPips) : number(event.score.finalPips)} Pips`, `${number(event.score.finalMult)} Mult`];
  if (effectiveXMult !== 1) factors.push(`${number(effectiveXMult)} XMult`);
  if ((event.score.infernoMultiplier ?? 1n) > 1n) factors.push(`${number(event.score.infernoMultiplier ?? 1n)} Inferno`);
  return `${factors.join(' × ')} = ${number(event.score.awarded)}`;
}

function sideEffectLabel(effect: HandScoredEvent['sideEffects'][number]): string {
  switch (effect.type) {
    case 'gold': return `${effect.dieId === undefined ? '' : `${die(effect.dieId)} `}${label(effect.source)} +${number(effect.amount)}G`;
    case 'gold_spent': return `${effect.dieId === undefined ? '' : `${die(effect.dieId)} `}${label(effect.source)} −${number(effect.amount)}G`;
    case 'double_time': return `${die(effect.dieId)} Double Time ${effect.succeeded ? 'succeeded' : 'failed'}`;
    case 'special_die': return `${die(effect.dieId)} ${specialDieLabel(effect.dieType)} ${effect.detail}`;
    case 'charge': return `Charge ${label(effect.operation)} ×${number(effect.before)}→×${number(effect.after)}`;
    case 'flame_activation': return `${originLabel[effect.origin]} ${FLAMES[effect.flame].name}${effect.factor === undefined ? '' : ` ×${number(effect.factor)}`}`;
    case 'free_play': return effect.pipsMultiplier === undefined
      ? `${die(effect.dieId)} Free Play event ${effect.rerollEventId}`
      : `${die(effect.dieId)} Curtain Call Free Play before Manual Reroll · ×${number(effect.pipsMultiplier)} die Pips`;
    case 'sustainable': return `${die(effect.dieId)} Sustainable preserved ${HANDS[effect.hand].name} (${number(effect.chargesRemaining)} left)`;
    case 'conjoined': return `${die(effect.dieId)} Conjoined duplicated itself for ${HANDS[effect.hand].name} Qualification and Scoring`;
    case 'boss_state': {
      if (effect.boss === 'caller' && effect.change === 'CALLER_CALLED' && effect.hand) return `Caller called ${HANDS[effect.hand].name}`;
      if (effect.boss === 'fly' && effect.state === 'target' && effect.hand) return `Fly moved to ${HANDS[effect.hand].name}`;
      if (effect.boss === 'fly' && effect.state === 'caught' && effect.hand) return `Fly caught on ${HANDS[effect.hand].name}`;
      if (effect.boss === 'pendulum' && effect.state?.startsWith('requested_')) return `Pendulum requested section: ${effect.state.slice(10).toUpperCase()}`;
      if (effect.boss === 'pendulum' && effect.state?.startsWith('remained_')) return `Pendulum ×0.5 · remained on ${effect.state.slice(9).toUpperCase()}`;
      return `${label(effect.boss)} ${label(effect.change)}`;
    }
  }
}

export function renderHandScoredV2(event: HandScoredEvent): string {
  const play = event.playSource === 'manual' ? 'PLAY' : 'FREE PLAY';
  const title = `${play} · ${HANDS[event.hand].name} Lv${number(event.level)}`;
  const meaningfulPips = event.pipsContributions.some(item => item.source !== 'die_base');
  const meaningfulMult = event.multContributions.some(item => item.source !== 'hand');
  const expanded = meaningfulPips || meaningfulMult || event.xMultContributions.length > 0 || event.sideEffects.length > 0;
  const resolvedDice = event.resolvedDicePips.map(resolvedDie);
  const unusualDice = event.resolvedDicePips.filter(item => item.face.rank !== item.totalPips).map(resolvedDie);
  if (!expanded) return `${title} · ${scoreEquation(event)}${unusualDice.length ? ` · Dice: ${unusualDice.join(', ')}` : ''}`;

  const dice = resolvedDice.length ? resolvedDice.join(', ') : event.scoringDice.map(scoredDie).join(', ');
  const pipsEffects = event.pipsContributions.filter(item => item.source !== 'die_base')
    .map(item => `${item.dieId === undefined ? '' : `${die(item.dieId)} `}${item.effectType === 'kingpin' ? 'Kingpin' : label(item.source)} +${item.exactHalfPips ? decimalPips(item.exactHalfPips) : number(item.amount)}`);
  const multEffects = event.multContributions.filter(item => item.source !== 'hand')
    .map(item => `${label(item.source)} ×${number(item.factor)}`);
  const xMultEffects = event.xMultContributions.map(xMultLabel);
  const other = event.sideEffects.map(sideEffectLabel);
  return [
    title,
    `Dice: ${dice}`,
    `Pips: ${event.score.exactHalfPips ? decimalPips(event.score.exactHalfPips) : number(event.score.finalPips)} from dice${pipsEffects.length ? ` [${pipsEffects.join(', ')}]` : ''}`,
    `Hand Mult: ${number(event.score.handMult)}${event.score.finalMult !== event.score.handMult ? ` → ${number(event.score.finalMult)}` : ''}${multEffects.length ? ` [${multEffects.join(', ')}]` : ''}`,
    `XMult: 1 → ${number(event.score.finalXMult * event.score.bossFactor)}${xMultEffects.length ? ` [${xMultEffects.join(', ')}]` : ''}`,
    `Score: ${scoreEquation(event)}`,
    ...(other.length ? [`Other: ${other.join(' · ')}`] : []),
  ].join('\n');
}

function campHistoryText(value: string): string {
  return value.replace(/\bfree shop rerolls\b/gi, 'free Dice offer refreshes')
    .replace(/\bFree Shop Reroll/g, 'Free Dice Offer Refresh')
    .replace(/\bdice[- ]offer rerolls\b/gi, 'Dice offer refreshes')
    .replace(/\bdice[- ]offer reroll/gi, 'Dice offer refresh')
    .replace(/\bin the Shop\b/gi, 'at Camp')
    .replace(/\bSHOP\b/g, 'CAMP').replace(/\bshop\b/gi, 'Camp');
}

export function renderRunHistoryV2Event(event: RunHistoryV2Event): string {
  switch (event.kind) {
    case 'contraband': return [event.operation==='repossession'?'ENFORCER':'POLICE',event.operation,
      ...(event.removed?.length?['Removed Dice '+event.removed.map(die).join(', ')]:[])].join(' · ');
    case 'battle_settled': {
      const {opponentName,kind,attempt,result,destination,goldChange,temperChange} = event.settlement;
      const loop = result.stalemate;
      return ['BATTLE',kind,opponentName,'attempt '+attempt,result.outcome,result.reason,
        ...(event.settlement.power ? ['POWER ×'+event.settlement.power.opponent,
          ...(event.settlement.power.ally ? ['Ally POWER ×'+event.settlement.power.ally] : [])] : []),
        ...(loop ? [loop.classification, loop.explanation, 'Turn '+result.turn, loop.actions+' actions',
          'Refreshes '+loop.refreshes.human+' vs '+loop.refreshes.opponent, 'Difference '+loop.differential] : []),
        result.humanScore+' vs '+result.opponentScore,result.livesBefore+' → '+result.livesAfter+' Lives',
        ...(event.settlement.hexerGold?.stolen ? [event.settlement.hexerGold.stolen+'G stolen',
          event.settlement.hexerGold.refund+'G returned'] : []),
        goldChange+'G',temperChange+'T',destination].join(' · ');
    }
    case 'chapter_inferno': return `Campfire · Chapter ${event.chapter} · ${event.step}${event.power === undefined ? '' : ' · ×'+event.power.toFixed(2)}`;
    case 'merchant_visit': return `MERCHANT · Chapter ${event.chapter} · ${event.operation}${event.price===undefined?'':' · '+event.price+'G'} · ${event.offers.map(o=>ITEMS[o.type].name+' '+o.price+'G'+(o.sold?' SOLD':'')).join(' / ')} · balance ${event.balance}G`;
    case 'run_started': return `RUN · ${event.seed} · schema ${event.schemaVersion} · ${event.ruleset} · starting wallet ${number(event.initialGold)}G / ${number(event.initialTemper ?? 0)}T`
      + (event.runMode === 'scenario' ? ` · SCENARIO ${event.scenarioName ?? event.scenarioId} (${event.scenarioId} v${event.scenarioVersion})` : '');
    case 'chapter_started': return event.kingdom ? `CHAPTER ${number(event.chapter)} · ${KINGDOMS[event.kingdom].name}${event.treasury ? ' · Treasury: ' + TREASURIES[event.treasury].name : ''} · Final Trial: ${kingdomInfo(event.kingdom,event.guardian?19:18).trialName}` : `CHAPTER ${number(event.chapter)} · ${event.miniBoss} / ${event.boss}`;
    case 'round_attempt_started': {
      const target = event.target as typeof event.target & { final?: number };
      return `ROUND ${number(event.round)} · Attempt ${number(event.attempt)} · Goal ${number(target.finalGoal ?? target.final ?? 0)}${event.treasury ? ` · TREASURY · ${TREASURIES[event.treasury].name}` : event.kingdom ? ` · FINAL TRIAL · ${kingdomInfo(event.kingdom,event.guardian?19:18).trialName}` : event.boss ? ` · ${event.boss}` : ''}`;
    }
    case 'hand_scored': return renderHandScoredV2(event);
    case 'special_die_activated': return `SPECIAL DIE · ${specialDieLabel(event.dieType)} Lv${number(event.level)} · ${die(event.dieId)} · ${campHistoryText(event.detail)}`;
    case 'fetch_target_changed': {
      const target = event.target ? `Die ID ${number(event.target.dieId)} · face ${number(event.target.physicalFace)}` : 'no target';
      if (!event.previous) return `FETCH TARGET · ${target}`;
      return `FETCH RETARGET · ${event.reason} · Die ID ${number(event.previous.dieId)} face ${number(event.previous.physicalFace)} → ${target}`;
    }
    case 'inferno_reward_offered': return `INFERNO REWARD · OFFERED · ${event.offers.map(offer => `${offer.id} / ${campHistoryText(offer.name)} / ${offer.category} / ${offer.rarity}${offer.recycled ? ' / recycled' : ''}`).join('; ')}`;
    case 'inferno_reward_claimed': return `INFERNO REWARD · CLAIMED · ${event.offerId} / ${campHistoryText(event.name)} / ${event.category} / ${event.rarity} · ${campHistoryText(event.effect)}${event.recycled ? ' · recycled' : ''}`;
    case 'roll_batch': return `ROLL · ${event.reason} · ${event.results.map(result => `${die(result.dieId)} ${number(result.beforeFace)}→${number(result.afterFace)}`).join(' · ')}`;
    case 'shop_visit_started': return `CAMP VISIT ${number(event.shopVisitId)} · ${event.reason} · ${label(event.initialStage)}`;
    case 'shop_stage_changed': return `CAMP ${number(event.shopVisitId)} · ${label(event.from)} → ${label(event.to)}`;
    case 'temper_changed': return `TEMPER · ${event.operation.toUpperCase()} · ${event.source === 'fusion' ? 'Forge' : label(event.source)} ${event.operation === 'earned' ? '+' : '−'}${number(event.amount)}T · balance ${number(event.balance)}T`;
    case 'training_session_started': return `TRAINING SESSION · Camp ${number(event.shopVisitId)} · Left baseline ${number(event.leftBaseline)} · Right baseline ${number(event.rightBaseline)}`;
    case 'team_training_applied': return `TEAM TRAINING · Offer ${number(event.offerId)} · all hands +1`;
    case 'shop_visit_completed': return `CAMP ${number(event.shopVisitId)} COMPLETE · ${label(event.progression)}`;
    case 'shop_offers_presented': return `OFFERS · ${event.itemReward ? `${label(event.itemReward.source)} · choose ${number(event.itemReward.allowance)}` : label(event.pool)}${event.shopVisitId === undefined ? '' : ` · Camp ${number(event.shopVisitId)}`}`
      + `${event.repetition ? ` · Screen ${number(event.repetition.screenOrdinal)} · relaxed U${number(event.repetition.relaxed.unselected.length)}/A${number(event.repetition.relaxed.accepted.length)}` : ''}`
      + ` · ${event.offers.map(offer => `${offer.identity ?? offer.contentId} [${offer.rarity}]`).join(', ')}`;
    case 'shop_transaction': {
      const transaction = event.transaction;
      if (transaction.type === 'round_payout' && transaction.treasury) {
        const t = transaction.treasury;
        return TREASURIES[t.trial.id].name + ' · On completion +' + t.guaranteedGold + ' Gold, +' + t.guaranteedTemper +
          ' Temper' + (t.bonusGold || t.bonusTemper ? ' · Bonus +' + t.bonusGold + ' Gold, +' + t.bonusTemper + ' Temper' : '') + ' · Round payout ' + transaction.total + ' Gold';
      }
      if (transaction.type === 'gold_earned' && transaction.source === 'treasury')
        return 'Treasury · +' + transaction.amount + ' Gold earned';
      if (transaction.type === 'gold_earned' && transaction.itemSale) {
        const sale = transaction.itemSale;
        const incoming = sale.incoming ? ` · took ${ITEMS[sale.incoming.itemType].name} #${number(sale.incoming.itemId)}` : '';
        return `${sale.soldIncoming ? 'INCOMING PELT SALE' : 'ITEM SALE'} · ${ITEMS[sale.itemType].name} #${number(sale.itemId)} · ${label(sale.rarity)} · +${number(transaction.amount)}G${incoming}`;
      }
      switch (transaction.type) {
        case 'dice_purchased': return `DICE PURCHASE · offer ${number(transaction.offerId)} · Die ID ${number(transaction.dieId)} ${specialDieLabel(transaction.dieType)} Lv${number(transaction.level)} · ${number(transaction.pricePaid)}G · ${label(transaction.destination.area)} ${number(transaction.destination.index + 1)}`;
        case 'dice_sold': {
          const liability = transaction.cursedLiability ?? Math.max(0,
            transaction.componentSalvage + transaction.complexityPremium + transaction.vintageAppreciation - transaction.proceeds);
          const disposition = transaction.proceeds > 0 ? `received ${number(transaction.proceeds)}G`
            : transaction.proceeds < 0 ? `paid ${number(-transaction.proceeds)}G` : 'no Gold exchanged';
          const reconciliation = `${signed(transaction.componentSalvage)} components ${signed(transaction.complexityPremium)} complexity `
            + `${signed(transaction.vintageAppreciation)} Vintage ${transaction.blackMarketAppreciation ? signed(transaction.blackMarketAppreciation) + ' Black Market ' : ''}${signed(-liability)} Cursed liability = ${signed(transaction.proceeds)}G`;
          return `DICE ${transaction.proceeds < 0 ? 'REMOVAL' : 'SALE'} · Die ID ${number(transaction.dieId)} ${transaction.effects.map(effect => `${specialDieLabel(effect.type)} Lv${number(effect.level)}`).join(' + ') || 'Normal'} · ${disposition} (${reconciliation}) · ${label(transaction.source.area)} ${number(transaction.source.index + 1)}`;
        }
        case 'dice_moved': return `DICE MOVE · ${label(transaction.source.area)} ${number(transaction.source.index + 1)} → ${label(transaction.destination.area)} ${number(transaction.destination.index + 1)} · source #${number(transaction.sourceDieId)}${transaction.destinationDieId === null ? '' : ` · destination #${number(transaction.destinationDieId)}`}`;
        case 'dice_fused': {
          let costAudit = `${transaction.temperCost}T transaction cost`;
          if (transaction.normalCost !== undefined && transaction.combinedHollowLevel !== undefined
            && transaction.discountDivisor !== undefined && transaction.rounding !== undefined) {
            const rounding = transaction.rounding;
            costAudit = `ordinary cost ${transaction.normalCost}T · Hollow ${number(transaction.combinedHollowLevel)} discount ÷${transaction.discountDivisor}`
              + ` · ${rounding.mode}(${rounding.numerator}/${rounding.denominator})=${rounding.roundedCost}T`
              + ` · actual spend ${transaction.temperCost}T`;
          }
          return `DICE FORGE · ingredients #${number(transaction.ingredientIds[0])} + #${number(transaction.ingredientIds[1])} → result #${number(transaction.resultId)} · ${transaction.effects.map(effect => `${specialDieLabel(effect.type)}${effect.level > 1 ? ` ${formatEffectLevel(effect.level)}` : ''}`).join(' + ')} · undiscounted Forge rating ${transaction.forgeRating} · ${costAudit} · ${label(transaction.destination.area)} ${number(transaction.destination.index + 1)}`;
        }
        case 'dice_offers_rerolled': return `DICE OFFERS REFRESHED · ${number(transaction.cost)}G · ${transaction.oldOfferIds.join(',')} → ${transaction.newOfferIds.join(',')} · refresh ${number(transaction.rerollCount)}`;
        case 'item_reward_completed': return `${transaction.source === 'quest' ? 'QUEST REWARD' : 'SPECIAL OFFER'} COMPLETE · Screen ${number(transaction.screenOrdinal)} · ${number(transaction.claimedOfferIds.length)} taken`
          + (transaction.reason === 'skipped' ? ' · remaining selections skipped' : '');
        case 'special_offer_selected': return `${transaction.source === 'quest' ? 'QUEST REWARD' : 'SPECIAL OFFER'} ACCEPTED · Screen ${number(transaction.screenOrdinal)} · ${transaction.identity} [${transaction.rarity}]`;
        default: return `CAMP · ${transaction.type} · ${'amount' in transaction ? number(transaction.amount) : ''}`.trim();
      }
    }
    case 'flame_changed': return `FLAME · ${event.change.type}${'flame' in event.change ? ` · ${FLAMES[event.change.flame].name}` : ''}`;
    case 'flame_runtime_changed': return event.change === 'sequence_stage'
      ? `FLAME · ${FLAMES[event.flame].name} · ${String(event.from).toUpperCase()} → ${String(event.to).toUpperCase()} · ${label(event.reason)}`
      : `FLAME · ${FLAMES[event.flame].name} · streak reset${event.hand ? ` by ${HANDS[event.hand].name}` : ''}`;
    case 'flame_sequence': {
      if (event.resetReason) return `FLAME · ${FLAMES[event.flame].name} · sequence reset after scorecard refresh`;
      if (!event.advanced || !event.playedHand) return '';
      return `FLAME · ${FLAMES[event.flame].name} · ${HANDS[event.playedHand].name}${event.factorApplied ? ` ×${number(event.factorApplied)}` : ''}${event.completed ? ' · COMPLETE' : event.newRequiredHand ? ` · next ${HANDS[event.newRequiredHand].name}` : ''}`;
    }
    case 'flame_action': {
      const action = event.action;
      if (action.type === 'burn_it_down') return `FLAME ACTION · Burn It Down · sacrificed ${number(action.scoreSacrificed)} / ${number(action.target)} · Charge ×${number(action.chargeRequested)}`;
      if (action.type === 'grease_the_engine') return `FLAME ACTION · Grease the Engine · ${number(action.cost)}G · Charge ×${number(action.chargeRequested)}`;
      if (action.type === 'grease_invested') return `FLAME${action.source === 'on_command' ? ' ACTION' : ''} · Grease the Engine · Gold spent ${number(action.amount)}G${action.source === 'greedy_shared_spend' ? ' by Greedy' : ''} · activation multiplier ×${number(action.chargeRequested)} · Charge ×${number(action.chargeBefore)} → ×${number(action.chargeAfter)} · ${action.armed ? 'ARMED' : 'not armed'}`;
      if (action.type === 'lightning_strike') return `FLAME ACTION · Lightning Strike · ${number(action.hitDieIds.length)}/${number(action.predictions.length)} correct · ${action.hit ? `Charge ×${number(action.chargeBefore)} → ×${number(action.chargeAfter)} · requested ×${number(action.combinedFactorRequested)}` : 'MISS · no Charge'}`;
      if (action.type === 'hot_potato_play') return `FLAME · Hot Potato Clock · ${die(action.targetBefore)} ${action.played ? 'Played; streak reset' : `avoided; streak ${number(action.streak)}`} · Charge ×${number(action.chargeRequested)}${action.targetAfter === null ? '' : ` · moved to ${die(action.targetAfter)}`}`;
      if (action.type === 'dare_activated') return `FLAME ACTION · Dare Devil · Dare ${number(action.dareCount)} · next Ultimate ×${number(action.storedFactor)} · Rolled ${action.dieIds.map(die).join(', ')}`;
      if (action.type === 'dare_payoff') return `FLAME · Dare Devil payoff · ${HANDS[action.hand].name} ×${number(action.factor)} · ${number(action.dareCount)} Dare${action.dareCount === 1 ? '' : 's'} consumed`;
      if (action.type === 'bribery_invested') return `FLAME ACTION · Bribery · 1G invested · ${number(action.pendingGold)}G pending at ×${number(action.pendingFactor)}`;
      if (action.type === 'bribery_consumed') return `FLAME · Bribery payoff · ${HANDS[action.hand].name} ×${number(action.factor)} · ${number(action.pendingGold)}G consumed`;
      return `FLAME · Bribery reset · ${number(action.spentGold)}G invested · ${number(action.pendingGold)}G pending`;
    }
    case 'score_package_completed': return `SCORE PACKAGE · ${HANDS[event.hand].name} · ${number(event.score)} Score`;
    case 'score_package_removed': return `${event.reason === 'double_or_nothing' ? 'DOUBLE OR NOTHING' : 'ALL IN FAILED'} · −${number(event.amount)} Score`;
    case 'double_or_nothing': {
      if (event.phase === 'offered') return `DOUBLE OR NOTHING · ${HANDS[event.hand].name} · ${number(event.packageScore)} Score offered at ×${number(event.factor)}`;
      if (event.phase === 'accepted') return `DOUBLE OR NOTHING · ${HANDS[event.hand].name} · −${number(event.scoreRemoved ?? event.packageScore)} Score · wager active`;
      if (event.phase === 'redeemed') return `DOUBLE OR NOTHING · ${HANDS[event.hand].name} replayed · ×${number(event.factor)}`;
      return `DOUBLE OR NOTHING · ${HANDS[event.hand].name} · ${event.phase.toUpperCase()}`;
    }
    case 'all_in': return event.phase === 'armed'
      ? `ALL IN · armed at ×${number(event.factor)}`
      : event.phase === 'disarmed' ? 'ALL IN · disarmed'
      : event.success
        ? `ALL IN · ${event.hand ? HANDS[event.hand].name : 'manual Play'} · ×${number(event.factor)} · Round cleared`
        : `ALL IN FAILED · ${event.hand ? HANDS[event.hand].name : 'manual Play'} · −${number(event.scoreRemoved ?? 0n)} Score`;
    case 'charge_changed': return `CHARGE · ${event.operation} · ×${number(event.before)}→×${number(event.after)}`;
    case 'flame_charge_generated': return '';
    case 'engulfment_attempted': return `ENGULFMENT · Camp ${number(event.shopVisitId)} · ${event.success ? 'SUCCESS' : 'OFFERING REJECTED'}`
      + ` · selected Flames ${event.selectedInstanceIds.join(', ') || 'none'} · joint power ×${number(event.selectedEffectivePower)}`
      + ` · earned factor ×${number(event.earnedInfernoFactor)} · Inferno ×${number(event.infernoMultiplierBefore)} → ×${number(event.infernoMultiplierAfter)}`;
    case 'inferno_evaluated': return `INFERNO EVALUATION · ${event.evaluation.success ? 'READY' : 'NOT YET'} · effective ×${number(event.evaluation.effectiveValue)}${event.evaluation.flameInterest < 0 ? " + Die · Tier " + event.evaluation.tier : " / ×" + number(event.evaluation.threshold)} · meter ${number((event.evaluation.previousReadiness ?? 0) * 100)}% → ${number(event.evaluation.readiness * 100)}% · ${event.evaluation.flames.length} Flame${event.evaluation.flames.length === 1 ? '' : 's'}`;
    case 'inferno_suspension_changed': return `INFERNO · ${event.suspended ? 'SUSPENDED' : 'REACTIVATED'} · ${event.reason}`;
    case 'boss_state_changed': {
      const name = (legacy: string) => event.treasury ? TREASURIES[event.treasury].name : event.kingdom
        ? `FINAL TRIAL · ${kingdomInfo(event.kingdom,event.guardian?19:18).trialName}` : `BOSS · ${legacy}`;
      if (event.boss === 'warden' && event.change === 'warden_release') {
        const die = event.dieIds[0] === undefined ? 'unknown die' : `die ${event.dieIds[0]}`;
        if (event.state === 'initial') return `${name('Warden')} initial ${die} active`;
        if (event.hand) return `${name('Warden')} released ${die} after ${HANDS[event.hand].name} · ${number(event.amount ?? 0)} active`;
        return `${name('Warden')} released ${die}`;
      }
      if (event.boss === 'caller' && event.change === 'called' && event.hand) return `${name('Caller')} called ${HANDS[event.hand].name}`;
      if (event.boss === 'fly' && event.change === 'target' && event.hand) return `${name('Fly')} moved to ${HANDS[event.hand].name}`;
      if (event.boss === 'fly' && event.change === 'caught' && event.hand) return `${name('Fly')} caught on ${HANDS[event.hand].name}`;
      if (event.boss === 'pendulum' && event.change === 'requested' && event.state?.startsWith('requested_'))
        return `${name('Pendulum')} requested section: ${event.state.slice(10).toUpperCase()}`;
      if (event.boss === 'pendulum' && event.change === 'remained' && event.state?.startsWith('remained_'))
        return `${name('Pendulum')} ×0.5 · remained on ${event.state.slice(9).toUpperCase()}`;
      const details = [label(event.change)];
      if (event.kingdom && event.hand) details.push(HANDS[event.hand].name);
      if (event.kingdom && event.dieIds.length) details.push(event.dieIds.map(id => `Die ID ${id}`).join(', '));
      return `${name(label(event.boss))} · ${details.join(' · ')}`;
    }
    case 'ultimate_targets_changed': return `ULTIMATE TARGETS · ${event.targets.map(hand => HANDS[hand].name).join(', ')}`;
    case 'bench_warmer_target_changed': return `BENCH WARMER · ${HANDS[event.target].name}`;
    case 'scorecard_refreshed': return 'SCORECARD · refreshed';
    case 'round_attempt_finished': return `${event.treasury ? TREASURIES[event.treasury].name + ' · ' : event.kingdom && event.outcome === 'cleared' ? `KINGDOM CONQUERED · ${KINGDOMS[event.kingdom].name} · ` : ''}${event.outcome === 'cleared' ? 'CLEAR' : 'BUST'} · ${number(event.score)} / ${number(event.target)}`;
    case 'quest_lifecycle': {
      const parts = ['QUEST', 'The ' + label(event.character), label(event.stage)];
      if (event.offer) parts.push(event.offer.objective, 'rewardBasis' in event.offer ? 'Rewards depend on Pelts delivered' : 'Choose ' + event.offer.allowance + ' of 3 Items');
      if (event.stage === 'active') {
        for (const [id, count] of Object.entries(event.progress)) parts.push(label(id) + ' ' + number(count));
      }
      if (event.collection) {
        const {required, owned, delivered} = event.collection;
        parts.push(event.stage === 'refused' ? `Kept ${number(owned)} levels` : owned === 0 ? 'No specimens found'
          : `${delivered >= required ? 'Complete' : 'Partial'} handover · ${number(delivered)}/${number(required)} levels`);
      }
      if (event.issuedDice) parts.push('Issued Dice ' + event.issuedDice.map(die).join(', '));
      if (event.surrenderedDice?.length) parts.push('Handed over ' + event.surrenderedDice.map(die).join(', '));
      if (event.failure) parts.push(event.failure);
      if (event.gold) parts.push('+' + number(event.gold) + ' Gold');
      if (event.hunt?.type === 'capture') parts.push('Captured PREY · ' + HANDS[event.hunt.hand].name);
      if (event.hunt?.type === 'decision') parts.push('Incoming Pelt · ' + ({sell:'sold',leave:'left',replace:'taken'}[event.hunt.decision]));
      if (event.hunt?.type === 'delivery') parts.push('Delivered ' + event.hunt.itemIds.length + ' Pelts');
      return parts.join(' · ');
    }
    case 'hexer_lifecycle': {
      const item = event.event;
      if (item.kind === 'activated') return `HEXER · ACTIVATED · cooldown ${number(item.cooldownBefore ?? 0)}→${number(item.cooldownAfter ?? 0)} · Curse bag ${item.bagAfter?.map(specialDieLabel).join(' → ') ?? 'empty'}`;
      if (item.kind === 'cooldown_advanced') return `HEXER · COOLDOWN · ${number(item.cooldownBefore ?? 0)}→${number(item.cooldownAfter ?? 0)} · ${label(item.reason ?? 'protected_round')} · committed Plays ${number(item.committedHandPlayCount ?? 0)}`;
      if (item.kind === 'check') return `HEXER · ELIGIBLE CHECK · base ${chance(item.baseChanceBps)} + performance ${chance(item.performanceBonusBps)} (${number(item.committedHandPlayCount ?? 0)} committed Plays) = ${chance(item.finalChanceBps)} · RNG ${number((item.rngOutcome ?? 0) * 100)}% · ${item.success ? 'HIT' : 'MISS'} · accumulated base → ${chance(item.accumulatedBaseChanceAfter)}`;
      if (item.kind === 'deferred') return `HEXER · DEFERRED · ${label(item.reason ?? 'unknown')} · base ${chance(item.baseChanceBps)} + performance ${chance(item.performanceBonusBps)} = ${chance(item.finalChanceBps)} · committed Plays ${number(item.committedHandPlayCount ?? 0)}`;
      const displaced = item.displacedDieId === undefined ? ''
        : ` · displaced ${die(item.displacedDieId)} to ${item.displacedDestination ? `${label(item.displacedDestination.area)} ${number(item.displacedDestination.index + 1)}` : 'unknown destination'}`;
      const bagRefill = item.bagRefilledAfterDraw ? ' · Curse bag reshuffled after draw'
        : item.bagRefilledBeforeDraw ? ' · Curse bag reshuffled before draw' : '';
      const context = item.chapter ? `CHARACTER · CHAPTER ${number(item.chapter)} · ` : '';
      const cooldown = item.chapter ? '' : ` · cooldown reset ${number(item.cooldownBefore ?? 0)}→${number(item.cooldownAfter ?? 0)}`;
      return `${context}HEXER · ${item.kind.toUpperCase()} · ${item.curse ? specialDieLabel(item.curse) : 'unknown Curse'} Lv${number(item.resultingLevel ?? 0)} · affected ${die(item.dieId ?? item.targetDieId ?? -1)}${displaced}${cooldown} · bag ${item.bagBefore?.map(specialDieLabel).join(' → ') ?? 'empty'} → ${item.bagAfter?.map(specialDieLabel).join(' → ') ?? 'empty'}${bagRefill}`;
    }
    case 'item_lifecycle': {
      const target = event.target ? ` · target ${event.target.kind}:${event.target.kind === 'hand' ? event.target.hand
        : event.target.kind === 'die' ? event.target.dieId : event.target.flameInstanceId}` : '';
      const details = event.details ? ` · ${Object.entries(event.details).map(([key, value]) => `${key}=${String(value)}`).join(' · ')}` : '';
      return `ITEM · ${event.itemType} #${number(event.itemId)} · ${event.transition.toUpperCase()}${target}${details}`;
    }
    case 'item_inventory_changed': return `ITEM INVENTORY · ${event.change.toUpperCase()} · ${number(event.beforeCapacity)}→${number(event.afterCapacity)} slots · ${label(event.source)}`;
    case 'checkpoint_restored': {
      const retainedSideEffects = event.retainedHandSideEffects?.reduce((sum, item) => sum + item.sideEffects.length, 0) ?? 0;
      const retainedCarePackage = event.retainedCarePackageSpends?.reduce((sum, item) => sum + item.charges, 0) ?? 0;
      return `RESTORE · ${event.reason} · timeline ${event.fromTimelineId}→${event.toTimelineId}`
        + `${event.preservedState === 'current_build' ? ' · current build/wallet preserved' : event.preservedState === 'chapter_opening' ? ' · Chapter opening restored' : ''}`
        + `${retainedSideEffects ? ` · ${number(retainedSideEffects)} retained Hand side effect${retainedSideEffects === 1 ? '' : 's'}` : ''}`
        + `${retainedCarePackage ? ` · ${number(retainedCarePackage)} retained Care Package spend${retainedCarePackage === 1 ? '' : 's'}` : ''}`;
    }
    case 'run_finished': return `RUN ${event.outcome.toUpperCase()} · Round ${number(event.finalRound)} · ${number(event.score)} / ${number(event.target)}`;
    case 'error': return `ERROR · ${campHistoryText(event.detail)}`;
    case 'map_transition': return `MAP · ${campHistoryText(event.fromNode ?? 'start')} → ${campHistoryText(event.toNode)}`;
  }
}

export function renderRunHistoryV2(events: readonly RunHistoryV2Event[]): string {
  return events.map(renderRunHistoryV2Event).filter(Boolean).join('\n');
}

export function renderGroupedRunHistoryV2(events: readonly RunHistoryV2Event[], coverage?: RunHistoryV2Coverage): string {
  const classification = classifyRunHistoryV2Timelines(events, coverage);
  const lines: string[] = [];
  let group = '';
  for (const event of firewoodHistory(events).events) {
    const nextGroup = `${event.round}:${event.attempt}`;
    if (nextGroup !== group) {
      group = nextGroup;
      lines.push('', `CHAPTER ${chapterNumberForRound(event.round)} · ROUND ${event.round} (LOCAL ${chapterRoundForRound(event.round)}) · ATTEMPT ${event.attempt}`);
    }
    const rendered = renderRunHistoryV2Event(event);
    if (!rendered) continue;
    const status = classification.status(event);
    const retainedBy = classification.retainedBy(event);
    lines.push(status === 'canonical' ? rendered
      : status === 'retained' ? `[PRESERVED THROUGH ${label(retainedBy ?? 'rollback')} · TIMELINE ${event.timelineId}] ${rendered}`
      : status === 'abandoned' ? `[ROLLED BACK · TIMELINE ${event.timelineId}] ${rendered}`
      : `[PARTIAL / UNKNOWN · TIMELINE ${event.timelineId}] ${rendered}`);
  }
  return lines.join('\n').trim();
}
