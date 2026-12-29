import { journey } from '../camp/journey';
import { identityDeparture, victoryReview } from '../victoryReview';
import { atInferno } from '../inferno/fixture';
import { IndexedDbRunRepository } from '../../game/runRepository';
import { sessionForState, chunkForResolution } from '../../game/ledger';
import { exactInferno } from '../../game/scoreMath';
import { grantItem } from '../../game/items';
import { dispatch } from '../../game/engine';

export function checkpoint(id: string, level: number) {
  if (id === 'win') return victoryReview('infernal', level);
  if (['third', 'later'].includes(id)) return journey('castle-44', 30, 'right', id);
  if (['receipt', 'trainer', 'dealer', 'invest', 'gift', 'fresh', 'lastMove'].includes(id))
    return journey('clock-22', 30, 'balanced', id);
  let s =
    ['meter','multiple','die'].includes(id)
      ? atInferno(id === 'meter' ? 'tier6' : id)
      : id === 'road'
        ? identityDeparture(level)
        : id === 'machine'
          ? journey('clock-22', 30, 'right', 'full').run.state
          : journey('clock-22', 30, 'balanced', 'visit').run.state;
  s.engulfmentLevel = level;
  s.infernoMultiplier = exactInferno(level);
  if (id === 'machine') grantItem(s, 'timeMachine');
  else s.campLevel = 4;
  if (id === 'terminal') s.phase = 'lost';
  if (['meter','multiple','die'].includes(id)) {
    const r = dispatch(s, {
      type: 'ADVANCE_INFERNO_VISIT',
      chapter: 2,
      stage: 'intro',
      infernoActionId: s.nextActionId,
    });
    if (r.error) throw Error(r.error);
    s = r.state;
  }
  return { run: { session: sessionForState(s), state: s }, chunks: [chunkForResolution(s, null, null, 0)] };
}
export async function identityReview(url: URL) {
  const q = url.searchParams,
    id = q.get('identity')!,
    level = Math.min(99, Math.max(0, Math.trunc(Number(q.get('level')) || 0)));
  const repo = new IndexedDbRunRepository('identity-review-' + id + '-' + level);
  if (q.has('reset')) {
    await repo.remove('normal');
    q.delete('reset');
    history.replaceState(null, '', url);
  }
  if (id !== 'new' && !(await repo.load('normal'))) {
    const { run, chunks } = checkpoint(id, level);
    await repo.commit('normal', run.session, chunks);
  }
  return repo;
}
