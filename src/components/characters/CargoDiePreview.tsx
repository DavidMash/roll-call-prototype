import { useEffect, useState } from 'react';
import { RuntimeLoader, useRive, useViewModel, useViewModelInstance, type RiveFile } from '@rive-app/react-canvas';
import wasm from '@rive-app/canvas/rive.wasm?url';
import fallbackWasm from '@rive-app/canvas/rive_fallback.wasm?url';
import { initializeAndBindRiveDieInstance, RIVE_DIE_ARTBOARD, RIVE_DIE_STATE_MACHINE, RIVE_DIE_VIEW_MODEL } from '../../RiveDice';
import type { CargoKind } from '../../game/cargoCopy';
import { resolveDieFinish } from '../../game/dieFinish';
import { createCollectibleDie } from '../../game/dice';

RuntimeLoader.setWasmUrl(wasm);
RuntimeLoader.setWasmFallbackUrl(fallbackWasm);

export type { CargoKind } from '../../game/cargoCopy';
export function CargoDiePreview({ file, kind, level }: { file: RiveFile; kind: CargoKind; level: number }) {
  const { rive, RiveComponent } = useRive({ riveFile: file, artboard: RIVE_DIE_ARTBOARD,
    stateMachine: RIVE_DIE_STATE_MACHINE, autoplay: false, autoBind: false });
  const model = useViewModel(rive, { name: RIVE_DIE_VIEW_MODEL });
  const instance = useViewModelInstance(model, { useNew: true });
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    if (!rive || !instance) return;
    const type = { Live: 'liveCargo', Heavy: 'heavyCargo', Fragile: 'fragileCargo' } as const;
    const { dieColor, pipColor } = resolveDieFinish(createCollectibleDie(0, type[kind], level));
    const bindings = {
      initialFace: 4, targetFace: 4, previewMode: true, initialRoll: false, size: 144,
      dieColor, pipColor,
      liveCargoLevel: kind === 'Live' ? level : 0, liveCargoUsesRemaining: -1,
      heavyCargoLevel: kind === 'Heavy' ? level : 0, heavyCargoRerollsRemaining: -1,
      fragileCargoLevel: kind === 'Fragile' ? level : 0,
    };
    const applied = initializeAndBindRiveDieInstance(rive, instance, bindings, 0);
    if (Object.keys(bindings).some(key => !(key in applied))) { setStatus('unavailable'); return; }
    setStatus('ready');
    rive.play(RIVE_DIE_STATE_MACHINE);
    // Allow the authored preview to settle, then keep the manifest as three stills.
    const timer = window.setTimeout(() => rive.pause(), 250);
    return () => window.clearTimeout(timer);
  }, [rive, instance, kind, level]);
  return <div className="cargo-token" data-status={status} role="img" aria-label={kind + ' Cargo Die preview'}>
    <RiveComponent aria-hidden="true"/>{status === 'unavailable' && <small>Art unavailable</small>}
  </div>;
}
