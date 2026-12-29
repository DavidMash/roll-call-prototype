import { pocketReview } from '../pocketReview';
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
  if(url.searchParams.has('identity')) return (await import('../identity/campaign')).identityReview(url);
  const key=url.searchParams.get('powerBattle');
  if(key){
    const repo=new IndexedDbRunRepository('power-34-'+key);
    if(url.searchParams.has('reset')){
      await repo.remove('normal');url.searchParams.delete('reset');history.replaceState(null,'',url)
    }
    if(!await repo.load('normal')){
      const {checkpoint}=await import('../powerLab/checkpoint');
      const {run,chunks}=checkpoint(key);
      await repo.commit('normal',run.session,chunks)
    }
    return repo
  }
  const score=url.searchParams.get('impact');
  if(score){
    const repo=new IndexedDbRunRepository('impact-30-'+score);
    if(url.searchParams.has('reset')) await repo.remove('normal');
    if(!await repo.load('normal')){
      const s=(await import('../overkillReview')).overkillReview(score);
      if(s.battleJournal?.pending)await commitBattleReview(repo,sessionForState(s));
      else await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
    }
    url.searchParams.delete('reset');
    history.replaceState(null,'',url);
    return repo;
  }
  const victory=url.searchParams.get('victory');
  if(victory){
    const repo=new IndexedDbRunRepository('conquest-30-'+victory);
    if(url.searchParams.has('reset')){
      await repo.remove('normal');url.searchParams.delete('reset');history.replaceState(null,'',url);
    }
    if(!await repo.load('normal')){
      const {victoryReview}=await import('../victoryReview');
      const {run,chunks}=victoryReview(victory);
      await repo.commit('normal',run.session,chunks);
    }
    return repo;
  }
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
  const results=url.searchParams.has('results');
  const scene=['wealth','sold','seized','surrendered','merchant','police','forged','retry','lostLesson','packed','ordinary','depart','active','full','partial','fail'].find(k=>k===url.searchParams.get('scene'))??'offer';
  const preview=url.searchParams.has('pockets');
  const mode=['early','pelt','merchant','replacement','full','ally'].find(k=>k===url.searchParams.get('demo'));
  const until=(['settlement','merchant','reward','onroad','taught','second'] as const).find(k=>k===url.searchParams.get('until'));
  const mood=url.searchParams.get('mood');
  const disposition=mood==='friendly'?2:mood==='unfriendly'?-2:mood==='wary'?-1:0;
  const revenge=url.searchParams.get('revenge');
  const repo = revenge ? new IndexedDbRunRepository('revenge-'+[revenge,mood,results,url.searchParams.get('gold'),url.searchParams.get('build'),url.searchParams.get('case')].join('-')) : preview ? new IndexedDbRunRepository('pockets-29-'+(disposition?disposition+'-':'')+(until??mode??(id?id+leg+scene+(results?'results':''):stop))) : id ? new IndexedDbRunRepository('contract-28-'+id+leg+scene): new IndexedDbRunRepository('camp-review-' + (modern?27:url.searchParams.has('road') ? 26 : 25) + '-' + (example?'road-'+example:stop));
  if (url.searchParams.has('reset')) {
    await repo.remove('normal');
    url.searchParams.delete('reset');
    history.replaceState(null, '', url);
  }
  if (await repo.load('normal')) return repo;
  if(revenge){
    const { revengeReview } = await import('../revengeReview');
    const s=revengeReview(revenge,url.searchParams.get('case')??'',results,Number(url.searchParams.get('gold')??80),url.searchParams.get('build')??'');
    await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
    return repo;
  }
  if(preview && until){
    const {run,chunks}=journey('castle-87',29,'right','leg-19','pass',until);
    await repo.commit('normal',run.session,chunks);
    return repo;
  }
  if(preview&&mode){
    const s=pocketReview(mode);
    await repo.commit('normal',sessionForState(s),[chunkForResolution(s,null,null,0)]);
    return repo;
  }
  if(id){
    const s=scene==='lostLesson' && preview && id==='pilgrim' ? (await import('../visitorRetry')).visitorRetry(30,true)
      : scene==='retry' && preview ? (await import('../visitorRetry')).visitorRetry() : assignmentReview(id,leg,scene,preview?29:28,results,preview?disposition:0);
    if(scene==='wealth'&&preview){s.gold=123456789;s.temper=1234567;}
    const session = sessionForState(s);
    if (scene === 'lostLesson' && s.battleJournal?.awaiting) {
      await commitBattleReview(repo,session);
    } else await repo.commit('normal', session, [chunkForResolution(s,null,null,0)]);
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
    preview ? 29 : stop === 'historical' ? 24 : modern?27:url.searchParams.has('road') ? 26 : 25,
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

async function commitBattleReview(repo:IndexedDbRunRepository,session:ReturnType<typeof sessionForState>){
 const s=session.state;
      // An unacknowledged receipt requires its actual battle commands on reload.
      const { actions, events, runId } = session.ledger;
      const first = s.nextActionId - actions.length + 1;
      const ids = new Set([0, ...events.map(e => e.actionId), ...actions.map((_, i) => first + i)]);
      await repo.commit('normal', session, [...ids].map(ordinal => ({
        runId, ordinal, actionId: ordinal || null, action: actions[ordinal-first] ?? null,
        events: events.filter(e => e.actionId === ordinal),
      })));
}
