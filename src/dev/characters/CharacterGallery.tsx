import { DialogueReview } from './DialogueReview';
import { MerchantEyes, concepts, type Concept } from '../merchant/MerchantEyes';
import { CharacterStage } from '../../components/characters/CharacterStage';
import { Button } from '@mantine/core';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CharacterEyes } from '../../components/characters/CharacterEyes';
import { characters, roster, type Character, type Pose } from '../../components/characters/portraits';
import { CaravanShipment } from './CaravanShipment';
import './gallery.css';

const accent = (id: Character) => ({ '--accent': characters[id][2] } as CSSProperties);
const poses: Pose[] = ['entrance', 'idle', 'speaking', 'pleased', 'displeased', 'exit'];
const referencePoses: Pose[] = ['entrance', 'idle', 'speaking', 'exit'];
const deliveries = { shipment: 'Caravan delivery offer', 'shipment-high-risk': 'Caravan · High Risk' } as const;
type Delivery = keyof typeof deliveries;
function getPage() { return window.location.hash.slice(1); }

function GalleryIndex({ compare }: { compare: boolean }) {
  return <main className="character-index">
    <header className="catalog-nav"><div><b>Roll Call</b><span aria-hidden="true">/</span>Development</div>
      <a href="#dialogue">Review dialogue</a><a href={compare ? '#gallery' : '#compare'}>{compare ? 'Gallery' : 'Compare at same scale'} <span aria-hidden="true">↗</span></a>
    </header>
    <div className="catalog-title"><h1>{compare ? 'Scale comparison' : 'Encounter gallery'}</h1>
      <p>{compare ? 'Every portrait uses the same frame, including the original Hexer.' : 'Ten character studies and the original Hexer. Open a portrait to try its expressions and dialogue.'}</p>
    </div>
    {!compare && <a className="shipment-feature" href="#shipment"><div>
      <span className="catalog-kicker">Encounter mockup</span><h2>The Caravan</h2><p>Open delivery offer <span aria-hidden="true">→</span></p>
    </div><CharacterEyes character="caravan"/></a>}
    <section className="merchant-gallery" aria-label="Merchant portrait studies">
      <header><h2>Merchant portrait studies</h2><a href="/merchant-preview?view=compare">Compare Merchant portraits ↗</a></header>
      <div>{(Object.keys(concepts) as Concept[]).map(id => <a key={id} href={'/merchant-preview?concept='+id}>
        <MerchantEyes concept={id}/><strong>{concepts[id]}</strong></a>)}</div>
    </section>
    <section className={'portrait-grid' + (compare ? ' comparing' : '')} aria-label="Character portraits">
      {roster.map(id => <a key={id} href={'#' + id} className="portrait-card" style={accent(id)}>
        <CharacterEyes character={id}/><div className="card-caption"><div><strong>{characters[id][0]}</strong><small>{characters[id][1]}</small></div>
          <span className="card-arrow" aria-hidden="true">↗</span></div>
      </a>)}
    </section>
  </main>;
}

function Encounter({ id, shipment }: { id: Character; shipment?: Delivery }) {
  const [pose, setPose] = useState<Pose>('entrance');
  const [sequence, setSequence] = useState(0);
  const [line, setLine] = useState(0);
  const [, , , lines] = characters[id];
  useEffect(() => {
    if (pose !== 'entrance') return;
    const timer = window.setTimeout(() => setPose('idle'), id === 'enforcer' ? 3500 : 2300);
    return () => window.clearTimeout(timer);
  }, [pose, sequence, id]);
  function perform(next: Pose) {
    if (next === 'entrance' || (pose === 'exit' && next === 'exit')) setSequence(n => n + 1);
    setPose(next);
  }
  function nextLine() { setLine(n => (n + 1) % lines.length); perform('speaking'); }
  return <main className={'character-view' + (shipment ? ' with-shipment' : '')} style={accent(id)}>
    <header className="preview-nav"><a href="#gallery">← Gallery</a>
      <label>Preview <select aria-label="Switch preview" value={shipment ?? id}
        onChange={event => { window.location.hash = event.currentTarget.value; }}>
        {roster.map(key => <option key={key} value={key}>{characters[key][0]}</option>)}
        {Object.entries(deliveries).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </header>
    <CharacterStage id={id} pose={pose} sequence={sequence} line={lines[shipment ? (line + 1) % lines.length : line]}>
        {shipment ? <CaravanShipment highRisk={shipment === 'shipment-high-risk'} onResponse={accepted => perform(accepted === null ? 'idle' : accepted ? 'pleased' : 'displeased')}/>
          : <Button variant="default" className="dialogue-next" onClick={nextLine}>Next line <span aria-hidden="true">→</span></Button>}
    </CharacterStage>
    <footer className="pose-desk" aria-label="Development controls"><span className="desk-title">Pose controls</span>
      <div role="group" aria-label="Preview pose">{(id === 'hexer' ? referencePoses : poses).map(p =>
        <button type="button" key={p} aria-pressed={pose === p} onClick={() => perform(p)}>{p === 'entrance' ? 'Replay entrance' : p[0].toUpperCase() + p.slice(1)}</button>)}
        {shipment && <button onClick={nextLine}>Next line</button>}
      </div>
    </footer>
  </main>;
}

export default function CharacterGallery() {
  const [page, setPage] = useState(getPage);
  const lastPage = useRef(page);
  const shipment = page === 'shipment' || page === 'shipment-high-risk' ? page : undefined;
  useEffect(() => {
    const changed = () => setPage(getPage());
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('[role="dialog"]') && getPage() && getPage() !== 'gallery') window.location.hash = 'gallery';
    }
    window.addEventListener('hashchange', changed);
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('hashchange', changed); window.removeEventListener('keydown', key, true); };
  }, []);
  useEffect(() => {
    document.title = (shipment ? deliveries[shipment] : characters[page as Character]?.[0] ?? 'Encounter gallery') + ' · Roll Call';
    if (lastPage.current !== page) {
      lastPage.current = page;
      window.scrollTo(0, 0);
      const heading = document.querySelector<HTMLElement>('.character-lab h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    }
  }, [page, shipment]);
  const id = roster.find(key => key === page);
  return <div className="character-lab">{page === 'dialogue' ? <DialogueReview/> : shipment || id
    ? <Encounter key={page} id={id ?? 'caravan'} shipment={shipment}/>
    : <GalleryIndex compare={page === 'compare'}/>}</div>;
}
