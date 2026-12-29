// Compile the isolated B and C controls from the same evaluator as A and D.
const { build } = require('esbuild');
const fs = require('node:fs');
build({
  entryPoints: ['docs/playtesting/phase-7f2/economy.ts'],
  platform: 'node',
  format: 'esm',
  bundle: true,
  outfile: 'artifacts/phase-7f2/economy.mjs',
  plugins: [
    {
      name: 'isolated-window-comparison',
      setup(b) {
        b.onLoad({ filter: /[\\/]engulfment\.ts$/ }, ({ path }) => {
          const source = fs.readFileSync(path, 'utf8');
          const pattern = 'countedPowers(evidenceRounds.map(round => round.multiplier), state.rulesRevision)';
          if (!source.includes(pattern)) throw Error('Check window instrumentation');
          return {
            loader: 'ts',
            contents: source.replace(
              pattern,
              pattern.replace('state.rulesRevision', 'globalThis.studyWindow ?? state.rulesRevision'),
            ),
          };
        });
      },
    },
  ],
}).catch(() => (process.exitCode = 1));
