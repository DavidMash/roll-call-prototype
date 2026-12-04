import type { PlaytestReaction } from '../server/runExplorer';

export const PLAYTEST_REACTIONS: ReadonlyArray<{
  value: PlaytestReaction;
  face: string;
  label: string;
  message: string;
}> = [
  { value: 'amazing', face: '🤩', label: 'Amazing', message: 'This message is about something surprisingly amazing!' },
  { value: 'positive', face: '🙂', label: 'Positive', message: 'This message is about something positive.' },
  { value: 'neutral', face: '😐', label: 'Neutral', message: 'This message is just a note.' },
  { value: 'negative', face: '🙁', label: 'Negative', message: 'This message is about something negative.' },
  { value: 'confused', face: '😕', label: 'Confused', message: 'This message is about something confusing.' },
  { value: 'frustrated', face: '😠', label: 'Frustrated', message: 'This message is about something frustrating.' },
];
