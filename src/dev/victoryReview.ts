import { dungeonReview } from './dungeonReview';
import { journey } from './camp/journey';
import { pocketReview } from './pocketReview';
import { guardianLaunch } from './king';
import { openEncounter, acceptedBattleCommand, acknowledgeBattle } from '../game/battlePersistence';
import { chunkForResolution } from '../game/ledger';
import { captureChapter } from '../game/chapterRewind';
import { visitorRetry } from './visitorRetry';
import { revengeReview } from './revengeReview';
import { currentQuest, questCommand } from '../game/quests';
import { dispatch } from '../game/engine';
import { streetLaunch } from './alliedTrial';
import { TeamBattle } from '../game/teamBattle';
import { battlePlays } from '../game/battleAvailability';
import { observeBattle } from '../game/npcObservation';
import { planNpc } from '../game/npcController';
import { placeFlameInstance } from '../game/flames';
import { exactInferno } from '../game/scoreMath';
import { HANDS } from '../game/hands';
import type { Action } from '../game/types';
import { appendEvidenceRound } from './evidenceRound';

export function controlled(key: string, parkRoad = false, revision:30|34=30) {
  if (key === 'ally' || key === 'extreme') return pocketReview('ally', 30);
  if (key === 'retry') return visitorRetry(30);
  let s = revengeReview(
    'greedy',
    key === 'hexer' ? 'guaranteed' : key === 'enforcer' ? 'collision' : 'first',false,80,'',revision,
  );
  function act(a: Action) {
    const r = dispatch(s, a);
    if (r.error) throw Error(r.error);
    s = r.state;
  }
  act(questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  if (s.shop!.arrival) act({ type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  if (s.shop!.encounterIntro && !s.shop!.encounterIntro.acknowledged) act({ type: 'CONTINUE_BOSS_INTRO' });
  if (!s.shop!.exitUnlocked) act({ type: 'UNLOCK_SHOP_EXIT' });
  for (const h of Object.keys(HANDS)) s.handLevels[h] = 85;
  if (key === 'police') {
    const stop = {
      at: 'map',
      kind: 'additional',
      round: 30,
      source: 'police',
      initiative: 'policeAttack',
    } as const;
    s.shop!.road = 'police';
    s.routing = { stops: [stop], gate: { parent: 'shop', stop, stage: 'ready', token: s.nextActionId } };
  }
  if (['police', 'hexer', 'enforcer'].includes(key)) {
    if (key !== 'police') act({ type: 'NEXT_ROUND' });
    if (parkRoad) return s;
    const launch = streetLaunch(s);
    const b = openEncounter(s, launch).battle;
    for (let i = 0; i < 64 && !b.result; i++) {
      if (b.active === 'human') {
        const h = b.inspect('human').board;
        const a = battlePlays(h).sort(
          (a, c) => Number(c.hand === 'chance') - Number(a.hand === 'chance'),
        )[0] ?? { type: 'MANUAL_REROLL' as const, dieIds: [h.dice[0].id] };
        if (b instanceof TeamBattle) b.human(b.ticket(), a);
        else b.submit(b.command(a));
      } else if (b instanceof TeamBattle) b.step();
      else b.submit(b.command(planNpc(observeBattle(b), launch.controller).action));
      acceptedBattleCommand(s, b, b.lastCommand!);
    }
    if (b.result?.outcome !== 'victory') throw Error('Roadside fixture failed');
    acknowledgeBattle(s, b.result.id);
  }
  return s;
}

export function victoryReview(key: string, level = 1, revision:30|34=30) {
  if (key === 'dungeon' || key === 'dungeon-old' || key === 'dungeon-special')
    return launch(dungeonReview(5,key==='dungeon-old'?30:31,key==='dungeon-special'));
  if (['impact-police','impact-enforcer','impact-hexer','impact-ally','impact-solo'].includes(key)) {
    const id = key.slice(7);
    const s = controlled(id,true);
    for(const h of Object.keys(HANDS)) s.handLevels[h] = 85;
    s.infernoMultiplier = 10000n;
    const chunk = chunkForResolution(s,null,null,0);
    const run = openEncounter(s,id === 'ally' || id === 'solo' ? guardianLaunch(s) : streetLaunch(s)).resolution;
    return {run,chunks:[chunk,run.ledgerChunk]};
  }
  if (
    ['first', 'old', 'restored', 'inferno', 'guardian', 'acknowledged'].includes(key) ||
    key.startsWith('badges')
  )
    return journey('clock-22', key === 'old' ? 29 : 30, 'balanced', key === 'restored' ? 'won' : 'lastMove');
  const s = controlled(key,false,revision);
  for (const h of Object.keys(HANDS)) s.handLevels[h] = 85;
  delete s.chapterOpening;
  captureChapter(s, 5);
  if (['middle', 'severe', 'infernal', 'engulf', 'extreme'].includes(key)) {
    const flame = placeFlameInstance(s, 'ultimate', 100);
    for (let r = 25; r <= 29; r++)
      appendEvidenceRound(
        s,
        r,
        [{ instanceId: flame.instanceId, factor: key === 'middle' ? 2 : 100 }],
        key === 'extreme' && r === 25 ? [{ dieIds: [0], awarded: 10n ** 39n + 123n }] : undefined,
      );
  }
  if (['infernal', 'ignition', 'extreme'].includes(key)) {
    s.engulfmentLevel = level;
    s.infernoMultiplier = exactInferno(level);
  }
  if (['free', 'failed'].includes(key)) {
    appendEvidenceRound(s, 25, [], [{ dieIds: [0], awarded: 10n ** 39n + 123n }]);
    const h = s.historyV2.at(-2)!,
      end = s.historyV2.at(-1)!;
    if (h.kind === 'hand_scored' && key === 'free') h.playSource = 'freePlay';
    if (end.kind === 'round_attempt_finished' && key === 'failed') end.outcome = 'bust';
  }
  return launch(s);
}
export function identityDeparture(level: number, revision:30|34=30) {
  const s = controlled('infernal',false,revision);
  s.engulfmentLevel = level;
  s.infernoMultiplier = exactInferno(level);
  const flame = placeFlameInstance(s, 'ultimate', 100);
  for (let r = 25; r <= 29; r++) appendEvidenceRound(s,r,[{instanceId:flame.instanceId,factor:100}]);
  return s;
}
function launch(s: ReturnType<typeof controlled>) {
  const chunk = chunkForResolution(s, null, null, 0);
  const run = openEncounter(s, guardianLaunch(s)).resolution;
  return { run, chunks: [chunk, run.ledgerChunk] };
}
