import { Button } from '@mantine/core';
import { fitScoreText } from '../game/scoreProjection';

export function playShortcut(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.repeat || event.defaultPrevented) return false;
  const target = event.target instanceof HTMLElement ? event.target : null;
  if (target?.closest('[role="dialog"], input, textarea, select, [contenteditable="true"]')) return false;
  const control = target?.closest('button, a, [role="button"]');
  return !control || !!control.closest('.scorecard-row, .die');
}

export function PlayControl({ label, description, equation, reason, disabled, onPlay, battle }: {
  label: string; description: string; equation?: string | null; reason?: string | null;
  disabled: boolean; onPlay: () => void; battle?: boolean;
}) {
  return <Button className={battle ? 'go play-action' : 'play-action'} size="sm" color={battle ? 'teal' : undefined}
    aria-label={description} title={reason ?? undefined} disabled={disabled}
    data-testid="play-action" data-tutorial="play-action" onClick={onPlay}>
    <span className="play-action-title">{label}</span>
    {equation && <span className="play-equation" title={equation}>{fitScoreText(equation)}</span>}
  </Button>;
}
