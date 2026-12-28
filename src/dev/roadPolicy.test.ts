import {it,expect} from 'vitest';
import {journey} from './camp/journey';
it.each(['clock-22','road-1','road-2','road-16'])('walks %s',seed=>{
 const {run}=journey(seed,27,'right','leg-18');
 expect(run.state.actionJournal.filter(a=>a.type==='BATTLE'&&a.op==='move'&&a.command.action.type==='UNLOCK_WARDEN_DIE')).toHaveLength(1);
 expect(run.state.phase==='lost'||run.state.round===17).toBe(true)
},20000)
