import { emptyQuestJournal } from '../../game/quests';
import { journey } from '../camp/journey';
import { identityDeparture, victoryReview } from '../victoryReview';
import { atInferno } from '../inferno/fixture';
import { IndexedDbRunRepository } from '../../game/runRepository';
import { sessionForState, chunkForResolution } from '../../game/ledger';
import { exactInferno } from '../../game/scoreMath';
import { grantItem } from '../../game/items';
import { dispatch } from '../../game/engine';

export function checkpoint(id: string, level: number, revision:30|34=30) {
  if (id==='peace') return victoryReview('peaceful',0,revision);
  if (id === 'win') return victoryReview('infernal', level,revision);
  if (['third', 'later'].includes(id)) return journey('castle-44', 30, 'right', id);
  if (['receipt', 'trainer', 'dealer', 'invest', 'gift', 'fresh', 'lastMove'].includes(id))
    return journey('clock-22', revision, 'balanced', id);
  let s =
    ['meter','multiple','die'].includes(id)
      ? atInferno(id === 'meter' ? 'tier6' : id)
      : id === 'road' || id === 'severe'
        ? identityDeparture(level,revision)
        : id === 'machine'
          ? journey('clock-22', 30, 'right', 'full').run.state
          : journey('clock-22', 30, 'balanced', 'visit').run.state;
  if (id === 'severe') {
    // Isolate an ordinary arrival from the already concluded visitor settlement.
    s.quests = emptyQuestJournal();
    s.shop!.arrival = 'Visit';
  }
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
  const revision = ['original','integrated'].includes(q.get('art') ?? '') && ['receipt','trainer','dealer','peace','win','road','severe'].includes(id)?34:30;
  const repo = new IndexedDbRunRepository('identity-review-' + id + '-' + level+(revision===34?'-34':''));
  if (q.has('reset')) {
    await repo.remove('normal');
    q.delete('reset');
    history.replaceState(null, '', url);
  }
  if (id !== 'new' && !(await repo.load('normal'))) {
    const { run, chunks } = checkpoint(id, level, revision);
    await repo.commit('normal', run.session, chunks);
  }
  return repo;
}
