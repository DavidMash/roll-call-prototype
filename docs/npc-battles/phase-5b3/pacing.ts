// Offline, deterministic diagnostic. No controller is exported to the application.
import { CompetitiveBattle } from '../../../src/game/battle';
import { battlePlays } from '../../../src/game/battleAvailability';
import { configuredBattle, fixtureSettings, type Preset } from '../../../src/dev/battleFixtures';
import { activeEncounterDice } from '../../../src/game/bosses';
const reports = [];
for (const preset of [
  'Equal boards',
  'Beginner opponent',
  'Police-inspired',
  'Enforcer-inspired',
  'Free Play chain',
  'Scorecard refresh',
] as Preset[]) {
  const runs = [];
  for (let seed = 0; seed < 24; seed++) {
    const settings = fixtureSettings(preset);
    settings.seed = 'pacing-' + seed;
    if (preset === 'Scorecard refresh') {
      for (const id of ['human', 'opponent'] as const) {
        settings[id].hands = ['chance'];
        settings[id].used = [];
      }
    }
    const battle = new CompetitiveBattle(configuredBattle(settings));
    let refresh = 0,
      solo = 0,
      freePlays = 0,
      early = 0;
    const manual = { human: 0, opponent: 0 };
    for (let decision = 0; decision < 100 && !battle.result; decision++) {
      const actor = battle.active,
        board = battle.inspect(actor).board;
      if (battle.claimable) {
        early++;
        battle.submit(battle.command({ type: 'CLAIM_VICTORY' }));
        break;
      }
      const plays = battlePlays(board);
      const isSolo = battle.status(actor === 'human' ? 'opponent' : 'human').stage === 'finished';
      const action =
        plays.find((p) => p.hand !== 'chance') ??
        plays[0] ??
        (battle.status(actor).stage === 'recovery'
          ? { type: 'DECLINE_RECOVERY' as const }
          : activeEncounterDice(board)
              .map((d) => ({ type: 'MANUAL_REROLL' as const, dieIds: [d.id] }))
              .find((a) => !battle.error(battle.command(a))));
      if (!action) throw Error('No legal diagnostic action');
      const result = battle.submit(battle.command(action));
      if (result.error) throw Error(result.error);
      if (action.type === 'PLAY') {
        manual[actor]++;
        if (isSolo) solo++;
      }
      freePlays += result.events.filter(
        (e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource && e.playSource !== 'manual',
      ).length;
      refresh += result.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
    }
    const scores = ['human', 'opponent'].map((id) => battle.inspect(id as 'human' | 'opponent').board.score);
    runs.push({
      manual,
      freePlays,
      total: manual.human + manual.opponent,
      refresh,
      solo,
      early,
      capped: !battle.result,
      tie: scores[0] === scores[1],
      exhausted: ['human', 'opponent'].filter(
        (id) => battle.status(id as 'human' | 'opponent').stage === 'finished',
      ).length,
    });
  }
  const values = (fn: (r: (typeof runs)[number]) => number) => runs.map(fn).sort((a, b) => a - b);
  const med = (fn: (r: (typeof runs)[number]) => number) => {
    const n = values(fn);
    return (n[11] + n[12]) / 2;
  };
  reports.push({
    preset,
    n: runs.length,
    human: med((r) => r.manual.human),
    opponent: med((r) => r.manual.opponent),
    turns: med((r) => r.total),
    maxTurns: values((r) => r.total).at(-1),
    solo: med((r) => r.solo),
    maxSolo: values((r) => r.solo).at(-1),
    cyclesOccurred: runs.filter((r) => r.refresh).length,
    freePlays: runs.reduce((n, r) => n + r.freePlays, 0),
    refreshes: runs.reduce((n, r) => n + r.refresh, 0),
    early: runs.filter((r) => r.early).length,
    ties: runs.filter((r) => r.tie && !r.capped).length,
    finishedBoards: runs.reduce((n, r) => n + r.exhausted, 0),
    capped: runs.filter((r) => r.capped).length,
  });
  console.log(JSON.stringify(reports.at(-1)));
}
