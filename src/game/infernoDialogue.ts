import { observationDue } from './encounterDialogue';
import {classifyRunHistoryV2Timelines} from './runHistoryV2Timeline';
import type { GameState } from './types';

export const INFERNO_GREETINGS = {
  first: ["Well, well…", "I've been watching you.", "Quite the talent you have for destruction.", "Tell me… have you ever played with fire?"],
  returning: ["There you are!", "Let's see what you've done with my gifts."],
  early: ["I knew you'd find a use for that.", "You're getting rather good at this."],
  nextKingdom: ["Another kingdom down.", "Where shall we go next?"],
  declines: ["Still determined to do things your way?", "I do admire that about you."],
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
  if (observationDue(state.seed, 'inferno', chapter)) {
    if (state.lives === 1) return 'closeCall';
    const history=(state.rulesRevision??1)>=18
      ? classifyRunHistoryV2Timelines(state.historyV2,state.historyV2Coverage).canonicalEvents() : state.historyV2;
    const declines = history.filter(event => event.kind === 'chapter_inferno' && event.step === 'declined');
    if (declines.length >= 2) return 'declines';
    const quest = state.quests?.contracts.find(q => q.chapter === chapter);
    if (quest?.character === 'caravan' && quest.settlement?.outcome === 'completed') return 'delivery';
    if (quest?.character === 'caravan' && quest.settlement?.outcome === 'refused') return 'keptCargo';
    if (quest?.character === 'collector') return 'collector';
    if (quest?.settlement?.outcome === 'completed' && (quest.hunt?.delivered ?? 0) >= 2) return 'hunt';
    if (history.some(e => e.kind === 'hexer_lifecycle' && e.event.chapter === chapter
      && (e.event.kind === 'manifestation' || e.event.kind === 'affliction'))) return 'hexer';
  }
  if (chapter >= 8 && chapter % 4 === 1) return 'nextKingdom';
  if (chapter < 8 && chapter % 3 === 1) return 'early';
  if (chapter >= 8 && chapter % 2 === 0) return 'late';
  return chapter % 3 === 0 ? 'familiar' : 'returning';
}
