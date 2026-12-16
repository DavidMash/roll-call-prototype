import { effect, term, text, type RichText } from './richText';
export type CargoKind = 'Live' | 'Heavy' | 'Fragile';

export function cargoDescription(kind: CargoKind, level: number): RichText {
  switch (kind) {
    case 'Live':
      return [text('Automatically '), term('roll', 'rolls'), text(' after each of the first ' + 3 * level + ' '),
        term('hand', 'Hands'), text(' played each '), term('round'), text(", even if this Die wasn't played. "),
        text('Gains 3 automatic rolls per level. Automatic rolls do not consume '), term('manualReroll', 'Manual Rerolls'), text('.')];
    case 'Heavy':
      return [text('Spend ' + level + ' '), term('manualReroll', level === 1 ? 'Manual Reroll' : 'Manual Rerolls'),
        text(' on this Die to unlock manual rerolling for the remainder of the '), term('round'),
        text('. Requires 1 additional Manual Reroll per level. Unlocking does not change the Die’s '), term('exposedFace', 'face'), text('.')];
    case 'Fragile':
      return [text('Has a ' + Math.min(100, 5 * level) + '% chance to break when '), term('play', 'played'),
        text(' in a '), term('leftHand', 'Left Hand'),
        text(level === 1 ? ', permanently converting its Fragile Cargo level into a ' : ', permanently converting its ' + level + ' Fragile Cargo levels into ' + level + ' '),
        effect({ kind: 'die', id: 'basic' }, 'Basic'), text(level === 1 ? ' level.' : ' levels.'),
        text(' Safe to play in '), term('rightSectionHand', 'Right Hands'), text('.'),
        text(' Break chance increases by 5 percentage points per level. Other forged '), term('diceEffect', 'effects'),
        text(' remain intact. Breaking fails an active Caravan delivery Quest.')];
  }
}
