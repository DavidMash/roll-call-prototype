import { Button } from '@mantine/core';
import { useState } from 'react';
import { RichDescription } from '../../components/RichDescription';
import { term, text } from '../../game/richText';
import { caravanPayment } from '../../game/cargoEconomy';
import { CURRENT_RULES_REVISION } from '../../game/rulesRevision';
import { CargoManifest, type CargoManifestRow } from '../../components/characters/CargoManifest';

const shipment: CargoManifestRow[] = [
  { kind: 'Live', count: 2 },
  { kind: 'Heavy', count: 1 },
  { kind: 'Fragile', count: 1 },
];

export function CaravanShipment({ highRisk, onResponse }: { highRisk: boolean; onResponse: (accepted: boolean | null) => void }) {
  const [answer, setAnswer] = useState<boolean | null>(null);
  function respond(value: boolean | null) { setAnswer(value); onResponse(value); }
  return <section className="shipment" aria-label="Caravan delivery request">
    <h2>Delivery by Chapter’s end</h2>
    <p>Deliver at least the Cargo shown. Select a die for details.</p>
    {highRisk && <aside className="shipment-risk"><strong>High Risk</strong><RichDescription copy={[term('bust', 'Busting'), text(' will fail this Quest.')]} /></aside>}
    <CargoManifest previewLevels shipment={shipment}/>
    <dl className="shipment-payment">
      <div><dt>Expected payment</dt><dd>{caravanPayment(shipment.reduce((n, row) => n + row.count, 0), true, CURRENT_RULES_REVISION)} Gold</dd></div>
      <div><dt>Item reward</dt><dd>Choose {highRisk ? 2 : 1} of 3 Items</dd></div>
    </dl>
    {answer === null ? <div className="shipment-actions">
      <Button variant="default" onClick={() => respond(false)}>Decline</Button>
      <Button color="yellow" c="dark.9" onClick={() => respond(true)}>Accept</Button>
    </div> : <div className="shipment-actions"><span role="status">{answer ? 'Accepted' : 'Declined'} in preview</span>
      <Button variant="default" onClick={() => respond(null)}>Reset offer</Button></div>}
  </section>;
}
