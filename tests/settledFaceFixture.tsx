import { MantineProvider } from '@mantine/core';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { RiveDiceProvider, useSharedRiveDiceFile } from '../src/RiveDice';
import { DiceRow } from '../src/components/DiceRow';
import { createCollectibleDie } from '../src/game/dice';
import '../src/styles.css';

function Fixture() {
  const file = useSharedRiveDiceFile();
  const [four, setFour] = React.useState(false);
  const [attempt, retry] = React.useState(1);
  const die = createCollectibleDie(132);
  die.value = four ? 4 : 1;
  const participant = { encounterId: 'fixture', participantId: 'human' as const, attempt: String(attempt) };
  return <RiveDiceProvider {...file} participant={participant}>
    <button onClick={() => setFour(!four)}>Commit without intermediate frames</button>
    <button onClick={() => {retry(attempt+1); setFour(false)}}>Retry</button>
    <div style={{width:80}}><DiceRow dice={[die]} participant={participant} animated display="pips"
      event={null} disabled={false} onClick={()=>{}} onDetails={()=>{}} /></div>
  </RiveDiceProvider>;
}
createRoot(document.body.appendChild(document.createElement('div'))).render(<MantineProvider><Fixture /></MantineProvider>);
