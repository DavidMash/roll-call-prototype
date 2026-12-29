// Explicit feedback only. Never copy arbitrary strings, selectors, identifiers or storage.
const counters = ['accepted','durable','queued','acknowledged','ackAgeSeconds','revision','width','height',
  'visualWidth','visualHeight','dprTenths','boardWidth','boardHeight','dice','overlaps'] as const;
const categories = {
  mode:['normal','daily','scenario'], speed:['sequenced','instant','accelerated'],
  status:['signed-out','loading','ready','syncing','completed','conflict','error','checking','saved','offline','too-large'],
  storage:['loading','saved','loadFailed','unsaved'], retry:['none','network','size','conflict','cutoff','storage','unknown'],
  participant:['human','opponent','ally','ordinary'], orientation:['portrait','landscape']
};
export type Reliability = Record<string,string|boolean|number|null>;
export function sanitizeReliability(value:unknown): Reliability | undefined {
  try {
    if (!value || typeof value !== 'object') return;
    const input=value as Record<string,unknown>;
    const out:Reliability={};
    if(typeof input.build==='string' && /^(7g1|[a-f0-9]{12})$/.test(input.build)) out.build=input.build;
    for(const key of counters){
      const n=input[key];
      if(n===null || (typeof n==='number' && Number.isSafeInteger(n) && n>=0 && n<=2147483647)) out[key]=n;
    }
    for(const [key,values] of Object.entries(categories)){
      const v=input[key];
      if(typeof v==='string' && values.includes(v)) out[key]=v;
    }
    for(const key of ['pending','online','hidden','footerVisible','saving']){
      const v=input[key];
      if(typeof v==='boolean') out[key]=v;
    }
    if(Object.keys(out).length) return out;
  } catch { /* Optional metadata never blocks the note. */ }
}

export function feedbackSnapshot(read:()=>object) {
  try {
    const active=document.querySelector('.duel-board:not(.away)');
    const board=active ?? document.querySelector('.dice-dock');
    const bounds=board?.getBoundingClientRect();
    const dice=Array.from(board?.querySelectorAll('.die-selection-target')??[]).slice(0,16)
      .map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
    const viewport=window.visualViewport;
    const footer=document.querySelector('.duel-board:not(.away) .go, [data-testid="play-action"], [data-testid="run-action-row"] button')?.getBoundingClientRect();
    return sanitizeReliability({...read(),build:import.meta.env.VITE_RELEASE_ID,online:navigator.onLine,hidden:document.hidden,
      width:innerWidth,height:innerHeight,visualWidth:Math.round(viewport?.width??innerWidth),
      visualHeight:Math.round(viewport?.height??innerHeight),orientation:innerWidth>innerHeight?'landscape':'portrait',
      dprTenths:Math.round(devicePixelRatio*10),boardWidth:Math.round(bounds?.width??0),boardHeight:Math.round(bounds?.height??0),
      participant:active?['human','ally','opponent'].find(k=>active.classList.contains(k)):'ordinary',
      dice:dice.length,overlaps:dice.filter((a,i)=>dice.slice(0,i).some(b=>
        Math.abs(a.x+a.width/2-b.x-b.width/2)<Math.min(a.width,b.width)/2 &&
        Math.abs(a.y+a.height/2-b.y-b.height/2)<Math.min(a.height,b.height)/2)).length,
      footerVisible:footer && footer.width>0 && footer.top>=0 && footer.bottom<=(viewport?.height??innerHeight)});
  } catch { return undefined; }
}
