import { Button } from '@mantine/core';
import { useState } from 'react';
import { caravanLines } from '../../game/caravan';
import { collectorIntroductions, collectorReplies } from '../../game/collector';
import { characters } from '../../game/characters';
import { questGreetings, hexerRemarks, merchantGreetings, merchantReactions } from '../../game/encounterDialogue';
import { hexerDialogue } from '../../game/hexer';
import { huntIntroductions, huntSettlementDialogue } from '../../game/hunter';
import { INFERNO_GREETINGS } from '../../game/infernoDialogue';
import { CharacterEyes } from '../../components/characters/CharacterEyes';
import { InfernoEyes } from '../../components/EncounterEyes';
import { MerchantEyes } from '../../components/merchant/MerchantEyes';

type Variations = Record<string, readonly string[]>;
function variants(groups: Record<string, string | readonly string[]>): Variations {
  return Object.fromEntries(Object.entries(groups).flatMap(([occasion, lines]) =>
    typeof lines === 'string' ? [[occasion, [lines]]] :
      lines.map((line, i) => [occasion + ' ' + (i + 1), [line]])));
}
const firstHexer = hexerDialogue(1, 'manifestation');
const catalog = {
  caravan: {...variants(caravanLines), ...variants(questGreetings.caravan)},
  collector: { ...variants(collectorIntroductions), ...variants(questGreetings.collector), ...variants(collectorReplies) },
  hunter: { first: huntIntroductions.first, ...variants(questGreetings.hunter),
    'Empty-handed': huntSettlementDialogue(0), 'One Pelt': huntSettlementDialogue(1),
    'Successful hunt': huntSettlementDialogue(3), 'Exceptional hunt': huntSettlementDialogue(6) },
  hexer: { first: [firstHexer.firstLine, firstHexer.secondLine], ...hexerRemarks,
    affliction: [firstHexer.firstLine, hexerDialogue(1, 'affliction').secondLine] },
  merchant: { ...merchantGreetings, ...variants(merchantReactions) },
  inferno: INFERNO_GREETINGS,
  pilgrim: { first: characters.pilgrim[3] },
} satisfies Record<string, Variations>;
type Speaker = keyof typeof catalog;
const names = { ...Object.fromEntries(Object.entries(characters).map(([id, entry]) => [id, entry[0]])),
  merchant: 'The Merchant', inferno: 'The Inferno' } as Record<Speaker, string>;

function variationLabel(speaker: Speaker, key: string) {
  if (key === 'kingdom') return speaker === 'collector' ? 'Militant Kingdom' :
    speaker === 'caravan' ? 'Draconian Kingdom' : 'Corrupted Kingdom';
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2');
  return words[0].toUpperCase() + words.slice(1);
}

export function DialogueReview() {
  const [speaker, setSpeaker] = useState<Speaker>('caravan');
  const [variant, setVariant] = useState('first 1');
  const [line, setLine] = useState(0);
  const choices: Variations = catalog[speaker];
  const lines = choices[variant];
  return <main className="character-view dialogue-review">
    <header className="preview-nav"><a href="#gallery">← Gallery</a>
      <label>Character <select value={speaker} onChange={event => {
        const next = event.currentTarget.value as Speaker;
        setSpeaker(next); setVariant(Object.keys(catalog[next])[0]); setLine(0);
      }}>{Object.keys(catalog).map(key => <option key={key} value={key}>{names[key as Speaker]}</option>)}</select></label>
      <label>Variation <select value={variant} onChange={event => { setVariant(event.currentTarget.value); setLine(0); }}>
        {Object.keys(choices).map(key => <option key={key} value={key}>{variationLabel(speaker, key)}</option>)}</select></label>
    </header>
    <section className="encounter-stage"><div className="encounter-copy">
      {speaker === 'inferno' ? <InfernoEyes pose="watching"/> : speaker === 'merchant' ? <MerchantEyes pose="idle"/> :
        <CharacterEyes character={speaker} pose="speaking"/>}
      <h1>{names[speaker]}</h1>
      <p className="encounter-line" aria-live="polite">{lines[line]}</p>
      {lines.length > 1 && <Button className="dialogue-next" variant="default"
        onClick={() => setLine((line + 1) % lines.length)}>Next line</Button>}
    </div></section>
  </main>;
}
