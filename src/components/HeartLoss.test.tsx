import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { HeartLoss } from './Resolution';

it.each([[3, 3], [3, 2], [3, 1], [1, 0]])('fractures only committed losses from %i to %i', (before, after) => {
  const html = renderToStaticMarkup(<HeartLoss before={before} after={after} />);
  expect(html).toContain(before + ' Hearts, ' + after + ' remaining');
  expect(html.match(/<b>/g) ?? []).toHaveLength(2 * (before - after));
});
