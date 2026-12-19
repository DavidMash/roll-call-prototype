import { build } from 'esbuild';
import { readFileSync, mkdirSync } from 'node:fs';
const out = 'artifacts/phase-5b4d/simulations';
mkdirSync(out, { recursive: true });
for (const pct of [5, 10, 15])
  await build({
    entryPoints: ['docs/npc-battles/phase-5b4d/api.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: out + '/api' + pct + '.mjs',
    plugins: [
      {
        name: 'study-only-threshold',
        setup(b) {
          b.onLoad({ filter: /battleUpgrades[.]ts$/ }, ({ path }) => {
            const source = readFileSync(path, 'utf8');
            if (!/flurryPercent *= *10n/.test(source)) throw Error('Review Flurry calibration');
            return {
              contents: source.replace(/flurryPercent *= *10n/, 'flurryPercent = ' + pct + 'n'),
              loader: 'ts',
            };
          });
        },
      },
    ],
  });
