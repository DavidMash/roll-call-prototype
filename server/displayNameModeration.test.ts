import { describe, expect, it } from 'vitest';
import { InvalidDisplayNameError, normalizeDisplayName } from './displayNameModeration';

describe('display name moderation', () => {
  it('normalizes NFKC and whitespace while allowing duplicate-safe Unicode names', () => {
    expect(normalizeDisplayName('  Ａda   Lovelace ')).toBe('Ada Lovelace');
    expect(normalizeDisplayName('Zoë_三')).toBe('Zoë_三');
  });
  it.each(['ab', 'a'.repeat(25), 'Roll Call Support', 'M0derat0r', 'f.u.c.k',
    'https example', `safe\u200Bname`, 'name@example.com'])(`rejects %s`, value => {
    expect(() => normalizeDisplayName(value)).toThrow(InvalidDisplayNameError);
  });
  it('folds common cross-script impersonation confusables and accepts a curly apostrophe', () => {
    expect(normalizeDisplayName('D\u2019Angelo')).toBe('D\u2019Angelo');
    expect(() => normalizeDisplayName('R\u043Ell Call')).toThrow(InvalidDisplayNameError);
  });
});
