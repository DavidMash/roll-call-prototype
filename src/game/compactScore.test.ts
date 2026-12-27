import {it,expect} from 'vitest';
import {compactScore,compactProgress,formatExactScore} from './copy';
import {compact} from '../dev/battleClimax';
import {fitScoreText} from './scoreProjection';

it('agrees across projections and battles without promoting near misses',()=>{
  for(const [n,s] of [
    [999n,'999'],[1000n,'1,000'],[10000n,'10,000'],[100000n,'100,000'],[999999n,'999,999'],
    [1000000n,'1M'],[1250000n,'1.25M'],[12500000n,'12.5M'],[999999999n,'999M'],
    [10n**9n,'1B'],[8910000000n,'8.91B'],[10n**10n,'10B'],[10n**12n,'1T'],
    [1250000000000n,'1.25T'],[10n**15n-1n,'999T'],[10n**15n,'1 × 10¹⁵'],[10n**405n,'1 × 10⁴⁰⁵']
  ] as const) {
    expect(compact(n)).toBe(s);
    expect(fitScoreText(formatExactScore(n))).toBe(s);
  }
  expect(compactScore(-8910000000n)).toBe('−8.91B');
  for(const n of [2n**53n,10n**400n+2n]){
    expect(compactProgress(n-1n,n)).toBe('1 short');
    expect(compactProgress(n+1n,n)).toBe('1 over');
    expect(formatExactScore(n-1n)).not.toBe(formatExactScore(n));
  }
});
