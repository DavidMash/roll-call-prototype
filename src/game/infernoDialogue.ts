import type { GameState } from './types';

export const INFERNO_GREETINGS = {
  first: ["Well, well…", "I've been watching you.", "Quite the talent you have for destruction.", "Tell me… have you ever played with fire?"],
  returning: ["There you are!", "Let's see what you've done with my gifts."],
  closeCall: ["There you are.", "That was a little closer than I'd have liked."],
  familiar: ["Look at you go!", "I wish you could have seen it from here."],
  late: ["Look how far we've come.", "Do you remember those five little Dice you started with?"],
  collector: ["Such a curious little fellow.", "I wonder what he'd give for one of my Flames."],
  hexer: ["That tiresome little creature again?", "How persistent."],
  delivery: ["How very neighborly of you.", "Now, where were we?"],
  keptCargo: ["Well, they did give it to you.", "Now, what have you brought me?"],
  hunt: ["Quite the little hunter you've become.", "Let's see how your Flames have grown."],
};

export function chapterGreeting(state: GameState, chapter: number): keyof typeof INFERNO_GREETINGS {
  if (chapter === 1) return 'first';
  if (state.lives === 1) return 'closeCall';
  if (chapter % 3 !== 0) {
    const quest = state.quests?.contracts.find(q => q.chapter === chapter);
    if (quest?.character === 'caravan' && quest.settlement?.outcome === 'completed') return 'delivery';
    if (quest?.character === 'caravan' && quest.settlement?.outcome === 'refused') return 'keptCargo';
    if (quest?.character === 'collector') return 'collector';
    if (quest?.hunt && Object.keys(quest.hunt.captures).length >= 3) return 'hunt';
    if (state.historyV2.some(e => e.kind === 'hexer_lifecycle' && e.event.chapter === chapter
      && (e.event.kind === 'manifestation' || e.event.kind === 'affliction'))) return 'hexer';
  }
  if (chapter >= 8 && chapter % 2 === 0) return 'late';
  return chapter % 3 === 0 ? 'familiar' : 'returning';
}
