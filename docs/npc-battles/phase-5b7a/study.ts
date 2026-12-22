// Matched boundary sweeps, deliberately independent of a controller's willingness to gamble.
import { configuredBattle, fixtureSettings, finishFixture } from '../../../src/dev/battleFixtures';
import { CompetitiveBattle, type BattleAction } from '../../../src/game/battle';
function make(name:string,zone:number, gap=0, ap=1) {
  const f=fixtureSettings('Alternating');
  finishFixture(f,name==='baseline'?'grace':name);
  if(name==='baseline') f.flames=[];
  f.zone=String(zone);
  f.baseAP.human=ap;
  if(f.first==='opponent') f.opponent.score=String(zone+gap-6);
  const b=new CompetitiveBattle(configuredBattle(f));
  if(f.first==='opponent') six(b);
  return b;
}
function send(b:CompetitiveBattle,a:BattleAction) {
  const r=b.submit(b.command(a));
  if(r.error) throw Error(r.error);
}
function six(b:CompetitiveBattle){ send(b,{type:'PLAY',hand:'sixes',dieIds:[0]}); }
const stats={baseline:0,grace:0,allin:0,lastbet:0};
for(let i=0;i<32;i++){
  for(const name of ['baseline','grace'] as const){
    const b=make(name,100,i);
    six(b);
    if(b.required===0n) stats[name]++;
  }
  for(const name of ['allin','lastbet'] as const){
    const b=make(name,12+i*3);
    send(b,{type:'TOGGLE_ALL_IN'});
    six(b);
    if(b.difference>=b.endZone) stats[name]++;
  }
}
console.log('32 per arm',stats);
for(const ap of [1,2]){
  let immediate=0, redeemed=0, wins=0;
  for(let i=0;i<32;i++){
    const b=make('wager',12+i*3,0,ap);
    six(b);
    send(b,{type:'ACCEPT_DOUBLE_OR_NOTHING'});
    if(b.active==='opponent') six(b);
    else immediate++;
    if(b.active!=='human') throw Error('unexpected turn');
    six(b);
    if(b.inspect('human').board.scoreWagers.packages.at(-1)?.doubleOrNothingRedemption) redeemed++;
    if(b.difference>=b.endZone) wins++;
  }
  console.log({ap,immediate,redeemed,threats:wins});
}
