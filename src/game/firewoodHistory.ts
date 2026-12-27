import type { RunHistoryV2Event as Event } from './runHistoryV2';

// Reader only. Sequence numbers, rollback references and wire events stay intact.
export function firewoodHistory(events: readonly Event[]) {
  const duplicates = new Set<Event>();
  let credit = 0;
  for (let i=0; i<events.length; i++) {
    const source = events[i];
    if (source.kind !== 'item_lifecycle' || source.transition !== 'resolved' || source.itemType !== 'firewood'
      || source.target?.kind !== 'ember' || !source.details) continue;
    const same = (e: Event, offset: number) => e && e.actionId === source.actionId && e.seq === source.seq + offset
      && e.timelineId === source.timelineId && e.round === source.round && e.attempt === source.attempt
      && JSON.stringify(e.participant) === JSON.stringify(source.participant);
    const first = events[i+1];
    if (!same(first,1) || first.kind !== 'flame_changed' || first.change.type !== 'stoked') continue;
    const c = first.change;
    if (source.target.flameInstanceId !== c.instanceId || source.details.flameInstanceId !== c.instanceId
      || source.details.before !== c.from || source.details.after !== c.to || c.to !== Math.min(100,c.from+30)
      || c.amount !== c.to-c.from || c.amount <= 0) continue;
    credit += c.amount;
    const second = events[i+2];
    if (!same(second,2) || second.kind !== 'flame_changed' || second.change.type !== 'stoked') continue;
    const other = second.change;
    if (other.instanceId !== c.instanceId || other.flame !== c.flame || other.slot !== c.slot ||
        other.from !== c.from || other.to !== c.to || other.amount !== c.amount) continue;
    duplicates.add(second);
    const pair = [events[i+3],events[i+4]];
    if (c.to === 100 && source.details.bonfireCompleted === true && pair.every((e,j) =>
      same(e,3+j) && e.kind === 'flame_changed' && e.change.type === 'bonfire_created' &&
      e.change.instanceId === c.instanceId && e.change.flame === c.flame && e.change.slot === c.slot))
      duplicates.add(pair[1]);
  }
  return { events: duplicates.size ? events.filter(e => !duplicates.has(e)) : events, credit };
}
