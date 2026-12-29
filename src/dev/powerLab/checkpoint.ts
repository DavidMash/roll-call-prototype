import { guardCamp } from '../guardianFixture';
import { controlled } from '../victoryReview';
import { journey } from '../camp/journey';
import { guardianLaunch } from '../king';
import { streetLaunch } from '../alliedTrial';
import { fixtureChunks } from '../battleRecovery';
import { openEncounter } from '../../game/battlePersistence';
import { targetForRound } from '../../game/goals';
import { KINGDOMS, type KingdomId } from '../../game/kingdoms';
import { equipReview } from '../pressureReview';

// Only the seeded journey uses naturally earned inventory and Inferno.
export function checkpoint(key: string) {
  if (key === 'earned') return journey('clock-22', 34, 'right', 'power', 'pass');
  const [chapter, name, mode, index] = key.split('-');
  const ch = Number(chapter);
  const road = ['police', 'failed', 'enforcer', 'hexer'].includes(key);
  if (!road && (!Object.hasOwn(KINGDOMS, name) || !Number.isInteger(ch) || ch < 1 || ch > 100))
    throw Error('Unknown POWER checkpoint');
  const s = road
    ? controlled(key === 'failed' ? 'police' : key, true, 34)
    : guardCamp(
        name as KingdomId,
        Number(index) || 0,
        mode === 'ally' ? 'Wanderer' : undefined,
        ch,
        undefined,
        34,
      );
  if (key === 'failed') s.routing!.gate!.stop.initiative = 'failedEscape';
  const level = road ? 5 : ch;
  if (level > 1) {
    equipReview(s, level < 4 ? 2 : 3, mode === 'win' ? 'extreme' : 'balanced');
    s.rulesRevision = 34;
    const growth = targetForRound(level * 6, null, undefined, undefined, 34) / 400n;
    s.infernoMultiplier = mode === 'loss' ? 1n : mode === 'win' ? growth * 4n : growth / 3n || 1n;
  }
  if (!road) delete s.shop!.arrival;
  const run = openEncounter(s, road ? streetLaunch(s) : guardianLaunch(s)).resolution;
  return { run, chunks: fixtureChunks(s) };
}
