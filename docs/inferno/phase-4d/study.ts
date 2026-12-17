// Bundle locally with esbuild. See README.md for the reproduction command.
import { addressedRng } from '../../../src/game/rng';
import { perceivedFlamePower, flameInterest, infernoTier, infernoTierFactor } from '../../../src/game/engulfment';

const seeds = 3000;
const chapters = 12;
const regimes = ['historical decline', 'historical decline + one Lure', 'chapter decline',
  'historical accept', 'chapter accept', 'chapter accept + investment'] as const;
for (const regime of regimes) {
  const historical = regime.startsWith('historical');
  const accept = regime.includes('accept');
  const tiers = [0,0,0,0,0,0];
  let firstSum=0, qualifiedRuns=0, transient=0, logMultiplier=0, count=0;
  for(let seed=0;seed<seeds;seed++){
    let first=0, cooldown=0, age=0, burned=false, lureUsed=false;
    const history:number[]=[];
    for(let chapter=1;chapter<=chapters;chapter++){
      let mid=false, final=false;
      for(let local=1;local<=6;local++){
        const noise=addressedRng(String(seed),'study.flame',chapter,local).next();
        const strength=addressedRng(String(seed),'study.build').next();
        // One representative scoring asset. A sacrificed asset is replaced at Chapter end.
        const ceiling=(3+strength*6)*Math.pow(1.35,chapter-1);
        const invested=regime.endsWith('investment') ? 1.3 : 1;
        const recovery=accept?Math.min(1,(age+1)/12):1;
        const power=chapter===1 || burned?1:Math.max(1,ceiling*invested*recovery*Math.exp((noise-.5)*3.2));
        history.push(power);age++;
        const base=perceivedFlamePower(history.slice(-6));
        if(local<6 && base>=15) mid=true;
        if(local===6) final=base>=15;
        if(chapter===1 || (!historical && local!==6))continue;
        if(cooldown>0){cooldown--;continue;}
        // One optimally timed historic Lure on the first otherwise subthreshold eligible window.
        const lure=regime.includes('Lure') && !lureUsed && base<15 && base*1.65>=15;
        if(lure)lureUsed=true;
        const perceived=base*(lure?1.65:1);
        if(perceived<15 || burned)continue;
        const tier=infernoTier(flameInterest(perceived));
        tiers[tier-1]++;count++;
        if(!first)first=chapter;
        if(accept){logMultiplier+=Math.log10(infernoTierFactor(tier));burned=true;age=0;history.fill(1);}
        else if(historical)cooldown=3;
      }
      if(mid && !final)transient++;
      if(burned){burned=false;age=0;}
    }
    if(first){qualifiedRuns++;firstSum+=first;}
  }
  const mean=(n:number,d=seeds)=>Number((n/d).toFixed(3));
  console.log(JSON.stringify({regime,meanDeals:mean(count),firstChapter:mean(firstSum,qualifiedRuns),qualified:mean(qualifiedRuns),
    tierPercent:tiers.map(t=>mean(100*t,count)),midOnlyChapterPercent:mean(100*transient,seeds*(chapters-1)),meanLog10Multiplier:mean(logMultiplier)}));
}
