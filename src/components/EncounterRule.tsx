import { linkTerms } from '../game/linkedCopy';
import { text } from '../game/richText';
import type { encounterInfo } from '../game/bosses';
import { RichDescription } from './RichDescription';

export function EncounterRule({ encounter }: { encounter: ReturnType<typeof encounterInfo> }) {
  return encounter.kingdom || encounter.treasury ? <RichDescription copy={linkTerms([text(encounter.shortRule)],
    ['leftHand', 'rightSectionHand', 'hand', 'manualReroll', 'treasury', 'exposedFace', 'roundTarget'])}/> : encounter.shortRule;
}
