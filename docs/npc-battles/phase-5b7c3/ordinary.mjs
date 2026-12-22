// Swap only the extracted Round Goal lookup in memory. Preserve other local gameplay work.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const old = execFileSync('git', ['show', 'd2a29f0e80da9df869bd9ab1f248a9cb29725de9:src/game/effects.ts'], {
  encoding: 'utf8',
});
const block = old.slice(
  old.indexOf('    const bossType = this.state.bossSchedule[this.state.round]'),
  old.indexOf('    const { chapter: _targetChapter'),
);
assert(block.includes('bossForGoalRound'));
const results = [];
for (const legacy of [true, false]) {
  const outfile = 'artifacts/phase-5b7c3/' + (legacy ? 'before' : 'after') + '.cjs';
  await build({
    entryPoints: ['docs/npc-battles/phase-5b2/compare.ts'],
    bundle: true,
    platform: 'node',
    outfile,
    plugins: legacy
      ? [
          {
            name: 'previous-lookup',
            setup(b) {
              b.onLoad({ filter: /[\\/]game[\\/]effects\.ts$/ }, ({ path }) => {
                const s = readFileSync(path, 'utf8');
                const i = s.indexOf('    const { bossType, bossSilenced, targetBreakdown } = scheduledGoal');
                assert(i > 0);
                const contents = (
                  s.slice(0, i) +
                  block +
                  s.slice(s.indexOf('    const { chapter: _targetChapter'))
                ).replace(
                  'import { scheduledGoal }',
                  "import { bossTypeForRound } from './bosses'; import { getEncounterGoalBreakdown, startingTargetForScenario }",
                );
                return { contents, loader: 'ts' };
              });
            },
          },
        ]
      : [],
  });
  results.push(execFileSync(process.execPath, [outfile], { encoding: 'utf8' }));
}
assert.equal(results[0], results[1]);
console.log(results[1]);
