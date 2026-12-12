import { GLOSSARY } from './glossary';
import { term, text, type GlossaryTermId, type RichText, type RichTextToken } from './richText';

// Only words explicitly requested by the author become links. Prefer a whole phrase
// (e.g. Round Goal) over an individual word and link each concept once per passage.
const aliases: Partial<Record<GlossaryTermId, readonly string[]>> = {
  round: ['Rounds'], hand: ['Hands'], life: ['Hearts', 'Lives'], flame: ['Flames'],
  diceEffect: ['Dice Effects', 'Effects'], manualReroll: ['Manual Rerolls', 'Reroll', 'Rerolls'],
  capacity: ['capacity'], roundTarget: ['Round Target'], mult: ['Hand Mult'], stoke: ['Stoking'], forge: ['Forging'],
  play: ['Playing'], score: ['Scoring'], bust: ['Busted'], training: ['Train'], roll: ['Rolled'],
};

export function linkTerms(copy: RichText, ids: readonly GlossaryTermId[]): RichText {
  const words = new Map<string, GlossaryTermId>();
  for (const id of ids) for (const label of [GLOSSARY[id].label, ...aliases[id] ?? []])
    words.set(label.toLowerCase(), id);
  if (!words.size) return copy;
  const pattern = new RegExp('\\b(' + [...words.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi');
  const used = new Set(copy.flatMap(token => token.kind === 'term' ? [token.id] : []));
  const result: RichTextToken[] = [];
  for (const token of copy) {
    if (token.kind !== 'text') { result.push(token); continue; }
    let offset = 0;
    for (const match of token.value.matchAll(pattern)) {
      const id = words.get(match[0].toLowerCase())!;
      if (used.has(id)) continue;
      used.add(id);
      if (match.index > offset) result.push(text(token.value.slice(offset, match.index)));
      result.push(term(id, match[0]));
      offset = match.index + match[0].length;
    }
    if (offset < token.value.length) result.push(text(token.value.slice(offset)));
  }
  return result;
}
