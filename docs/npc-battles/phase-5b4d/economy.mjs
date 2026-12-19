import * as m from '../../../artifacts/phase-5b4d/simulations/api10.mjs';
for (const mode of ['normal', 'renewable'])
  for (const q of [0, 5])
    for (const f of [false, true]) {
      const s = m.fixtureSettings('Early victory');
      s.opponent.score = '0';
      s.zone = '100000';
      s.upgrades = { quicken: q, flurry: f };
      m.equipHuman(s, 'income');
      s.human.rerolls = 3;
      delete s.human.ranks;
      s.human.hands = m.fixtureSettings('Equal boards').human.hands;
      if (mode === 'renewable') s.human.hands = ['chance'];
      const b = new m.CompetitiveBattle(m.configuredBattle(s));
      for (let n = 0; n <= 100; n++) {
        if (!b.claimable) throw Error('Expected claimable player turn');
        const { board: h, inventory } = b.inspect('human');
        const play = m.battlePlays(h).sort((a, b) => b.dieIds.length - a.dieIds.length)[0];
        if ([0, 7, 20, 100].includes(n) || !play)
          console.log(
            mode,
            q,
            f,
            n,
            b.turn,
            h.gold - s.human.gold,
            h.temper - s.human.temper,
            ...['vintage', 'blackMarket'].map((type) =>
              Object.values(inventory.instances).reduce(
                (a, d) =>
                  a +
                  (type === 'vintage'
                    ? d.effects.find((e) => e.type === 'vintage')?.persistent.vintageAppreciation || 0
                    : d.blackMarketAppreciation || 0),
                0,
              ),
            ),
          );
        if (!play || n === 100) {
          const receipt = b.submit(b.command({ type: 'CLAIM_VICTORY' }));
          if (receipt.error || !b.result) throw Error('Claim failed');
          break;
        }
        const r = b.submit(b.command(play));
        if (r.error) throw Error(r.error);
      }
    }
