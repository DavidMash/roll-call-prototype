import {fireIdentity, palette} from './infernoPalette';
import { Button, Stack, Text, Title } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { INFERNO_TIER_POWER_THRESHOLDS } from '../game/engulfment';
import { infernoMeterPosition } from '../game/infernoMeter';
import { recognized } from '../game/infernoStory';
import type { Action, Board, GameState } from '../game/types';
import { RunActionPortal } from './RunActionRow';
import { InfernoEyes, type InfernoEyePose } from './EncounterEyes';

export const INFERNO_METER_AUTO_CONTINUE_MS = 5_000;
export const INFERNO_FLAME_ANIMATION_MS = 820;
export const INFERNO_DIE_ANIMATION_MS = 460;
const FLAME_HOLD_MS = 420;
const DICE_TEXT_DELAY_MS = FLAME_HOLD_MS + INFERNO_FLAME_ANIMATION_MS + 160;
const DICE_EXTENSION_DELAY_MS = DICE_TEXT_DELAY_MS + 360;
const OFFER_FLARE_MS = 900;

const heatStops = [
  { r: 151, g: 43, b: 24 }, { r: 221, g: 72, b: 25 }, { r: 255, g: 132, b: 28 },
  { r: 255, g: 190, b: 52 }, { r: 255, g: 226, b: 126 }, { r: 255, g: 250, b: 229 },
];

export function infernoHeatColor(power: number, colors?: string[]): string {
  const stops=colors ? [...colors, '#ffffff'].map(s=>({
    r:parseInt(s.slice(1,3),16), g:parseInt(s.slice(3,5),16), b:parseInt(s.slice(5),16)
  })):heatStops;
  const boundaries = [1, ...INFERNO_TIER_POWER_THRESHOLDS];
  let index = boundaries.findIndex(boundary => power < boundary) - 1;
  if (index < 0) index = boundaries.length - 2;
  index = Math.max(0, Math.min(heatStops.length - 1, index));
  const nextIndex = Math.min(heatStops.length - 1, index + 1);
  const start = boundaries[Math.min(index, boundaries.length - 2)];
  const end = boundaries[Math.min(index + 1, boundaries.length - 1)];
  const ratio = end > start ? Math.max(0, Math.min(1, (power - start) / (end - start))) : 1;
  const from = stops[index]; const to = stops[nextIndex];
  const channel = (key: 'r' | 'g' | 'b') => Math.round(from[key] + (to[key] - from[key]) * ratio);
  return `rgb(${channel('r')} ${channel('g')} ${channel('b')})`;
}

export const infernoMeterVisualWidth = (checkpointCount: number): number =>
  checkpointCount >= 6 ? 100 : checkpointCount >= 4 ? 86 : 72;

export function InfernoMeterScreen({ board, run, submit, autoContinue = true }: {
  run?:GameState;
  board: Board;
  submit: (action: Action) => void;
  autoContinue?: boolean;
}) {
  const meter = board.infernoMeter.current!;
  const [known] = useState(()=> !board.infernoVisit || (run ? recognized(run) : meter.actualFlamePower>1));
  const { checkpointCount, scaleMaxPower, startFlamePower, displayedFlamePower, dormant } = meter;
  const hasDie = meter.dieFinalPower !== null;
  const reducedMotion = useReducedMotion(undefined, { getInitialValueInEffect: false });
  const [flameStarted, setFlameStarted] = useState(dormant || reducedMotion);
  const [diceTextVisible, setDiceTextVisible] = useState(hasDie && reducedMotion);
  const [diceExtended, setDiceExtended] = useState(dormant || reducedMotion);
  const [displayPower, setDisplayPower] = useState(dormant || reducedMotion ? displayedFlamePower : startFlamePower);
  const [countdown, setCountdown] = useState(Math.ceil(INFERNO_METER_AUTO_CONTINUE_MS / 1000));
  const assisted = hasDie && meter.actualFlamePower < 15;
  const tier = dormant ? undefined : board.infernoEvaluation?.tier;
  const [eyePose, setEyePose] = useState<InfernoEyePose>('closed');
  const continued = useRef(false);
  function continueOnce() {
    if (continued.current) return;
    continued.current = true;
    submit({ type: 'CONTINUE_INFERNO_METER' });
  }
  const onAutoContinue = useEffectEvent(continueOnce);

  useEffect(() => {
    setCountdown(Math.ceil(INFERNO_METER_AUTO_CONTINUE_MS / 1000));
    if (!autoContinue) return;
    const deadline = performance.now() + INFERNO_METER_AUTO_CONTINUE_MS;
    const interval = window.setInterval(() => setCountdown(Math.max(1,
      Math.ceil((deadline - performance.now()) / 1000))), 100);
    const flareTimer = tier ? window.setTimeout(() => setEyePose('offer'),
      INFERNO_METER_AUTO_CONTINUE_MS - OFFER_FLARE_MS) : undefined;
    const autoContinueTimer = window.setTimeout(onAutoContinue, INFERNO_METER_AUTO_CONTINUE_MS);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(flareTimer);
      window.clearTimeout(autoContinueTimer);
    };
  }, [autoContinue, tier]);

  useEffect(() => {
    if (dormant) return;
    const open = window.setTimeout(() => setEyePose('watching'), 80);
    const close = tier ? undefined : window.setTimeout(() => setEyePose('closed'),
      FLAME_HOLD_MS + INFERNO_FLAME_ANIMATION_MS + 900);
    return () => { window.clearTimeout(open); window.clearTimeout(close); };
  }, [dormant, tier]);

  useEffect(() => {
    if (dormant || reducedMotion) {
      setDisplayPower(displayedFlamePower);
      setFlameStarted(true);
      setDiceTextVisible(hasDie);
      setDiceExtended(hasDie);
      return;
    }

    let frame: number;
    const startAnimation = window.setTimeout(() => {
      setFlameStarted(true);
      const startedAt = performance.now();
      const animate = (now: number) => {
        const elapsed = Math.max(0, Math.min(1, (now - startedAt) / INFERNO_FLAME_ANIMATION_MS));
        const eased = 1 - Math.pow(1 - elapsed, 3);
        setDisplayPower(elapsed === 1 ? displayedFlamePower : startFlamePower + (displayedFlamePower - startFlamePower) * eased);
        if (elapsed < 1) frame = window.requestAnimationFrame(animate);
      };
      frame = window.requestAnimationFrame(animate);
    }, FLAME_HOLD_MS);
    const timeouts = [startAnimation];
    if (hasDie) {
      timeouts.push(window.setTimeout(() => setDiceTextVisible(true), DICE_TEXT_DELAY_MS));
      timeouts.push(window.setTimeout(() => setDiceExtended(true), DICE_EXTENSION_DELAY_MS));
    }

    return () => {
      for (const timeout of timeouts) window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };
  }, [startFlamePower, displayedFlamePower, dormant, reducedMotion, hasDie]);

  // Map both endpoints on this round's scale, including during the opening hold.
  const flamePosition = infernoMeterPosition(displayPower, checkpointCount, scaleMaxPower);
  const dieWidth = meter.dieBasePower !== null && meter.dieFinalPower !== null
    ? Math.max(0, infernoMeterPosition(meter.dieFinalPower, checkpointCount, scaleMaxPower)
      - infernoMeterPosition(meter.dieBasePower, checkpointCount, scaleMaxPower)) : 0;
  const width = infernoMeterVisualWidth(checkpointCount);
  const message = meter.dormant
    ? `You rejected the last offer. The Inferno will return in ${meter.cooldownRounds} round${meter.cooldownRounds === 1 ? '' : 's'}.`
    : null;
  const ink=fireIdentity(board.engulfmentLevel);
  const colors=ink['data-hue']==='orange'?undefined:palette(ink['data-hue'],0).slice(0,5);
  const style = {
    ...ink.style,
    '--inferno-meter-width': `${width}%`,
    '--inferno-flame-position': `${flamePosition}%`,
    '--inferno-die-width': `${diceExtended ? dieWidth : 0}%`,
    '--inferno-flame-color': meter.dormant ? '#777b80' : infernoHeatColor(displayPower,colors),
    '--inferno-die-duration': reducedMotion ? '0ms' : `${INFERNO_DIE_ANIMATION_MS}ms`,
  } as CSSProperties;

  return <section className={`inferno-meter-screen ${meter.dormant ? 'is-dormant' : ''}`}
    data-hue={ink['data-hue']} data-testid="inferno-meter-screen" data-dormant={meter.dormant ? 'true' : 'false'} data-auto-continue={autoContinue}
    data-actual-power={meter.actualFlamePower} data-checkpoint-count={meter.checkpointCount}
    aria-labelledby="inferno-meter-title" style={style}>
    <Stack align="center" gap="md" className="inferno-meter-content">
      {known && <InfernoEyes pose={dormant ? 'dormant' : reducedMotion ? (tier ? 'offer' : 'closed') : eyePose} tier={tier} fire={colors} />}
      <div className="inferno-meter-heading">
        <Title order={1} id="inferno-meter-title">{known?'THE INFERNO':'FLAME POWER'}</Title>
        <Text>{board.infernoVisit ? 'How much your Flames boosted scoring in this Kingdom' : 'Utilize your Flames to impress The Inferno.'}</Text>
      </div>
      <div className="inferno-meter-stage-copy" aria-live="polite">
        {message ? <Text fw={800}>{message}</Text> : <>
          <Text className={`inferno-flame-stage-text ${diceTextVisible ? 'is-fading' : ''}`} aria-hidden={diceTextVisible}>
            {board.infernoVisit ? (tier ? assisted ? 'Your Flames and a Die earned a Deal.' : 'Your Flames earned a Deal.' : known ? 'No Deal this time.' : 'Play Hands that put your Flames to use.') : 'Flame power from scoring'}
          </Text>
          {hasDie && <Text className={`inferno-dice-stage-text ${diceTextVisible ? 'is-visible' : ''}`} aria-hidden={!diceTextVisible}>
            {assisted ? 'The Inferno has taken an interest in one of your Dice.' : 'A powerful Die increases the offer.'}
          </Text>}
        </>}
      </div>
      <div className="inferno-meter-shell" data-testid="inferno-meter-shell">
        <div className="inferno-meter-track" role="img"
          aria-label={`Perceived Flame power ${displayPower.toFixed(1)}${meter.dieFinalPower !== null ? ', with a qualifying die contribution' : ''}`}>
          <div className="inferno-meter-flame-fill" data-testid="inferno-flame-fill" />
          <div className="inferno-meter-dice-fill" data-testid={meter.dieFinalPower !== null ? 'inferno-dice-contribution' : undefined} />
          {INFERNO_TIER_POWER_THRESHOLDS.slice(0, meter.checkpointCount).map((threshold, index) => {
            const position = infernoMeterPosition(threshold, checkpointCount, scaleMaxPower);
            return <span key={threshold} className={`inferno-meter-checkpoint ${index >= meter.startCheckpointCount && !flameStarted ? 'is-pending' : ''}`}
              data-testid="inferno-checkpoint" data-threshold={threshold} style={{ left: `${position}%` }} aria-hidden="true" />;
          })}
          <span className="inferno-power-label" data-testid="inferno-power-label"
            style={{ left: `${flamePosition}%` }}>{'\u00d7'}{displayPower.toFixed(1)}</span>
        </div>
      </div>
      <Text className="visually-hidden" aria-live="polite">Current perceived Flame power is {displayPower.toFixed(1)}.</Text>
    </Stack>
    <RunActionPortal><div className="run-action-primary"><div className={`map-continue inferno-meter-continue${autoContinue ? '' : ' is-auto-paused'}`}
      style={{ '--map-auto-continue-duration': `${INFERNO_METER_AUTO_CONTINUE_MS}ms` } as CSSProperties}>
      {autoContinue && <span className="map-continue-fill" aria-hidden="true" />}
      <Button size="sm" variant="transparent" className="map-continue-button" onClick={continueOnce}
        aria-label="Continue" title={autoContinue
          ? `Automatically continues in ${countdown} second${countdown === 1 ? '' : 's'}` : 'Continue'}>
        <span>CONTINUE</span>{autoContinue && <span className="map-continue-countdown"
          data-testid="inferno-meter-countdown" aria-hidden="true">{countdown}</span>}
      </Button>
    </div></div></RunActionPortal>
  </section>;
}
