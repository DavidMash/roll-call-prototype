import { Alert, Button, NativeSelect, Stack, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import type { DailyHistoryDay, DailyStanding } from '../../server/dailyRunStore';
import { getDailyHistory, getPastStandings } from '../cloud/cloudApi';
import { DailyStandings } from './DailyStandings';

export function DailyHistory({ accountId, onOpenPlayer }: {
  accountId: string;
  onOpenPlayer: (playerId: string) => void;
}) {
  const [days, setDays] = useState<DailyHistoryDay[]>([]);
  const [selected, setSelected] = useState('');
  const [entries, setEntries] = useState<DailyStanding[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [listRetry, setListRetry] = useState(0);
  const [boardRetry, setBoardRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setPhase('loading');
    void getDailyHistory(accountId, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setDays(result);
      setSelected(result[0]?.challengeId ?? '');
      if (!result.length) setPhase('ready');
    }).catch(() => { if (!controller.signal.aborted) setPhase('error'); });
    return () => controller.abort();
  }, [accountId, listRetry]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    void getPastStandings(accountId, selected, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setEntries(result);
      setPhase('ready');
    }).catch(() => { if (!controller.signal.aborted) setPhase('error'); });
    return () => controller.abort();
  }, [accountId, selected, boardRetry]);

  return <Stack gap="sm">
    {!!days.length && <NativeSelect label="Daily Run date" value={selected}
      onChange={event => { setPhase('loading'); setSelected(event.currentTarget.value); }}
      data={days.map(day => ({ value: day.challengeId, label: `${day.date} · #${day.rank}` }))} />}
    {phase === 'loading' && <Text size="sm" role="status">Loading past standings…</Text>}
    {phase === 'error' && <Alert color="orange" role="alert">Couldn’t load past standings.{' '}
      <Button size="compact-xs" variant="subtle" onClick={() => {
        setPhase('loading');
        if (selected) setBoardRetry(value => value + 1);
        else setListRetry(value => value + 1);
      }}>Retry</Button></Alert>}
    {phase === 'ready' && (days.length ? <div className="daily-leaderboard">
      <Text size="sm" fw={800} mb={6}>FINAL STANDINGS</Text>
      <DailyStandings archived entries={entries} onOpenPlayer={onOpenPlayer} />
    </div> : <Text size="sm" c="dimmed">Days appear here once the Daily Run closes and your placement is official.</Text>)}
  </Stack>;
}
