import { createRoot } from 'react-dom/client';
import { Crown } from '../../src/dev/Guardian';
import { guardian, KINGDOMS, type KingdomId } from '../../src/game/kingdoms';
import { CharacterEyes } from '../../src/components/characters/CharacterEyes';
import { itemUseInstruction } from '../../src/game/items';
import { EncounterIntro } from '../../src/components/characters/EncounterIntro';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
const q=new URLSearchParams(location.search);
createRoot(document.querySelector('main')!).render(<MantineProvider forceColorScheme="dark">
{q.has('line')?<EncounterIntro name={q.has('long')?'King Benedict of the Vassalized Kingdom':'The Wanderer'} line={q.has('long')?'Could you show me how to play Four of a Kind? I have never seen a Hand like that before.':'Could you show me how to play Four of a Kind?'} accent="#e9dab5" artwork={<CharacterEyes character="pilgrim"/>} done={()=>{}}/>:<>
<section>Idle · Pleased · Disappointed<article>{(['idle','pleased','displeased'] as const).map(pose=><CharacterEyes key={pose} character="pilgrim" pose={pose}/>)}</article>
{[23,30].map(n=><p key={n}>Pelt · v{n} · {itemUseInstruction('pelt',n)}</p>)}</section>
{(Object.keys(KINGDOMS) as KingdomId[]).map(id=><article key={id}><b>{guardian(id).king}</b><Crown g={guardian(id)}/><span>{id}</span></article>)}
</>}</MantineProvider>);
