import { evaluateEngulfmentOffering, ownedEngulfmentAssets } from './engulfment';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import { hashSeed } from './rng';
import type { GameState } from './types';

export function recognized(run: GameState) {
  // A completed evaluation is also the durable receipt for its opening scene.
  if (run.engulfmentLevel > 0 || run.infernoMeter.lastPresentedFlamePower > 1) return true;
  return classifyRunHistoryV2Timelines(run.historyV2, run.historyV2Coverage).canonicalEvents()
    .some(e => e.kind === 'chapter_inferno' && e.step === 'evaluated' && (e.power ?? 1) > 1);
}

const embers = ['The flames rise again.', 'Something stirs beneath the embers.',
  'The fire burns a little brighter tonight.', 'The embers pulse with unfamiliar warmth.'];
const strong = ['Now we’re getting somewhere.', 'You have my attention.', 'Again.'];
const weak = ['You could do more.', 'What are you holding back?'];
const remarks = {
  declines: 'Still determined to do things your way?',
  closeCall: 'One Heart left. What will you risk?',
  collector: 'What would he give for one of my Flames?',
  hexer: 'That persistent little creature.',
  delivery: 'And what have you brought me?',
  keptCargo: 'You kept the cargo. What else will you keep?',
  hunt: 'You’ve acquired a taste for the hunt.',
};

export function infernoStory(run: GameState) {
  const visit = run.infernoVisit!;
  const pick = (lines: string[]) => lines[hashSeed(JSON.stringify([run.seed,'campfire',visit.chapter])) % lines.length];
  if (visit.chapter === 1) return {stage:'discovery',line:'Your campfire suddenly flares up.',
    second:'You peer into the lapping flames. Something is offering you power.'} as const;
  const assets = ownedEngulfmentAssets(run);
  // Match the precision stored by performInfernoEvaluation for Chapter visits.
  const power = assets.length ? Number(evaluateEngulfmentOffering(run,assets).offeringMultiplier.toFixed(12)) : 1;
  if (!recognized(run)) return power > 1
    ? {stage:'recognition',line:'So. You know how to use them.'} as const
    : {stage:'temptation',line:pick(embers)} as const;
  const contextual = Object.hasOwn(remarks,visit.greeting) ? remarks[visit.greeting as keyof typeof remarks] : undefined;
  return {stage:'return',line:contextual ?? (power <= 1 ? pick(weak) :
    power > run.infernoMeter.lastPresentedFlamePower ? pick(strong) : 'Show me what you’ve done.')} as const;
}
