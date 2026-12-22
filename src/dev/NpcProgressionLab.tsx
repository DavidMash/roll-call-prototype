import { adjust, simulate, examples, type Example } from './relationshipFixtures';
import { reviewEducation } from './educationFixtures';
import { LessonReview } from './characters/LessonReview';
import { RelationshipReview } from './RelationshipReview';
import { contacts } from '../game/relationships';
import { useState } from 'react';
import { Anchor, Button, Group, Paper, Select, Stack, Text, Title } from '@mantine/core';
import {
  advanceProgression,
  resolveInteraction,
  initialProgression,
  normalizeProgression,
  npcFavor,
  npcLevel,
  openingWorld,
  recurring,
  recurringIds,
  type Recurring,
  type World,
} from '../game/npcProgression';
import { equipmentLevel, milestone } from './npcEquipment';

import { generateCombat, reviewLevels } from '../game/combatProfiles';
import { HANDS, handMultiplier } from '../game/hands';
import { participantLoadout } from './participantFixture';
import { beginBootlegCopies } from '../game/contraband';
import { SPECIAL_DICE } from '../game/specialDice';
import { formatPlayerNumber } from '../game/copy';

function Equipment({
  id,
  level,
  seed,
  education,
}: {
  id: Recurring;
  level: number;
  seed: string;
  education?: string | null;
}) {
  const g = generateCombat(
    id,
    level,
    seed,
    education ? reviewEducation(education, generateCombat(id, level, seed).dice.length) : undefined,
  );
  const { inventory } = participantLoadout(g.dice);
  const copies = beginBootlegCopies(inventory);
  return (
    <details style={{ overflowWrap: 'anywhere' }}>
      <summary style={{ cursor: 'pointer' }}>
        Equipment · {g.dice.length} Dice · {g.ap} AP · {g.rerolls} Rerolls
      </summary>
      <ol>
        {g.dice.map((slot, i) => (
          <li key={i}>
            {slot.map(([t, n]) => SPECIAL_DICE[t].name + ' ' + n).join(' + ')}
            {copies.has(i) && (
              <Text size="sm" c="yellow">
                Copies{' '}
                {copies
                  .get(i)!
                  .effects.map((e) => SPECIAL_DICE[e.type].name + ' ' + e.level)
                  .join(' + ')}
              </Text>
            )}
          </li>
        ))}
      </ol>
      {g.hands.map((h) => (
        <Text size="sm" key={h}>
          {HANDS[h].name} · Lv. {g.training[h]} · ×{formatPlayerNumber(handMultiplier(h, g.training[h]))}
        </Text>
      ))}
    </details>
  );
}
const scenarios = [
  'Natural',
  'Graduate',
  'Taught',
  'Helped',
  'Rejected',
  'Help then reject',
  'Strong friend',
  'Strong rival',
  'Absent',
  'Fractional',
  'Beyond 30',
  'Restored',
  'Betrayal',
  'Cartel support',
  'Surrender',
  'Independent',
  'Duplicate',
  'Checkpoint',
];
function advance(w: World, n: number) {
  w.npcProgression = advanceProgression(w.npcProgression, w.npcProgression.chapter + n, w.quests?.favor);
}
function fixture(name: string): World {
  const w: World = { npcProgression: initialProgression() };
  if (name === 'Graduate' || name === 'Taught') {
    advance(w, name === 'Graduate' ? 84 : 1);
    w.npcProgression.education = reviewEducation(name, 6);
    for (let n = 0; n < (name === 'Graduate' ? 3 : 1); n++) adjust(w, 'Wanderer', undefined, 1);
    advance(w, 1);
  }
  if (name === 'Beyond 30') advance(w, 49);
  if (name === 'Absent') {
    simulate(w, 'Help Wanderer');
    advance(w, 10);
  }
  if (name === 'Independent') adjust(w, 'Hunter', 1);
  if (name === 'Surrender') simulate(w, 'Surrender Contraband');
  if (name === 'Cartel support' || name === 'Duplicate') simulate(w, 'Undetected delivery');
  if (name === 'Checkpoint' || name === 'Betrayal') {
    simulate(w, 'Help Wanderer');
    advance(w, 1);
    simulate(w, 'Betray Wanderer');
  }
  if (name === 'Fractional') {
    advance(w, 1);
    adjust(w, 'Wanderer', 1);
  }
  if (
    ['Helped', 'Rejected', 'Help then reject', 'Strong friend', 'Strong rival', 'Restored'].includes(name)
  ) {
    for (let i = 0; i < 6; i++) {
      const negative = name === 'Rejected' || (name === 'Help then reject' && i >= 3);
      if (name === 'Strong rival') adjust(w, 'Wanderer', 1, -1);
      else simulate(w, negative ? 'Reject Wanderer' : 'Help Wanderer');
      advance(w, 1);
    }
    if (name.startsWith('Strong')) advance(w, 14);
    if (name === 'Restored') {
      const copy: World = JSON.parse(JSON.stringify(w));
      normalizeProgression(copy, 7);
      return copy;
    }
  }
  return w;
}
const preset = scenarios.find((s) => s === new URLSearchParams(location.search).get('scenario')) ?? 'Natural';
const key = 'roll-call.dev.npc.4a.' + preset;
function load() {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const copy: World = JSON.parse(saved);
      normalizeProgression(copy, copy.npcProgression.chapter);
      return copy;
    }
  } catch {
    /* Discard only a malformed preview. */
  }
  return fixture(preset);
}
export default function NpcProgressionLab() {
  const [override, inspect] = useState(() => new URLSearchParams(location.search).get('level') ?? 'run');
  const [world, set] = useState(load);
  const [compare, pin] = useState<World>();
  const [notice, report] = useState('');
  const chapter = world.npcProgression.chapter;
  function change(fn: (copy: World) => void) {
    const copy = structuredClone(world);
    report('');
    fn(copy);
    sessionStorage.setItem(key, JSON.stringify(copy));
    set(copy);
  }
  return (
    <Stack maw={1080} mx="auto" p="md">
      <Text c="yellow" fw={700}>
        DEVELOPMENT · CHAPTER {chapter}
      </Text>
      <Title>NPC progression</Title>
      <details>
        <summary>Wanderer education and Quest journeys</summary>
        <LessonReview world={world} />
      </details>
      <Text size="sm">
        Simulated relationships only. Help and rejection illustrate changes of one quarter per Chapter.
        Override the equipment preview to compare loadouts without changing the run.
      </Text>
      <Group>
        <Select
          label="Scenario"
          allowDeselect={false}
          data={scenarios}
          value={preset}
          onChange={(name) => {
            if (name) location.search = new URLSearchParams({ scenario: name }).toString();
          }}
        />
        <Select
          label="Equipment preview"
          value={override}
          allowDeselect={false}
          data={[
            { value: 'run', label: 'Run progression' },
            ...reviewLevels.map((n) => ({ value: String(n), label: 'Level ' + n })),
          ]}
          onChange={(n) => inspect(n ?? 'run')}
        />
        <Button onClick={() => change((w) => advance(w, 1))}>Next Chapter</Button>
        <Button variant="light" onClick={() => change((w) => advance(w, 10))}>
          +10 Chapters
        </Button>
        <Button variant="light" onClick={() => pin(structuredClone(world))}>
          Pin comparison
        </Button>
        <Button variant="light" onClick={() => pin(openingWorld(world))}>
          Compare Chapter start
        </Button>
        <Button
          variant="subtle"
          onClick={() => {
            sessionStorage.removeItem(key);
            pin(undefined);
            report('');
            set(fixture(preset));
          }}
        >
          Reset fixture
        </Button>
      </Group>
      <Paper p="sm" withBorder>
        <Stack gap="xs">
          <Title order={3}>Hypothetical interactions</Title>
          <Text size="sm">
            Development only. Each button issues a new simulated interaction. The same receipt can be tested
            again below.
          </Text>
          <Group gap={6}>
            {(Object.keys(examples) as Example[]).map((source) => (
              <Button
                key={source}
                size="xs"
                variant="light"
                onClick={() =>
                  change((w) => {
                    simulate(w, source);
                    report(source + ' recorded');
                  })
                }
              >
                {source}
              </Button>
            ))}
          </Group>
          <Group gap={6}>
            <Button
              size="xs"
              disabled={
                !world.npcProgression.last || !Object.hasOwn(examples, world.npcProgression.last.source)
              }
              onClick={() =>
                change((w) => {
                  const last = w.npcProgression.last!;
                  const ok = resolveInteraction(
                    w,
                    { chapter: last.chapter, sequence: last.sequence, source: last.source as Example },
                    examples,
                  );
                  report(ok ? 'Unexpected replay' : 'Duplicate rejected');
                })
              }
            >
              Replay receipt
            </Button>
            <Button
              size="xs"
              onClick={() => {
                pin(world);
                const start = openingWorld(world);
                sessionStorage.setItem(key, JSON.stringify(start));
                set(start);
                report('Chapter opening restored');
              }}
            >
              Restore Chapter start
            </Button>
          </Group>
          <Text role="status" size="sm">
            {notice}
          </Text>
        </Stack>
      </Paper>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,360px),1fr))',
          gap: 14,
        }}
      >
        {recurringIds.map((id) => {
          const row = world.npcProgression.characters[id],
            def = recurring[id];
          const level = npcLevel(world, id),
            favor = npcFavor(world, id);
          const preview = reviewLevels.find((n) => String(n) === override) ?? level;
          const gear = equipmentLevel(preview);
          const params = new URLSearchParams({
            character: id,
            level: String(preview),
            gear: 'lab-' + id,
            clean: '',
            zone: String(1000n * BigInt(gear) ** 3n),
          });
          if (id === 'Wanderer' && world.npcProgression.education) params.set('education', preset);
          return (
            <Paper key={id} data-testid={'npc-' + id} p="md" withBorder>
              <Stack gap="xs">
                <Group justify="space-between">
                  <Title order={3}>{id}</Title>
                  <Text c="yellow" fw={700}>
                    Run · Level {level}
                  </Text>
                </Group>
                <Text>
                  Start {def.start} · Progress {(row.quarters / 4).toFixed(2)}
                </Text>
                <Text>
                  Equipment · Level {gear} · Milestone {milestone(preview)}
                </Text>
                <Text>
                  Growth {(row.rate / 4).toFixed(2)} · Base {(def.rate / 4).toFixed(2)} · Favor {favor ?? '—'}
                </Text>
                <Text size="sm" c="dimmed">
                  Next five levels · {[1, 2, 3, 4, 5].map((n) => npcLevel(world, id, n)).join(' → ')}
                </Text>
                {compare && (
                  <Text size="sm" c="cyan">
                    Pinned Chapter {compare.npcProgression.chapter} · Progress{' '}
                    {compare.npcProgression.characters[id].quarters / 4} · Growth{' '}
                    {compare.npcProgression.characters[id].rate / 4} · Favor {npcFavor(compare, id) ?? '—'}
                  </Text>
                )}
                <Equipment
                  education={params.get('education')}
                  id={id}
                  level={preview}
                  seed={params.get('gear')!}
                />
                <Group gap={6}>
                  {([-1, 1] as const).map((n) => (
                    <Button
                      size="xs"
                      variant="light"
                      key={n}
                      disabled={row.rate === 4 + 2 * n}
                      onClick={() => change((w) => adjust(w, id, n))}
                    >
                      {n === 1 ? '+' : '−'} Growth
                    </Button>
                  ))}
                </Group>
                <RelationshipReview {...{ id, world, compare, change }} />
                <Anchor href={'/battle-preview?' + params}>Battle · gear level {gear}</Anchor>
              </Stack>
            </Paper>
          );
        })}
        {contacts
          .filter((id) => !Object.hasOwn(recurring, id))
          .map((id) => (
            <Paper key={id} data-testid={'npc-' + id} p="md" withBorder>
              <Title order={3}>{id}</Title>
              <RelationshipReview {...{ id, world, compare, change }} />
            </Paper>
          ))}
      </div>
      <Anchor href="/battle-integration?case=growth&seek=1">Run-backed Hunter · Chapter 2 Trial</Anchor>
      <Text size="sm">
        Last adjustment ·{' '}
        {world.npcProgression.last
          ? world.npcProgression.last.target + ' in Chapter ' + world.npcProgression.last.chapter
          : 'None'}
      </Text>
    </Stack>
  );
}
