import { IndexedDbRunRepository } from '../../game/runRepository';
import { sessionForState, chunkForResolution } from '../../game/ledger';
import { grantItem } from '../../game/items';
import { dispatch } from '../../game/engine';
import { classifyForge } from '../../game/forge';
import {assignmentReview,issuers} from '../assignmentReview';
import { roadReview, stops } from '../roadReview';
import { journey } from './journey';
export async function campReview() {
  const url = new URL(location.href);
  const stop =
    [
      'fresh','third','later','treasury',
      'receipt',
      'trainer',
      'visit',
      'dealer',
      'chapter',
      'conquest',
      'inferno',
      'gift',
      'invest',
      'opening',
      'before',
      'smith',
      'full',
      'machine',
      'fusion',
      'forge',
      'ordinary',
      'historical',
    ].find((x) => x === url.searchParams.get('stop')) ?? 'trainer';
  const example=stops.find(x=>x===url.searchParams.get('journey'));
  const modern = url.searchParams.has('routes');
  const id=issuers.find(i=>i===url.searchParams.get('assignment'));
  const leg=[1,2,3].find(l=>l===Number(url.searchParams.get('leg')))??1;
  const scene=['depart','active','full','partial','fail'].find(k=>k===url.searchParams.get('scene'))??'offer';
  const repo = id ? new IndexedDbRunRepository('contract-28-'+id+leg+scene): new IndexedDbRunRepository('camp-review-' + (modern?27:url.searchParams.has('road') ? 26 : 25) + '-' + (example?'road-'+example:stop));
  if (url.searchParams.has('reset')) {
    await repo.remove('normal');
    url.searchParams.delete('reset');
    history.replaceState(null, '', url);
  }
  if (await repo.load('normal')) return repo;
  if(id){
    const s=assignmentReview(id,leg,scene);
    await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
    return repo;
  }
  if(example){
    const {run,chunks}=roadReview(example);
    await repo.commit('normal',run.session,chunks);
    return repo;
  }
  const advanced = ['third','later','before', 'smith', 'full', 'machine', 'fusion', 'forge', 'ordinary'].includes(stop);
  const { run, chunks } = journey(
    ['third','later'].includes(stop)?'castle-44':'clock-22',
    stop === 'historical' ? 24 : modern?27:url.searchParams.has('road') ? 26 : 25,
    advanced ? 'right' : stop === 'dealer' ? 'save' : 'balanced',
    stop === 'historical' ? 'trainer' : ['machine', 'fusion', 'forge'].includes(stop) ? 'full' : stop,
  );
  let s = run.state;
  if (stop === 'fusion' || stop === 'forge') {
    const dice = Object.values(s.diceInventory.instances);
    const [a, b] = dice
      .flatMap((a, i) => dice.slice(i + 1).map((b) => [a, b]))
      .find(([a, b]) => classifyForge(a, b) === stop)!;
    s = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: a.id }).state;
    s = dispatch(s, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: b.id }).state;
  }
  if (stop === 'machine') grantItem(s, 'timeMachine');
  if (stop === 'machine' || stop === 'fusion' || stop === 'forge')
    await repo.commit('normal', sessionForState(s), [chunkForResolution(s, null, null, 0)]);
  else await repo.commit('normal', run.session, chunks);
  return repo;
}
