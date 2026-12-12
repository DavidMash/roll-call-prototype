import { bossRewardForEncounter, bossTemperForEncounter } from '../game/config';
import { term, text } from '../game/richText';
import { RichDescription } from './RichDescription';

export function EncounterBonus({ miniBoss }: { miniBoss: boolean }) {
  return <RichDescription copy={[text(`Clear bonus · +${bossRewardForEncounter(miniBoss)} `),
    term('gold'), text(` +${bossTemperForEncounter(miniBoss)} `), term('temper')]} />;
}
