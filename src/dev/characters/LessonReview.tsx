import { Button, Group, Stack, Text } from '@mantine/core';
import { FINAL_RIGHT_HAND_ORDER, HANDS } from '../../game/hands';
import { generateCombat } from '../../game/combatProfiles';
import { npcLevel, npcFavor, type World } from '../../game/npcProgression';
import { assistance, candidates, graduated } from '../../game/teaching';
import { currentQuest } from '../../game/quests';
import type { GameState } from '../../game/types';

export function LessonReview({ world, run }: { world: World; run?: GameState }) {
  const p = world.npcProgression,
    known = p.education ?? {};
  const g = generateCombat('Wanderer', npcLevel(world, 'Wanderer'), 'review', known);
  const q = currentQuest(world),
    ally = assistance(world);
  const unknown = FINAL_RIGHT_HAND_ORDER.filter((h) => !known[h]);
  const available = run ? candidates(run) : unknown.filter((h) => HANDS[h].size! <= g.dice.length);
  return (
    <Stack gap={5} style={{ overflowWrap: 'anywhere' }}>
      <Text fw={700}>
        Education ·{' '}
        {graduated(world) ? 'Graduated' : Object.keys(known).length + ' / ' + FINAL_RIGHT_HAND_ORDER.length}
      </Text>
      <Text size="sm">
        {g.dice.length} Dice ·{' '}
        {g.hands
          .slice(0, 6)
          .map((h) => HANDS[h].name)
          .join(', ')}{' '}
        · Favor {npcFavor(world, 'Wanderer')} · Growth {p.characters.Wanderer.rate / 4}
      </Text>
      {q?.lesson && (
        <Text fw={700}>
          {HANDS[q.lesson.hand].name} · {q.progress[q.lesson.hand]} / {q.terms.requirements[0].required} ·{' '}
          {q.lesson.assistance ?? q.stage}
        </Text>
      )}
      <Text size="sm">
        Assistance · {ally.kind} {ally.percent}% · {ally.hearts} {ally.hearts === 1 ? 'Heart' : 'Hearts'}
      </Text>
      <details>
        <summary>Training and remaining lessons</summary>
        <p>{g.dice.map((slot) => slot.map(([type, n]) => type + ' ' + n).join(' + ')).join(' · ')}</p>
        {FINAL_RIGHT_HAND_ORDER.map((h) => (
          <div key={h}>
            {HANDS[h].name} ·{' '}
            {known[h]
              ? 'Learned ' + known[h]!.baseline + ' → current ' + g.training[h]
              : available.includes(h)
                ? 'Unknown · ' + (run ? 'available' : 'fits NPC roster')
                : 'Unknown · temporarily unavailable'}
          </div>
        ))}
      </details>
      {!run && (
        <Group>
          {[
            'lesson',
            'lessonActive',
            'lessonLate',
            'lessonFail',
            'lessonNext',
            'lessonAbsent',
            'lessonGraduate',
          ].map((f) => (
            <Button key={f} component="a" href={'/quest-lab?lesson=' + f} size="xs">
              {f}
            </Button>
          ))}
        </Group>
      )}
    </Stack>
  );
}
