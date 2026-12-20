// Standalone persistence probes for decisions between Flame effects and for an exact score stress case.
import assert from 'node:assert/strict';
import { recoveryFixture } from '../../../src/dev/integratedFixtures';
import { unlockFixtureShop } from '../../../src/dev/kingdoms/fixtures';
import { fixtureChunks } from '../../../src/dev/battleRecovery';
import { MemoryRunRepository } from '../../../src/game/runRepository';
import { sessionForState } from '../../../src/game/ledger';
import { placeFlameInstance } from '../../../src/game/flames';
import { battlePlays } from '../../../src/game/battleAvailability';
import { openBattle, acceptedBattleCommand, restoreBattle } from '../../../src/game/battlePersistence';
import { encodePortableJson } from '../../../src/game/portableJson';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
import type { BattleAction } from '../../../src/game/battle';

for (const name of ['human', 'huge'] as const) {
  const { run, launch } = recoveryFixture(name);
  if (name === 'human') placeFlameInstance(run, 'burnItDown', 50);
  unlockFixtureShop(run);
  const repo = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(run), fixtureChunks(run));
  const { battle: b, resolution: r } = openBattle(run, launch);
  await repo.commit('normal', r.session, [r.ledgerChunk]);
  const board = () => b.inspect('human').board;
  async function act(a: BattleAction) {
    const c = b.command(a);
    const reply = b.submit(c);
    assert(!reply.error, reply.error);
    const step = acceptedBattleCommand(run, b, c);
    await repo.commit('normal', step.session, [step.ledgerChunk]);
    const dest = new MemoryRunRepository();
    const wire = JSON.stringify(await repo.exportSnapshot('normal'));
    await dest.importSnapshot(JSON.parse(wire), { replaceExisting: false });
    const restored = restoreBattle((await dest.load('normal'))!.session.state);
    for (const id of ['human', 'opponent'] as const) {
      assert.deepEqual(encodePortableJson(restored.inspect(id)), encodePortableJson(b.inspect(id)));
    }
    assert.equal(restored.configuration.referenceGoal, b.configuration.referenceGoal);
    assert.equal(restored.difference, b.difference);
    assert.equal(restored.required, b.required);
    assert.equal(restored.endZone, b.endZone);
    console.log(
      name,
      a.type,
      board().chargeXMult,
      board().chargeArmed,
      board().score.toString().length,
      wire.length,
    );
  }
  if (name === 'huge') await act(planNpc(observeBattle(b), launch.controller).action);
  await act(battlePlays(board()).find((p) => p.hand === 'chance')!);
  if (name === 'huge') {
    assert(board().score.toString().length > 400);
  } else {
    await act({ type: 'ACTIVATE_BURN_IT_DOWN' });
    assert(board().chargeXMult > 1);
    await act({ type: 'TOGGLE_CHARGE' });
    assert(board().chargeArmed);
    await act(battlePlays(board())[0]);
    assert(!board().chargeArmed);
  }
}

import { finishFixture, configuredBattle } from '../../../src/dev/battleFixtures';
import { syncActiveDiceProjection } from '../../../src/game/inventory';
{
  const { run, launch, settings } = recoveryFixture('trial');
  finishFixture(settings, 'chain');
  const config = configuredBattle(settings);
  run.handLevels.chance = 1;
  run.diceInventory = config.human.inventory;
  syncActiveDiceProjection(run);
  launch.offer.opponent = config.opponent;
  launch.offer.endZone = 4n;
  const repo = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(run), fixtureChunks(run));
  const { battle: b, resolution } = openBattle(run, launch);
  await repo.commit('normal', resolution.session, [resolution.ledgerChunk]);
  for (const hand of ['chance', 'chance', 'sixes', 'sixes', 'fives', 'fives', 'fours']) {
    const move = battlePlays(b.inspect(b.active).board).find((p) => p.hand === hand)!;
    const c = b.command(move);
    assert(!b.submit(c).error);
    const step = acceptedBattleCommand(run, b, c);
    await repo.commit('normal', step.session, [step.ledgerChunk]);
    const wire = JSON.stringify(await repo.exportSnapshot('normal'));
    const dest = new MemoryRunRepository();
    await dest.importSnapshot(JSON.parse(wire), { replaceExisting: false });
    const restored = restoreBattle((await dest.load('normal'))!.session.state);
    assert.equal(restored.required, b.required);
    if (b.turn > 1) assert(b.lastStand);
    console.log('chain', b.sequence, b.turn, b.required, wire.length);
  }
}
