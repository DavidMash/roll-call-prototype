import { TREASURIES } from '../game/treasuries';
import { KINGDOMS } from '../game/kingdoms';
import { Paper, Text, Title } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useRef } from 'react';
import { SCREEN_THEMES } from '../game/screenThemes';
import type { GameEvent } from '../game/types';

export const CHAPTER_SPLASH_DURATION_MS = 1800;
const REDUCED_MOTION_SPLASH_DURATION_MS = 700;

export function ChapterSplash({ event, onComplete }: { event: GameEvent; onComplete: () => void }) {
  const reducedMotion = useReducedMotion();
  const completed = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const chapterNumber = event.chapterNumber ?? 1;
  const miniBoss = event.chapterMiniBoss;
  const boss = event.chapterBoss;
  const kingdom = event.kingdom && KINGDOMS[event.kingdom];
  const duration = kingdom ? 6000 : reducedMotion ? REDUCED_MOTION_SPLASH_DURATION_MS : CHAPTER_SPLASH_DURATION_MS;
  const startColor = event.treasury ? TREASURIES[event.treasury].primary : miniBoss ? SCREEN_THEMES[miniBoss].accent : SCREEN_THEMES.round.accent;
  const endColor = kingdom ? kingdom.primary : boss ? SCREEN_THEMES[boss].accent : SCREEN_THEMES.round.accentStrong;

  function advance() {
    if (completed.current) return;
    completed.current = true;
    onCompleteRef.current();
  }
  useEffect(() => {
    completed.current = false;
    const timeout = window.setTimeout(advance, duration);
    const keydown = (event: KeyboardEvent) => {
      if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); advance(); }
    };
    if (kingdom) window.addEventListener('keydown', keydown);
    return () => { window.clearTimeout(timeout); window.removeEventListener('keydown', keydown); };
  }, [event.id, duration, kingdom]);

  return <Paper className="chapter-splash" data-testid="chapter-splash" role={kingdom ? 'button' : 'status'} aria-live="polite"
    tabIndex={kingdom ? 0 : undefined} onClick={kingdom ? advance : undefined}
    aria-label={kingdom ? `Chapter ${chapterNumber}. ${kingdom.name}. ${kingdom.flavor} Continue` : undefined}
    data-chapter={chapterNumber} data-kingdom={event.kingdom} data-start-color={startColor} data-end-color={endColor}
    style={{ '--chapter-start': startColor, '--chapter-end': endColor,
      '--chapter-splash-duration': `${duration}ms` } as React.CSSProperties}>
    <div className="chapter-splash-light" aria-hidden="true" />
    <div className="chapter-splash-title">
      <Text className="chapter-splash-kicker">{kingdom ? `CHAPTER ${chapterNumber}` : 'ROLL CALL'}</Text>
      {kingdom && <Text className="kingdom-flavor">{kingdom.flavor}</Text>}
      <Title order={1}>{kingdom ? kingdom.name : `CHAPTER ${chapterNumber}`}</Title>
    </div>
  </Paper>;
}
