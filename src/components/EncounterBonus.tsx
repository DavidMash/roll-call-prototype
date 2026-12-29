import { TREASURY_GOLD, TREASURY_TEMPER } from '../game/treasuries';
import { bossRewardForEncounter, bossTemperForEncounter } from '../game/config';
import { term, text } from '../game/richText';
import { RichDescription } from './RichDescription';

export function EncounterBonus({ miniBoss, treasury, treasuryPaid, revision=1 }: { revision?: number; miniBoss: boolean; treasury?: boolean; treasuryPaid?: boolean }) {
  if (treasuryPaid) return <>Treasury reward already collected this Chapter.</>;
  if (treasury && revision >= 24) return <>Clear to collect the Gold pot. Bust loses it.</>;
  return <RichDescription copy={[text(`${treasury ? 'On completion' : 'Clear bonus'} · +${treasury ? TREASURY_GOLD : bossRewardForEncounter(miniBoss)} `),
    term('gold'), text(` +${treasury ? TREASURY_TEMPER : bossTemperForEncounter(miniBoss)} `), term('temper')]} />;
}
