import './cargoManifest.css';
import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { RichDescription } from '../RichDescription';
import { cargoDescription } from '../../game/cargoCopy';
import { useSharedRiveDiceFile } from '../../RiveDice';
import { DieDetailsDialog } from '../DieDetailsDialog';
import { CargoDiePreview, type CargoKind } from './CargoDiePreview';

export type CargoManifestRow = { kind: CargoKind; count: number; current?: number };

export function CargoManifest({ shipment, previewLevels = false }: { shipment: CargoManifestRow[]; previewLevels?: boolean }) {
  const { riveFile, status } = useSharedRiveDiceFile();
  const [inspected, setInspected] = useState<CargoManifestRow | null>(null);
  const [levels, setLevels] = useState<Record<CargoKind, number>>({ Live: 1, Heavy: 1, Fragile: 1 });
  const opener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!inspected) opener.current?.focus({ preventScroll: true });
  }, [inspected]);
  function closeDetails() {
    // The nested glossary handles its own Escape and restores its term button.
    if (!document.querySelector('.definition-popup')) setInspected(null);
  }
  function diePreview(kind: CargoKind) {
    return status === 'success' && riveFile ? <CargoDiePreview file={riveFile} kind={kind} level={levels[kind]}/>
      : <span className="cargo-token">{status === 'failed' ? 'Art unavailable' : '…'}</span>;
  }

  return <>
    <div className="cargo-manifest">{shipment.map(item => <button key={item.kind} type="button"
      aria-label={'Inspect ' + item.kind + ' Cargo Die'} aria-haspopup="dialog" onClick={event => { opener.current = event.currentTarget; setInspected(item); }}>
      {diePreview(item.kind)}<strong>{item.current !== undefined ? item.current + ' / ' + item.count : item.count + ' ×'} {item.kind}</strong><span>Cargo {item.count === 1 ? 'Die' : 'Dice'}</span>
    </button>)}</div>
    {inspected && <DieDetailsDialog title={inspected.kind + ' Cargo Die'} onClose={closeDetails}>
      <Group wrap="nowrap" className="die-details-identity cargo-detail">
        {diePreview(inspected.kind)}
        <Stack gap={2}><Text fw={900}>{inspected.kind} Cargo · Level {levels[inspected.kind]}</Text>
          <Text size="sm" c="dimmed">{inspected.count} required for delivery</Text></Stack>
      </Group>
      <Paper withBorder p="sm" className="die-details-effect"><Text fw={900}>Cargo effect</Text>
        <RichDescription copy={cargoDescription(inspected.kind, levels[inspected.kind])} /></Paper>
      {import.meta.env.DEV && previewLevels && <label className="cargo-level-control">Preview level
        <select value={levels[inspected.kind]} onChange={event => setLevels({ ...levels, [inspected.kind]: Number(event.currentTarget.value) })}>
          {[1, 2, 3].map(level => <option key={level}>{level}</option>)}
        </select>
      </label>}
      <Button variant="default" onClick={closeDetails}>Close</Button>
    </DieDetailsDialog>}
  </>;
}
