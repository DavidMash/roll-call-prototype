import { initialProgression, advanceProgression, npcLevel, recurringIds, applyNpcInteraction, type World } from '../../../src/game/npcProgression';
import { milestones } from '../../../src/game/combatProfiles';
import { milestone } from '../../../src/dev/npcEquipment';

const samples = [1,2,3,5,10,15,20,30,50,100,1000];
const policies = ['natural','minimum','maximum','early','late','help','reject','alternating'] as const;
type Policy=typeof policies[number];
function simulate(policy:Policy) {
  const w:World={npcProgression:initialProgression()};
  const rows:number[][]=[];
  const counts=recurringIds.map(()=>milestones.map(()=>0));
  const beyond=recurringIds.map(()=>0);
  for(let chapter=1;chapter<=1000;chapter++) {
    w.npcProgression=advanceProgression(w.npcProgression,chapter,w.quests?.favor);
    const p=w.npcProgression;
    if(samples.includes(chapter)) rows.push([chapter,...recurringIds.map(id=>p.characters[id].quarters/4)]);
    for(const [i,id] of recurringIds.entries()) {
      const level=npcLevel(w,id);
      counts[i][milestones.indexOf(milestone(level))]++;
      if(level>30&&!beyond[i]) beyond[i]=chapter;
      const rate=p.characters[id].rate;
      const adjustment=policy==='minimum'?-1:policy==='maximum'?1:
        policy==='early'&&chapter===1||policy==='late'&&chapter===10||policy==='help'?1:
        policy==='reject'?-1:policy==='alternating'?(chapter%2?1:-1):0;
      const steps=policy==='minimum'?rate-2:policy==='maximum'?6-rate:Number(!!adjustment);
      if(adjustment) for(let k=0;k<steps;k++)
        if(!applyNpcInteraction(w,{source:policy,target:id,chapter,sequence:(p.last?.sequence??0)+1,growth:adjustment},id))
          throw Error('Invalid study receipt');
    }
  }
  console.log(policy,JSON.stringify({rows,counts,beyond,bytes:JSON.stringify(w.npcProgression).length}));
}
console.log('order',recurringIds,milestones);
for(const policy of policies) simulate(policy);
let p=initialProgression();
console.log('initial bytes',JSON.stringify(p).length);
for(let i=2;i<=1001;i++) p=advanceProgression(p,i);
const start=performance.now();
for(let i=1002;i<=101001;i++) p=advanceProgression(p,i);
console.log('100000 transitions ms',performance.now()-start,'bytes',JSON.stringify(p).length);
