import { Badge } from '@mantine/core';
import { IconClock } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

export function DailyCountdown({ cutoffAt }: { cutoffAt: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 15_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, [cutoffAt]);
  const minutes = Math.max(0, Math.ceil((cutoffAt - now) / 60_000));
  const hours = Math.floor(minutes / 60);
  const label = minutes === 0 ? 'Daily ended' : hours ? `${hours}h ${minutes % 60}m left` : `${minutes}m left`;
  return <Badge className="daily-countdown" role="timer" aria-label="Time left for this Daily Run"
    variant="light" color="violet" tt="none" leftSection={<IconClock size={14} aria-hidden="true" />}>{label}</Badge>;
}
