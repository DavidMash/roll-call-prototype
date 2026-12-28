import { Button, Group, Paper, Switch, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useCurrencyPlaybackActive } from '../components/CurrencyTransfers';
import { RichDescription } from '../components/RichDescription';
import type { TipPresentation } from './types';

interface Rect { left: number; top: number; width: number; height: number }

function useAnchorRect(selector?: string): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  useEffect(() => {
    if (!selector) { setRect(null); return; }
    let frame = 0;
    const update = () => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) { setRect(null); return; }
      const bounds = element.getBoundingClientRect();
      setRect(previous => previous && previous.left === bounds.left && previous.top === bounds.top
        && previous.width === bounds.width && previous.height === bounds.height ? previous
        : bounds.width > 0 && bounds.height > 0
          ? { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height } : null);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [selector]);
  return rect;
}

export function TipCard({ tip, enabled, onEnabledChange, onAcknowledge }: {
  tip: TipPresentation | null;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onAcknowledge: () => void;
}) {
  const anchor = useAnchorRect(tip?.anchor);
  const transferring = useCurrencyPlaybackActive();
  if (!tip || (tip.topicId === 'item-storage' && transferring)) return null;
  return <div className="tips-layer" data-testid="tips-layer">
    {anchor && <div className="tip-highlight" data-testid="tip-highlight" style={{
      left: anchor.left - 5, top: anchor.top - 5, width: anchor.width + 10, height: anchor.height + 10,
    }} />}
    <Paper component="aside" withBorder shadow="xl" className="tip-card" data-testid="tip-card"
      aria-label={`Tip: ${tip.title}`}>
      <Text className="tip-card-title">{tip.title}</Text>
      <div className="tip-card-message"><RichDescription key={tip.seenKey} copy={tip.copy} tipOwned /></div>
      <Group className="tip-card-controls" justify="space-between" align="center" mt="sm" wrap="nowrap">
        <Switch checked={enabled} onChange={event => onEnabledChange(event.currentTarget.checked)}
          label="Tips" aria-label="Tips" />
        <Button size="compact-sm" color="teal" onClick={onAcknowledge}>GOT IT</Button>
      </Group>
    </Paper>
  </div>;
}
