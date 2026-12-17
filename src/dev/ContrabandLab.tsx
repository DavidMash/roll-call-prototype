import { useState } from 'react';
import { Select } from '@mantine/core';
import DiceAnimationTester from '../DiceAnimationTester';
import type { SpecialDieType } from '../game/types';

type Slot = [SpecialDieType, number][];
const presets: Record<string, Slot[]> = {
  'Fresh Black Market': [[['blackMarket', 1]], [['basic', 1]]],
  'Nine plays · Black Market II': [[['blackMarket', 2], ['vintage', 1]], [['basic', 1]]],
  'Fully appreciated': [[['blackMarket', 1]], [['golden', 1]]],
  'Copy Golden': [[['bootleg', 2]], [['golden', 2]]],
  'Kingpin first': [[['kingpin', 1]], [['basic', 1]]],
  'Kingpin last': [[['basic', 1]], [['kingpin', 1]]],
  'Trade route': [[['bootleg', 2]], [['blackMarket', 1], ['vintage', 1]], [['kingpin', 1]]],
  'Kingpin chain': [[['bootleg', 2]], [['bootleg', 2]], [['kingpin', 2], ['jealous', 1]]],
  'Cargo and Clockwork': [[['bootleg', 1], ['heavyCargo', 1]], [['liveCargo', 1], ['heavyCargo', 1], ['fragileCargo', 20], ['clockwork', 2]]],
  'Cursed ranks': [[['bootleg', 2]], [['pandora', 1], ['diminished', 2], ['greedy', 1], ['hollow', 1], ['brittle', 1]]],
  'End of Roster': [[['golden', 2]], [['bootleg', 2]]],
  'High PIPS': [[['kingpin', 1000]], [['kingpin', 1000]], [['kingpin', 1000], ['jealous', 4]]],
};
export default function ContrabandLab() {
  const [preset, setPreset] = useState('Trade route');
  return <><Select label="Contraband loadout" data={Object.keys(presets)} value={preset}
    onChange={value => value && setPreset(value)} allowDeselect={false} />
    <DiceAnimationTester key={preset} startingDice={() => presets[preset].map((slot, i) => ({
      editorId: i + 1,
      ...(i === 0 && preset === 'Nine plays · Black Market II' && { blackMarketAppreciation: 180 }),
      ...(i === 0 && preset === 'Fully appreciated' && { blackMarketAppreciation: 100 }),
      effects: slot.map(([type, level]) => ({ type, level })),
    }))}/></>;
}
