import { questGreetings } from './encounterDialogue';
import type { Quest } from './quests';
import type { GameState } from './types';
import { cartelQuote } from './cartel';
import { collectionQuote, selectedSpecimens } from './collector';
import { heldPelts } from './hunter';

// Presentation only. The original contract and recorded greetings stay immutable.
export const assignmentLines = {
  caravan: {
    first: ["We're looking for someone dependable.", "Going our way? We've a load to move."],
    repeat: [questGreetings.caravan.returning[0], 'We meet again. Room for a few crates?'],
    friendly: ["There you are! We were hoping we'd find you again.", 'We saved the good crates for you.'],
    unfriendly: [questGreetings.caravan.distrusted, "We can't afford another lost shipment."],
    full: ['Every crate, safe and sound.', 'Just as we packed it!'],
    partial: ['Some made it through, at least.', "We'll have to make do with these."],
    missing: ["Where's the Cargo?", 'An empty cart all that way.'],
    damaged: ['We could hear the pieces rattling.'],
    forged: ['You packed all that into one Die?'],
    refuse: ["You're keeping our Cargo?"],
    surprise: ['You? After all our trips together?'],
  },
  cartel: {
    first: ["You're carrying something for us.", 'This shipment goes with you.'],
    repeat: ['You know what to do.', 'Same arrangement as before.'],
    friendly: ['We can trust you with this one.', 'Our most reliable courier.'],
    unfriendly: ['Try not to lose this one.', "We're keeping count."],
    full: ["Good. Everything's here.", 'All accounted for.'],
    partial: ["You're a little short.", "That isn't the whole shipment."],
    missing: ["Where's our merchandise?", 'We expected a shipment.'],
    sold: ['You sold our merchandise?'],
    confiscated: ['The Police got their hands on our goods.'],
    surrendered: ['You handed it over to the Police.'],
    retained: ['Leaving something behind?'],
    refuse: ["That wasn't yours to keep."],
    surprise: ['We trusted you with that.'],
    debt: ["We'll send someone to collect."],
  },
  hunter: {
    first: ["Let's see what you can bring down.", 'Think you can follow a trail?'],
    repeat: [...questGreetings.hunter.returning],
    friendly: [questGreetings.hunter.favored, "I'd know your tracks anywhere."],
    unfriendly: ['Try walking a little quieter.', "Let's see if you hit anything this time."],
    full: ["I knew you'd make a fine hunter.", 'Clean work.'],
    exceptional: ['Quite the haul.', 'Leave a few for me!'],
    partial: ['A start. The rest got away?', 'Lost the trail halfway, did you?'],
    missing: ['Better luck next time.', 'Even the rabbits heard you coming.'],
  },
  collector: {
    first: ["I've been looking everywhere for these.", "Perhaps you've seen one of these?"],
    repeat: [questGreetings.collector.returning[2], 'One small gap in my collection.'],
    friendly: ['My favorite fellow enthusiast!', "I knew you'd find me something special."],
    unfriendly: ['Do check the details this time.', 'Perhaps a simpler request.'],
    full: ['Exactly what I was hoping for.', 'A perfect fit!'],
    partial: ['Close, but the collection remains incomplete.', 'Still a gap on the shelf.'],
    missing: ['Nothing for the collection?', 'The search continues.'],
    inspect: ['May I see what you brought?'],
    forged: ['A fascinating combination.', 'Two treasures in one!'],
    refuse: ['Keeping it for your own collection?'],
    surprise: ['I already cleared a shelf for you.'],
  },
  pilgrim: {
    first: ['Could you show me how you do that?', 'Can I learn a Hand from you?'],
    repeat: ["I think I'm getting the hang of it.", 'Ready for another lesson?'],
    friendly: ['I practiced just like you showed me!', "I've been waiting to show you what I learned."],
    unfriendly: ['Do you have time for me today?', 'Just one lesson? Please?'],
    full: ['Count on me in the Final Trial!', "I'll be beside you at the castle!"],
    missing: ['I still need more practice.', "I haven't quite got it yet."],
  },
  hexer: {
    first: ['Consider it a gift.'],
    repeat: ['Another little friend for you.', 'I brought you something.'],
    friendly: ["I knew you'd appreciate another one.", 'You take such good care of them.'],
    unfriendly: ['Perhaps this one will last a little longer.', 'Try to keep this one, dear.'],
    full: ['And how have you two been getting along?', 'Oh, it likes you!'],
    missing: ["I see you've misplaced my gift.", 'Gone already?'],
    repeated: ['Again? They do have feelings, you know.', 'You never keep them long.'],
    surprise: ['But I thought you liked my gifts.'],
    pending: ["Oh, I see. So that's how it is."],
  },
} as const;
export type Presenter = keyof typeof assignmentLines;
export function assignmentLine(id: Presenter, key: string, visit: number) {
  const lines: Readonly<Record<string, readonly string[]>> = assignmentLines[id];
  const pool = lines[key];
  if (!pool) throw Error('Unknown assignment dialogue ' + id + '/' + key);
  return pool[visit % pool.length];
}
export function meeting(favor: number, count: number) {
  return favor >= 2 ? 'friendly' : favor <= -2 ? 'unfriendly' : count ? 'repeat' : 'first';
}
export function presenterLine(s: GameState, q: Quest, offer = false) {
  if ((s.rulesRevision ?? 1) < 29 || !q.arrival || !Object.hasOwn(assignmentLines, q.character)) return;
  const id = q.character as Presenter;
  const prior = s.quests?.contracts.filter((p) => p.character === id && p.chapter < q.chapter) ?? [];
  const favor = s.quests?.favor[id] ?? 0;
  const say = (key: string) => assignmentLine(id, key, prior.length);
  if (offer) {
    // Keep occasional geographic and late-campaign observations that were
    // already chosen when the contract was written.
    if (prior.length && (id === 'caravan' || id === 'hunter' || id === 'collector')) {
      const lines = questGreetings[id];
      const recorded = q.terms.dialogue?.[0];
      if (recorded === lines.late || ('kingdom' in lines && recorded === lines.kingdom)) return recorded;
    }
    return say(meeting(favor, prior.length));
  }
  if (q.lesson) return say(q.failure ? 'missing' : 'full');
  if (q.hunt) {
    const n = q.hunt.delivered ?? heldPelts(s);
    return say(
      !n ? 'missing' : n < q.terms.requirements[0].required ? 'partial' : n >= 4 ? 'exceptional' : 'full',
    );
  }
  if (q.curse)
    return say(
      !q.failure
        ? 'full'
        : favor >= 2
          ? 'surprise'
          : prior.some((p) => p.curse && p.failure) || favor < 0
            ? 'repeated'
            : 'missing',
    );
  const review = q.cartel?.review ?? q.collection?.review;
  if ((review?.decision ?? q.delivery?.decision) === 'keep') return say(favor >= 2 ? 'surprise' : 'refuse');
  if (q.delivery) {
    const dice = q.delivery.quote?.dice ?? [];
    return say(
      q.failure?.includes('Fragile Cargo broke')
        ? 'damaged'
        : !dice.length
          ? 'missing'
          : q.failure
            ? 'partial'
            : dice.some((d) => d.effects.length > 1)
              ? 'forged'
              : 'full',
    );
  }
  if (q.collection?.review) {
    const quote = collectionQuote(q);
    return say(
      !q.collection.review.dice.length
        ? 'missing'
        : !quote.levels
          ? 'inspect'
          : selectedSpecimens(q).some((d) => d.effects.length > 1)
            ? 'forged'
            : quote.complete
              ? 'full'
              : 'partial',
    );
  }
  if (q.cartel?.review) {
    if (q.cartel.surrendered) return say('surrendered');
    const quote = cartelQuote(q);
    if (quote.complete) return say('full');
    if (q.cartel.review.selected.length < q.cartel.review.dice.length) return say('retained');
    const issued = q.cartel.issued ?? [];
    for (let i = s.historyV2.length - 1; i >= 0; i--) {
      const e = s.historyV2[i];
      if (
        e.timelineId !== s.historyV2TimelineId ||
        e.participant ||
        e.round < (q.chapter - 1) * 6 + q.arrival
      )
        continue;
      if (
        e.kind === 'shop_transaction' &&
        e.transaction.type === 'dice_sold' &&
        issued.includes(e.transaction.dieId)
      )
        return say('sold');
      if (
        e.kind === 'contraband' &&
        e.operation === 'confiscation' &&
        e.removed?.some((n) => issued.includes(n))
      )
        return say('confiscated');
    }
    return say(quote.dice.length ? 'partial' : 'missing');
  }
}
