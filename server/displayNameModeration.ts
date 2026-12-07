export const DISPLAY_NAME_MODERATION_VERSION = 1;
const forbiddenSkeletons = ['admin', 'administrator', 'moderator', 'mod', 'staff', 'support', 'rollcall',
  'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'faggot'];
const ignorable = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u;
const allowed = /^[\p{L}\p{N} '\u2019_-]+$/u;
const confusables: Record<string, string> = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j',
  'Α': 'a', 'Β': 'b', 'Ε': 'e', 'Ζ': 'z', 'Η': 'h', 'Ι': 'i', 'Κ': 'k', 'Μ': 'm', 'Ν': 'n',
  'Ο': 'o', 'Ρ': 'p', 'Τ': 't', 'Υ': 'y', 'Χ': 'x', 'α': 'a', 'β': 'b', 'ε': 'e', 'ι': 'i',
  'κ': 'k', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'y', 'χ': 'x',
};

export class InvalidDisplayNameError extends Error { constructor() { super('invalid_display_name'); } }

export function normalizeDisplayName(input: unknown): string {
  if (typeof input !== 'string' || ignorable.test(input)) throw new InvalidDisplayNameError();
  const value = input.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if (!value || ignorable.test(value) || !allowed.test(value)) throw new InvalidDisplayNameError();
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value)].length;
  if (graphemes < 3 || graphemes > 24) throw new InvalidDisplayNameError();
  if (/\b(?:https?|www)\b|\.[a-z]{2,}(?:\b|\/)/iu.test(value)) throw new InvalidDisplayNameError();
  const skeleton = [...value.normalize('NFKD')].map(character => confusables[character] ?? character).join('')
    .toLocaleLowerCase('en-US').replace(/\p{M}/gu, '')
    .replace(/[013457@$!]/g, char => ({ '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' }[char]!))
    .replace(/[^a-z0-9]/g, '');
  if (forbiddenSkeletons.some(term => skeleton === term || skeleton.includes(term))) throw new InvalidDisplayNameError();
  return value;
}
