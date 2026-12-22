// Imported only by the local Worker and tests. The client supplies commands, never an encounter configuration.
import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../server/dailyRunVerifier';
import { recoveryFixture, cases, recoveryCases } from '../src/dev/integratedFixtures';
import { availableShopStages } from '../src/game/engine';
import { sessionForState, chunkForResolution } from '../src/game/ledger';
import type { Action } from '../src/game/types';
import { allCampaigns as campaigns, makeCampaign, campaignLaunch } from '../src/dev/campaign';
export function verifyFixture({ name, actions }: { name: string; actions: Action[] }) {
  const key = [...cases, ...recoveryCases].find((k) => k === name);
  const campaign = campaigns.find((c) => c === name);
  if ((!key && !campaign) || !Array.isArray(actions)) throw Error('Unknown challenge');
  const { run, launch } = recoveryFixture(key ?? 'trial');
  const start = campaign ? makeCampaign(campaign) : undefined;
  if (start)
    return replayDailyActions(
      { ...dailyChallengeAt(), startingSetup: 'local-battle-v3', seed: start.state.seed },
      actions,
      Object.assign(() => start, { encounter: (_: unknown, s: typeof run) => campaignLaunch(s) }),
    );
  if (run.nextActionId) throw Error('Requires a pristine challenge');
  const challenge = { ...dailyChallengeAt(), startingSetup: 'local-battle-v3', seed: run.seed };
  const setup: DailySetupFactory = () => ({
    state: run,
    session: sessionForState(run),
    events: [],
    ledgerChunk: chunkForResolution(run, null, null, 0),
  });
  setup.encounter = (_, s) =>
    !s.battleJournal ||
    (s.battleJournal.retry && s.shop?.exitUnlocked && s.shop.stage === availableShopStages(s).at(-1))
      ? launch
      : undefined;
  return replayDailyActions(challenge, actions, setup);
}
