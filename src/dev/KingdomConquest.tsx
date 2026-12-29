import {campaignArt} from '../components/pixel/CampaignArt';
import {layout,projected} from '../components/pixel/land';
import {fireIdentity} from '../components/infernoPalette';
import { createContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PlayerProfilesController } from '../cloud/usePlayerProfiles';
import { chapterGold, greatestHand, conquered } from '../game/conquest';
import { chapterDamage } from '../game/engulfment';
import { fireTrail } from '../components/fireTrail';
import { guardian } from '../game/kingdoms';
import { HANDS } from '../game/hands';
import { TREASURIES, treasuryForChapter } from '../game/treasuries';
import type { GameState } from '../game/types';
import { departure } from './departure';
import { Celebration } from './Celebration';
import { beats, type Scene } from './conquest';
import { recapBadges } from '../achievements/recap';

export const ConquestReady = createContext<null | (() => void)>(null);
export function AfterScoring({ ready }: { ready: () => void }) {
  useLayoutEffect(ready, [ready]);
  return null;
}

export function completedScene(run: GameState): Scene {
  const { chapter } = conquered(run)!;
  const plan = run.chapterPlans[chapter]!,
    id = plan.kingdom!,
    seed = run.seed;
  const view = departure(seed, chapter, id);
  const bands = [0, ...chapterDamage(run, chapter, true)];
  const best = greatestHand(run, chapter);
  return {
    wanderer: conquered(run)!.intervention?.selected === 'Wanderer',
    chapter,
    seed,
    id,
    view,
    g: guardian(id),
    bank: TREASURIES[plan.treasury ?? treasuryForChapter(seed, chapter, 30)],
    bands,
    initial: fireTrail(view.map, bands, 6),
    final: fireTrail(view.map, bands, 6, 'B', true),
    hand: best ? (HANDS[best.hand]?.name ?? '') : '',
    score: best?.score.awarded ?? 0n,
    gold: chapterGold(run, chapter),
    badges: [],
  };
}

export function KingdomConquest({
  run,
  restored,
  instant,
  accelerated,
  still,
  profiles,
  finish,
  saving,
  review,
}: {
  run: GameState;
  restored: boolean;
  instant: boolean;
  accelerated?: boolean;
  still: boolean;
  profiles: PlayerProfilesController;
  finish: () => void;
  saving: boolean;
  review?: Partial<Scene>;
}) {
  const base = useMemo(() => {
    const scene=completedScene(run)
    if(!campaignArt(run.rulesRevision)||run.runMode!=='normal')return scene
    const selected=layout(scene.view,'B')
    return {...scene,view:selected.view,initial:projected(scene.view,selected,scene.bands,6,false),
      final:projected(scene.view,selected,scene.bands,6,true)}
  }, [run]);
  const profile = profiles.accountId ? profiles.ownerProfile : null;
  const scene = useMemo(
    () => ({ ...base, badges: recapBadges(run, profile), ...review }),
    [base, run, profile, review],
  );
  const [time, set] = useState(restored || instant ? beats.Ready : 0);
  const [hidden, hide] = useState(document.hidden);
  const lock = useRef(0),
    expanded = useRef(new Set<string>()),
    stage = useRef<HTMLDivElement>(null);
  const done = time >= beats.Ready;
  useLayoutEffect(() => {
    stage.current?.querySelector<HTMLButtonElement>('.cq-action')?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const change = () => hide(document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  useEffect(() => {
    if (done || hidden) return;
    let id = 0,
      last = performance.now();
    function frame(now: number) {
      const delta = Math.max(0, now - last);
      last = now;
      set((t) => Math.min(beats.Ready, t + delta / (accelerated ? 0.42 : 1)));
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [done, hidden, accelerated]);
  function confirm() {
    if (saving || performance.now() < lock.current) return;
    lock.current = Infinity;
    if (!review)
      for (const [index, b] of scene.badges.entries()) {
        if (index >= 5 && !expanded.current.has(b.key)) continue;
        if (profile?.pendingNotifications.some((n) => n.badgeKey === b.key))
          void profiles.acknowledge(b.key, false).catch(() => {});
      }
    finish();
  }
  return (
    <div className="cq-lab clean" {...fireIdentity(run.engulfmentLevel)} ref={stage}>
      <div className="cq-stage" data-ms={Math.round(time)}>
        <Celebration
          s={scene}
          t={time}
          variant="C"
          flag="B"
          dim={60}
          local
          still={still}
          paused={hidden}
          expand={() => {
            for (const b of scene.badges) expanded.current.add(b.key);
          }}
          onContinue={confirm}
          skip={() => {
            lock.current = performance.now() + 440;
            set(beats.Ready);
          }}
        />
      </div>
    </div>
  );
}
