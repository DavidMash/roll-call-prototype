import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { RichDescription } from '../../components/RichDescription';
import { term, text } from '../../game/richText';
import { cargoDescription } from './cargoCopy';
import { useSharedRiveDiceFile } from '../../RiveDice';
import { DieDetailsDialog } from '../../components/DieDetailsDialog';
import { CargoDiePreview, type CargoKind } from './CargoDiePreview';

const shipment: { kind: CargoKind; count: number }[] = [
  { kind: 'Live', count: 2 },
  { kind: 'Heavy', count: 1 },
  { kind: 'Fragile', count: 1 },
];

export function CaravanShipment({ highRisk, onResponse }: { highRisk: boolean; onResponse: (accepted: boolean | null) => void }) {
  const { riveFile, status } = useSharedRiveDiceFile();
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [inspected, setInspected] = useState<typeof shipment[number] | null>(null);
  const [levels, setLevels] = useState<Record<CargoKind, number>>({ Live: 1, Heavy: 1, Fragile: 1 });
  const opener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!inspected) opener.current?.focus({ preventScroll: true });
  }, [inspected]);
  function closeDetails() {
    // The nested glossary handles its own Escape and restores its term button.
    if (!document.querySelector('.definition-popup')) setInspected(null);
  }
  function respond(value: boolean | null) { setAnswer(value); onResponse(value); }
  function diePreview(kind: CargoKind) {
    return status === 'success' && riveFile ? <CargoDiePreview file={riveFile} kind={kind} level={levels[kind]}/>
      : <span className="cargo-token">{status === 'failed' ? 'Art unavailable' : '…'}</span>;
  }

  return <section className="shipment" aria-label="Caravan delivery request">
    <h2>Delivery by Chapter’s end</h2>
    <p>Deliver at least the Cargo shown. Select a die for details.</p>
    {highRisk && <aside className="shipment-risk"><strong>High Risk</strong><RichDescription copy={[term('bust', 'Busting'), text(' will fail this Quest.')]} /></aside>}
    <div className="cargo-manifest">{shipment.map(item => <button key={item.kind} type="button"
      aria-label={'Inspect ' + item.kind + ' Cargo Die'} aria-haspopup="dialog" onClick={event => { opener.current = event.currentTarget; setInspected(item); }}>
      {diePreview(item.kind)}<strong>{item.count} × {item.kind}</strong><span>Cargo {item.count === 1 ? 'Die' : 'Dice'}</span>
    </button>)}</div>
    <dl className="shipment-payment">
      <div><dt>Expected payment</dt><dd>25 Gold</dd></div>
      <div><dt>Item reward</dt><dd>Choose {highRisk ? 2 : 1} of 3 Items</dd></div>
    </dl>
    {answer === null ? <div className="shipment-actions">
      <Button variant="default" onClick={() => respond(false)}>Decline</Button>
      <Button color="yellow" c="dark.9" onClick={() => respond(true)}>Accept</Button>
    </div> : <div className="shipment-actions"><span role="status">{answer ? 'Accepted' : 'Declined'} in preview</span>
      <Button variant="default" onClick={() => respond(null)}>Reset offer</Button></div>}
    {inspected && <DieDetailsDialog title={inspected.kind + ' Cargo Die'} onClose={closeDetails}>
      <Group wrap="nowrap" className="die-details-identity cargo-detail">
        {diePreview(inspected.kind)}
        <Stack gap={2}><Text fw={900}>{inspected.kind} Cargo · Level {levels[inspected.kind]}</Text>
          <Text size="sm" c="dimmed">{inspected.count} required for delivery</Text></Stack>
      </Group>
      <Paper withBorder p="sm" className="die-details-effect"><Text fw={900}>Cargo effect</Text>
        <RichDescription copy={cargoDescription(inspected.kind, levels[inspected.kind])} /></Paper>
      <label className="cargo-level-control">Preview level
        <select value={levels[inspected.kind]} onChange={event => setLevels({ ...levels, [inspected.kind]: Number(event.currentTarget.value) })}>
          {[1, 2, 3].map(level => <option key={level}>{level}</option>)}
        </select>
      </label>
      <Button variant="default" onClick={closeDetails}>Close</Button>
    </DieDetailsDialog>}
  </section>;
}
